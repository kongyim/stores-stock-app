import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
  },
  test: {
    environment: "node",
    include: ["tests/unit/**/*.test.ts"],
    clearMocks: true,
    coverage: {
      provider: "v8",
      include: [
        "src/services/ProductService.ts",
        "src/schemas/product.schema.ts",
      ],
      reporter: ["text", "html", "lcov"],
    },
  },
});
