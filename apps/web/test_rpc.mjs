import { createClient } from "@supabase/supabase-js";
import fs from "fs";

const envContent = fs.readFileSync(".env.local", "utf8");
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

async function getFunctionDef() {
  const { data, error } = await supabase.from("users").select("*").limit(1);
  if (error) {
    console.error("Error: ", error);
  } else {
    console.log("Users columns: ", data && data.length > 0 ? Object.keys(data[0]) : "No users found");
    if (data && data.length > 0) {
      console.log("User row: ", data[0]);
    }
  }
}

getFunctionDef();
