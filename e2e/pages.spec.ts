import { expect, test } from "@playwright/test";

/** Every page loads with no error screen, no console errors and no failed requests. */
const APP_PAGES = [
  "dashboard",
  "profile",
  "financial-data",
  "upload",
  "risk-assessment",
  "risk-explanation",
  "recommendations",
  "trends",
  "reports",
  "settings",
];
const PUBLIC_PAGES = ["/", "/login", "/signup", "/forgot-password", "/privacy"];

test("every page loads cleanly", async ({ page }) => {
  test.setTimeout(180_000);
  const problems: string[] = [];
  page.on("console", (m) => m.type() === "error" && problems.push(`console: ${m.text()}`));
  page.on("pageerror", (e) => problems.push(`page error: ${e.message}`));
  page.on("response", (r) => r.status() >= 500 && problems.push(`HTTP ${r.status()}: ${r.url()}`));

  for (const path of PUBLIC_PAGES) {
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1 }).first()).toBeVisible();
  }

  await page.goto("/");
  await page.getByRole("button", { name: "See sample dashboard" }).first().click();
  await expect(page).toHaveURL(/\/dashboard$/);

  for (const slug of APP_PAGES) {
    await page.goto(`/${slug}`);
    await expect(page.getByRole("heading", { level: 1 }).first()).toBeVisible();
    await expect(page.getByText("Something went wrong")).toHaveCount(0);
  }
  for (const tab of ["Security", "Notifications", "AI preferences", "Data and privacy"]) {
    await page.getByRole("tab", { name: tab }).click();
  }
  await page.getByRole("tab", { name: "AI preferences" }).click();
  await page.getByRole("combobox", { name: "Detail level" }).selectOption("detailed");
  await expect(page.getByText("Saved.")).toBeVisible();

  expect(problems, problems.join("\n")).toEqual([]);
});
