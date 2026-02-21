// js/supabaseClient.js
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

export const supabase = createClient(
  "https://ypiaxeuxdbcwfrfsavrz.supabase.co",
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InlwaWF4ZXV4ZGJjd2ZyZnNhdnJ6Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjM2NTA0MzQsImV4cCI6MjA3OTIyNjQzNH0.xJiixXghllid9X4vDC3aVWfbN1wLxEOiSe59MU7a5bM"
);
window.supabase = supabase;