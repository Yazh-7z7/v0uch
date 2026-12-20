import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

export default defineConfig([
  ...nextVitals,
  ...nextTs,
  // Architecture boundary (AGENTS.md §3): domain is pure. No framework, providers, app or server code.
  {
    files: ["src/domain/**/*.ts"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            { group: ["@/providers/*", "@/app/*", "@/server/*", "@/client/*", "@/application/*", "@/components/*"], message: "domain/ must stay pure: no imports from outer layers." },
            { group: ["next", "next/*", "react", "react-dom"], message: "domain/ must not depend on frameworks." },
          ],
        },
      ],
    },
  },
  // Application layer depends on ports, never on concrete providers or UI.
  {
    files: ["src/application/**/*.ts"],
    rules: {
      "no-restricted-imports": [
        "error",
        { patterns: [{ group: ["@/providers/*", "@/app/*", "@/client/*", "@/components/*"], message: "application/ depends on ports (application/ports.ts), not concrete providers or UI." }] },
      ],
    },
  },
  globalIgnores([".next/**", "out/**", "build/**", "coverage/**", "next-env.d.ts", "harness/out/**", "scripts/e2e/**"]),
]);
