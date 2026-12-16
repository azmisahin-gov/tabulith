import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

function fromRoot(path: string): string {
  return fileURLToPath(new URL(path, import.meta.url));
}

export default defineConfig({
  resolve: {
    alias: {
      "@tabulith/record-schema": fromRoot("./packages/record-schema/src/index.ts"),
      "@tabulith/parser-core": fromRoot("./packages/parser-core/src/index.ts"),
      "@tabulith/adapter-csv": fromRoot("./packages/adapter-csv/src/index.ts"),
      "@tabulith/adapter-xlsx": fromRoot("./packages/adapter-xlsx/src/index.ts"),
      "@tabulith/adapter-pdf": fromRoot("./packages/adapter-pdf/src/index.ts"),
      "@tabulith/adapter-ocr": fromRoot("./packages/adapter-ocr/src/index.ts"),
      "@tabulith/adapter-zip": fromRoot("./packages/adapter-zip/src/index.ts"),
      "@tabulith/validation": fromRoot("./packages/validation/src/index.ts"),
      "@tabulith/export-jsonl": fromRoot("./packages/export-jsonl/src/index.ts"),
      "@tabulith/export-csv": fromRoot("./packages/export-csv/src/index.ts"),
      "@tabulith/worker-protocol": fromRoot("./packages/worker-protocol/src/index.ts"),
      "@tabulith/test-profile": fromRoot("./packages/test-profile/src/index.ts"),
      "@tabulith/profile-turkcell-tr": fromRoot("./packages/profile-turkcell-tr/src/index.ts"),
      "@tabulith/profile-vodafone-tr": fromRoot("./packages/profile-vodafone-tr/src/index.ts"),
    },
  },
  test: {
    environment: "node",
    include: ["packages/**/src/**/*.test.ts", "apps/web/src/**/*.test.ts"],
    coverage: {
      provider: "v8",
      reporter: ["text", "lcov"],
      include: ["packages/*/src/**/*.ts"],
      exclude: ["**/*.test.ts"],
    },
  },
});
