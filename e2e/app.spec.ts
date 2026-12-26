import { expect, test } from "@playwright/test";

test("loads bundled sample traces and renders the timeline", async ({ page }) => {
  await page.goto("./");
  await expect(page.getByRole("heading", { name: "React Agent Trace Viewer" })).toBeVisible();
  await page.getByRole("button", { name: "Load LangGraph-style sample" }).click();
  await expect(page.getByText("tool call: web_search")).toBeVisible();
  await expect(page.getByRole("status")).toContainText("Totals:");
  await expect(page.getByText(/cost:/).first()).toBeVisible();
  await page.getByRole("button", { name: "Load CrewAI-style sample" }).click();
  await expect(page.getByText("tool: file_reader")).toBeVisible();
});
