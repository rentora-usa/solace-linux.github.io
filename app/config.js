// Supabase connection for the Solace website.
// The anon key is designed to be public: row-level security in supabase/schema.sql
// decides what each visitor can read and write.
// Find both values in Supabase → Project Settings → API.
export const SUPABASE_URL = "https://yqqbwtstqcoffejdmurz.supabase.co";
export const SUPABASE_ANON_KEY = "sb_publishable_gkF6ioajIw5hR6xEesuZ8A_e0TomZEw";

// Set to true once GitHub is enabled under Supabase → Authentication → Providers.
export const GITHUB_AUTH = false;

// Where the OS lives (used for live build status on the support page).
export const OS_REPO = "rentora-usa/solace-os";
