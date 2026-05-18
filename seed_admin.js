import { createClient } from '@supabase/supabase-js';

const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_PUBLISHABLE_KEY);

async function run() {
  const email = 'perapakahariprasad@gmail.com';
  const password = '123456nani@me';

  // Try to sign up the new user
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: {
        full_name: 'Hariprasad Admin',
      }
    }
  });

  if (error) {
    if (error.message.includes('User already registered')) {
      console.log('User already registered, updating password...');
      const { data: updateData, error: updateError } = await supabase.auth.updateUser({
        password: password
      });
      if (updateError) {
        console.log('Update Error:', updateError);
      } else {
        console.log('Password updated successfully');
      }
    } else {
      console.error('Sign up error:', error);
    }
  } else {
    console.log('Admin user signed up successfully:', data?.user?.id);
  }
}

run();
