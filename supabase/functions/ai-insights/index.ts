import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY missing");

    const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
    const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

    // Pull last 90 days of transactions + product info
    const since = new Date(Date.now() - 90 * 86400000).toISOString();
    const [{ data: txs }, { data: products }] = await Promise.all([
      supabase
        .from("transactions")
        .select("type, quantity, unit_price, created_at, products(name, category)")
        .gte("created_at", since)
        .order("created_at", { ascending: false })
        .limit(2000),
      supabase
        .from("products")
        .select("name, category, quantity, low_stock_threshold, price"),
    ]);

    if (!products || products.length === 0) {
      return new Response(
        JSON.stringify({
          summary: "No products in catalog yet. Add products and record some transactions to enable AI insights.",
          top_sellers: [],
          reorder_suggestions: [],
          demand_forecast: [],
        }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const productSummary = products.map((p: any) =>
      `- ${p.name} (cat: ${p.category ?? "n/a"}) | stock: ${p.quantity} | threshold: ${p.low_stock_threshold} | price: $${p.price}`
    ).join("\n");

    const txSummary = (txs ?? []).slice(0, 500).map((t: any) =>
      `${t.created_at.slice(0, 10)} ${t.type} ${t.quantity}x ${t.products?.name ?? "?"} @ $${t.unit_price ?? 0}`
    ).join("\n") || "No transactions in the last 90 days.";

    const systemPrompt = `You are a senior inventory analyst. Analyze the data and return crisp, actionable insights. Use realistic numbers. Be concise — 1-2 sentence reasons.`;

    const userPrompt = `## Current Inventory
${productSummary}

## Last 90 days of transactions (latest first)
${txSummary}

Produce insights via the provided tool.`;

    const aiRes = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-3-flash-preview",
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt },
        ],
        tools: [{
          type: "function",
          function: {
            name: "report_insights",
            description: "Return inventory insights",
            parameters: {
              type: "object",
              properties: {
                summary: { type: "string", description: "2-3 sentence executive summary of inventory health and sales velocity" },
                top_sellers: {
                  type: "array",
                  items: {
                    type: "object",
                    properties: {
                      name: { type: "string" },
                      reason: { type: "string" },
                    },
                    required: ["name", "reason"],
                  },
                },
                reorder_suggestions: {
                  type: "array",
                  items: {
                    type: "object",
                    properties: {
                      name: { type: "string" },
                      suggested_quantity: { type: "number" },
                      reason: { type: "string" },
                    },
                    required: ["name", "suggested_quantity", "reason"],
                  },
                },
                demand_forecast: {
                  type: "array",
                  items: {
                    type: "object",
                    properties: {
                      name: { type: "string" },
                      forecast_next_7_days: { type: "number" },
                      trend: { type: "string", enum: ["up", "down", "flat"] },
                      reason: { type: "string" },
                    },
                    required: ["name", "forecast_next_7_days", "trend", "reason"],
                  },
                },
              },
              required: ["summary", "top_sellers", "reorder_suggestions", "demand_forecast"],
            },
          },
        }],
        tool_choice: { type: "function", function: { name: "report_insights" } },
      }),
    });

    if (!aiRes.ok) {
      if (aiRes.status === 429) {
        return new Response(JSON.stringify({ error: "Rate limited. Please try again in a moment." }),
          { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } });
      }
      if (aiRes.status === 402) {
        return new Response(JSON.stringify({ error: "AI credits exhausted. Add funds in Settings → Workspace → Usage." }),
          { status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" } });
      }
      const errText = await aiRes.text();
      console.error("AI gateway error", aiRes.status, errText);
      throw new Error("AI gateway error");
    }

    const json = await aiRes.json();
    const toolCall = json.choices?.[0]?.message?.tool_calls?.[0];
    if (!toolCall) throw new Error("AI returned no tool call");
    const args = JSON.parse(toolCall.function.arguments);

    return new Response(JSON.stringify(args), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("ai-insights error:", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } });
  }
});
