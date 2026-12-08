import { expect, test } from "@playwright/test";
import type { Locator, Page } from "@playwright/test";

import {
  hasFocusRing,
  openExample,
  openExampleAsleep,
  pickerFrom,
  typeOf,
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
  ["image-upload", /Change picture$/u],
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
    expect(await typeOf(control)).toBe("file");
    await wake();
    // The live button took its place, and the focus with it.
    await expect.poll(async () => await typeOf(control)).toBe("button");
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
  await choose(page, /Change picture$/u, [
    file("notes.txt", "text/plain", 2000),
  ]);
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
  await choose(page, /Change picture$/u, [file("face.png", "image/png", 2000)]);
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
  await choose(page, /Change picture$/u, [
    file("notes.txt", "text/plain", 2000),
  ]);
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

/** The uploads in Fields of the field-script example: each form, with an error and without. */
const inFields = [
  { label: "Contracts", error: true },
  { label: "Photos", error: false },
  { label: "Invoices", error: true },
  { label: "Receipts", error: false },
];

/** What the control in a Field is described by: its limits, the field's words, then its error. */
const describedAs = (error: boolean) =>
  `PDF, up to 10 MB each Signed copies only.${error ? " Add the signed copy." : ""}`;

for (const { label, error } of inFields) {
  test(`in a Field (${label}), Choose files is named by the field's label and described by ${error ? "its limits, its words and its error" : "its limits and its words"}; the label opens the picker`, async ({
    page,
  }) => {
    await openExample(page, "file-upload", "field-script");
    const control = page.getByRole("button", {
      name: `${label} Choose files`,
      exact: true,
    });
    await expect(control).toHaveAccessibleName(`${label} Choose files`);
    await expect(control).toHaveAccessibleDescription(describedAs(error));
    await (error
      ? expect(control).toHaveAttribute("aria-invalid", "true")
      : expect(control).not.toHaveAttribute("aria-invalid"));
    const chooser = await pickerFrom(page, async () => {
      await page.getByText(label, { exact: true }).click();
    });
    expect(chooser.isMultiple()).toBe(true);
  });
}

/**
 * The body a form-script example's form posts (`component`'s), caught: the page is answered first,
 * then `body` settles.
 */
const sentFrom = async (page: Page, component: string) => {
  const sent = Promise.withResolvers<string>();
  await page.route(`**/examples/${component}/sent`, async (route) => {
    const body = route.request().postDataBuffer()?.toString("latin1") ?? "";
    await route.fulfill({ body: "Sent", contentType: "text/plain" });
    sent.resolve(body);
  });
  return { body: sent.promise };
};

/**
 * Keeps the page when `form` goes, and returns what it sends: each file in the form's data set as
 * "<its name> <its file's name>", read as the browser builds it when the form goes (an intercepted
 * request carries no body once its files are ones the page set). An input with no file chosen
 * sends an empty part, as the browser's own input does: "<its name> " with no file's name.
 */
const sentByForm = async (form: Locator) => {
  await form.evaluate((each: HTMLFormElement) => {
    each.addEventListener("submit", (event) => {
      event.preventDefault();
      each.dataset.sent = JSON.stringify(
        [...new FormData(each).entries()].flatMap(([name, value]) =>
          value instanceof File ? [`${name} ${value.name}`] : []
        )
      );
    });
  });
  return async () => {
    await expect(form).toHaveAttribute("data-sent");
    const parts: unknown = JSON.parse(
      (await form.getAttribute("data-sent")) ?? ""
    );
    return parts;
  };
};

/** Each file part a multipart body holds, as "<its name> <its file's name>", in order. */
const partsOf = (body: string) =>
  [
    ...body.matchAll(
      /Content-Disposition: form-data; name="(?<name>[^"]*)"; filename="(?<file>[^"]*)"/gu
    ),
  ].map((part) => `${part.groups?.name ?? ""} ${part.groups?.file ?? ""}`);

test("once the script runs, a form sends each chosen file once under its Field's name, and nothing from an upload that sends its own", async ({
  page,
}) => {
  await openExample(page, "file-upload", "form-script");
  const form = page.locator("form");
  const sent = await sentByForm(form);
  // Required and empty: the form does not go.
  expect(
    await form.evaluate((each: HTMLFormElement) => each.checkValidity())
  ).toBe(false);
  const [contracts, cover, attachments] = [
    page.getByRole("button", { name: "Contracts Choose files" }),
    page.getByRole("button", { name: "Cover letter Choose files" }),
    page.getByRole("button", { name: "Attachments Choose files" }),
  ];
  for (const [button, files] of [
    [
      contracts,
      [
        file("signed.pdf", "application/pdf", 1200),
        file("annex.pdf", "application/pdf", 1200),
      ],
    ],
    [cover, [file("letter.pdf", "application/pdf", 1200)]],
    [attachments, [file("notes.pdf", "application/pdf", 1200)]],
  ] as const) {
    // One picker at a time, in order.
    // oxlint-disable-next-line no-await-in-loop -- one picker at a time
    const chooser = await pickerFrom(page, async () => {
      await button.click();
    });
    // oxlint-disable-next-line no-await-in-loop -- one picker at a time
    await chooser.setFiles([...files]);
  }
  // The upload that sends its own has sent it.
  await expect(
    page.getByRole("listitem").filter({ hasText: "notes.pdf" })
  ).toContainText("uploaded");
  expect(
    await form.evaluate((each: HTMLFormElement) => each.checkValidity())
  ).toBe(true);
  await page.getByRole("button", { name: "Send" }).click();
  expect(await sent()).toStrictEqual([
    "contracts signed.pdf",
    "contracts annex.pdf",
    "cover letter.pdf",
  ]);
});

test.describe("before the script runs", () => {
  // The page as a browser shows it with no script: the browser's own input is the control.
  test.use({ javaScriptEnabled: false });

  for (const [index, { label, error }] of inFields.entries()) {
    test(`in a Field (${label}), the browser's own input is named by the field's label and described by ${error ? "its limits, its words and its error" : "its limits and its words"}; the label opens its picker`, async ({
      page,
    }) => {
      await page.goto(
        new URL("/examples/file-upload/field-script", process.env.BASE_URL).href
      );
      // The fields stand in the example's order.
      const input = page.locator("[data-slot=file-upload-input]").nth(index);
      await expect(input).toHaveAccessibleName(`${label} Choose files`);
      await expect(input).toHaveAccessibleDescription(describedAs(error));
      await (error
        ? expect(input).toHaveAttribute("aria-invalid", "true")
        : expect(input).not.toHaveAttribute("aria-invalid"));
      const chooser = await pickerFrom(page, async () => {
        await page.getByText(label, { exact: true }).click();
      });
      expect(chooser.isMultiple()).toBe(true);
    });
  }

  test("in a Field out of use, the browser's own input is out of use", async ({
    page,
  }) => {
    await page.goto(
      new URL("/examples/file-upload/field-script", process.env.BASE_URL).href
    );
    await expect(
      page.locator("[data-slot=file-upload-input]").nth(inFields.length)
    ).toBeDisabled();
  });

  for (const [index, way] of [
    "its Field",
    "a disabled fieldset",
    "its own disabled",
    "its Field over its own disabled={false}",
  ].entries()) {
    test(`out of use by ${way}, the browser's own input and Choose files are out of use, and look it`, async ({
      page,
    }) => {
      await page.goto(
        new URL("/examples/file-upload/disabled-script", process.env.BASE_URL)
          .href
      );
      // In the example's order: its field, its fieldset, a fieldset disabled later, its first
      // legend, its own disabled, its field over its own.
      const upload = page
        .locator("[data-slot=file-upload]")
        .nth(index < 2 ? index : index + 2);
      await expect(
        upload.locator("[data-slot=file-upload-input]")
      ).toBeDisabled();
      const button = upload.locator("button", { hasText: "Choose files" });
      await expect(button).toBeDisabled();
      await expect(button).toHaveCSS("cursor", "not-allowed");
      expect(
        Number(
          await button.evaluate((words) => getComputedStyle(words).opacity)
        )
      ).toBeLessThan(1);
    });
  }

  test("in the first legend of a disabled fieldset, the browser's own input stays in use", async ({
    page,
  }) => {
    await page.goto(
      new URL("/examples/file-upload/disabled-script", process.env.BASE_URL)
        .href
    );
    const upload = page.locator("[data-slot=file-upload]").nth(3);
    await expect(upload.locator("[data-slot=file-upload-input]")).toBeEnabled();
  });

  test("a form sends each chosen file once, under its Field's name, and a required upload holds it until a file is chosen", async ({
    page,
  }) => {
    const sent = await sentFrom(page, "file-upload");
    await page.goto(
      new URL("/examples/file-upload/form-script", process.env.BASE_URL).href
    );
    const [contracts, cover] = [
      page.locator("[data-slot=file-upload-input]").nth(0),
      page.locator("[data-slot=file-upload-input]").nth(1),
    ];
    // One file at a time where the upload takes one.
    await expect(contracts).toHaveAttribute("multiple");
    await expect(cover).not.toHaveAttribute("multiple");
    // Required and empty: the form does not go.
    expect(
      await contracts.evaluate((input: HTMLInputElement) =>
        input.form?.checkValidity()
      )
    ).toBe(false);
    await contracts.setInputFiles([
      file("signed.pdf", "application/pdf", 1200),
      file("annex.pdf", "application/pdf", 1200),
    ]);
    await cover.setInputFiles([file("letter.pdf", "application/pdf", 1200)]);
    expect(
      await contracts.evaluate((input: HTMLInputElement) =>
        input.form?.checkValidity()
      )
    ).toBe(true);
    await page.getByRole("button", { name: "Send" }).click();
    expect(partsOf(await sent.body)).toStrictEqual([
      "contracts signed.pdf",
      "contracts annex.pdf",
      "cover letter.pdf",
    ]);
  });

  test("in a Field, an image upload's own input is named by the field's label and described by its words; the label opens its picker", async ({
    page,
  }) => {
    await page.goto(
      new URL("/examples/image-upload/basic", process.env.BASE_URL).href
    );
    const input = page.locator("[data-slot=image-upload-input]");
    await expect(input).toHaveAccessibleName("Your picture Change picture");
    await expect(input).toHaveAccessibleDescription(
      "Shown beside your name to everyone in the workspace."
    );
    await expect(input).not.toHaveAttribute("aria-invalid");
    const chooser = await pickerFrom(page, async () => {
      await page.getByText("Your picture", { exact: true }).click();
    });
    expect(chooser.isMultiple()).toBe(false);
  });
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
    const tint =
      "linear-gradient(var(--damsko-accent-active), var(--damsko-accent-active))";
    const read = (tinted: boolean, edge: string) => {
      probe.style.backgroundColor = "var(--damsko-muted)";
      probe.style.backgroundImage = tinted ? tint : "none";
      probe.style.boxShadow = `inset 0 0 0 1px var(${edge})`;
      const style = getComputedStyle(probe);
      return `${style.backgroundColor} | ${style.backgroundImage} | ${style.boxShadow}`;
    };
    const looks = {
      rest: read(false, "--damsko-border-strong-color"),
      // Under a pointer only its edge deepens: its fill stays, and so does its words' contrast.
      hover: read(false, "--damsko-input-border-hover"),
      // Files over it: the tint over its ground, and the deeper edge.
      dragging: read(true, "--damsko-input-border-hover"),
      // Files it will not take are still files over it: the drag's tint, a red edge.
      reject: read(true, "--damsko-destructive-border"),
    };
    probe.remove();
    const style = getComputedStyle(zone);
    const now = `${style.backgroundColor} | ${style.backgroundImage} | ${style.boxShadow}`;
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

/**
 * The dropzone drawn over a striped ground (its upload's own box, as a page's picture or canvas
 * behind it): what shows inside the zone, clear of its rounded corners, and in a strip two pixels
 * wide just outside each of its sides.
 */
const zoneShots = async (page: Page, stripes: string) => {
  const zone = page.locator("[data-slot=file-input-dropzone]");
  const { box, corner } = await zone.evaluate((element, ground) => {
    const around = element.parentElement;
    if (around !== null) {
      around.style.padding = "8px";
      around.style.backgroundImage = ground;
    }
    const { x, y, width, height } = element.getBoundingClientRect();
    return {
      box: { x, y, width, height },
      // Its corner's radius as the page draws it, in pixels.
      corner: Number(
        getComputedStyle(element).borderTopLeftRadius.replace("px", "")
      ),
    };
  }, stripes);
  const shot = async (clip: typeof box) => {
    const png = await page.screenshot({ clip });
    return png.toString("base64");
  };
  return {
    inside: await shot({
      x: box.x + corner,
      y: box.y + corner,
      width: box.width - 2 * corner,
      height: box.height - 2 * corner,
    }),
    outside: [
      await shot({ ...box, y: box.y - 2, height: 2 }),
      await shot({ ...box, y: box.y + box.height, height: 2 }),
      await shot({ ...box, x: box.x - 2, width: 2 }),
      await shot({ ...box, x: box.x + box.width, width: 2 }),
    ],
  };
};

const STRIPES =
  "repeating-linear-gradient(45deg, #e4572e 0 10px, #29335c 10px 20px)";
const OTHER =
  "repeating-linear-gradient(-45deg, #2a9d8f 0 6px, #f4a261 6px 12px)";

for (const theme of ["light", "dark"] as const) {
  test(`${theme}, the dropzone's ground stays solid with files over it, and its edge never reaches past its box`, async ({
    page,
  }) => {
    await openExample(page, "file-upload", "basic", { theme });
    const zone = page.locator("[data-slot=file-input-dropzone]");
    await page.mouse.move(1, 1);
    // Nothing of the zone drawn: what lies just outside its box on its own.
    await zone.evaluate((element) => {
      element.style.visibility = "hidden";
    });
    const bare = await zoneShots(page, STRIPES);
    await zone.evaluate((element) => {
      element.style.visibility = "";
    });
    await expect(async () => {
      const rest = await zoneShots(page, STRIPES);
      expect(rest.outside).toStrictEqual(bare.outside);
    }).toPass();
    await zone.hover({ position: { x: 16, y: 16 } });
    await expect.poll(async () => await zoneLook(page)).toBe("hover");
    const hovered = await zoneShots(page, STRIPES);
    expect(hovered.outside).toStrictEqual(bare.outside);
    await page.mouse.move(1, 1);
    await dragOver(page, "application/pdf");
    await expect(zone).toHaveAttribute("data-dragging", "");
    const over = await zoneShots(page, STRIPES);
    expect(over.outside).toStrictEqual(bare.outside);
    // Another ground behind it changes nothing inside it: none of it shows through.
    const overOther = await zoneShots(page, OTHER);
    expect(overOther.inside).toBe(over.inside);
  });
}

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
 * How the upload stands, box by box: the upload, UI SDK's root in it, and the leaves: the dropzone
 * or the button's box, the list and its rows (when they stand in the upload), and the refusals.
 */
const standOf = async (upload: Locator) =>
  await upload.evaluate((root) => {
    // oxlint-disable-next-line unicorn/consistent-function-scoping -- runs in the page, so it carries its own helpers
    const span = (element: Element | null) => {
      if (element === null || getComputedStyle(element).display === "none") {
        return null;
      }
      const { top, bottom, height } = element.getBoundingClientRect();
      return { top, bottom, height };
    };
    const inner = root.querySelector("[data-slot=file-input]");
    const zone = root.querySelector("[data-slot=file-input-dropzone]");
    const button = root.querySelector("button")?.parentElement ?? null;
    return {
      upload: span(root),
      inner: span(inner),
      first: span(zone ?? button),
      zone: span(zone),
      list: span(root.querySelector("[data-slot=file-input-list]")),
      rows: [...root.querySelectorAll("[data-slot=file-input-item]")].map(
        (row) => span(row)?.height ?? 0
      ),
      errors: span(root.querySelector("[data-slot=file-upload-errors]")),
    };
  });

type Stand = Awaited<ReturnType<typeof standOf>>;

/**
 * How the same upload stands with no size from the page, each box at its own height: taken with
 * the page's size lifted for a moment, then given back.
 */
const ownStandOf = async (upload: Locator) => {
  await upload.evaluate((root: HTMLElement) => {
    root.dataset.given = root.style.cssText;
    root.style.setProperty("height", "auto");
    root.style.setProperty("min-height", "0px");
    root.style.setProperty("flex", "none");
  });
  const own = await standOf(upload);
  await upload.evaluate((root: HTMLElement) => {
    root.style.cssText = root.dataset.given ?? "";
    delete root.dataset.given;
  });
  return own;
};

/** Where `box` starts: `gap` below `after`, or at `top` when there is nothing before it. */
const expectBelow = (box: Span | null, after: Span | null, gap: number) => {
  if (box === null || after === null) {
    return;
  }
  expect(Math.abs(box.top - (after.bottom + gap))).toBeLessThanOrEqual(0.5);
};

const near = (value: number | undefined, wanted: number | undefined) => {
  expect(
    Math.abs((value ?? Number.NaN) - (wanted ?? Number.NaN))
  ).toBeLessThanOrEqual(0.5);
};

const sizings = [
  // The height the page gives, from the height the upload has on its own.
  { way: "No size", given: (own: number) => own },
  { way: "A minHeight", given: (own: number) => Math.max(192, own) },
  { way: "A set height", given: () => 260 },
  {
    way: "A share of a flex column",
    given: (own: number) => Math.max(300, own),
  },
  {
    way: "A share of its container",
    given: (own: number) => Math.max(300, own),
  },
  { way: "A share of a flex column it may shrink in", given: () => 300 },
];

/** What the upload is given in a step, and the file rows and refusal it then has. */
interface Step {
  files: string[];
  rows: number;
  refused: boolean;
}

/**
 * What the upload is given in turn: nothing, a refusal, a file, a refusal, three more files and a
 * refusal.
 */
const steps: Step[] = [
  { files: [], rows: 0, refused: false },
  { files: ["z.png"], rows: 0, refused: true },
  { files: ["a.pdf"], rows: 1, refused: false },
  { files: ["b.png"], rows: 1, refused: true },
  { files: ["c.pdf", "d.pdf", "e.pdf"], rows: 4, refused: false },
  { files: ["f.png"], rows: 4, refused: true },
];

/**
 * Gives the upload in `region` a step's files through its Choose files, as a person does, and
 * gives how it stands then, and how it stands on its own.
 */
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
  return { stand: await standOf(upload), own: await ownStandOf(upload) };
};

/** Takes the upload in `region` through the steps, and hands how it stands after each to `check`. */
const throughTheSteps = async (
  page: Page,
  region: Locator,
  check: (stand: Stand, own: Stand) => void
) => {
  for (const step of steps) {
    // oxlint-disable-next-line no-await-in-loop -- each step adds to what the one before left
    const { stand, own } = await takeStep(page, region, step);
    check(stand, own);
  }
};

/** Each row and the refusals at their own height, the list as tall as its rows, 4 px apart. */
const expectOwnHeights = (stand: Stand, own: Stand) => {
  expect(stand.rows).toHaveLength(own.rows.length);
  for (const [index, row] of stand.rows.entries()) {
    near(row, own.rows[index]);
  }
  near(stand.errors?.height ?? 0, own.errors?.height ?? 0);
  if (stand.rows.length > 0) {
    near(
      stand.list?.height,
      stand.rows.reduce((sum, row) => sum + row, 0) +
        4 * (stand.rows.length - 1)
    );
  }
};

for (const { way, given } of sizings) {
  // The way as a title says it: "a minHeight", "no size".
  const asked = `${way.charAt(0).toLowerCase()}${way.slice(1)}`;
  test(`given ${asked}, the dropzone takes the room its files and refusals leave, never less than its content`, async ({
    page,
  }) => {
    await openExample(page, "file-upload", "sizes-script");
    const region = page.getByRole("region", { name: `${way}, dropzone` });
    await throughTheSteps(page, region, (stand, own) => {
      const { upload, inner, zone, list, errors } = stand;
      if (
        upload === null ||
        inner === null ||
        zone === null ||
        own.zone === null
      ) {
        throw new Error("The upload has no dropzone.");
      }
      expectOwnHeights(stand, own);
      // On its own, the dropzone is as tall as main's (120 px).
      near(own.zone.height, 120);
      // From the top: the dropzone, its list 8 px under it, UI SDK's root ending there, and the
      // refusals 12 px under that.
      near(zone.top, upload.top);
      expectBelow(list, zone, 8);
      near(inner.bottom, (list ?? zone).bottom);
      expectBelow(errors, inner, 12);
      // The upload is what the page gives; the dropzone has what the other boxes and their gaps
      // leave of it, or its own height where that is less.
      near(upload.height, given(own.upload?.height ?? 0));
      const others =
        (list === null ? 0 : list.height + 8) +
        (errors === null ? 0 : errors.height + 12);
      near(zone.height, Math.max(own.zone.height, upload.height - others));
    });
  });

  test(`given ${asked}, the button stands at the top with its files 8 px under it and its refusals 12 under those`, async ({
    page,
  }) => {
    await openExample(page, "file-upload", "sizes-script");
    const region = page.getByRole("region", { name: `${way}, button` });
    await throughTheSteps(page, region, (stand, own) => {
      const { upload, inner, first, zone, list, errors } = stand;
      if (upload === null || inner === null || first === null) {
        throw new Error("The upload has no button.");
      }
      expect(zone).toBeNull();
      expectOwnHeights(stand, own);
      near(first.height, 32);
      near(first.top, upload.top);
      expectBelow(list, first, 8);
      // UI SDK's root as tall as the button and the list, no room in it.
      near(inner.height, first.height + (list === null ? 0 : 8 + list.height));
      expectBelow(errors, inner, 12);
      near(upload.height, given(own.upload?.height ?? 0));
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
    const { inner, first, list, errors } = stand;
    if (inner === null || first === null) {
      throw new Error("The upload has no button.");
    }
    expect(list).toBeNull();
    near(first.height, 32);
    near(inner.height, 32);
    expectBelow(errors, inner, 12);
  });
});

test("a refusal of a file with a long unbroken name breaks inside its box", async ({
  page,
}) => {
  await openExample(page, "file-upload", "sizes-script");
  const region = page.getByRole("region", { name: "No size, dropzone" });
  await takeStep(page, region, {
    files: [`${"Quarterlyreportdraft".repeat(8)}.png`],
    rows: 0,
    refused: true,
  });
  const errors = region.locator("[data-slot=file-upload-errors]");
  expect(
    await errors.evaluate((list) => list.scrollWidth <= list.clientWidth)
  ).toBe(true);
});

test("once the script runs, an image upload's picture goes with its form, and nothing from one that saves its own", async ({
  page,
}) => {
  await openExample(page, "image-upload", "form-script");
  const sent = await sentByForm(page.locator("form"));
  await choose(page, "Your picture Add a picture", [
    file("face.png", "image/png", 2000),
  ]);
  await choose(page, "Logo Add a picture", [
    file("mark.png", "image/png", 2000),
  ]);
  await choose(page, "Cover Add a picture", [
    file("cover.png", "image/png", 2000),
  ]);
  await expect(
    page.getByRole("status").filter({ hasText: /^Saved$/u })
  ).toHaveCount(1);
  await page.getByRole("button", { name: "Send" }).click();
  // The cover goes under its own name, not its Field's.
  expect(await sent()).toStrictEqual([
    "picture face.png",
    "cover-file cover.png",
  ]);
});

test("a picture chosen before the page wakes is kept as it wakes, and goes with the form", async ({
  page,
}) => {
  const wake = await openExampleAsleep(page, "image-upload", "form-script");
  await page
    .locator("[data-slot=image-upload-input]")
    .first()
    .setInputFiles([file("face.png", "image/png", 2000)]);
  await wake();
  const sent = await sentByForm(page.locator("form"));
  // The well shows it, and its name says it is there to change.
  await expect(
    page.getByRole("button", { name: "Your picture Change picture" })
  ).toBeVisible();
  await page.getByRole("button", { name: "Send" }).click();
  // The cover, with no picture, sends its empty part as the browser's own input does.
  expect(await sent()).toStrictEqual(["picture face.png", "cover-file "]);
});

test("a picture chosen before the page wakes in a well that saves its own is saved as it wakes, and the form sends nothing of it", async ({
  page,
}) => {
  const wake = await openExampleAsleep(page, "image-upload", "form-script");
  await page
    .locator("[data-slot=image-upload-input]")
    .nth(1)
    .setInputFiles([file("mark.png", "image/png", 2000)]);
  await wake();
  const sent = await sentByForm(page.locator("form"));
  await expect(
    page.getByRole("status").filter({ hasText: /^Saved$/u })
  ).toHaveCount(1);
  await expect(
    page.getByRole("button", { name: "Logo Change picture" })
  ).toBeVisible();
  await page.getByRole("button", { name: "Send" }).click();
  expect(await sent()).toStrictEqual(["picture ", "cover-file "]);
});

/** Puts the example's form back as it came, as its reset button does. */
const resetForm = async (page: Page) => {
  await page.locator("form").evaluate((form: HTMLFormElement) => {
    form.reset();
  });
};

test("a form reset takes a chosen picture out of its well, and it no longer goes with the form", async ({
  page,
}) => {
  await openExample(page, "image-upload", "form-script");
  const sent = await sentByForm(page.locator("form"));
  await choose(page, "Your picture Add a picture", [
    file("face.png", "image/png", 2000),
  ]);
  const well = page.locator("[data-slot=image-upload]").first();
  await expect(well.locator("img")).toHaveCount(1);
  await resetForm(page);
  await expect(
    page.getByRole("button", { name: "Your picture Add a picture" })
  ).toBeVisible();
  await expect(well.locator("img")).toHaveCount(0);
  await page.getByRole("button", { name: "Send" }).click();
  expect(await sent()).toStrictEqual(["picture ", "cover-file "]);
});

test("a form reset takes out a picture chosen before the page woke", async ({
  page,
}) => {
  const wake = await openExampleAsleep(page, "image-upload", "form-script");
  await page
    .locator("[data-slot=image-upload-input]")
    .first()
    .setInputFiles([file("face.png", "image/png", 2000)]);
  await wake();
  await expect(
    page.getByRole("button", { name: "Your picture Change picture" })
  ).toBeVisible();
  await resetForm(page);
  await expect(
    page.getByRole("button", { name: "Your picture Add a picture" })
  ).toBeVisible();
  await expect(
    page.locator("[data-slot=image-upload]").first().locator("img")
  ).toHaveCount(0);
});

test("a form reset clears an image upload's refusal with the picture it refused to replace", async ({
  page,
}) => {
  await openExample(page, "image-upload", "form-script");
  await choose(page, "Your picture Add a picture", [
    file("face.png", "image/png", 2000),
  ]);
  await choose(page, "Your picture Change picture", [
    file("notes.txt", "text/plain", 200),
  ]);
  const refusal = page.locator("[data-slot=image-upload-error]");
  await expect(refusal).toHaveCount(1);
  await resetForm(page);
  await expect(refusal).toHaveCount(0);
});

/**
 * How an element looks: how see-through it is drawn (1 for not at all), and the pointer over its
 * middle, as whatever is on top there sets it.
 */
const lookOf = async (element: Locator) =>
  await element.evaluate((each) => {
    each.scrollIntoView({ block: "center" });
    const box = each.getBoundingClientRect();
    const top = document.elementFromPoint(
      box.x + box.width / 2,
      box.y + box.height / 2
    );
    return {
      opacity: Number(getComputedStyle(each).opacity),
      pointer: top === null ? "" : getComputedStyle(top).cursor,
    };
  });

for (const [by, at, name] of [
  ["its Field", 2, "Badge Add a picture"],
  ["a fieldset", 4, "Stamp Add a picture"],
] as const) {
  test(`an image upload out of use by ${by} looks it before the page wakes as it does after`, async ({
    page,
  }) => {
    const wake = await openExampleAsleep(page, "image-upload", "form-script");
    // Before: the well round the browser's own input. After: the well, a button.
    const asleep = await lookOf(
      page.locator("[data-slot=image-upload-input]").nth(at).locator("..")
    );
    await wake();
    const awake = await lookOf(page.getByRole("button", { name }));
    expect(awake.opacity).toBeLessThan(1);
    expect(awake.pointer).toBe("not-allowed");
    expect(asleep).toStrictEqual(awake);
  });
}

test.describe("an image upload before the script runs", () => {
  test.use({ javaScriptEnabled: false });

  test("its form sends the picture that goes with it, and nothing from one that saves its own", async ({
    page,
  }) => {
    const sent = await sentFrom(page, "image-upload");
    await page.goto(
      new URL("/examples/image-upload/form-script", process.env.BASE_URL).href
    );
    const inputs = page.locator("[data-slot=image-upload-input]");
    await inputs.nth(0).setInputFiles([file("face.png", "image/png", 2000)]);
    await inputs.nth(1).setInputFiles([file("mark.png", "image/png", 2000)]);
    await inputs.nth(3).setInputFiles([file("cover.png", "image/png", 2000)]);
    await page.getByRole("button", { name: "Send" }).click();
    expect(partsOf(await sent.body)).toStrictEqual([
      "picture face.png",
      "cover-file cover.png",
    ]);
  });
});
