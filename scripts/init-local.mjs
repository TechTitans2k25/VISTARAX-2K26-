// Create a private local configuration without overwriting any existing file.
import { randomBytes } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
const values = {
  SESSION_SECRET: randomBytes(32).toString("hex"),
  GOOGLE_SHEETS_WEBHOOK_SECRET: randomBytes(32).toString("hex"),
  SEED_ADMIN_EMAIL:"organizer@example.org",
  SEED_ADMIN_PASSWORD:randomBytes(24).toString("hex"),
};
let content = readFileSync(".env.example", "utf8");
for (const [key,value] of Object.entries(values)) content=content.replace(new RegExp("^"+key+"=$","m"),key+"="+value);
writeFileSync(".env",content,{flag:"wx",mode:0o600});
console.log("Created private .env with a random local password. Set the admin email before the first seed. Never share this file.");
