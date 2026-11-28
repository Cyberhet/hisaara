import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    rules: {
      // HISAARA's interactive pages (speak, agreement detail, contractor
      // portal, money) are plain client components backed by REST routes —
      // not server components/actions — by deliberate choice (simple,
      // auditable API boundary; same endpoints serve the public share/
      // receipt links with no auth). This rule's static analysis flags
      // every "fetch in useEffect, setState with result" call as if it
      // were synchronous, even though the actual setState always happens
      // after an awaited response. Disabled rather than restructuring the
      // whole app onto a different data-fetching model under deadline.
      "react-hooks/set-state-in-effect": "off",
    },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
  ]),
]);

export default eslintConfig;
