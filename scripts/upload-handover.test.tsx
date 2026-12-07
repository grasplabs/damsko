// @vitest-environment happy-dom
// The uploads' hand-over as the page wakes, under React's StrictMode, as a product runs it while it
// is built (Apps, the work app): what was chosen in the browser's own file input before the script
// ran moves over to the live control once, though StrictMode mounts, unmounts and mounts again.
// The page is drawn on the server, a file chosen, then woken (hydrated), as the site's examples are.
//
//   pnpm exec vp test scripts/upload-handover.test.tsx
import { StrictMode, act } from "react";
import type { ReactElement } from "react";
import { hydrateRoot } from "react-dom/client";
import type { Root } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, test, vi } from "vitest";

import { FileUpload } from "../src/components/file-upload";
import { ImageUpload } from "../src/components/image-upload";

Reflect.set(globalThis, "IS_REACT_ACT_ENVIRONMENT", true);

const roots: Root[] = [];
const unmountAll = () => {
  for (const root of roots.splice(0)) {
    act(() => {
      root.unmount();
    });
  }
  document.body.replaceChildren();
};

const picture = (name: string) =>
  new File(["picture"], name, { type: "image/png" });

/**
 * Draws `element` as the server does, chooses `files` in the browser's own input (`slot`), then
 * wakes the page under StrictMode; gives back the page's box.
 */
const wake = async (element: ReactElement, slot: string, files: File[]) => {
  const page = document.createElement("div");
  document.body.append(page);
  const strict = <StrictMode>{element}</StrictMode>;
  page.innerHTML = renderToString(strict);
  const input = page.querySelector<HTMLInputElement>(`[data-slot=${slot}]`);
  const chosen = new DataTransfer();
  for (const file of files) {
    chosen.items.add(file);
  }
  if (input !== null) {
    input.files = chosen.files;
  }
  await act(async () => {
    roots.push(hydrateRoot(page, strict));
    await Promise.resolve();
  });
  return page;
};

describe("an image upload woken with a picture chosen before its script ran", () => {
  afterEach(unmountAll);

  test("shows the picture in its well and says so once", async () => {
    const changed = vi.fn<(value: string | null, file: File | null) => void>();
    const page = await wake(
      <ImageUpload fallback="LV" onValueChange={changed} />,
      "image-upload-input",
      [picture("face.png")]
    );
    await vi.waitFor(() => {
      expect(page.querySelector("img")?.getAttribute("src")).toMatch(
        /^data:image\/png/u
      );
    });
    expect(changed).toHaveBeenCalledOnce();
  });

  test("that saves its own sends it once, and nothing stops the send", async () => {
    const signals: AbortSignal[] = [];
    const page = await wake(
      <ImageUpload
        fallback="NF"
        onUpload={async (_file, signal) => {
          signals.push(signal);
          await Promise.resolve();
          return "data:image/png;base64,";
        }}
      />,
      "image-upload-input",
      [picture("mark.png")]
    );
    await vi.waitFor(() => {
      expect(page.querySelector("img")).not.toBeNull();
    });
    await vi.waitFor(() => {
      expect(signals).toHaveLength(1);
    });
    expect(signals.map((signal) => signal.aborted)).toStrictEqual([false]);
  });
});

describe("a file upload woken with files chosen before its script ran", () => {
  afterEach(unmountAll);

  test("takes each once: no refusal for one too many, and its change said once", async () => {
    const changed = vi.fn<(files: File[]) => void>();
    const page = await wake(
      <FileUpload multiple maxFiles={2} onValueChange={changed} />,
      "file-upload-input",
      [picture("one.png"), picture("two.png")]
    );
    await vi.waitFor(() => {
      expect(changed.mock.calls.length).toBeGreaterThan(0);
    });
    expect(changed).toHaveBeenCalledOnce();
    expect(changed.mock.calls[0]?.[0].map((file) => file.name)).toStrictEqual([
      "one.png",
      "two.png",
    ]);
    expect(page.querySelector("[data-slot=file-upload-errors]")).toBeNull();
  });

  test("kept by the page (`value`), its change is said once", async () => {
    const changed = vi.fn<(files: File[]) => void>();
    await wake(
      <FileUpload multiple value={[]} onValueChange={changed} />,
      "file-upload-input",
      [picture("one.png")]
    );
    await vi.waitFor(() => {
      expect(changed.mock.calls.length).toBeGreaterThan(0);
    });
    expect(changed).toHaveBeenCalledOnce();
  });

  test("that sends its own sends each once, and nothing stops the send", async () => {
    const signals: AbortSignal[] = [];
    const { promise: held, resolve: finish } = Promise.withResolvers<boolean>();
    await wake(
      <FileUpload
        onUpload={async (_file, _progress, signal) => {
          signals.push(signal);
          await held;
        }}
      />,
      "file-upload-input",
      [picture("notes.png")]
    );
    await vi.waitFor(() => {
      expect(signals).toHaveLength(1);
    });
    expect(signals.map((signal) => signal.aborted)).toStrictEqual([false]);
    await act(async () => {
      finish(true);
      await held;
    });
  });
});
