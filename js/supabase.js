// HARDCODE THE KEYS FOR VERCEL DEPLOYMENT
const supabaseUrl = "https://tflpibigcnavdhvfloqp.supabase.co";
const supabaseKey = "sb_publishable_LOlG4ISdUxf6dqFI9QdP3Q_j6AZu8pp"; // Paste your actual long anon key here

const supabaseClient = supabase.createClient(supabaseUrl, supabaseKey);
window.db = supabaseClient;