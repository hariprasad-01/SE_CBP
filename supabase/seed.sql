-- Seed products for user hari@gm.in
DO $$ 
DECLARE 
  v_user_id UUID;
BEGIN
  -- Get the user ID for hari@gm.in
  SELECT id INTO v_user_id FROM auth.users WHERE email = 'hari@gm.in';
  
  -- If the user exists, insert products
  IF v_user_id IS NOT NULL THEN
    INSERT INTO public.products (name, sku, barcode, category, price, cost, quantity, low_stock_threshold, created_by)
    VALUES 
    ('Wireless Mouse', 'WM-001', '1234567890123', 'Electronics', 29.99, 15.00, 50, 10, v_user_id),
    ('Mechanical Keyboard', 'MK-102', '9876543210987', 'Electronics', 89.99, 45.00, 25, 5, v_user_id),
    ('Coffee Mug', 'CM-050', '4561237890123', 'Home & Kitchen', 12.99, 4.50, 100, 20, v_user_id)
    ON CONFLICT (sku) DO NOTHING;
  END IF;
END $$;
