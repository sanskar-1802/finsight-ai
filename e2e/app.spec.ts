import { expect, test, type Page } from "@playwright/test";

async function startDemo(page: Page) {
  await page.goto("/");
  await page.getByRole("button", { name: "See sample dashboard" }).first().click();
  await expect(page).toHaveURL(/\/dashboard$/);
}

test.describe("public pages", () => {
  test("landing shows the headline, the live score and the formula", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Know your financial risk, and exactly why.");
    await expect(page.getByRole("img", { name: "Risk score 42 out of 100, Moderate risk" })).toBeVisible();
    await expect(page.getByText("50 plus 13 minus 21 equals 42", { exact: false }).or(page.getByLabel("50 plus 13 minus 21 equals 42"))).toBeVisible();
    await expect(page.locator('a[href="#"]')).toHaveCount(0);
    const body = await page.locator("body").innerText();
    expect(body).not.toMatch(/[–—]/);
  });

  test("app pages require sign-in", async ({ page }) => {
    await page.goto("/dashboard");
    await expect(page).toHaveURL(/\/login/);
    await expect(page.getByRole("heading", { name: "Welcome back" })).toBeVisible();
    const res = await page.request.get("/api/assessments");
    expect(res.status()).toBe(401);
  });

  test("wrong password shows an inline error", async ({ page }) => {
    await page.goto("/login");
    await page.getByRole("textbox", { name: "Email" }).fill("nobody@example.com");
    await page.locator("#password").fill("wrongpass1");
    await page.getByRole("button", { name: "Sign in", exact: true }).click();
    await expect(page.getByText("That email and password do not match an account.")).toBeVisible();
  });
});

test.describe("demo company", () => {
  test("dashboard shows ABC Enterprises at 42, Moderate", async ({ page }) => {
    await startDemo(page);
    await expect(page.getByRole("heading", { name: "Welcome back, ABC Enterprises" })).toBeVisible();
    await expect(page.getByRole("img", { name: "Risk score 42 out of 100, Moderate risk" })).toBeVisible();
    await expect(page.getByText("₹48.5 L")).toBeVisible();
    await expect(page.getByText("Demo data")).toBeVisible();
  });

  test("risk explanation adds up: 50 + 13 - 21 = 42", async ({ page }) => {
    await startDemo(page);
    await page.getByRole("link", { name: "Risk Explanation" }).click();
    await expect(page.getByRole("heading", { name: "Why is my risk score 42?" })).toBeVisible();
    await expect(page.getByLabel("Base 50, plus 13, minus 21, equals 42")).toBeVisible();
    await expect(page.getByText("+6 points")).toBeVisible();
    // Cards are sorted by size of contribution, so Profitability (-7) is first.
    await page.getByText("Learn more, how this is calculated").first().click();
    await expect(page.getByText("netProfit / revenue")).toBeVisible();
  });

  test("marking a recommendation complete persists", async ({ page }) => {
    await startDemo(page);
    await page.goto("/recommendations");
    await expect(page.getByRole("heading", { name: "Build a 3-month cash reserve" })).toBeVisible();
    const first = page.getByRole("button", { name: "Mark as completed" }).first();
    await first.click();
    await expect(page.getByText("1 of 5 completed")).toBeVisible();
    await page.reload();
    await expect(page.getByText("1 of 5 completed")).toBeVisible();
    await page.getByRole("button", { name: "Completed", exact: true }).first().click();
    await expect(page.getByText("0 of 5 completed")).toBeVisible();
  });

  test("trends range filter changes the data", async ({ page }) => {
    await startDemo(page);
    await page.goto("/trends");
    await expect(page.getByText("Revenue, 12 months")).toBeVisible();
    await page.getByRole("radio", { name: "3Y" }).click();
    await expect(page.getByText("Revenue, FY26")).toBeVisible();
    await page.getByRole("radio", { name: "3M" }).click();
    await expect(page.getByText("Revenue, 3 months")).toBeVisible();
  });

  test("reports: history is listed and a PDF downloads", async ({ page }) => {
    await startDemo(page);
    await page.goto("/reports");
    await expect(page.getByRole("cell", { name: "53" })).toBeVisible();
    const download = page.waitForEvent("download");
    await page.getByRole("button", { name: "Generate report" }).click();
    const file = await download;
    expect(file.suggestedFilename()).toMatch(/^finsight-risk-report-abc-enterprises-.*\.pdf$/);
    const path = await file.path();
    expect(path).toBeTruthy();
  });

  test("upload the sample statement, fix the flagged rate, confirm", async ({ page }) => {
    await startDemo(page);
    await page.goto("/upload");
    await page.locator("#file-input").setInputFiles("public/samples/abc-enterprises-statement.xlsx");
    await expect(page.getByRole("heading", { name: "Check the extracted values" })).toBeVisible();
    await expect(page.getByText("1 value needs a check")).toBeVisible();
    await expect(page.getByText("Did you mean 11.5%?")).toBeVisible();
    await page.getByRole("button", { name: "Use 11.5%" }).click();
    await page.getByRole("button", { name: "Confirm and run assessment" }).click();
    await expect(page).toHaveURL(/\/risk-assessment$/);
    await expect(page.getByRole("img", { name: "Risk score 42 out of 100, Moderate risk" }).first()).toBeVisible();
  });
});

test.describe("new account, end to end", () => {
  test("sign up, set up the profile, enter figures, get a score", async ({ page }) => {
    const email = `owner-${Date.now()}@example.com`;
    await page.goto("/signup");
    await page.getByRole("textbox", { name: "Your name" }).fill("Meera Iyer");
    await page.getByRole("textbox", { name: "Email" }).fill(email);
    await page.locator("#password").fill("textiles2026");
    await page.getByRole("button", { name: "Create account" }).click();
    await expect(page).toHaveURL(/\/profile\?welcome=1/);

    await page.getByRole("button", { name: "Save and continue" }).click();
    await expect(page.getByText("Enter your business name")).toBeVisible();
    await expect(page.getByText("Annual revenue is required")).toBeVisible();

    await page.getByRole("textbox", { name: "Business name" }).fill("Iyer Handlooms");
    await page.getByRole("combobox", { name: "Industry" }).selectOption("Manufacturing");
    await page.getByRole("combobox", { name: "Business type" }).selectOption("Proprietorship");
    await page.getByRole("spinbutton", { name: "Years in operation" }).fill("6");
    await page.getByRole("spinbutton", { name: "Employees" }).fill("14");
    await page.getByRole("textbox", { name: "City" }).fill("Coimbatore");
    await page.getByRole("combobox", { name: "Primary market" }).selectOption("National");
    await page.getByRole("spinbutton", { name: "Annual revenue" }).fill("3200000");
    await page.getByRole("button", { name: "Save and continue" }).click();
    await expect(page).toHaveURL(/\/financial-data$/);

    await page.getByRole("button", { name: "Continue" }).click();
    const fill = (name: string, v: string) => page.getByRole("spinbutton", { name }).fill(v);
    await fill("Annual revenue", "3200000");
    await fill("Annual operating expenses", "2700000");
    await fill("Annual net profit", "500000");
    await fill("Total assets", "2000000");
    await fill("Current assets", "900000");
    await fill("Total liabilities", "900000");
    await fill("Current liabilities", "400000");
    await fill("Cash and bank balance", "500000");
    await fill("Average interest rate", "105");
    await expect(page.getByText("Did you mean 10.5%?")).toBeVisible();
    await page.getByRole("button", { name: "Use 10.5%" }).click();
    await expect(page.getByText("Estimated score")).toBeVisible();
    await page.getByRole("button", { name: "Continue" }).click();
    await expect(page.getByRole("heading", { name: "Review your figures" })).toBeVisible();
    await page.getByRole("button", { name: "Continue" }).click();
    await page.getByRole("button", { name: "Save and run assessment" }).click();

    await expect(page).toHaveURL(/\/risk-assessment$/, { timeout: 30_000 });
    await expect(page.getByRole("img", { name: /^Risk score \d+ out of 100/ }).first()).toBeVisible();
    await expect(page.getByText("Iyer Handlooms").first()).toBeVisible();
    await expect(page.getByText("Demo data")).toHaveCount(0);

    await page.goto("/dashboard");
    await expect(page.getByRole("heading", { name: "Welcome back, Iyer Handlooms" })).toBeVisible();
  });
});
