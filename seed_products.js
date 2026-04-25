import { createClient } from '@supabase/supabase-js';

const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_PUBLISHABLE_KEY);

async function run() {
  const email = 'hari@gm.in';
  const password = 'Hari_Strong_Password_123!!';
  
  // Try to sign in first
  let { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (error) {
    if (error.message.includes('Invalid login credentials')) {
      console.log('Signing up...');
      // Try to sign up
      const signupRes = await supabase.auth.signUp({
        email,
        password,
      });
      data = signupRes.data;
      error = signupRes.error;
    } else {
      console.error('Sign in error:', error);
      return;
    }
  }

  if (error) {
    console.error('Auth error:', error);
    return;
  }

  if (!data.user) {
     console.error('No user object returned.');
     return;     
  }

  console.log('Logged in as:', data.user.id);
  
  const products = [
    {
      name: 'Wireless Mouse',
      sku: 'WM-001',
      barcode: '1234567890123',
      category: 'Electronics',
      price: 29.99,
      cost: 15.00,
      quantity: 50,
      low_stock_threshold: 10,
      created_by: data.user.id
    },
    {
      name: 'Mechanical Keyboard',
      sku: 'MK-102',
      barcode: '9876543210987',
      category: 'Electronics',
      price: 89.99,
      cost: 45.00,
      quantity: 25,
      low_stock_threshold: 5,
      created_by: data.user.id
    },
    {
      name: 'Coffee Mug',
      sku: 'CM-050',
      barcode: '4561237890123',
      category: 'Home & Kitchen',
      price: 12.99,
      cost: 4.50,
      quantity: 100,
      low_stock_threshold: 20,
      created_by: data.user.id
    }
  ];

  const insertRes = await supabase.from('products').insert(products).select();
  
  if (insertRes.error) {
    console.error('Insert error:', insertRes.error);
  } else {
    console.log('Inserted products:', insertRes.data.length);
  }
}

run();
