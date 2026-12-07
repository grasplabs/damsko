import { expect, test } from "@playwright/test";
import type { Locator, Page } from "@playwright/test";

import {
  hasFocusRing,
  openExample,
  openExampleAsleep,
  pickerFrom,
} from "./example.ts";

const file = (name: string, mimeType: string, size: number) => ({
  name,
  mimeType,
  buffer: Buffer.alloc(size, 1),
});

/** Opens the picker by the button named `name`, as a person does, and gives it the files. */
const choose = async (
  page: Page,
  name: RegExp | string,
  files: ReturnType<typeof file>[]
) => {
  const chooser = await pickerFrom(page, async () => {
    await page.getByRole("button", { name }).click();
  });
  await chooser.setFiles(files);
};

test("the keyboard reaches Choose files, and Enter opens the picker", async ({
  page,
}) => {
  await openExample(page, "file-upload", "basic");
  const button = page.getByRole("button", { name: "Choose files" });
  await page.keyboard.press("Tab");
  await expect(button).toBeFocused();
  expect(await hasFocusRing(button)).toBe(true);
  const chooser = await pickerFrom(page, async () => {
    await page.keyboard.press("Enter");
  });
  expect(chooser.isMultiple()).toBe(true);
});

for (const [component, name] of [
  ["file-upload", "Choose files"],
  ["image-upload", /^Change/u],
] as const) {
  test(`${component}: focus taken before the page wakes stays on the control as it does`, async ({
    page,
  }) => {
    const wake = await openExampleAsleep(page, component, "basic");
    // Until the script runs, the control is the browser's own file input.
    const control = page.getByRole("button", { name });
    await expect(control).toBeAttached();
    await page.keyboard.press("Tab");
    await expect(control).toBeFocused();
    await expect(control).toHaveJSProperty("type", "file");
    await wake();
    // The live button took its place, and the focus with it.
    await expect(control).toHaveJSProperty("type", "button");
    await expect(control).toBeFocused();
    expect(await hasFocusRing(control)).toBe(true);
  });
}

test("what it takes is said with its button", async ({ page }) => {
  await openExample(page, "file-upload", "basic");
  await expect(
    page.getByRole("button", { name: "Choose files" })
  ).toHaveAccessibleDescription("PDF or PNG, up to 10 MB each");
});

test("a file too large or of the wrong kind is refused with why, and said", async ({
  page,
}) => {
  await openExample(page, "file-upload", "basic");
  await choose(page, "Choose files", [
    file("contract.pdf", "application/pdf", 2000),
    file("scan.pdf", "application/pdf", 11_000_000),
    file("photo.gif", "image/gif", 2000),
  ]);
  await expect(
    page.getByRole("listitem").filter({ hasText: "scan.pdf is too large." })
  ).toBeVisible();
  await expect(
    page
      .getByRole("listitem")
      .filter({ hasText: "photo.gif is not a kind of file this takes." })
  ).toBeVisible();
  await expect(
    page.getByRole("status").filter({ hasText: /scan\.pdf is too large\./u })
  ).toHaveCount(1);
  // The one that fits joins the list.
  await expect(
    page
      .getByRole("list", { name: "Files" })
      .getByText("contract.pdf", { exact: true })
  ).toBeVisible();
  await expect(page.getByText("photo.gif", { exact: true })).toHaveCount(0);
});

test("a file shows how far it is sent, then that it is done, and that is said", async ({
  page,
}) => {
  await openExample(page, "file-upload", "basic");
  await choose(page, "Choose files", [
    file("contract.pdf", "application/pdf", 2000),
  ]);
  await expect(
    page.getByRole("progressbar", { name: "Uploading contract.pdf" })
  ).toBeVisible();
  await expect(page.getByText(/, uploaded$/u)).toBeVisible({ timeout: 5000 });
  await expect(page.getByRole("progressbar")).toHaveCount(0);
  await expect(
    page.getByRole("status").filter({ hasText: "contract.pdf uploaded." })
  ).toHaveCount(1);
});

test("a failed file says so, and Try again sends it again", async ({
  page,
}) => {
  await openExample(page, "file-upload", "basic");
  await choose(page, "Choose files", [
    file("draft.pdf", "application/pdf", 2000),
  ]);
  const retry = page.getByRole("button", { name: "Try again" });
  await expect(retry).toBeVisible({ timeout: 5000 });
  await expect(
    page.getByText("Could not upload", { exact: true })
  ).toBeVisible();
  await expect(
    page.getByRole("status").filter({ hasText: "Could not upload draft.pdf." })
  ).toHaveCount(1);
  await retry.click();
  await expect(page.getByText(/, uploaded$/u)).toBeVisible({ timeout: 5000 });
});

test("each Try again is told apart by its file", async ({ page }) => {
  await openExample(page, "file-upload", "basic");
  await choose(page, "Choose files", [
    file("draft.pdf", "application/pdf", 2000),
  ]);
  await expect(
    page.getByRole("button", { name: "Try again" })
  ).toHaveAccessibleDescription("draft.pdf", { timeout: 5000 });
});

test("each file's Remove is named for it and takes it off the list", async ({
  page,
}) => {
  await openExample(page, "file-upload", "basic");
  await choose(page, "Choose files", [
    file("contract.pdf", "application/pdf", 2000),
    file("annex.pdf", "application/pdf", 2000),
  ]);
  const list = page.getByRole("list", { name: "Files" });
  await expect(list.getByText("annex.pdf", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Remove contract.pdf" }).click();
  await expect(list.getByText("contract.pdf", { exact: true })).toHaveCount(0);
  await expect(list.getByText("annex.pdf", { exact: true })).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Remove annex.pdf" })
  ).toBeVisible();
});

test("one file at a time: a new one takes the place of the one there", async ({
  page,
}) => {
  await openExample(page, "file-upload", "single");
  await choose(page, /Choose files$|Choose a file$/u, [
    file("logo.png", "image/png", 2000),
  ]);
  const list = page.getByRole("list", { name: "Files" });
  await expect(list.getByText("logo.png", { exact: true })).toBeVisible();
  await choose(page, /Choose files$|Choose a file$/u, [
    file("mark.svg", "image/svg+xml", 2000),
  ]);
  await expect(list.getByText("mark.svg", { exact: true })).toBeVisible();
  await expect(list.getByText("logo.png", { exact: true })).toHaveCount(0);
});

test("the button form lists its files in the card, and once sent the host's word and actions", async ({
  page,
}) => {
  await openExample(page, "file-upload", "documents");
  const card = page.getByRole("region", { name: "Documents" });
  await choose(page, /^Choose files$|^Add documents$/u, [
    file("policy.pdf", "application/pdf", 2000),
  ]);
  await expect(card.getByText("Reading the text")).toBeVisible({
    timeout: 5000,
  });
  await expect(card.getByText("Ready", { exact: true })).toBeVisible({
    timeout: 5000,
  });
  await expect(
    card.getByRole("link", { name: "Open policy.pdf" })
  ).toHaveAttribute("href", "#open");
  await expect(
    card.getByRole("link", { name: "Download policy.pdf" })
  ).toBeVisible();
  await expect(
    card.getByRole("button", { name: "Remove policy.pdf" })
  ).toBeVisible();
});

test("an image upload is the well itself: pressing it opens the picker, and it refuses with why", async ({
  page,
}) => {
  await openExample(page, "image-upload", "basic");
  await choose(page, /^Change/u, [file("notes.txt", "text/plain", 2000)]);
  await expect(
    page.getByText("notes.txt is not a kind of picture this takes.").first()
  ).toBeVisible();
  await expect(
    page
      .getByRole("status")
      .filter({ hasText: "notes.txt is not a kind of picture this takes." })
  ).toHaveCount(1);
});

test("an image upload saves a new picture, and remove puts the old one back", async ({
  page,
}) => {
  await openExample(page, "image-upload", "basic");
  await choose(page, /^Change/u, [file("face.png", "image/png", 2000)]);
  await expect(
    page.getByRole("status").filter({ hasText: /^Saving$/u })
  ).toHaveCount(1);
  await expect(
    page.getByRole("status").filter({ hasText: /^Saved$/u })
  ).toHaveCount(1, { timeout: 5000 });
  const remove = page.getByRole("button", { name: /^Remove/u });
  await remove.focus();
  await expect(remove).toBeFocused();
});

test("in a setting's row, a refusal is one short line without the file's name", async ({
  page,
}) => {
  await openExample(page, "image-upload", "setting");
  await choose(page, /^Change/u, [file("notes.txt", "text/plain", 2000)]);
  await expect(
    page.getByText("Not a kind of picture this takes.").first()
  ).toBeVisible();
});

test("a file's row wears the mark of its kind", async ({ page }) => {
  await openExample(page, "file-upload", "basic");
  await choose(page, "Choose files", [
    file("contract.pdf", "application/pdf", 2000),
    file("scan.png", "image/png", 2000),
  ]);
  const markOf = async (name: string) =>
    await page
      .getByRole("listitem")
      .filter({ hasText: name })
      .locator("svg")
      .first()
      .innerHTML();
  await expect(page.getByRole("listitem")).toHaveCount(2);
  expect(await markOf("contract.pdf")).not.toBe(await markOf("scan.png"));
});

/** Counts each time the page's file input is clicked, which is how the picker opens. */
const countPickerOpens = async (page: Page): Promise<() => Promise<number>> => {
  await page.evaluate(() => {
    window.pickerOpens = 0;
    document.addEventListener(
      "click",
      (event) => {
        if (
          event.target instanceof HTMLInputElement &&
          event.target.type === "file"
        ) {
          window.pickerOpens = (window.pickerOpens ?? 0) + 1;
        }
      },
      true
    );
  });
  return async () => await page.evaluate(() => window.pickerOpens ?? 0);
};

declare global {
  interface Window {
    /** How many times the file input was clicked (`countPickerOpens`). */
    pickerOpens?: number;
  }
}

// A person chooses files twice in a page: once by a press on the dropzone, once by its words. Each
// press opens the picker once, the words never a second time through the zone round them.
test("a press anywhere on the dropzone opens the picker, and then a press on Choose files, each once", async ({
  page,
}) => {
  await openExample(page, "file-upload", "basic");
  const opens = await countPickerOpens(page);
  const zone = page.locator("[data-slot=file-input-dropzone]");
  // Its icon, above the line: no control of its own there.
  const box = await zone.boundingBox();
  const first = await pickerFrom(page, async () => {
    await page.mouse.click(
      (box?.x ?? 0) + (box?.width ?? 0) / 2,
      (box?.y ?? 0) + 24
    );
  });
  expect(first.isMultiple()).toBe(true);
  expect(await opens()).toBe(1);
  await first.setFiles([file("notes.pdf", "application/pdf", 2000)]);
  await expect(
    page.getByRole("list", { name: "Files" }).getByText("notes.pdf")
  ).toBeVisible();
  const second = await pickerFrom(page, async () => {
    await page.getByRole("button", { name: "Choose files" }).click();
  });
  expect(await opens()).toBe(2);
  await second.setFiles([file("plan.png", "image/png", 2000)]);
  await expect(
    page.getByRole("list", { name: "Files" }).getByText("plan.png")
  ).toBeVisible();
});

test("Choose files in the dropzone is underlined words in its line, not a button's box", async ({
  page,
}) => {
  await openExample(page, "file-upload", "basic");
  const words = page.getByRole("button", { name: "Choose files" });
  const looks = await words.evaluate((button) => {
    const style = getComputedStyle(button);
    const line = button.parentElement;
    return {
      underlined: style.textDecorationLine.includes("underline"),
      boxless:
        style.backgroundColor === "rgba(0, 0, 0, 0)" &&
        style.boxShadow === "none",
      // In the line's own words: the same size as "Drag files here".
      sameSize:
        line !== null &&
        style.fontSize === getComputedStyle(line).fontSize &&
        style.lineHeight === getComputedStyle(line).lineHeight,
    };
  });
  expect(looks).toStrictEqual({
    underlined: true,
    boxless: true,
    sameSize: true,
  });
});

/** The dropzone's fill and edge, and the colours and edges they should be, read as the page draws them. */
const zoneLook = async (page: Page) =>
  await page.locator("[data-slot=file-input-dropzone]").evaluate((zone) => {
    const probe = document.createElement("div");
    zone.append(probe);
    const read = (fill: string, edge: string) => {
      probe.style.backgroundColor = fill;
      probe.style.boxShadow = edge;
      const style = getComputedStyle(probe);
      return `${style.backgroundColor} | ${style.boxShadow}`;
    };
    const looks = {
      rest: read("var(--damsko-muted)", "var(--damsko-border-strong)"),
      // Under a pointer only its edge deepens: its fill stays, and so does its words' contrast.
      hover: read(
        "var(--damsko-muted)",
        "0 0 0 1px var(--damsko-input-border-hover)"
      ),
      dragging: read(
        "var(--damsko-accent-active)",
        "0 0 0 1px var(--damsko-input-border-hover)"
      ),
      // Files it will not take are still files over it: the drag's fill, a red edge.
      reject: read(
        "var(--damsko-accent-active)",
        "var(--damsko-shadow-sm-destructive)"
      ),
    };
    probe.remove();
    const style = getComputedStyle(zone);
    const now = `${style.backgroundColor} | ${style.boxShadow}`;
    return Object.entries(looks).find(([, look]) => look === now)?.[0] ?? now;
  });

/** Files held over the dropzone, as a drag from the desktop brings them. */
const dragOver = async (page: Page, type: string, at = 0) => {
  await page
    .locator("[data-slot=file-input-dropzone]")
    .nth(at)
    .evaluate((zone, kind) => {
      const data = new DataTransfer();
      data.items.add(new File(["x"], "held", { type: kind }));
      for (const name of ["dragenter", "dragover"]) {
        zone.dispatchEvent(
          new DragEvent(name, {
            dataTransfer: data,
            bubbles: true,
            cancelable: true,
          })
        );
      }
    }, type);
};

test("under a fine pointer the dropzone's edge deepens; files over it deepen its fill and edge, one it will not take turns the edge red, hovered or not", async ({
  page,
}) => {
  await openExample(page, "file-upload", "basic");
  const zone = page.locator("[data-slot=file-input-dropzone]");
  await expect.poll(async () => await zoneLook(page)).toBe("rest");
  await zone.hover({ position: { x: 16, y: 16 } });
  await expect.poll(async () => await zoneLook(page)).toBe("hover");
  await dragOver(page, "application/pdf");
  await expect.poll(async () => await zoneLook(page)).toBe("dragging");
  await openExample(page, "file-upload", "basic");
  await dragOver(page, "text/plain");
  await expect.poll(async () => await zoneLook(page)).toBe("reject");
  await page
    .locator("[data-slot=file-input-dropzone]")
    .hover({ position: { x: 16, y: 16 } });
  await expect.poll(async () => await zoneLook(page)).toBe("reject");
  await openExample(page, "file-upload", "basic");
  await page.mouse.move(1, 1);
  await dragOver(page, "application/pdf");
  await expect.poll(async () => await zoneLook(page)).toBe("dragging");
});

test("made taller, the dropzone keeps its icon and line together in its middle", async ({
  page,
}) => {
  await openExample(page, "file-upload", "tall");
  const zone = page.locator("[data-slot=file-input-dropzone]");
  const room = await zone.evaluate((element) => {
    const outer = element.getBoundingClientRect();
    // What is drawn, not the boxes round it, which a stretched row would fill: the icon at the
    // top, the words of the last line at the bottom.
    const icon = element.querySelector("svg")?.getBoundingClientRect();
    const words = document.createRange();
    words.selectNodeContents(element.lastElementChild ?? element);
    const top = icon?.top ?? outer.top;
    const { bottom } = words.getBoundingClientRect();
    return {
      height: outer.height,
      above: top - outer.top,
      below: outer.bottom - bottom,
    };
  });
  // As tall as the page asked (12rem), the room above its parts the room below them, within what
  // a line's own leading under its last words leaves (stretched apart, they were 22px off).
  expect(room.height).toBeGreaterThanOrEqual(191.5);
  expect(Math.abs(room.above - room.below)).toBeLessThanOrEqual(3);
});

for (const way of ["By its field", "By its fieldset"]) {
  test(`out of use (${way.toLowerCase()}) the dropzone answers no pointer and its words look and act out of use`, async ({
    page,
  }) => {
    await openExample(page, "file-upload", "disabled-script");
    const opens = await countPickerOpens(page);
    // The first upload is out of use by its Field, the second by its fieldset.
    const upload = page
      .locator("[data-slot=file-upload]")
      .nth(way === "By its field" ? 0 : 1);
    const zone = upload.locator("[data-slot=file-input-dropzone]");
    const words = upload.getByRole("button", { name: "Choose files" });
    const rest = await zone.evaluate((element) => {
      const style = getComputedStyle(element);
      return `${style.backgroundColor} | ${style.boxShadow}`;
    });
    await zone.hover({ position: { x: 16, y: 16 } });
    await page.mouse.down();
    await page.mouse.up();
    const look = await zone.evaluate((element) => {
      const style = getComputedStyle(element);
      return {
        fill: `${style.backgroundColor} | ${style.boxShadow}`,
        cursor: style.cursor,
      };
    });
    expect(look).toStrictEqual({ fill: rest, cursor: "not-allowed" });
    expect(await opens()).toBe(0);
    await expect(words).toBeDisabled();
    const wordsLook = await words.evaluate((button) => {
      const probe = document.createElement("div");
      probe.style.opacity = "var(--damsko-opacity-disabled)";
      button.append(probe);
      const dim = getComputedStyle(probe).opacity;
      probe.remove();
      const style = getComputedStyle(button);
      return { cursor: style.cursor, dimmed: style.opacity === dim };
    });
    expect(wordsLook).toStrictEqual({ cursor: "not-allowed", dimmed: true });
  });
}

test("in forced colours Choose files keeps the system's link colour under its words, under the pointer too", async ({
  page,
}) => {
  await page.emulateMedia({ forcedColors: "active" });
  await openExample(page, "file-upload", "basic");
  const words = page.getByRole("button", { name: "Choose files" });
  const linkText = await words.evaluate((button) => {
    const probe = document.createElement("span");
    probe.style.color = "LinkText";
    button.append(probe);
    const colour = getComputedStyle(probe).color;
    probe.remove();
    return colour;
  });
  await expect(words).toHaveCSS("text-decoration-color", linkText);
  await words.hover();
  await expect(words).toHaveCSS("text-decoration-color", linkText);
});

/** Files dropped on the dropzone, as a drag from the desktop lets go of them. */
const dropOn = async (page: Page, zone: number) => {
  await page
    .locator("[data-slot=file-input-dropzone]")
    .nth(zone)
    .evaluate((element) => {
      const data = new DataTransfer();
      data.items.add(
        new File(["x"], "dropped.pdf", { type: "application/pdf" })
      );
      for (const name of ["dragenter", "dragover", "drop"]) {
        element.dispatchEvent(
          new DragEvent(name, {
            dataTransfer: data,
            bubbles: true,
            cancelable: true,
          })
        );
      }
    });
};

for (const [way, at] of [
  ["By its field", 0],
  ["By its fieldset", 1],
] as const) {
  test(`out of use (${way.toLowerCase()}) the dropzone takes no drop: files over it change nothing and none is added`, async ({
    page,
  }) => {
    await openExample(page, "file-upload", "disabled-script");
    const upload = page.locator("[data-slot=file-upload]").nth(at);
    const zone = upload.locator("[data-slot=file-input-dropzone]");
    await dragOver(page, "application/pdf", at);
    await expect(zone).not.toHaveAttribute("data-dragging");
    await dropOn(page, at);
    await expect(upload.getByText("dropped.pdf")).toHaveCount(0);
    await expect(zone).not.toHaveAttribute("data-dragging");
  });
}

test("a fieldset disabled after the page is up puts the upload out of use: no picker, no drag, no drop", async ({
  page,
}) => {
  await openExample(page, "file-upload", "disabled-script");
  const upload = page.locator("[data-slot=file-upload]").nth(2);
  const zone = upload.locator("[data-slot=file-input-dropzone]");
  await expect(zone).not.toHaveAttribute("data-disabled");
  await upload.evaluate((element) => {
    const fieldset = element.closest("fieldset");
    if (fieldset !== null) {
      fieldset.disabled = true;
    }
  });
  await expect(zone).toHaveAttribute("data-disabled");
  const opens = await countPickerOpens(page);
  await zone.click({ position: { x: 16, y: 16 }, force: true });
  expect(await opens()).toBe(0);
  await dragOver(page, "application/pdf", 2);
  await expect(zone).not.toHaveAttribute("data-dragging");
  await dropOn(page, 2);
  await expect(upload.getByText("dropped.pdf")).toHaveCount(0);
});

test("in the first legend of a disabled fieldset the upload stays in use: it takes a drop and opens the picker", async ({
  page,
}) => {
  await openExample(page, "file-upload", "disabled-script");
  const upload = page.locator("[data-slot=file-upload]").nth(3);
  const zone = upload.locator("[data-slot=file-input-dropzone]");
  await expect(zone).not.toHaveAttribute("data-disabled");
  await expect(zone).toHaveCSS("cursor", "pointer");
  await dropOn(page, 3);
  await expect(upload.getByText("dropped.pdf")).toHaveCount(1);
  const chooser = await pickerFrom(page, async () => {
    await zone.click({ position: { x: 16, y: 16 } });
  });
  expect(chooser.isMultiple()).toBe(true);
});

test("in forced colours Choose files out of use is drawn in the system's grey, its underline too", async ({
  page,
}) => {
  await page.emulateMedia({ forcedColors: "active" });
  await openExample(page, "file-upload", "disabled-script");
  const words = page
    .locator("[data-slot=file-upload]")
    .first()
    .getByRole("button", { name: "Choose files" });
  const grey = await words.evaluate((button) => {
    const probe = document.createElement("span");
    probe.style.color = "GrayText";
    button.append(probe);
    const colour = getComputedStyle(probe).color;
    probe.remove();
    return colour;
  });
  await expect(words).toHaveCSS("color", grey);
  await expect(words).toHaveCSS("text-decoration-color", grey);
});

/** One box's place on the page, top to bottom. */
interface Span {
  top: number;
  bottom: number;
  height: number;
}

/**
 * How the upload stands: its own box, its parts in the order they stand in the upload and in UI
 * SDK's root (each part that takes a place, not the hidden ones), its file rows and its refusals,
 * and the height the dropzone's content needs (its padding and what it holds, packed).
 */
const standOf = async (upload: Locator) =>
  await upload.evaluate((root) => {
    // oxlint-disable-next-line unicorn/consistent-function-scoping -- runs in the page, so it carries its own helpers
    const span = (element: Element) => {
      const { top, bottom, height } = element.getBoundingClientRect();
      return { top, bottom, height };
    };
    // oxlint-disable-next-line unicorn/consistent-function-scoping -- runs in the page, so it carries its own helpers
    const placed = (element: Element) =>
      [...element.children].filter((child) => {
        const look = getComputedStyle(child);
        return look.position !== "absolute" && look.display !== "none";
      });
    const [inner] = placed(root);
    const zone = root.querySelector("[data-slot=file-input-dropzone]");
    const held = zone === null ? [] : placed(zone);
    const [first] = held;
    const last = held.at(-1);
    // Its padding is read in px ("24px").
    const look = zone === null ? null : getComputedStyle(zone);
    const errors = root.querySelector("[data-slot=file-upload-errors]");
    return {
      upload: span(root),
      outer: placed(root).map(span),
      parts: inner === undefined ? [] : placed(inner).map(span),
      zone: zone === null ? null : span(zone),
      zoneContent:
        look === null || first === undefined || last === undefined
          ? 0
          : Number(look.paddingTop.slice(0, -2)) +
            Number(look.paddingBottom.slice(0, -2)) +
            span(last).bottom -
            span(first).top,
      rows: [...root.querySelectorAll("[data-slot=file-input-item]")].map(
        (row) => span(row).height
      ),
      errors: errors === null ? null : span(errors),
    };
  });

/**
 * The heights its file rows and refusals have on their own: the same upload with no size from the
 * page. Taken last, as it takes the page's size away.
 */
const ownStandOf = async (upload: Locator) => {
  await upload.evaluate((root: HTMLElement) => {
    root.style.setProperty("height", "auto");
    root.style.setProperty("min-height", "0px");
    root.style.setProperty("flex", "none");
  });
  return await standOf(upload);
};

/** Each box stands `gap` below the one before it, the first at `top`: no room between them. */
const expectPacked = (boxes: Span[], top: number, gap: number) => {
  let at = top;
  for (const box of boxes) {
    expect(Math.abs(box.top - at)).toBeLessThanOrEqual(0.5);
    at = box.bottom + gap;
  }
};

const sizings = [
  // The height the page gives, from the height its parts need.
  { way: "No size", given: (content: number) => content },
  { way: "A minHeight", given: (content: number) => Math.max(192, content) },
  { way: "A set height", given: () => 260 },
  {
    way: "A share of a flex column",
    given: (content: number) => Math.max(300, content),
  },
  {
    way: "A share of its container",
    given: (content: number) => Math.max(300, content),
  },
  { way: "A share of a flex column it may shrink in", given: () => 300 },
];

/** What the upload is given in a step, and the file rows and refusal it then has. */
interface Step {
  files: string[];
  rows: number;
  refused: boolean;
}

/** What the upload is given in turn: nothing, a file, a refusal, three more files and a refusal. */
const steps: Step[] = [
  { files: [], rows: 0, refused: false },
  { files: ["a.pdf"], rows: 1, refused: false },
  { files: ["b.png"], rows: 1, refused: true },
  { files: ["c.pdf", "d.pdf", "e.pdf"], rows: 4, refused: false },
  { files: ["f.png"], rows: 4, refused: true },
];

type Stand = Awaited<ReturnType<typeof standOf>>;

/** Gives the upload in `region` a step's files through its Choose files, as a person does. */
const takeStep = async (page: Page, region: Locator, step: Step) => {
  const upload = region.locator("[data-slot=file-upload]");
  if (step.files.length > 0) {
    const chooser = await pickerFrom(page, async () => {
      await region.getByRole("button", { name: "Choose files" }).click();
    });
    await chooser.setFiles(
      step.files.map((name) =>
        file(
          name,
          name.endsWith(".png") ? "image/png" : "application/pdf",
          1200
        )
      )
    );
  }
  await expect(region.locator("[data-slot=file-input-item]")).toHaveCount(
    step.rows
  );
  await expect(upload.locator("[data-slot=file-upload-errors]")).toHaveCount(
    step.refused ? 1 : 0
  );
  return await standOf(upload);
};

/**
 * Takes the upload in `region` through the steps and hands how it stands after each to `check`.
 * Then its file rows and refusals are checked against the heights they have on their own.
 */
const throughTheSteps = async (
  page: Page,
  region: Locator,
  check: (stand: Stand) => void
) => {
  let stand: Stand | undefined;
  for (const step of steps) {
    // oxlint-disable-next-line no-await-in-loop -- each step adds to what the one before left
    stand = await takeStep(page, region, step);
    check(stand);
  }
  const own = await ownStandOf(region.locator("[data-slot=file-upload]"));
  expect(stand?.rows).toStrictEqual(own.rows);
  expect(stand?.errors?.height).toBe(own.errors?.height);
};

/** The height the upload's parts need, with `grown` taken off what the dropzone has over its own. */
const contentOf = (stand: Stand, grown: number) =>
  stand.outer.reduce((sum, box) => sum + box.height, 0) +
  12 * (stand.outer.length - 1) -
  grown;

for (const { way, given } of sizings) {
  // The way as a title says it: "a minHeight", "no size".
  const asked = `${way.charAt(0).toLowerCase()}${way.slice(1)}`;
  test(`given ${asked}, the dropzone takes the room its files and refusals leave, never less than its content`, async ({
    page,
  }) => {
    await openExample(page, "file-upload", "sizes-script");
    const region = page.getByRole("region", { name: `${way}, dropzone` });
    await throughTheSteps(page, region, (stand) => {
      if (stand.zone === null) {
        throw new Error("The upload has no dropzone.");
      }
      // Dropzone and list 8 px apart in UI SDK's root, the refusals 12 below it: from the top, no
      // room between them.
      expectPacked(stand.parts, stand.upload.top, 8);
      expectPacked(stand.outer, stand.upload.top, 12);
      expect(stand.zone.height).toBeGreaterThanOrEqual(stand.zoneContent - 0.5);
      // The upload is what the page gives for what its parts need. Where that is more, the
      // dropzone has the rest: its content, its gaps and the other parts add up to the upload.
      const content = contentOf(stand, stand.zone.height - stand.zoneContent);
      expect(
        Math.abs(stand.upload.height - given(content))
      ).toBeLessThanOrEqual(0.5);
      expect(
        Math.abs(
          stand.zone.height -
            stand.zoneContent -
            Math.max(0, stand.upload.height - content)
        )
      ).toBeLessThanOrEqual(0.5);
    });
  });

  test(`given ${asked}, the button stands at the top with its files 8 px under it and its refusals 12 under those`, async ({
    page,
  }) => {
    await openExample(page, "file-upload", "sizes-script");
    const region = page.getByRole("region", { name: `${way}, button` });
    await throughTheSteps(page, region, (stand) => {
      expect(stand.zone).toBeNull();
      expect(stand.parts[0]?.height).toBe(32);
      expectPacked(stand.parts, stand.upload.top, 8);
      expectPacked(stand.outer, stand.upload.top, 12);
      // Nothing grows: the upload is what the page gives for its parts, and any room over is
      // under them.
      expect(
        Math.abs(stand.upload.height - given(contentOf(stand, 0)))
      ).toBeLessThanOrEqual(0.5);
    });
  });
}

test("a button with its list elsewhere has its refusals 12 px under it", async ({
  page,
}) => {
  await openExample(page, "file-upload", "sizes-script");
  const region = page.getByRole("region", {
    name: "A button with its list elsewhere",
  });
  await throughTheSteps(page, region, (stand) => {
    expect(stand.parts).toHaveLength(1);
    expect(stand.parts[0]?.height).toBe(32);
    expectPacked(stand.outer, stand.upload.top, 12);
    expect(
      Math.abs(stand.upload.height - contentOf(stand, 0))
    ).toBeLessThanOrEqual(0.5);
  });
});
