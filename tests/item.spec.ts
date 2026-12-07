import { expect, test } from "@playwright/test";
import type { Page, Locator } from "@playwright/test";

import { hasFocusRing, openExample } from "./example.ts";

/**
 * The system's corner as this engine draws it: 20px in the squircle, or its plain-radius stand-in
 * where the engine draws no squircle (Firefox), read from the token on a probe.
 */
const systemCorner = async (page: Page): Promise<string> =>
  await page.evaluate(() => {
    const probe = document.createElement("div");
    probe.style.borderTopLeftRadius = "var(--damsko-radius-xl)";
    document.body.append(probe);
    const { borderTopLeftRadius } = getComputedStyle(probe);
    probe.remove();
    return borderTopLeftRadius;
  });

/** Whether a row's press has the keyboard's focus and its ring shows round the row it covers. */
const ringsItsRow = async (press: Locator): Promise<boolean> =>
  await press.evaluate((node) => {
    let box = node.parentElement;
    while (box !== null && box.tagName !== "LI") {
      const style = getComputedStyle(box);
      if (style.outlineStyle !== "none" && style.outlineWidth !== "0px") {
        return node.matches(":focus-visible");
      }
      box = box.parentElement;
    }
    return false;
  });

for (const theme of ["light", "dark"] as const) {
  test(`a group is a list, each row a list item, the hairlines not counted, ${theme}`, async ({
    page,
  }) => {
    await openExample(page, "item", "links", { theme });
    const list = page.getByRole("list", { name: "Settings" });
    await expect(list.getByRole("listitem")).toHaveCount(3);
    // `separated`: the hairline between every two rows.
    await expect(list.locator("[data-slot=item-separator]")).toHaveCount(2);
    await expect(list.getByRole("link")).toHaveText([
      /^Profile/u,
      /^Notifications/u,
      /^Billing/u,
    ]);
  });
}

test("a separated list keeps 4px at its top and foot with one row", async ({
  page,
}) => {
  await openExample(page, "item", "links");
  const list = page.getByRole("list", { name: "Settings" });
  const room = async () =>
    await list.evaluate((node) => {
      const { paddingTop, paddingBottom } = getComputedStyle(node);
      return [paddingTop, paddingBottom];
    });
  expect(await room()).toEqual(["4px", "4px"]);
  // The same list down to its first row: no hairline left in it, and the same room.
  await list.evaluate((node) => {
    for (const child of [...node.children].slice(1)) {
      child.remove();
    }
  });
  await expect(list.locator("[data-slot=item-separator]")).toHaveCount(0);
  await expect(list.getByRole("listitem")).toHaveCount(1);
  expect(await room()).toEqual(["4px", "4px"]);
});

test("a row with href is one link", async ({ page }) => {
  await openExample(page, "item", "links");
  await page.keyboard.press("Tab");
  const profile = page.getByRole("link", { name: /^Profile/u });
  await expect(profile).toBeFocused();
  await expect(profile).toHaveAttribute("href", "#profile");
});

test("a link row is named by its title, described by its line, and its ring goes round the row", async ({
  page,
}) => {
  await openExample(page, "item", "links");
  await page.keyboard.press("Tab");
  const profile = page.getByRole("link", { name: "Profile", exact: true });
  await expect(profile).toBeFocused();
  await expect(profile).toHaveAccessibleDescription(
    "Name, photo and time zone"
  );
  expect(await ringsItsRow(profile)).toBe(true);
});

test("a row that is one button is named by its title and described by its description", async ({
  page,
}) => {
  await openExample(page, "item", "choice");
  const anthropic = page.getByRole("button", {
    name: "Anthropic",
    exact: true,
  });
  await expect(anthropic).toHaveAccessibleDescription("European Union");
  await anthropic.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByText("Chosen: Anthropic")).toBeVisible();
  await page.getByRole("button", { name: "OpenAI", exact: true }).click();
  await expect(page.getByText("Chosen: OpenAI")).toBeVisible();
});

test("a pressable row's long title and description give way, cut with an ellipsis at the row's edge, as the original's", async ({
  page,
}) => {
  await page.setViewportSize({ width: 720, height: 600 });
  await openExample(page, "item", "choice");
  const row = page.getByRole("button", { name: "OpenAI-compatible endpoint" });
  await expect(row).toHaveAccessibleDescription("Wherever your endpoint runs");
  const cut = await row.evaluate((press) => {
    const item = press.closest<HTMLElement>("[data-slot=item]");
    const content = item?.querySelector("[data-slot=item-content]");
    const end = content?.getBoundingClientRect().right ?? 0;
    return ["OpenAI-compatible endpoint", "Wherever your endpoint runs"].map(
      (words) => {
        const span = [...(item?.querySelectorAll("span") ?? [])].find(
          (each) => each.childElementCount === 0 && each.textContent === words
        );
        return {
          cut: (span?.scrollWidth ?? 0) > (span?.clientWidth ?? 0),
          inside:
            (span?.getBoundingClientRect().right ?? Infinity) <= end + 0.5,
        };
      }
    );
  });
  expect(cut).toStrictEqual([
    { cut: true, inside: true },
    { cut: true, inside: true },
  ]);
});

// One rule for a row out of use, whatever its press: a button, a link, a router's link.
for (const [at, [role, name, reason]] of (
  [
    ["button", "Add a field", "A form holds 20 fields at most"],
    ["link", "Billing", "Only an owner can open billing"],
    ["link", "Members", "Members are managed by your company"],
  ] as const
).entries()) {
  test(`a ${role} row out of use (${name}) is read and reached by Tab, and nothing presses it`, async ({
    page,
    context,
    browserName,
  }) => {
    await openExample(page, "item", "disabled");
    const row = page.getByRole(role, { name });
    await expect(row).toHaveAttribute("aria-disabled", "true");
    await expect(row).toHaveAccessibleDescription(reason);
    // A link, a router's too, has no address to open in a new tab.
    await expect(row).not.toHaveAttribute("href");
    // Reached by Tab, in its place (WebKit on a Mac moves Tab only between fields unless Option is
    // held).
    for (let stop = 0; stop <= at; stop += 1) {
      // oxlint-disable-next-line no-await-in-loop -- one Tab after another
      await page.keyboard.press(browserName === "webkit" ? "Alt+Tab" : "Tab");
    }
    await expect(row).toBeFocused();
    // No light under the pointer.
    const ground = async () =>
      await row.evaluate((element) => {
        const box = element.closest("[data-slot=item]");
        return box === null ? "" : getComputedStyle(box).backgroundColor;
      });
    const still = await ground();
    const box = await row.boundingBox();
    const x = (box?.x ?? 0) + (box?.width ?? 0) / 2;
    const y = (box?.y ?? 0) + (box?.height ?? 0) / 2;
    await page.mouse.move(x, y);
    expect(await ground()).toBe(still);
    // A click, a middle click, Enter and Space: nothing opens, here or in a new tab.
    const tabs = context.pages().length;
    const address = page.url();
    await page.mouse.click(x, y);
    await page.mouse.click(x, y, { button: "middle" });
    await row.focus();
    await page.keyboard.press("Enter");
    await page.keyboard.press("Space");
    await page.waitForTimeout(300);
    await expect(page.getByText("Nothing opened")).toBeVisible();
    expect(page.url()).toBe(address);
    expect(context.pages()).toHaveLength(tabs);
  });
}

test("a router's link row out of use keeps the attributes given it, never its address", async ({
  page,
}) => {
  await openExample(page, "item", "disabled");
  const row = page.getByRole("link", { name: "Members" });
  await expect(row).toHaveAttribute("id", "members");
  await expect(row).toHaveAttribute("data-analytics", "members");
  await expect(row).not.toHaveAttribute("href");
  await expect(row).not.toHaveAttribute("to");
});

test("links with showChevron off draw no chevron; a link row draws one", async ({
  page,
}) => {
  await openExample(page, "item", "sections");
  const sections = page.getByRole("navigation", { name: "Settings" });
  await expect(sections.getByRole("link")).toHaveCount(3);
  await expect(sections.locator("svg")).toHaveCount(0);
  await expect(sections.getByRole("link", { name: "Profile" })).toHaveAttribute(
    "aria-current",
    "page"
  );
  await openExample(page, "item", "links");
  await expect(
    page.getByRole("list", { name: "Settings" }).locator("svg")
  ).toHaveCount(3);
});

test("a router's link drawn as the row says which one is open", async ({
  page,
}) => {
  await openExample(page, "item", "router");
  const supplier = page.getByRole("link", { name: /^Supplier list/u });
  await expect(supplier).toHaveAttribute("aria-current", "page");
  await page.getByRole("link", { name: /^Office move plan/u }).click();
  await expect(
    page.getByRole("link", { name: /^Office move plan/u })
  ).toHaveAttribute("aria-current", "page");
  await expect(supplier).not.toHaveAttribute("aria-current", "page");
});

test("a row's actions are its own buttons, after its words", async ({
  page,
}) => {
  await openExample(page, "item", "actions");
  await page.getByRole("button", { name: "Turn on" }).click();
  await expect(
    page.getByText("On. A code from your phone each time you sign in.")
  ).toBeVisible();
  await expect(page.getByRole("button", { name: "Turn off" })).toBeVisible();
});

test("while it loads, each row says it is busy and keeps its boxes", async ({
  page,
}) => {
  await openExample(page, "item", "loading");
  const rows = page
    .getByRole("list", { name: "Projects" })
    .getByRole("listitem");
  await expect(rows).toHaveCount(3);
  const heights = await rows.evaluateAll((elements) =>
    elements.map((element) =>
      Math.round(element.getBoundingClientRect().height)
    )
  );
  // As tall as a row with its data (a hairline's room aside, which the old list kept in its rows).
  expect(Math.max(...heights) - Math.min(...heights)).toBeLessThanOrEqual(5);
  expect(Math.min(...heights)).toBeGreaterThan(40);
});

test("tiles are a list of links, read row by row", async ({ page }) => {
  await openExample(page, "item", "grid");
  const apps = page.getByRole("list", { name: "Apps" });
  await expect(apps.getByRole("link")).toHaveText([
    /^Slack/u,
    /^Notion/u,
    /^Google Workspace/u,
    /^Stripe/u,
    /^Trello/u,
  ]);
});

test("a link or a button row keeps its actions reachable: each a stop of its own", async ({
  page,
}) => {
  await openExample(page, "item", "link-actions");
  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: "Q3 report" })).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(
    page.getByRole("button", { name: "Copy the link to Q3 report" })
  ).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(
    page.getByRole("button", { name: "Supplier list", exact: true })
  ).toBeFocused();
  await page.keyboard.press("Tab");
  const share = page.getByRole("button", { name: "Share" });
  await expect(share).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByText("Shared Supplier list")).toBeVisible();
  // The row's own press covers the row: a press on its description opens it.
  // Playwright sees the press over the words; a pointer lands on it there.
  await page.getByText("Edited on 4 November").click({ force: true });
  await expect(page.getByText("Opened Supplier list")).toBeVisible();
});

test("a router's link or a link whose parts come in a fragment keeps its actions out of the link", async ({
  page,
}) => {
  await openExample(page, "item", "link-actions");
  const budget = page.getByRole("link", { name: "Budget", exact: true });
  await expect(budget).toHaveAccessibleDescription("Shared with you");
  await expect(budget.getByRole("button")).toHaveCount(0);
  await page.getByRole("button", { name: "Remove" }).click();
  await expect(page.getByText("Removed Budget")).toBeVisible();
  await budget.click();
  await expect(page.getByText("Opened budget")).toBeVisible();
  const archive = page.getByRole("link", { name: "Archive 2025" });
  await expect(archive.getByRole("button")).toHaveCount(0);
  await page.getByRole("button", { name: "Restore" }).click();
  await expect(page.getByText("Restored Archive 2025")).toBeVisible();
  await expect(page).not.toHaveURL(/#archive$/u);
});

test("actions shown on hover are always there for the keyboard, and the add row adds one", async ({
  page,
}) => {
  await openExample(page, "item", "tools");
  const remove = page.getByRole("button", { name: "Remove Search the web" });
  await page.keyboard.press("Tab");
  await expect(remove).toBeFocused();
  expect(await hasFocusRing(remove)).toBe(true);
  await expect(remove).toHaveCSS("opacity", "1");
  await page.keyboard.press("Enter");
  await expect(page.getByText("Search the web")).toHaveCount(0);
  const add = page.getByRole("button", { name: "Add send email" });
  await page.keyboard.press("Tab");
  await expect(add).toBeFocused();
  expect(await ringsItsRow(add)).toBe(true);
  await add.click();
  await expect(
    page.getByRole("button", { name: "Remove Send email" })
  ).toBeAttached();
  await expect(
    page.getByRole("img", { name: "Cannot be removed" })
  ).toBeVisible();
});

for (const theme of ["light", "dark"] as const) {
  test(`in a side panel's card an xs row is 44px of the panel's words, its icon in the accent and its detail at the row's end, ${theme}`, async ({
    page,
  }) => {
    await openExample(page, "item", "tools", { theme });
    const list = page.getByRole("list", { name: "Tools" });
    const rows = list.getByRole("listitem");
    const first = await rows.nth(0).boundingBox();
    const second = await rows.nth(1).boundingBox();
    // Flush rows: the hairline between two is the top pixel of the second.
    expect(first?.height).toBe(44);
    expect((second?.y ?? 0) - (first?.y ?? 0)).toBe(44);
    const name = rows.nth(0).getByText("Customer records");
    await expect(name).toHaveCSS("font-size", "13px");
    await expect(name).toHaveCSS("line-height", "18px");
    const detail = rows.nth(0).getByText("Read only");
    const detailBox = await detail.boundingBox();
    const bin = await rows
      .nth(1)
      .getByRole("button", { name: "Remove Search the web" })
      .boundingBox();
    // The detail ends where a row's action begins, less their gap, on every row.
    expect(Math.round((detailBox?.x ?? 0) + (detailBox?.width ?? 0))).toBe(
      Math.round((bin?.x ?? 0) - 8)
    );
    const accent = await rows.nth(0).evaluate((row) => {
      const probe = document.createElement("span");
      probe.style.color = "var(--damsko-mint-deep)";
      row.append(probe);
      const want = getComputedStyle(probe).color;
      probe.remove();
      const icon = row.querySelector("svg");
      return icon !== null && getComputedStyle(icon).color === want;
    });
    expect(accent).toBe(true);
  });
}

test("an icon in its square stands in the middle of its row, on the title and its line", async ({
  page,
}) => {
  await openExample(page, "item", "icon");
  const title = page.getByText("Shared inbox");
  const middles = await title.evaluate((node) => {
    const row = node.closest("[data-slot=item]");
    const tile = row
      ?.querySelector("[data-slot=item-media]")
      ?.getBoundingClientRect();
    const words = row
      ?.querySelector("[data-slot=item-content]")
      ?.getBoundingClientRect();
    return {
      tile: (tile?.top ?? 0) + (tile?.height ?? 0) / 2,
      words: (words?.top ?? 0) + (words?.height ?? 0) / 2,
    };
  });
  expect(Math.abs(middles.tile - middles.words)).toBeLessThanOrEqual(0.5);
});

test("in a side panel's card an xs row's detail stays whole on one line, and its name gives way", async ({
  page,
}) => {
  await page.setViewportSize({ width: 240, height: 600 });
  await openExample(page, "item", "tools");
  const row = page
    .getByRole("list", { name: "Tools" })
    .getByRole("listitem")
    .nth(0);
  const detail = row.getByText("Read only", { exact: true });
  await expect(detail).toBeVisible();
  const whole = await detail.evaluate((element) => {
    const range = document.createRange();
    range.selectNodeContents(element);
    const lines = new Set(
      [...range.getClientRects()].map((rect) => Math.round(rect.top))
    );
    return lines.size === 1 && element.scrollWidth <= element.clientWidth;
  });
  expect(whole).toBe(true);
  const name = row.getByText("Customer records", { exact: true });
  await expect(name).toBeVisible();
  const givesWay = await name.evaluate(
    (element) => element.scrollWidth > element.clientWidth
  );
  expect(givesWay).toBe(true);
});

test.describe("in a list that stacks", () => {
  for (const [width, stacked] of [
    [390, true],
    [1280, false],
  ] as const) {
    test(`at ${width}px an xs row's detail ${stacked ? "stands under its name, which wraps whole" : "stays on the name's line"}`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 800 });
      await openExample(page, "item", "stack");
      const row = page
        .getByRole("list", { name: "Files" })
        .getByRole("listitem")
        .nth(0);
      const name = row.getByText(
        "Notes from the planning day with the whole team",
        {
          exact: true,
        }
      );
      const detail = row.getByText("Upload · Only you · 24 Nov 2026", {
        exact: true,
      });
      const [nameBox, detailBox] = await Promise.all([
        name.boundingBox(),
        detail.boundingBox(),
      ]);
      const cut = await name.evaluate(
        (element) => element.scrollWidth > element.clientWidth
      );
      if (stacked) {
        expect(detailBox?.y ?? 0).toBeGreaterThanOrEqual(
          (nameBox?.y ?? 0) + (nameBox?.height ?? 0) - 1
        );
        expect(cut).toBe(false);
      } else {
        expect(Math.round(detailBox?.y ?? 0)).toBe(Math.round(nameBox?.y ?? 1));
      }
    });
  }
});

for (const [name, detail] of [
  ["Amara Okafor", "Admin"],
  ["Jonas Weber", "Editor"],
] as const) {
  test(`in a narrow list that stacks, ${name}'s row, of another size than xs, has its detail under the name`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 800 });
    await openExample(page, "item", "stack-sizes");
    const row = page
      .getByRole("list", { name: "People" })
      .getByRole("listitem")
      .filter({ hasText: name });
    const words = row.getByText(name, { exact: false }).first();
    const [title, under] = await Promise.all([
      words.evaluate((element) => {
        const range = document.createRange();
        const text = [...element.childNodes].find(
          (node) =>
            node.nodeType === Node.TEXT_NODE &&
            (node.textContent ?? "").trim() !== ""
        );
        if (text === undefined) {
          return null;
        }
        range.selectNodeContents(text);
        const box = range.getBoundingClientRect();
        return { left: box.left, bottom: box.bottom };
      }),
      row.getByText(detail, { exact: true }).boundingBox(),
    ]);
    expect(title).not.toBeNull();
    expect(under?.y ?? 0).toBeGreaterThanOrEqual((title?.bottom ?? 0) - 1);
    expect(Math.round(under?.x ?? 0)).toBe(Math.round(title?.left ?? 1));
  });
}

test("while it loads, a bare icon waits as a block the icon's size, with its corner at half of it", async ({
  page,
}) => {
  await openExample(page, "item", "loading");
  const media = page
    .getByRole("list", { name: "Files" })
    .locator("[data-slot=item-media] [data-slot=skeleton]");
  const box = await media.evaluate((node) => {
    const own = node.getBoundingClientRect();
    const holder = node.parentElement?.getBoundingClientRect();
    return {
      width: Math.round(own.width),
      height: Math.round(own.height),
      inside: holder !== undefined && own.bottom <= holder.bottom + 0.5,
    };
  });
  expect(box).toStrictEqual({ width: 16, height: 16, inside: true });
});

test("an outline or muted row takes the system's corner, the card's 20px", async ({
  page,
}) => {
  await openExample(page, "item", "basic");
  const corner = await systemCorner(page);
  for (const words of ["Quarterly summary", "Supplier list for the spring"]) {
    const row = page.locator("[data-slot=item]", { hasText: words });
    // oxlint-disable-next-line no-await-in-loop -- one row after the other
    await expect(row).toHaveCSS("border-top-left-radius", corner);
  }
});

test("in a side panel's card the hairline is the top of the row under it: a stacked row grows by it, a short row stays 44px", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await openExample(page, "item", "stack");
  const items = page
    .getByRole("list", { name: "Files" })
    .locator("[data-slot=item]");
  const tops = await items.evaluateAll((all) =>
    all.map((item) => getComputedStyle(item).borderTopWidth)
  );
  expect(tops[0]).toBe("0px");
  expect(tops.slice(1).every((top) => top === "1px")).toBe(true);
  // A name and its detail on two lines, 52px, and the hairline above: 53px, as the original's row.
  const second = await items
    .nth(1)
    .evaluate((item) => item.getBoundingClientRect().height);
  expect(second).toBeCloseTo(53, 0);
  await openExample(page, "side-panel", "basic");
  const short = await page
    .getByText("Quarterly plan", { exact: true })
    .evaluate(
      (name) =>
        name.closest("[data-slot=item]")?.getBoundingClientRect().height ?? 0
    );
  expect(short).toBeCloseTo(44, 0);
});

test("a form stands in a row's actions: its choice and its button are their own stops, and Release sends it", async ({
  page,
}) => {
  await openExample(page, "item", "form");
  const list = page.getByRole("list", { name: "Release channels" });
  const beta = list.getByRole("form", { name: "Release to Beta" });
  await beta.getByRole("combobox", { name: "Version" }).selectOption("4.3");
  await beta.getByRole("button", { name: "Release" }).click();
  const row = list
    .getByRole("listitem")
    .filter({ has: page.getByRole("form", { name: "Release to Beta" }) });
  await expect(row).toContainText("Version 4.3");
  // The other channel's form is its own: Stable keeps its release.
  await expect(
    list
      .getByRole("listitem")
      .filter({ has: page.getByRole("form", { name: "Release to Stable" }) })
  ).toContainText("Version 4.1");
});

/** How many tiles stand in each row of a grid, read from where each tile's top is. */
const tilesPerRow = async (grid: Locator): Promise<number[]> =>
  await grid.evaluate((list) => {
    const rows = new Map<number, number>();
    for (const tile of list.querySelectorAll(":scope > li")) {
      const top = Math.round(tile.getBoundingClientRect().top);
      rows.set(top, (rows.get(top) ?? 0) + 1);
    }
    return [...rows.values()];
  });

/** A token's colour as this engine writes it, read from a probe. */
const colourOf = async (page: Page, token: string): Promise<string> =>
  await page.evaluate((name) => {
    const probe = document.createElement("div");
    probe.style.color = `var(--damsko-${name})`;
    document.body.append(probe);
    const { color } = getComputedStyle(probe);
    probe.remove();
    return color;
  }, token);

test("a grid with columns stands at most so many tiles a row, by its own width, never narrower than a tile", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await openExample(page, "item", "columns");
  const grid = page.getByRole("list", { name: "Where your files are" });
  // Seven places, three a row where three fit: three, three and one.
  expect(await tilesPerRow(grid)).toStrictEqual([3, 3, 1]);
  // In a narrow panel on the same wide window: one a row, none narrower than a tile.
  await grid.evaluate((list) => {
    list.style.width = "360px";
  });
  expect(await tilesPerRow(grid)).toStrictEqual([1, 1, 1, 1, 1, 1, 1]);
  const widths = await grid.evaluate((list) =>
    [...list.querySelectorAll(":scope > li")].map((tile) =>
      Math.round(tile.getBoundingClientRect().width)
    )
  );
  expect(Math.min(...widths)).toBeGreaterThanOrEqual(240);
});

test("small tiles stand three a row in a 640px grid of three columns, two in a narrower grid, one at a phone's width", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await openExample(page, "item", "tile-size");
  const grid = page.getByRole("list", { name: "Sources" });
  // The example's column is 40rem: at the default tile's 15rem, three would need 744px.
  expect(
    await grid.evaluate((list) => list.getBoundingClientRect().width)
  ).toBe(640);
  expect(await tilesPerRow(grid)).toStrictEqual([3, 3, 3]);
  // By the grid's own width, not the window's: at 500px two a row, at a phone's 358px one.
  await grid.evaluate((list) => {
    list.style.width = "500px";
  });
  expect(await tilesPerRow(grid)).toStrictEqual([2, 2, 2, 2, 1]);
  await grid.evaluate((list) => {
    list.style.width = "358px";
  });
  expect(await tilesPerRow(grid)).toStrictEqual([1, 1, 1, 1, 1, 1, 1, 1, 1]);
});

test("a complete row has the success edge and a glow inside it, a check, and says it after its title; the others none", async ({
  page,
}) => {
  await openExample(page, "item", "status");
  const list = page.getByRole("list", { name: "Getting started" });
  const rows = list.getByRole("listitem");
  await expect(rows.nth(0)).toContainText("Add your company's name, done");
  await expect(rows.nth(0).locator("[data-slot=item]")).toHaveAttribute(
    "data-status",
    "complete"
  );
  await expect(rows.nth(2)).not.toContainText(", done");
  const success = await colourOf(page, "success");
  const glow = await colourOf(page, "success-glow");
  const looks = await rows.evaluateAll((items) =>
    items.map((item) => {
      const row = item.querySelector<HTMLElement>("[data-slot=item]");
      const shadow = row === null ? "" : getComputedStyle(row).boxShadow;
      return {
        shadow,
        mark: item.querySelector("[data-slot=item-status-mark]") !== null,
      };
    })
  );
  expect(
    looks.map(({ shadow, mark }) => ({
      edge: shadow.includes(success),
      glow: shadow.includes(glow),
      // Every layer of a complete row's drawn inside it: nothing reaches onto a neighbour.
      inside: shadow.includes(success)
        ? shadow
            .split(/,(?![^(]*\))/u)
            .every((layer) => layer.includes("inset"))
        : null,
      mark,
    }))
  ).toStrictEqual([
    { edge: true, glow: true, inside: true, mark: true },
    { edge: true, glow: true, inside: true, mark: true },
    { edge: false, glow: false, inside: null, mark: false },
  ]);
});

test("a row that turns on and off is a toggle button: pressed while complete, its check with it, and named by its title alone", async ({
  page,
}) => {
  await openExample(page, "item", "pressed");
  const slack = page.getByRole("button", { name: "Slack", exact: true });
  const notion = page.getByRole("button", { name: "Notion", exact: true });
  const marks = page.locator("[data-slot=item-status-mark]");
  await expect(slack).toHaveAttribute("aria-pressed", "true");
  await expect(notion).toHaveAttribute("aria-pressed", "false");
  await expect(marks).toHaveCount(1);
  await notion.click();
  await expect(notion).toHaveAttribute("aria-pressed", "true");
  await expect(marks).toHaveCount(2);
  await slack.click();
  await expect(slack).toHaveAttribute("aria-pressed", "false");
  await expect(marks).toHaveCount(1);
});

test("a toggle row that is on is named by its title and its own status word, pressed and described by its line; with no word of its own, by its title alone", async ({
  page,
}) => {
  await openExample(page, "item", "status-text");
  const list = page.getByRole("list", { name: "Sources to ask for" });
  // The hidden words stand apart as a box of their own, so every engine's tree has a space before
  // the comma ("Dropbox , requested"), which no screen reader says.
  const dropbox = list.getByRole("button", {
    name: /^Dropbox ?, requested$/u,
    pressed: true,
  });
  await expect(dropbox).toBeVisible();
  await expect(dropbox).toHaveAccessibleDescription("Files and folders");
  // Off, it is not complete: named by its title alone, not pressed.
  const drive = list.getByRole("button", {
    name: "Google Drive",
    exact: true,
    pressed: false,
  });
  await expect(drive).toBeVisible();
  await drive.click();
  await expect(
    list.getByRole("button", {
      name: /^Google Drive ?, requested$/u,
      pressed: true,
    })
  ).toBeVisible();
  await dropbox.click();
  await expect(
    list.getByRole("button", { name: "Dropbox", exact: true, pressed: false })
  ).toBeVisible();

  // Without a word of its own, the pressed state says it: a toggle that is on is its title alone.
  await openExample(page, "item", "pressed");
  await expect(
    page.getByRole("button", { name: "Slack", exact: true, pressed: true })
  ).toBeVisible();
  // And a plain complete row says the provider's word after its title.
  await openExample(page, "item", "status");
  await expect(page.getByRole("list", { name: "Getting started" }))
    .toMatchAriaSnapshot(`
    - list:
      - listitem: /^Add your company's name ?, done/
      - listitem: /^Connect a bank account ?, done/
      - listitem: /^Invite your team(?! ?, done)/
  `);
});

test("a complete row's press shows the keyboard's ring, and in forced colours the ring stands apart from its edge", async ({
  page,
}) => {
  await openExample(page, "item", "pressed");
  const slack = page.getByRole("button", { name: "Slack", exact: true });
  const row = slack.locator("xpath=ancestor::*[@data-slot='item'][1]");
  /** The row's outline and its forced-colours edge, at rest and with the keyboard's focus. */
  const looks = async (forcedColors: "none" | "active") => {
    await page.emulateMedia({ forcedColors });
    const ring = async () =>
      await row.evaluate((element) => {
        const style = getComputedStyle(element);
        const edge = getComputedStyle(element, "::after");
        // The ring's colour against the edge's: apart, or the same ink.
        const apart =
          style.outlineStyle !== "none" && edge.content !== "none"
            ? style.outlineColor !== edge.borderTopColor
            : null;
        return {
          outline:
            style.outlineStyle === "none"
              ? "none"
              : `${style.outlineStyle} ${style.outlineWidth}`,
          edge:
            edge.content === "none"
              ? "none"
              : `${edge.borderTopStyle} ${edge.borderTopWidth}`,
          apart,
        };
      });
    await page.mouse.click(1, 1);
    const rest = await ring();
    await slack.focus();
    // A key, so the focus is the keyboard's.
    await page.keyboard.press("Shift");
    return { rest, focused: await ring() };
  };
  expect(await looks("none")).toStrictEqual({
    rest: { outline: "none", edge: "none", apart: null },
    focused: { outline: "solid 2px", edge: "none", apart: null },
  });
  // In forced colours the ring is the system's highlight, apart from the edge's text colour.
  expect(await looks("active")).toStrictEqual({
    rest: { outline: "none", edge: "solid 1px", apart: null },
    focused: { outline: "solid 2px", edge: "solid 1px", apart: true },
  });
});

test("a pressable row's fill under the pointer and the press is the kit's hover and press tint, the press shows under a mouse, and the open row keeps its fill", async ({
  page,
}) => {
  await openExample(page, "item", "grid", { theme: "dark" });
  const slack = page.getByRole("link", { name: /^Slack/u });
  const row = slack.locator("xpath=ancestor::*[@data-slot='item'][1]");
  const hover = await colourOf(page, "control-hover");
  const press = await colourOf(page, "control-active");
  await slack.hover();
  await expect(row).toHaveCSS("background-color", hover);
  await page.mouse.down();
  await expect(row).toHaveCSS("background-color", press);
  await page.mouse.up();
  // The open one of a list keeps its selected fill under a pointer.
  await openExample(page, "item", "router");
  const open = page.locator("[data-slot=item]:has([aria-current=page])");
  const rest = await open.evaluate(
    (element) => getComputedStyle(element).backgroundColor
  );
  await open.hover();
  await expect(open).toHaveCSS("background-color", rest);
});

for (const theme of ["light", "dark"] as const) {
  test(`a complete row keeps its success edge and glow under the pointer and the press, ${theme}`, async ({
    page,
  }) => {
    await openExample(page, "item", "pressed", { theme });
    const slack = page.getByRole("button", { name: "Slack", exact: true });
    const row = slack.locator("xpath=ancestor::*[@data-slot='item'][1]");
    const success = await colourOf(page, "success");
    const glow = await colourOf(page, "success-glow");
    const edge = async () =>
      await row.evaluate((element) => getComputedStyle(element).boxShadow);
    await slack.hover();
    expect(await edge()).toContain(success);
    expect(await edge()).toContain(glow);
    await page.mouse.down();
    expect(await edge()).toContain(success);
    expect(await edge()).toContain(glow);
    await page.mouse.up();
  });
}

test("a press on a row's check is the row's: it turns the row off", async ({
  page,
}) => {
  await openExample(page, "item", "pressed");
  const slack = page.getByRole("button", { name: "Slack", exact: true });
  await expect(slack).toHaveAttribute("aria-pressed", "true");
  // Where the check is drawn: the row's press covers it, so a press there lands on the row.
  const mark = await page.locator("[data-slot=item-status-mark]").boundingBox();
  await page.mouse.click(
    (mark?.x ?? 0) + (mark?.width ?? 0) / 2,
    (mark?.y ?? 0) + (mark?.height ?? 0) / 2
  );
  await expect(slack).toHaveAttribute("aria-pressed", "false");
});
