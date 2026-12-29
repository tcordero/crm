import { spawnSync } from "node:child_process";
import { config } from "dotenv";

config({ path: ".env.test", override: true });

if (!process.env.DATABASE_URL) {
  console.error("Falta DATABASE_URL en .env.test");
  process.exit(1);
}

const result = spawnSync(
  "npx",
  ["prisma", "migrate", "reset", "--force", "--skip-generate"],
  { stdio: "inherit", env: process.env, shell: true },
);

process.exit(result.status ?? 1);
