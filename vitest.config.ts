import { fileURLToPath } from "node:url";
import { config as loadDotenv } from "dotenv";
import { defineConfig } from "vitest/config";

loadDotenv({ path: ".env.test", override: false });

const testDatabaseUrl =
  process.env.DATABASE_URL ?? "mysql://crm:crm@127.0.0.1:3307/crm_test";

export default defineConfig({
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
  test: {
    environment: "node",
    include: ["tests/**/*.test.ts"],
    fileParallelism: false,
    env: {
      DATABASE_URL: testDatabaseUrl,
    },
    testTimeout: 20000,
  },
});
