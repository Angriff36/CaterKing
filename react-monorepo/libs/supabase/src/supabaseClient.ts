import { createClient, SupabaseClient } from "@supabase/supabase-js";

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

// Validate environment variables
if (!supabaseUrl || !supabaseAnonKey) {
  const missingVars: string[] = [];
  if (!supabaseUrl) missingVars.push('VITE_SUPABASE_URL');
  if (!supabaseAnonKey) missingVars.push('VITE_SUPABASE_ANON_KEY');
  
  const errorMessage = [
    `❌ Missing required Supabase environment variables: ${missingVars.join(', ')}`,
    ``,
    `Please create a .env.local file in your app directory (e.g., apps/CaterKing/.env.local) with:`,
    `VITE_SUPABASE_URL=https://your-project.supabase.co`,
    `VITE_SUPABASE_ANON_KEY=your-anon-key`,
    ``,
    `Get these values from: https://app.supabase.com -> Your Project -> Settings -> API`
  ].join('\n');
  
  console.error(errorMessage);
}

// Create a single shared Supabase client for the app
// Use placeholder values if env vars are missing (prevents runtime crash)
// Supabase calls will fail gracefully until proper credentials are provided
export const supabaseClient: SupabaseClient = createClient(
  supabaseUrl || 'https://placeholder.supabase.co',
  supabaseAnonKey || 'placeholder-key'
);














