// Read the variables injected by app-server.js
const supabaseUrl = window.ENV.SUPABASE_URL;
const supabaseKey = window.ENV.SUPABASE_ANON_KEY;

// Initialize the Supabase client
// Note: We use the global 'supabase' object loaded via CDN in the HTML
const supabaseClient = supabase.createClient(supabaseUrl, supabaseKey);

// Make it available to your other scripts
window.db = supabaseClient;