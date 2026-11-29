import { expect, test } from "@playwright/test";
import { ohneRueckblick, planDa } from "./hilfen";
import { serverErsetzen } from "./server";

test("Zuhause (Michi, 29.11.2026): in den Einstellungen festlegen und wieder automatisch", async ({ page }) => {
  await serverErsetzen(page);
  await ohneRueckblick(page);
  await page.goto("/");
  await planDa(page);
  await page.getByRole("button", { name: "Pass öffnen" }).tap();
  await page.locator(".pass-zeile", { hasText: "Einstellungen" }).tap();
  await page.locator(".pass-zeile", { hasText: "Zuhause" }).tap();
  await expect(page.getByText(/Rund um dein Zuhause \(60 m\)/)).toBeVisible();
  // The test ways have no clear home.
  await expect(page.getByText(/Noch kein Zuhause erkannt|automatisch erkannt/)).toBeVisible();
  await page.getByRole("button", { name: "Hier ist mein Zuhause" }).tap();
  await expect(page.getByText(/von dir festgelegt/)).toBeVisible({ timeout: 15_000 });
  await page.getByRole("button", { name: "Wieder automatisch erkennen" }).tap();
  await expect(page.getByRole("button", { name: "Wieder automatisch erkennen" })).toBeHidden();
});
