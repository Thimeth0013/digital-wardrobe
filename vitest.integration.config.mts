import { defineConfig } from "vitest/config";
import base from "./vitest.config.mjs";

// Integration tests hit the real MongoDB and Cloudinary from .env.local and clean up after themselves.
try {
  process.loadEnvFile(".env.local");
} catch {
  // Missing file: the tests fail with a clear "not set" error instead.
}

export default defineConfig({
  resolve: base.resolve,
  test: {
    environment: "node",
    include: ["src/**/*.integration.test.ts"],
    testTimeout: 30_000,
    hookTimeout: 30_000,
  },
});
