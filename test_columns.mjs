import { createClient } from "@supabase/supabase-js";
import fs from "fs";

// Read from apps/web/.env.local
const envContent = fs.readFileSync("apps/web/.env.local", "utf8");
const env = {};
envContent.split("\n").forEach((line) => {
  const parts = line.split("=");
  if (parts.length >= 2) {
    env[parts[0].trim()] = parts.slice(1).join("=").trim();
  }
});

const supabaseUrl = env.VITE_SUPABASE_URL;
const supabaseKey = env.VITE_SUPABASE_ANON_KEY;

const supabase = createClient(supabaseUrl, supabaseKey);

async function test() {
  const { data, error } = await supabase
    .from("meal_dna_profiles")
    .select("*")
    .limit(1);

  if (error) {
    console.error("Error fetching meal_dna_profiles:", error);
  } else {
    console.log("Columns in meal_dna_profiles:", data && data.length > 0 ? Object.keys(data[0]) : "No rows");
    if (data && data.length > 0) {
      console.log("Sample values:", data[0]);
    }
  }
}

test();
