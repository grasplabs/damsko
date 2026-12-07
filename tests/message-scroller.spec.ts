import { expect, test } from "@playwright/test";
import type { Locator, Page } from "@playwright/test";

import { listenToLiveRegions, liveRegion, openExample } from "./example.ts";

// How far the log is scrolled from its top, how far it stands from its end, and how tall its
// rows are, in pixels.
const topOf = async (log: Locator): Promise<number> =>
  await log.evaluate((node) => node.scrollTop);
const gapOf = async (log: Locator): Promise<number> =>
  await log.evaluate(
    (node) => node.scrollHeight - node.clientHeight - node.scrollTop
  );
const heightOf = async (log: Locator): Promise<number> =>
  await log.evaluate((node) => node.scrollHeight);

const theLog = (page: Page) =>
  page.getByRole("log", { name: /^Conversation with the/u });

const wheelUp = async (page: Page, log: Locator, by: number) => {
  const box = await log.boundingBox();
  if (box === null) {
    throw new Error("the log is not on the page");
  }
  const from = await topOf(log);
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.wheel(0, -by);
  // A wheel's scroll lands a moment later, and in Firefox glides: it is read once it has stopped.
  let was = from;
  await expect
    .poll(async () => {
      const now = await topOf(log);
      const still = now < from && now === was;
      was = now;
      return still;
    })
    .toBe(true);
};

/**
 * Lets go of the end with a key up (any engine's), and waits until the key's scroll has landed. The
 * browser scrolls a moment after the key, gliding: a scroll a spec sets before the glide has stopped
 * is carried on by the rest of it, and so is the follower's hold while rows come in.
 */
const keyUp = async (page: Page, log: Locator) => {
  const from = await topOf(log);
  await log.focus();
  await page.keyboard.press("PageUp");
  await expect(
    page.getByRole("button", { name: /Jump to latest/u })
  ).toBeVisible();
  let was = from;
  await expect
    .poll(async () => {
      const now = await topOf(log);
      const still = now < from && now === was;
      was = now;
      return still;
    })
    .toBe(true);
};

test("it starts at the end and follows the answer as it grows", async ({
  page,
}) => {
  await openExample(page, "message-scroller", "live");
  const log = theLog(page);
  await expect(log).toBeVisible();
  // The answer streams in: the log grows, and stays at its end while it does.
  await expect
    .poll(async () => await topOf(log), { timeout: 10_000 })
    .toBeGreaterThan(0);
  const first = await heightOf(log);
  await expect
    .poll(async () => await heightOf(log), { timeout: 10_000 })
    .toBeGreaterThan(first + 40);
  expect(await gapOf(log)).toBeLessThanOrEqual(2);
  await expect(
    page.getByRole("button", { name: /Jump to latest/u })
  ).toHaveCount(0);
});

// The browser scrolls the log on its own when a row is shorter for a moment (drawn again, measured
// by content-visibility): it clamps the scroll to the shorter end. Safari did this as an answer
// finished, and the log let go of the end, thousands of pixels up. Only the person lets go.
for (const [how, apart] of [
  ["within one script", false],
  ["for a moment", true],
] as const) {
  test(`a row shorter ${how} does not let go of the end: the browser's own scroll is not the reader's`, async ({
    page,
  }) => {
    await openExample(page, "message-scroller", "script");
    const log = theLog(page);
    await page.evaluate(() => {
      window.messageScrollerScript?.answer(
        Array.from(
          { length: 30 },
          (_, n) => `Line ${n} of a long answer.`
        ).join("\n\n")
      );
    });
    await expect.poll(async () => await gapOf(log)).toBeLessThanOrEqual(2);
    const answer = log.locator("[data-slot='message-scroller-item']").last();
    // The answer out of the layout, the layout read while it is (as any script reads it), and the
    // answer back: the browser has clamped the scroll to the shorter end meanwhile.
    await answer.evaluate((row, back) => {
      row.style.display = "none";
      void row.parentElement?.scrollHeight;
      if (!back) {
        row.style.display = "";
      }
    }, apart);
    if (apart) {
      await answer.evaluate((row) => {
        row.style.display = "";
      });
    }
    await expect.poll(async () => await gapOf(log)).toBeLessThanOrEqual(2);
    await expect(
      page.getByRole("button", { name: /Jump to latest/u })
    ).toHaveCount(0);
  });
}

test("with motion it glides after the answer, close to its end, and stands at the end when the words stop", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await openExample(page, "message-scroller", "live");
  const log = theLog(page);
  await expect
    .poll(async () => await topOf(log), { timeout: 10_000 })
    .toBeGreaterThan(80);
  // Within a few lines of the end on every frame for a second and a half while the words come.
  // The furthest from the end on any frame, noted on the log by the page itself.
  await log.evaluate((node) => {
    const until = performance.now() + 1500;
    node.dataset.furthest = "0";
    const look = (now: number) => {
      const gap = node.scrollHeight - node.clientHeight - node.scrollTop;
      node.dataset.furthest = String(
        Math.max(Number(node.dataset.furthest), gap)
      );
      if (now < until) {
        requestAnimationFrame(look);
      }
    };
    requestAnimationFrame(look);
  });
  await page.waitForTimeout(1600);
  const furthest = Number(await log.getAttribute("data-furthest"));
  expect(furthest).toBeLessThan(80);
  await expect(
    page.getByRole("button", { name: /Jump to latest/u })
  ).toHaveCount(0);
  await expect
    .poll(async () => await gapOf(log), { timeout: 15_000 })
    .toBeLessThanOrEqual(2);
});

test("scrolled up, then back down to the end, it follows again: a wheel reaches the end", async ({
  page,
}) => {
  await openExample(page, "message-scroller", "live");
  const log = theLog(page);
  await expect
    .poll(async () => await topOf(log), { timeout: 10_000 })
    .toBeGreaterThan(80);
  await wheelUp(page, log, 60);
  const jump = page.getByRole("button", { name: /Jump to latest/u });
  await expect(jump).toBeVisible();
  await page.mouse.wheel(0, 400);
  await expect(jump).toBeHidden();
  const back = await heightOf(log);
  await expect
    .poll(async () => await heightOf(log), { timeout: 10_000 })
    .toBeGreaterThan(back);
  await expect.poll(async () => await gapOf(log)).toBeLessThanOrEqual(2);
});

test("once the log is still, a scroll from elsewhere (find in page, a link to a row) lets go", async ({
  page,
}) => {
  await openExample(page, "message-scroller", "long");
  const log = page.getByRole("log", { name: "A long conversation" });
  await expect(log.getByText("(500)")).toBeInViewport();
  // Nothing has changed size for a while: the scroll is someone's, not the browser's correction.
  await page.waitForTimeout(1200);
  await log.evaluate((node) => {
    node.scrollTop = node.scrollHeight / 2;
  });
  await expect(
    page.getByRole("button", { name: /Jump to latest/u })
  ).toBeVisible();
});

test("scrolled up it stays put while the answer grows; Jump to latest brings it back to the end", async ({
  page,
}) => {
  await openExample(page, "message-scroller", "live");
  const log = theLog(page);
  // Wait until there is room to scroll, then scroll up while the answer streams.
  await expect
    .poll(async () => await topOf(log), { timeout: 10_000 })
    .toBeGreaterThan(80);
  await wheelUp(page, log, 60);
  const jump = page.getByRole("button", { name: /Jump to latest/u });
  await expect(jump).toBeVisible();
  const left = await topOf(log);
  const leftHeight = await heightOf(log);
  // The answer goes on growing; the reader's place does not move.
  await expect
    .poll(async () => await heightOf(log), { timeout: 10_000 })
    .toBeGreaterThan(leftHeight + 20);
  expect(Math.abs((await topOf(log)) - left)).toBeLessThanOrEqual(1);

  await jump.click();
  await expect.poll(async () => await gapOf(log)).toBeLessThanOrEqual(2);
  await expect(jump).toBeHidden();
  // Focus goes to the log, not the page, as the button goes.
  await expect(log).toBeFocused();
  // And it follows again.
  const back = await heightOf(log);
  await expect
    .poll(async () => await heightOf(log), { timeout: 10_000 })
    .not.toBe(back);
  expect(await gapOf(log)).toBeLessThanOrEqual(2);
});

test("the keyboard reaches the log and scrolls it; a key up releases it", async ({
  page,
}) => {
  await openExample(page, "message-scroller", "live");
  const log = theLog(page);
  await expect
    .poll(async () => await topOf(log), { timeout: 10_000 })
    .toBeGreaterThan(80);
  await log.focus();
  await expect(log).toBeFocused();
  await page.keyboard.press("PageUp");
  await expect(
    page.getByRole("button", { name: /Jump to latest/u })
  ).toBeVisible();
  await expect.poll(async () => await gapOf(log)).toBeGreaterThan(20);
});

test("what the reader is reading stays in place while the answer under it streams", async ({
  page,
}) => {
  await openExample(page, "message-scroller", "live");
  const log = theLog(page);
  await expect
    .poll(async () => await topOf(log), { timeout: 10_000 })
    .toBeGreaterThan(120);
  await wheelUp(page, log, 100);
  const read = page.getByText("Why did the north improve?", { exact: true });
  await expect(read).toBeInViewport();
  const before = await read.boundingBox();
  const left = await heightOf(log);
  await expect
    .poll(async () => await heightOf(log), { timeout: 10_000 })
    .toBeGreaterThan(left + 20);
  const after = await read.boundingBox();
  expect(Math.abs((after?.y ?? 0) - (before?.y ?? 0))).toBeLessThanOrEqual(1);
});

test("the browser's own scrollbar never shows", async ({ page }) => {
  await openExample(page, "message-scroller", "live");
  expect(
    await theLog(page).evaluate((node) => getComputedStyle(node).scrollbarWidth)
  ).toBe("none");
});

test("an edge with rows past it fades: the top at the end, both in the middle, the foot at the top", async ({
  page,
}) => {
  await openExample(page, "message-scroller", "live");
  const log = theLog(page);
  // Which edges the log's mask clears: its first stop is the top, its last the foot.
  const faded = async () =>
    await log.evaluate((node) => {
      const mask = getComputedStyle(node).maskImage;
      if (!mask.includes("gradient")) {
        return "none";
      }
      const stops = mask
        .slice(mask.indexOf("(") + 1, -1)
        .split(/,(?![^(]*\))/u)
        .filter((stop) => !stop.trim().startsWith("to "));
      const clear = /transparent|rgba\(0, 0, 0, 0\)/u;
      const top = clear.test(stops.at(0) ?? "");
      const foot = clear.test(stops.at(-1) ?? "");
      if (top && foot) {
        return "both";
      }
      if (top) {
        return "top";
      }
      return foot ? "foot" : "none";
    });
  await expect
    .poll(async () => await topOf(log), { timeout: 10_000 })
    .toBeGreaterThan(80);
  await expect.poll(faded).toBe("top");
  await wheelUp(page, log, 40);
  await expect.poll(faded).toBe("both");
  await log.evaluate((node) => {
    node.scrollTop = 0;
  });
  await expect.poll(faded).toBe("foot");
});

test("the sent turn goes to the top, and the answer grows into the room under it", async ({
  page,
}) => {
  await openExample(page, "message-scroller", "answer");
  const log = theLog(page);
  const sent = page.getByText("Why did the north improve?", { exact: true });
  await expect(sent).toBeVisible({ timeout: 5000 });
  const sentTop = async () => {
    const view = await log.boundingBox();
    const turn = await sent.boundingBox();
    return (turn?.y ?? 0) - (view?.y ?? 0);
  };
  // Below the top's fade, near the top of the view.
  await expect.poll(sentTop, { timeout: 5000 }).toBeLessThan(110);
  const settled = await sentTop();
  expect(settled).toBeGreaterThan(0);
  // The answer begins under it, and the sent turn stays where it is.
  await expect(page.getByText(/^Mostly the guided/u)).toBeVisible({
    timeout: 5000,
  });
  expect(Math.abs((await sentTop()) - settled)).toBeLessThanOrEqual(2);
});

test("named by the chat's heading, and nothing in the console says it has no name", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") {
      errors.push(message.text());
    }
  });
  await openExample(page, "message-scroller", "named");
  const heading = await page.getByRole("heading").first().textContent();
  await expect(page.getByRole("log")).toHaveAccessibleName(heading ?? "");
  expect(errors.filter((text) => /name/u.test(text))).toEqual([]);
});

test("while an old chat loads the log is busy, and then stands at its latest turn", async ({
  page,
}) => {
  await openExample(page, "message-scroller", "loading");
  const log = theLog(page);
  await expect(log).toHaveAttribute("aria-busy", "true");
  await expect(log).not.toHaveAttribute("aria-busy", "true", {
    timeout: 5000,
  });
  await expect.poll(async () => await gapOf(log)).toBeLessThanOrEqual(2);
});

test("while an old chat loads, the person's turns wait as empty bubbles and the assistant's as lines", async ({
  page,
}) => {
  await openExample(page, "message-scroller", "loading");
  const log = theLog(page);
  await expect(log).toHaveAttribute("aria-busy", "true");
  const kinds = await log.evaluate((node) =>
    [...node.querySelectorAll<HTMLElement>("[data-slot=message-skeleton]")].map(
      (wait) => ({
        align: wait.dataset.align,
        pixels: wait.querySelectorAll("[data-slot=skeleton]").length,
      })
    )
  );
  expect(kinds.filter((kind) => kind.align === "end")).toEqual([
    { align: "end", pixels: 0 },
    { align: "end", pixels: 0 },
    { align: "end", pixels: 0 },
  ]);
  expect(
    kinds.filter((kind) => kind.align === "start").map((kind) => kind.pixels)
  ).toEqual([3, 2, 4]);
});

test("a long conversation opens at its latest turn and scrolls back to its first", async ({
  page,
}) => {
  await openExample(page, "message-scroller", "long");
  const log = page.getByRole("log", { name: "A long conversation" });
  await expect(log.getByText("(500)")).toBeInViewport();
  // Home, as a reader goes to the top: the rows measured on the way do not pull it back.
  await log.focus();
  await page.keyboard.press("Home");
  await expect(log.getByText("(1)", { exact: false }).first()).toBeInViewport();
});

test("sending and its answer say 1 new message: the person's own turn is not news", async ({
  page,
}) => {
  const said = await listenToLiveRegions(page);
  await openExample(page, "message-scroller", "script");
  await page.evaluate(() => {
    window.messageScrollerScript?.send();
  });
  await page.evaluate(() => {
    window.messageScrollerScript?.answer("The north changed its first week.");
  });
  await expect(liveRegion(page)).toHaveText("1 new message");
  await page.evaluate(() => {
    window.messageScrollerScript?.answer(
      "The north changed its first week, and its renewals rose."
    );
  });
  await expect(
    page.getByText("The north changed its first week, and its renewals rose.")
  ).toBeVisible();
  // Streaming words are never news: the next turn sent and answered is one more.
  await page.evaluate(() => {
    window.messageScrollerScript?.send();
  });
  await page.evaluate(() => {
    window.messageScrollerScript?.answer("And the south did not.");
  });
  await expect.poll(said).toStrictEqual(["1 new message", "1 new message"]);
});

test("older turns drawn above, as the reader reads back, are not news", async ({
  page,
}) => {
  const said = await listenToLiveRegions(page);
  await openExample(page, "message-scroller", "script");
  await page.evaluate(() => {
    window.messageScrollerScript?.send();
  });
  await page.evaluate(() => {
    window.messageScrollerScript?.answer("The north changed its first week.");
  });
  await expect(liveRegion(page)).toHaveText("1 new message");
  await page.evaluate(() => {
    window.messageScrollerScript?.older();
  });
  await expect(page.getByText(/^An older turn/u).first()).toBeAttached();
  await page.evaluate(() => {
    window.messageScrollerScript?.send();
  });
  await page.evaluate(() => {
    window.messageScrollerScript?.answer("And the south did not.");
  });
  await expect.poll(said).toStrictEqual(["1 new message", "1 new message"]);
});

test("the sent turn keeps its place at the top when the turns above it change height", async ({
  page,
}) => {
  await openExample(page, "message-scroller", "script");
  const log = theLog(page);
  await page.evaluate(() => {
    window.messageScrollerScript?.send();
  });
  const sent = page.getByText("And what changed in the north?");
  const sentTop = async () => {
    const view = await log.boundingBox();
    const turn = await sent.boundingBox();
    return (turn?.y ?? 0) - (view?.y ?? 0);
  };
  await expect.poll(sentTop).toBeLessThan(110);
  const settled = await sentTop();
  // A narrower window wraps the turns above onto more lines.
  await page.setViewportSize({ width: 390, height: 844 });
  await expect
    .poll(async () => Math.abs((await sentTop()) - settled))
    .toBeLessThanOrEqual(2);
});

test("a saved chat opens at its last question, with the answer under it", async ({
  page,
}) => {
  await openExample(page, "message-scroller", "opening");
  const log = theLog(page);
  const question = log.getByText("Why did the north improve?", {
    exact: true,
  });
  await expect(question).toBeInViewport();
  // Not the very bottom: the answer runs on below the view.
  await expect.poll(async () => await gapOf(log)).toBeGreaterThan(20);
  await expect(
    page.getByRole("button", { name: /Jump to latest/u })
  ).toBeVisible();
});

test("a control outside the log jumps to a turn, and says which turn is being read", async ({
  page,
}) => {
  await openExample(page, "message-scroller", "jump");
  const log = theLog(page);
  const first = page.getByRole("button", {
    name: "Where do new teams stop during setup?",
  });
  await first.click();
  await expect(
    log.getByText("Where do new teams stop during setup?")
  ).toBeInViewport();
  await expect(first).toHaveAttribute("aria-pressed", "true");
  // At the first turn there is nothing above: no way to the start; the way down shows.
  await expect(page.getByRole("button", { name: "Jump to start" })).toHaveCount(
    0
  );
  await page.getByRole("button", { name: /Jump to latest/u }).click();
  await expect.poll(async () => await gapOf(log)).toBeLessThanOrEqual(2);
  await page.getByRole("button", { name: "Jump to start" }).click();
  await expect.poll(async () => await topOf(log)).toBeLessThanOrEqual(2);
});

test("earlier messages load above without moving what is being read, and are not news", async ({
  page,
}) => {
  const said = await listenToLiveRegions(page);
  await openExample(page, "message-scroller", "history");
  const log = theLog(page);
  await wheelUp(page, log, 120);
  const read = log.getByText(/^Question 13:/u);
  await expect(read).toBeInViewport();
  const before = await read.boundingBox();
  await page.getByRole("button", { name: "Load earlier messages" }).click();
  await expect(log.getByText(/^Question 10:/u)).toBeAttached();
  const after = await read.boundingBox();
  expect(Math.abs((after?.y ?? 0) - (before?.y ?? 0))).toBeLessThanOrEqual(1);
  expect(await said()).toStrictEqual([]);
});

for (const [where, by] of [
  ["away from the end", 120],
  ["at the very top", 2000],
] as const) {
  test(`a log that follows its end holds what is being read ${where} when earlier messages load, and stays there`, async ({
    page,
  }) => {
    await openExample(page, "message-scroller", "history-following");
    const log = theLog(page);
    await wheelUp(page, log, by);
    const read = log.getByText(/^Question 13:/u);
    await expect(read).toBeInViewport();
    const before = await read.boundingBox();
    await page.getByRole("button", { name: "Load earlier messages" }).click();
    await expect(log.getByText(/^Question 10:/u)).toBeAttached();
    await expect
      .poll(async () => {
        const after = await read.boundingBox();
        return Math.abs((after?.y ?? 0) - (before?.y ?? 0));
      })
      .toBeLessThanOrEqual(1);
    // It has not gone back to following the end.
    await expect(
      page.getByRole("button", { name: /Jump to latest/u })
    ).toBeVisible();
  });
}

test("another conversation swapped into the same log is opened afresh: none of its turns is news", async ({
  page,
}) => {
  const said = await listenToLiveRegions(page);
  await openExample(page, "message-scroller", "script");
  await page.evaluate(() => {
    window.messageScrollerScript?.other();
  });
  const log = theLog(page);
  await expect(log.getByText("Another chat, turn 39.")).toBeInViewport();
  await page.evaluate(() => {
    window.messageScrollerScript?.send();
  });
  await page.evaluate(() => {
    window.messageScrollerScript?.answer("The north changed its first week.");
  });
  await expect.poll(said).toStrictEqual(["1 new message"]);
});

/** Waits until every row in view is drawn at its own size and nothing moves between two frames. */
const settled = async (log: Locator) => {
  await log.evaluate(async (node) => {
    const read = () => {
      const box = node.getBoundingClientRect();
      const rows = [...node.querySelectorAll<HTMLElement>("[data-message-id]")];
      const inView = rows.filter((row) => {
        const edges = row.getBoundingClientRect();
        return edges.bottom > box.top && edges.top < box.bottom;
      });
      return {
        drawn: inView.every((row) =>
          row.checkVisibility({ contentVisibilityAuto: true })
        ),
        at: `${node.scrollTop}:${rows.map((row) => row.getBoundingClientRect().top).join(",")}`,
      };
    };
    let last = read();
    for (;;) {
      const next = Promise.withResolvers<number>();
      requestAnimationFrame(next.resolve);
      // oxlint-disable-next-line no-await-in-loop -- a frame at a time, until nothing moves
      await next.promise;
      const now = read();
      if (now.drawn && now.at === last.at) {
        return;
      }
      last = now;
    }
  });
};

/** Where a spec stands the log while it reads back. */
type Standing =
  | "the turn cut at the top"
  | "a turn that starts in view"
  | "a turn taller than the view"
  | "the very top";

/**
 * Lets go of the end with a key up (any engine's), then stands the log as `where` says, and
 * waits until it has settled (`settled`).
 */
const standAt = async (page: Page, log: Locator, where: Standing) => {
  await keyUp(page, log);
  // The row first brought into view, so the browser draws it at its own size (rows out of view
  // stand at its guess, content-visibility), then the log stood exactly, until it stands still.
  await log.evaluate((node, standing) => {
    const answer: Record<Standing, string> = {
      "the turn cut at the top": "13",
      "a turn that starts in view": "12",
      "a turn taller than the view": "11",
      "the very top": "10-q",
    };
    node
      .querySelector(`[data-message-id="${answer[standing]}"]`)
      ?.scrollIntoView({ block: "center" });
  }, where);
  await settled(log);
  for (const _ of [1, 2, 3]) {
    // oxlint-disable-next-line no-await-in-loop -- once the stand before has settled
    await log.evaluate((node, standing) => {
      const offset = (element: Element | null | undefined) =>
        (element?.getBoundingClientRect().top ?? 0) -
        node.getBoundingClientRect().top +
        node.scrollTop;
      const control = (answer: number) =>
        [...node.querySelectorAll("button")].find((button) =>
          button.textContent?.includes(`Steps of answer ${answer}`)
        );
      const tops: Record<Standing, () => number> = {
        // The answer's top above the view, its steps' control in it, below the room the log
        // keeps at its top (scroll-padding), where a focused control would be scrolled out of.
        "the turn cut at the top": () => offset(control(14)) - 120,
        // The answer starting in the view, below the turn cut at the top.
        "a turn that starts in view": () =>
          offset(node.querySelector('[data-message-id="12"]')) - 20,
        // An answer taller than the view, its steps' control in the view's middle.
        "a turn taller than the view": () =>
          offset(control(12)) - node.clientHeight / 2,
        "the very top": () => 0,
      };
      node.scrollTop = tops[standing]();
    }, where);
    // oxlint-disable-next-line no-await-in-loop -- as above
    await settled(log);
  }
};

/** Where `control` stands, once the log has settled. */
const yOf = async (log: Locator, control: Locator) => {
  await settled(log);
  const box = await control.boundingBox();
  return box?.y ?? Number.NaN;
};

for (const where of [
  "the turn cut at the top",
  "a turn that starts in view",
  "a turn taller than the view",
] as const) {
  test(`reading back, opening and closing an answer's steps in ${where} keeps the control where it was pressed`, async ({
    page,
  }) => {
    await openExample(page, "message-scroller", "reading-back");
    const log = theLog(page);
    await expect(log.getByText(/^Question 16:/u)).toBeAttached();
    await standAt(page, log, where);
    const answer = {
      "the turn cut at the top": 14,
      "a turn that starts in view": 13,
      "a turn taller than the view": 12,
    }[where];
    const control = log.getByRole("button", {
      name: `Steps of answer ${answer}`,
    });
    // In the log's view, wholly (the log, not the page, is what scrolls).
    await expect
      .poll(
        async () =>
          await log.evaluate((node, name) => {
            const button = [...node.querySelectorAll("button")].find((each) =>
              each.textContent?.includes(name)
            );
            const box = node.getBoundingClientRect();
            const edges = button?.getBoundingClientRect();
            return (
              edges !== undefined &&
              edges.top >= box.top &&
              edges.bottom <= box.bottom
            );
          }, `Steps of answer ${answer}`)
      )
      .toBe(true);
    const before = await yOf(log, control);
    // A click alone: Playwright's own click first scrolls the control to where it likes it.
    await control.dispatchEvent("click");
    await expect(control).toHaveAttribute("aria-expanded", "true");
    const opened = await yOf(log, control);
    await control.dispatchEvent("click");
    await expect(control).toHaveAttribute("aria-expanded", "false");
    const closed = await yOf(log, control);
    expect({
      opened: Math.round(Math.abs(opened - before)) <= 1 ? 0 : opened - before,
      closed: Math.round(Math.abs(closed - before)) <= 1 ? 0 : closed - before,
    }).toStrictEqual({ opened: 0, closed: 0 });
  });
}

test("at the very top, earlier turns that come in taller than the browser guessed leave the turn being read where it was", async ({
  page,
}) => {
  await openExample(page, "message-scroller", "reading-back");
  const log = theLog(page);
  await expect(log.getByText(/^Question 16:/u)).toBeAttached();
  await standAt(page, log, "the very top");
  const read = log.getByText(/^Question 11:/u);
  await expect(read).toBeInViewport();
  const before = await yOf(log, read);
  await page.getByRole("button", { name: "Load earlier messages" }).click();
  await expect(log.getByText(/^Question 6:/u)).toBeAttached();
  const after = await yOf(log, read);
  expect(Math.abs(after - before)).toBeLessThanOrEqual(1);
  // It has not gone back to following the end.
  await expect(
    page.getByRole("button", { name: /Jump to latest/u })
  ).toBeVisible();
});

test("reading back, a jump to a row by a script holds that row, though a turn between it and where the reader was opens right after", async ({
  page,
}) => {
  await openExample(page, "message-scroller", "reading-back");
  const log = theLog(page);
  await expect(log.getByText(/^Question 16:/u)).toBeAttached();
  await standAt(page, log, "the turn cut at the top");
  // In one script: the log stood at Question 11, and the steps of answer 13, under it and over
  // where the reader was, opened. Then the frame the follower looks at both in.
  const before = await log.evaluate((node) => {
    const row = node.querySelector('[data-message-id="10-q"]');
    node.scrollTop =
      (row?.getBoundingClientRect().top ?? 0) -
      node.getBoundingClientRect().top +
      node.scrollTop;
    [...node.querySelectorAll("button")]
      .find((button) => button.textContent?.includes("Steps of answer 13"))
      ?.click();
    return row?.getBoundingClientRect().top ?? Number.NaN;
  });
  const after = await yOf(log, log.locator('[data-message-id="10-q"]'));
  expect(Math.round(Math.abs(after - before))).toBeLessThanOrEqual(1);
});

test("at the very top, the row held taken out of the log, the next earlier turns still leave the turn being read where it was", async ({
  page,
}) => {
  await openExample(page, "message-scroller", "script");
  const log = theLog(page);
  await expect(log.getByText(/^Turn 39:/u)).toBeAttached();
  // Let go of the end, then stand at the very top.
  await keyUp(page, log);
  await log.evaluate((node) => {
    node.scrollTop = 0;
  });
  await settled(log);
  const older = log.locator('[data-message-id^="older-"]');
  await page.evaluate(() => {
    window.messageScrollerScript?.older();
  });
  await expect(older).toHaveCount(5);
  await settled(log);
  // The row the follower held through that load, Turn 0, taken out where it stands.
  await page.evaluate(() => {
    window.messageScrollerScript?.remove("0");
  });
  await expect(log.getByText(/^Turn 0:/u)).toHaveCount(0);
  await settled(log);
  const read = log.locator('[data-message-id="1"]');
  const before = await yOf(log, read);
  await page.evaluate(() => {
    window.messageScrollerScript?.older();
  });
  await expect(older).toHaveCount(10);
  const after = await yOf(log, read);
  expect(Math.abs(after - before)).toBeLessThanOrEqual(1);
});

test("reading back, the row held hidden where it stands, the next earlier turns still leave the turn being read where it was", async ({
  page,
}) => {
  await openExample(page, "message-scroller", "script");
  const log = theLog(page);
  await expect(log.getByText(/^Turn 39:/u)).toBeAttached();
  // Let go of the end, then stand near the top, the first row cut by the
  // log's edge.
  await keyUp(page, log);
  await log.evaluate((node) => {
    node.scrollTop = 30;
  });
  await settled(log);
  expect(await topOf(log)).toBe(30);
  // The row the follower holds, Turn 0, hidden where it stands: it has no
  // place left to hold.
  await log.evaluate((node) => {
    const held = node.querySelector<HTMLElement>('[data-message-id="0"]');
    if (held !== null) {
      held.style.display = "none";
    }
  });
  await settled(log);
  const read = log.locator('[data-message-id="1"]');
  const before = await yOf(log, read);
  const older = log.locator('[data-message-id^="older-"]');
  await page.evaluate(() => {
    window.messageScrollerScript?.older();
  });
  await expect(older).toHaveCount(5);
  const after = await yOf(log, read);
  expect(Math.abs(after - before)).toBeLessThanOrEqual(1);
});

test("at the very top, earlier turns of its day that come in under the day line leave the turn being read where it was, not the day line", async ({
  page,
}) => {
  await openExample(page, "message-scroller", "reading-back");
  const log = theLog(page);
  await expect(log.getByText(/^Question 16:/u)).toBeAttached();
  await standAt(page, log, "the very top");
  // The day line first in view, over the turn being read.
  const day = log.locator('[data-message-id="day"]');
  await expect(day).toBeInViewport();
  const read = log.getByText(/^Question 11:/u);
  const before = await yOf(log, read);
  await page.getByRole("button", { name: "Load earlier messages" }).click();
  await expect(log.getByText(/^Question 6:/u)).toBeAttached();
  const after = await yOf(log, read);
  expect(Math.abs(after - before)).toBeLessThanOrEqual(1);
  // The day line is still first, over the turns that came in, now above the view.
  await expect(day).not.toBeInViewport();
  await expect(log.locator("[data-message-id]").first()).toHaveAttribute(
    "data-message-id",
    "day"
  );
});
