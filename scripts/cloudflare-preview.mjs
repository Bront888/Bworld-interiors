import { readFile } from "node:fs/promises";
import { spawnSync } from "node:child_process";
import { parse } from "dotenv";

let previewVars;

try {
  previewVars = parse(await readFile(".dev.vars", "utf8"));
} catch {
  console.error("Copy .dev.vars.example to .dev.vars before starting the isolated preview.");
  process.exit(1);
}

if (previewVars.DATABASE_URL) {
  console.error("Do not set DATABASE_URL in .dev.vars; the preview uses its local Hyperdrive binding.");
  process.exit(1);
}

if (!previewVars.PAYSTACK_SECRET_KEY?.startsWith("sk_test_")) {
  console.error("Set PAYSTACK_SECRET_KEY to a Paystack test-mode key in .dev.vars.");
  process.exit(1);
}

const env = {
  ...process.env,
  ...previewVars,
  DATABASE_URL: "postgresql://bworld_preview:bworld_preview@127.0.0.1:5432/bworld_preview",
  NEXTJS_ENV: "production",
  NEXT_PUBLIC_SUPABASE_URL: "https://preview.invalid",
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "preview-only",
  NEXT_PUBLIC_SITE_URL: "http://localhost:8787",
  NEXT_PUBLIC_WHATSAPP_NUMBER: "",
  NEXT_PUBLIC_DELIVERY_FEE: previewVars.NEXT_PUBLIC_DELIVERY_FEE ?? "3500",
  NEXT_PUBLIC_FREE_DELIVERY_OVER: previewVars.NEXT_PUBLIC_FREE_DELIVERY_OVER ?? "75000",
  RATE_LIMIT_SECRET: "local-preview-only-not-a-secret",
  ADMIN_EMAIL: "preview-admin@invalid.local",
  ADMIN_PASSWORD: "preview-only-not-a-real-credential",
  TRUST_PROXY_IP_HEADERS: "false",
};

function run(command, args) {
  const result = spawnSync(command, args, {
    env,
    shell: process.platform === "win32",
    stdio: "inherit",
  });

  if (result.error) {
    console.error(result.error.message);
    process.exit(1);
  }

  if (result.status !== 0) process.exit(result.status ?? 1);
}

run("npx", ["opennextjs-cloudflare", "build"]);
run("npx", ["wrangler", "dev", "--local", "--ip", "127.0.0.1", "--port", "8787"]);
