import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";

import { openExample } from "./example.ts";

test("the providers are tiles, each one button named by its name", async ({
  page,
}) => {
  await openExample(page, "connect-api-key-01", "basic");
  await Promise.all(
    ["Anthropic", "OpenAI", "Google Gemini", "Mistral AI, La Plateforme"].map(
      async (name) => {
        await expect(
          page.getByRole("button", { name, exact: true })
        ).toBeVisible();
      }
    )
  );
});

/** How many tiles stand in each row of the list, read from where each tile's top is. */
const tilesPerRow = async (page: Page) =>
  await page
    .getByRole("list", { name: "AI provider" })
    .getByRole("listitem")
    .evaluateAll((items) => {
      const rows = new Map<number, number>();
      for (const item of items) {
        const top = Math.round(item.getBoundingClientRect().top);
        rows.set(top, (rows.get(top) ?? 0) + 1);
      }
      return [...rows.values()];
    });

test("with columns 2 the four providers stand two and two, an endpoint of your own a line under them, and one a row on a phone", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await openExample(page, "connect-api-key-01", "basic");
  expect(await tilesPerRow(page)).toStrictEqual([2, 2]);
  const last = await page
    .getByRole("list", { name: "AI provider" })
    .getByRole("listitem")
    .last()
    .boundingBox();
  const own = await page
    .getByRole("button", { name: "Use an endpoint of your own" })
    .boundingBox();
  expect(own?.y ?? 0).toBeGreaterThan((last?.y ?? 0) + (last?.height ?? 0));
  await page.setViewportSize({ width: 390, height: 844 });
  expect(await tilesPerRow(page)).toStrictEqual([1, 1, 1, 1]);
});

test("it draws no card of its own: the page's card holds its title", async ({
  page,
}) => {
  await openExample(page, "connect-api-key-01", "basic");
  const block = page.locator("[data-slot=connect-api-key]");
  await expect(
    block.locator("xpath=ancestor::*[@data-slot='card'][1]")
  ).toHaveCount(1);
  await expect(block.locator("[data-slot=card]")).toHaveCount(0);
  await openExample(page, "connect-api-key-01", "setup");
  await expect(
    page
      .locator("[data-slot=connect-api-key]")
      .locator("xpath=ancestor::*[@data-slot='card']")
  ).toHaveCount(0);
});

test("Connect stands inside the key's field, at its end, and sends the form", async ({
  page,
}) => {
  await openExample(page, "connect-api-key-01", "basic");
  await page.getByRole("button", { name: "Anthropic", exact: true }).click();
  const key = page.getByLabel("Key", { exact: true });
  const connect = page.getByRole("button", { name: "Connect", exact: true });
  const group = key.locator("xpath=ancestor::*[@data-slot='input-group'][1]");
  await expect(
    group.getByRole("button", { name: "Connect", exact: true })
  ).toHaveCount(1);
  const [field, button] = await Promise.all([
    group.boundingBox(),
    connect.boundingBox(),
  ]);
  // Inside the field's edge, at its end.
  expect((button?.x ?? 0) + (button?.width ?? 0)).toBeLessThanOrEqual(
    (field?.x ?? 0) + (field?.width ?? 0)
  );
  expect(button?.x ?? 0).toBeGreaterThan(
    (field?.x ?? 0) + (field?.width ?? 0) / 2
  );
  await key.fill("sk-ant-api03-abcdefghijk9c1e");
  await key.press("Enter");
  await expect(page.getByText("Key …9c1e · United States")).toBeVisible();
});

test("choosing a provider gives its key field the focus, a secret kept from password managers", async ({
  page,
}) => {
  await openExample(page, "connect-api-key-01", "basic");
  await page.getByRole("button", { name: "Anthropic", exact: true }).click();
  const key = page.getByLabel("Key", { exact: true });
  await expect(key).toBeFocused();
  await expect(key).toHaveAttribute("type", "password");
  await expect(key).toHaveAttribute("autocomplete", "off");
  await expect(key).toHaveAttribute("data-1p-ignore", "");
});

test("the key typed is never written into the page's markup", async ({
  page,
}) => {
  await openExample(page, "connect-api-key-01", "basic");
  await page.getByRole("button", { name: "Anthropic", exact: true }).click();
  const key = page.getByLabel("Key", { exact: true });
  await key.fill("sk-ant-api03-abcdefghijk9c1e");
  await expect(key).toHaveValue("sk-ant-api03-abcdefghijk9c1e");
  await expect(key).not.toHaveAttribute("value");
});

test("an empty key is not sent: the field says what is missing", async ({
  page,
}) => {
  await openExample(page, "connect-api-key-01", "basic");
  await page.getByRole("button", { name: "Anthropic", exact: true }).click();
  await page.getByRole("button", { name: "Connect", exact: true }).click();
  await expect(page.getByText("Paste the key.")).toBeVisible();
});

test("a refused key: the reason under the field, the key cleared and focused; put right, it connects", async ({
  page,
}) => {
  await openExample(page, "connect-api-key-01", "basic");
  await page.getByRole("button", { name: "Anthropic", exact: true }).click();
  const key = page.getByLabel("Key", { exact: true });
  await key.fill("sk-ant-wrong");
  await page.getByRole("button", { name: "Connect", exact: true }).click();
  await expect(
    page
      .getByRole("form", { name: "Connect Anthropic" })
      .getByText("The provider refused this key: it is not a valid API key.")
  ).toBeVisible();
  await expect(key).toHaveValue("");
  await expect(key).toBeFocused();
  // The field says it is wrong, to a screen reader and in its look: the invalid edge, focused.
  await expect(key).toHaveAttribute("aria-invalid", "true");
  const group = key.locator("xpath=ancestor::*[@data-slot='input-group'][1]");
  // Read once its edge has drawn: it eases in.
  await expect
    .poll(
      async () =>
        await group.evaluate((element) => {
          const probe = document.createElement("div");
          probe.style.boxShadow = "var(--damsko-input-focus-invalid)";
          element.append(probe);
          const invalid = getComputedStyle(probe).boxShadow;
          probe.remove();
          return getComputedStyle(element).boxShadow === invalid;
        })
    )
    .toBe(true);
  // Retry: the right key connects, and the block says so with the key's last four.
  await key.fill("sk-ant-api03-abcdefghijk9c1e");
  await expect(
    page.getByRole("button", { name: "Connect", exact: true })
  ).toBeEnabled();
  await page.getByRole("button", { name: "Connect", exact: true }).click();
  await expect(page.getByText("Key …9c1e · United States")).toBeVisible();
  // The focus goes on to the row that says so, never to the page.
  await expect(page.getByRole("button", { name: "Replace key" })).toBeFocused();
});

test("Change goes back to the tiles, the focus on the tile it came from", async ({
  page,
}) => {
  await openExample(page, "connect-api-key-01", "basic");
  await page.getByRole("button", { name: "OpenAI", exact: true }).click();
  await page.getByRole("button", { name: "Change" }).click();
  await expect(
    page.getByRole("button", { name: "OpenAI", exact: true })
  ).toBeFocused();
});

test("an endpoint of your own asks for its address first", async ({ page }) => {
  await openExample(page, "connect-api-key-01", "basic");
  await page
    .getByRole("button", { name: "Use an endpoint of your own" })
    .click();
  await expect(page.getByLabel("Address")).toBeFocused();
});

test("Disconnect stands in the row's menu and asks first: Keep it keeps it, Disconnect brings the tiles back", async ({
  page,
}) => {
  await openExample(page, "connect-api-key-01", "basic");
  await page.getByRole("button", { name: "Anthropic", exact: true }).click();
  await page
    .getByLabel("Key", { exact: true })
    .fill("sk-ant-api03-abcdefghijk9c1e");
  await page.getByRole("button", { name: "Connect", exact: true }).click();
  await expect(page.getByText("Key …9c1e · United States")).toBeVisible();

  await page.getByRole("button", { name: "More actions" }).click();
  await page.getByRole("menuitem", { name: "Disconnect" }).click();
  const question = page.getByRole("alertdialog", {
    name: "Disconnect Anthropic?",
  });
  await expect(question).toBeVisible();
  await question.getByRole("button", { name: "Keep it" }).click();
  await expect(question).toBeHidden();
  await expect(page.getByText("Key …9c1e · United States")).toBeVisible();

  await page.getByRole("button", { name: "More actions" }).click();
  await page.getByRole("menuitem", { name: "Disconnect" }).click();
  await page
    .getByRole("alertdialog")
    .getByRole("button", { name: "Disconnect" })
    .click();
  await expect(
    page.getByRole("button", { name: "Anthropic", exact: true })
  ).toBeFocused();
  await expect(page.getByText("Key …9c1e")).toBeHidden();
});

test("Replace key opens the form with the key focused; Change goes back to every provider, so another can be chosen", async ({
  page,
}) => {
  await openExample(page, "connect-api-key-01", "basic");
  await page.getByRole("button", { name: "Anthropic", exact: true }).click();
  await page
    .getByLabel("Key", { exact: true })
    .fill("sk-ant-api03-abcdefghijk9c1e");
  await page.getByRole("button", { name: "Connect", exact: true }).click();
  await page.getByRole("button", { name: "Replace key" }).click();
  await expect(page.getByLabel("Key", { exact: true })).toBeFocused();
  await page.getByRole("button", { name: "Change" }).click();
  // Every provider, the focus on the one it came from.
  await expect(page.getByRole("list", { name: "AI provider" })).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Anthropic", exact: true })
  ).toBeFocused();
  await page.getByRole("button", { name: "OpenAI", exact: true }).click();
  await expect(
    page.getByRole("form", { name: "Connect OpenAI" })
  ).toBeVisible();
});

test("on a setup's page a refused key's reason goes where the page says its errors, none under the key, and the page's own Continue sends the key", async ({
  page,
}) => {
  await openExample(page, "connect-api-key-01", "setup");
  await page.getByRole("button", { name: "Anthropic", exact: true }).click();
  const key = page.getByLabel("Key", { exact: true });
  await key.fill("sk-ant-short");
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(
    page
      .getByRole("alert")
      .getByText("The provider refused this key: it is too short.")
  ).toBeVisible();
  await expect(
    page
      .getByRole("form", { name: "Connect Anthropic" })
      .getByText("it is too short")
  ).toHaveCount(0);
  await expect(key).toHaveValue("");
  // The field is still marked wrong, though its words stand at the page's top.
  await expect(key).toHaveAttribute("aria-invalid", "true");
  await key.fill("sk-ant-api03-abcdefghijk9c1e");
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(page.getByText("Key …9c1e")).toBeVisible();
});
