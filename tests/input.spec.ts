import { expect, test } from "@playwright/test";
import type { Locator, Page } from "@playwright/test";

import { drawsWordsOnce, hasFocusRing, openExample } from "./example.ts";

// The agent fixture: the page's one bridge (window.damskoAgent, site/behaviour/agent.ts) lists
// every field by its label with its value, and sets a value by that name.
const valuesOf = async (page: Page) =>
  await page.evaluate(() =>
    Object.fromEntries(
      (window.damskoAgent?.snapshot() ?? [])
        .filter((entry) => entry.component === "input")
        .map((entry): [string, unknown] => [entry.label ?? "", entry.value])
    )
  );

/**
 * Pastes `text` into the field as the browser does, a paste event with its clipboard data: set on
 * the event itself, as Firefox leaves out the clipboard data a page's own ClipboardEvent is given.
 */
const pasteInto = async (field: Locator, text: string) => {
  await field.evaluate((input, words) => {
    const data = new DataTransfer();
    data.setData("text", words);
    const event = new ClipboardEvent("paste", {
      bubbles: true,
      cancelable: true,
    });
    Object.defineProperty(event, "clipboardData", { value: data });
    input.dispatchEvent(event);
  }, text);
};

test("an agent reads and fills fields by their names, and never reads a secret back", async ({
  page,
}) => {
  await openExample(page, "input", "agent");
  const before = await valuesOf(page);
  expect(before["Work email"]).toBe("anna@acme.example");
  expect(before["API key"]).toBe("[redacted]");
  expect(before.Password).toBe("[redacted]");

  const ok = await page.evaluate(async () => {
    const result = await window.damskoAgent?.act({
      steps: [
        { ref: "Project name", action: "setValue", args: ["Atlas"] },
        { ref: "API key", action: "setValue", args: ["sk_live_99Zz"] },
        { ref: "Password", action: "setValue", args: ["new horse"] },
      ],
    });
    return result?.ok === true;
  });
  expect(ok).toBe(true);
  await expect(page.getByRole("textbox", { name: "Project name" })).toHaveValue(
    "Atlas"
  );
  await expect(page.getByLabel("API key")).toHaveValue("sk_live_99Zz");
  await expect(page.getByLabel("Password")).toHaveValue("new horse");
  const after = await valuesOf(page);
  expect(after["Project name"]).toBe("Atlas");
  expect(after["API key"]).toBe("[redacted]");
  expect(after.Password).toBe("[redacted]");
});

test("the three sizes are Button's heights: 32, 36 and 44px", async ({
  page,
}) => {
  await openExample(page, "input", "sizes");
  const heights = await Promise.all(
    ["Filter rows", "Project name", "Work email"].map(async (name) => {
      const box = await page.getByRole("textbox", { name }).boundingBox();
      return box?.height;
    })
  );
  expect(heights).toEqual([32, 36, 44]);
});

test("a Field names its input, describes it, and marks it wrong with its error", async ({
  page,
}) => {
  await openExample(page, "input", "field-states");
  const email = page.getByRole("textbox", { name: "Work email" });
  await expect(email).toHaveAttribute("aria-invalid", "true");
  await expect(email).toHaveAccessibleDescription(
    "Use your work address, not a personal one."
  );
  const workspace = page.getByRole("textbox", { name: "Workspace" });
  await expect(workspace).toBeDisabled();
  await expect(workspace).toHaveAccessibleDescription(
    "Only an owner can rename the workspace."
  );
  await expect(
    page.getByRole("textbox", { name: "Project name" })
  ).not.toHaveAttribute("aria-invalid", "true");
});

test("a read-only field takes focus and its words can be selected, with no caret and no ring", async ({
  page,
}) => {
  await openExample(page, "input", "field-states");
  const id = page.getByRole("textbox", { name: "Project ID" });
  await page.keyboard.press("Tab");
  await page.keyboard.press("Tab");
  await expect(id).toBeFocused();
  await expect(id).toHaveAttribute("readonly", "");
  await page.keyboard.press("ControlOrMeta+a");
  await page.keyboard.type("changed");
  await expect(id).toHaveValue("prj_4f81c2");
  expect(await id.evaluate((input) => getComputedStyle(input).caretColor)).toBe(
    "rgba(0, 0, 0, 0)"
  );
  expect(
    await id.evaluate((input) => getComputedStyle(input).outlineStyle)
  ).toBe("none");
});

test("the type brings its own role: a search field is a searchbox, the others textboxes", async ({
  page,
}) => {
  await openExample(page, "input", "icons");
  await expect(
    page.getByRole("searchbox", { name: "Search projects" })
  ).toBeVisible();
  await openExample(page, "input", "kinds");
  await expect(page.getByRole("textbox", { name: "Work email" })).toBeVisible();
  await expect(
    page.getByRole("textbox", { name: "Company website" })
  ).toBeVisible();
  await expect(page.getByRole("textbox", { name: "Phone" })).toBeVisible();
});

test("a value that fits shows every letter; a longer one fades at its end until focused", async ({
  page,
}) => {
  await openExample(page, "input", "kinds");
  const fill = async (name: string) =>
    await page
      .getByRole("textbox", { name })
      .evaluate((input) => getComputedStyle(input).webkitTextFillColor);
  expect(await fill("Shared folder")).toBe("rgba(0, 0, 0, 0)");
  await page.getByRole("textbox", { name: "Shared folder" }).focus();
  expect(await fill("Shared folder")).not.toBe("rgba(0, 0, 0, 0)");

  await openExample(page, "input", "field-states");
  expect(await fill("Project name")).not.toBe("rgba(0, 0, 0, 0)");
});

test("a long value scrolled to the caret is drawn once while the field has focus, not twice over itself", async ({
  page,
}) => {
  await openExample(page, "input", "kinds");
  // Read only, its value longer than the field, with focus.
  const field = page.getByRole("textbox", { name: "Shared folder" });
  await field.focus();
  // Scrolled to its end, as the caret puts it there (the keys do not in every engine).
  await field.evaluate((input: HTMLInputElement) => {
    input.scrollLeft = input.scrollWidth;
  });
  expect(
    await field.evaluate((input: HTMLInputElement) => input.scrollLeft)
  ).toBeGreaterThan(0);
  expect(await drawsWordsOnce(field)).toBe(true);
});

test("the password's button shows and hides it, keeps its name in step, and its ring stays inside the field", async ({
  page,
}) => {
  await openExample(page, "input", "icons");
  const password = page.getByLabel("Password", { exact: true });
  await password.fill("correct horse");
  await expect(password).toHaveAttribute("type", "password");
  await password.focus();
  await page.keyboard.press("Tab");
  const show = page.getByRole("button", { name: "Show password" });
  await expect(show).toBeFocused();
  expect(await hasFocusRing(show)).toBe(true);
  const field = await password.boundingBox();
  const button = await show.boundingBox();
  expect(button?.x ?? 0).toBeGreaterThan(field?.x ?? 0);
  expect((button?.x ?? 0) + (button?.width ?? 0)).toBeLessThan(
    (field?.x ?? 0) + (field?.width ?? 0)
  );
  await page.keyboard.press("Enter");
  await expect(password).toHaveAttribute("type", "text");
  await expect(
    page.getByRole("button", { name: "Hide password" })
  ).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(password).toHaveAttribute("type", "password");
  await expect(password).toHaveValue("correct horse");
});

test("a secret is masked, offered to no password manager, and pasted whole", async ({
  page,
}) => {
  await openExample(page, "input", "secret");
  const key = page.getByLabel("Key", { exact: true });
  await expect(key).toHaveAttribute("type", "password");
  await expect(key).toHaveAttribute("autocomplete", "off");
  await expect(key).toHaveAttribute("dir", "ltr");
  await expect(key).toHaveAccessibleDescription(
    "Only its last four characters are shown again."
  );
  await key.focus();
  await pasteInto(key, "  sk-ant-123\n");
  await expect(key).toHaveValue("sk-ant-123");
});

test("a secret with an action at its end is the same secret: masked, unmanaged, pasted whole, its action inside its edge sending its form", async ({
  page,
}) => {
  await openExample(page, "input", "secret");
  const key = page.getByLabel("Key to connect", { exact: true });
  await expect(key).toHaveAttribute("type", "password");
  await expect(key).toHaveAttribute("autocomplete", "off");
  await expect(key).toHaveAttribute("dir", "ltr");
  await expect(key).toHaveAttribute("data-1p-ignore", "");
  await expect(key).toHaveAttribute("data-agent-secret", "");
  const group = key.locator("xpath=ancestor::*[@data-slot='input-group'][1]");
  await expect(
    group.getByRole("button", { name: "Connect", exact: true })
  ).toHaveCount(1);
  await key.focus();
  await pasteInto(key, "  sk-ant-api03-9c1e\n");
  await expect(key).toHaveValue("sk-ant-api03-9c1e");
  await page.getByRole("button", { name: "Connect", exact: true }).click();
  await expect(page.getByText("Connected, …9c1e")).toBeVisible();
});

test("a secret with an action at its end stands at its size, Input's heights", async ({
  page,
}) => {
  await openExample(page, "input", "secret-script");
  const heights = await Promise.all(
    ["sm", "default", "lg"].map(async (size) => {
      const group = page
        .getByLabel(`Key, ${size}`, { exact: true })
        .locator("xpath=ancestor::*[@data-slot='input-group'][1]");
      const box = await group.boundingBox();
      return Math.round(box?.height ?? 0);
    })
  );
  expect(heights).toStrictEqual([32, 36, 44]);
});

test("a secret whose action is left out by a condition is the plain field, found by the same slot", async ({
  page,
}) => {
  await openExample(page, "input", "secret-script");
  const key = page.getByLabel("Key, no action", { exact: true });
  await expect(
    key.locator("xpath=ancestor::*[@data-slot='input-group']")
  ).toHaveCount(0);
  await expect(
    key.locator("xpath=ancestor::*[@data-slot='secret-input']")
  ).toHaveCount(1);
  await expect(
    page
      .getByLabel("Key, sm", { exact: true })
      .locator("xpath=ancestor::*[@data-slot='secret-input']")
  ).toHaveCount(1);
});

test("a secret's three forms fill their row alike, in a flex row and in a grid set at the start", async ({
  page,
}) => {
  await openExample(page, "input", "secret-script");
  const widths = await page.evaluate(() =>
    ["flexRow", "startGrid"].map((box) =>
      [...document.querySelectorAll(`[data-box=${box}]`)].map((row) =>
        Math.round(
          row.querySelector("[data-slot=secret-input]")?.getBoundingClientRect()
            .width ?? 0
        )
      )
    )
  );
  expect(widths).toStrictEqual([
    [500, 500, 500],
    [500, 500, 500],
  ]);
});

test("a paste leaves a read-only secret as it is", async ({ page }) => {
  await openExample(page, "input", "secret-script");
  const key = page.getByLabel("Key, read only", { exact: true });
  await key.focus();
  await pasteInto(key, "  sk-ant-new\n");
  await expect(key).toHaveValue("sk-ant-kept");
});

test("a saved secret shows only its last four, and Replace empties the field for a new one", async ({
  page,
}) => {
  await openExample(page, "input", "secret");
  const saved = page.getByRole("textbox", { name: "Saved key" });
  await expect(saved).toHaveValue("…9c1e");
  await expect(saved).toHaveAttribute("readonly", "");
  await page.getByRole("button", { name: "Replace" }).click();
  const fresh = page.getByLabel("Saved key");
  await expect(fresh).toHaveAttribute("type", "password");
  await expect(fresh).toHaveValue("");
  await expect(page.getByRole("button", { name: "Replace" })).toHaveCount(0);
});

test("Replace puts the caret in the new, empty field", async ({ page }) => {
  await openExample(page, "input", "secret");
  await page.getByRole("button", { name: "Replace" }).click();
  const fresh = page.getByLabel("Saved key");
  await expect(fresh).toHaveValue("");
  await expect(fresh).toBeFocused();
});

test("on a touch screen the words are 16px and a press just above a small field focuses it", async ({
  browser,
}) => {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
  });
  const page = await context.newPage();
  await openExample(page, "input", "sizes");
  const small = page.getByRole("textbox", { name: "Filter rows" });
  expect(
    await small.evaluate((input) => getComputedStyle(input).fontSize)
  ).toBe("16px");
  const box = await small.boundingBox();
  await page.touchscreen.tap(
    (box?.x ?? 0) + (box?.width ?? 0) / 2,
    (box?.y ?? 0) - 4
  );
  await expect(small).toBeFocused();
  await context.close();
});
