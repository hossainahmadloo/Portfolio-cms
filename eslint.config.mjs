import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    rules: {
      // Signed Supabase media URLs are currently rendered with native img tags.
      // Keep this as a warning until the media components migrate to next/image.
      "@next/next/no-img-element": "warn",
      "@typescript-eslint/no-explicit-any": "warn",
    },
  },
  globalIgnores([
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    "node_modules/**",
    "supabase/**",
    "docs/**",
  ]),
]);

export default eslintConfig;
