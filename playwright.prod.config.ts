// Runs the e2e suite against the deployed site instead of a local server:
//   npx playwright test -c playwright.prod.config.ts
// Override the target with E2E_BASE_URL. Note: this creates real accounts in the database.
import base from "./playwright.config";

const prodConfig = {
  ...base,
  webServer: undefined,
  use: { ...base.use, baseURL: process.env.E2E_BASE_URL ?? "https://finsight-ai-beryl.vercel.app" },
};

export default prodConfig;
