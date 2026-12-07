import { setTimeout as wait } from "node:timers/promises";

// @vitest-environment happy-dom
// The uploads in a form: the hand-over as the page wakes, under React's StrictMode, as a product
// runs it while it is built, and what a form reset does. What was chosen in the browser's own file
// input before the script ran moves over to the live control once, though StrictMode mounts,
// unmounts and mounts again, and the form carries it at every point it could be sent. The page is
// drawn on the server, a file chosen, then woken (hydrated), as the site's examples are.
//
//   pnpm exec vp test scripts/upload-handover.test.tsx
import { Profiler, StrictMode, act, useEffect, useState } from "react";
import type { ReactElement } from "react";
import { createRoot, hydrateRoot } from "react-dom/client";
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

const FIRST = "data:image/png;base64,Zmlyc3Q=";

/** `files` as an input's file list. */
const listOf = (files: File[]) => {
  const chosen = new DataTransfer();
  for (const file of files) {
    chosen.items.add(file);
  }
  return chosen.files;
};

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
  if (input !== null) {
    input.files = listOf(files);
  }
  await act(async () => {
    roots.push(hydrateRoot(page, strict));
    await Promise.resolve();
  });
  return page;
};

/** Draws `element` on a page whose script runs from the start, under StrictMode. */
const draw = async (element: ReactElement) => {
  const page = document.createElement("div");
  document.body.append(page);
  const root = createRoot(page);
  roots.push(root);
  await act(async () => {
    root.render(<StrictMode>{element}</StrictMode>);
    await Promise.resolve();
  });
  return page;
};

/** Lets what is on its way (a picture read, a save) land, and React draw it. */
const aMoment = async () => {
  await act(async () => {
    await wait(0);
  });
};

/**
 * Waits, a moment at a time, until `check` holds: each moment in act, so what lands in it (a
 * picture read, a save) is drawn as React would.
 */
const settle = async (check: () => void, moments = 100): Promise<void> => {
  await aMoment();
  try {
    check();
  } catch (error) {
    if (moments === 0) {
      throw error;
    }
    await settle(check, moments - 1);
  }
};

/** Chooses `files` in the live control's picker, as the browser does when the person picks. */
const pick = async (page: Element, files: File[]) => {
  const input = page.querySelector<HTMLInputElement>(
    "[data-slot=file-input] input[type=file], input[type=file]"
  );
  if (input === null) {
    throw new Error("no file input");
  }
  await act(async () => {
    input.files = listOf(files);
    input.dispatchEvent(new Event("change", { bubbles: true }));
    await Promise.resolve();
  });
};

/** Puts the page's form back as it came, and waits for the controls to follow it. */
const reset = async (page: Element) => {
  act(() => {
    page.querySelector("form")?.reset();
  });
  await aMoment();
};

/** Takes the well's picture off with its Remove button. */
const remove = async (page: Element) => {
  await act(async () => {
    page
      .querySelector<HTMLButtonElement>("[data-slot=image-upload-remove]")
      ?.click();
    await Promise.resolve();
  });
};

const shownIn = (page: Element) =>
  page.querySelector("[data-slot=image-upload] img")?.getAttribute("src") ??
  null;

describe("an image upload woken with a picture chosen before its script ran", () => {
  afterEach(unmountAll);

  test("shows the picture in its well and says so once", async () => {
    const changed = vi.fn<(value: string | null, file: File | null) => void>();
    const page = await wake(
      <ImageUpload fallback="LV" onValueChange={changed} />,
      "image-upload-input",
      [picture("face.png")]
    );
    await settle(() => {
      expect(shownIn(page)).toMatch(/^data:image\/png/u);
    });
    expect(changed).toHaveBeenCalledOnce();
  });

  test("that saves its own saves it once, nothing stops the save, and the well keeps what it gave", async () => {
    const signals: AbortSignal[] = [];
    const { promise: held, resolve: finish } = Promise.withResolvers<string>();
    const page = await wake(
      <ImageUpload
        fallback="NF"
        onUpload={async (_file, signal) => {
          signals.push(signal);
          return await held;
        }}
      />,
      "image-upload-input",
      [picture("mark.png")]
    );
    await settle(() => {
      expect(signals).toHaveLength(1);
    });
    expect(signals.map((signal) => signal.aborted)).toStrictEqual([false]);
    await act(async () => {
      finish(FIRST);
      await held;
    });
    await settle(() => {
      expect(shownIn(page)).toBe(FIRST);
    });
    expect(
      page.querySelector<HTMLElement>("[data-slot=image-upload]")?.dataset.state
    ).toBe("idle");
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
    await settle(() => {
      expect(changed).toHaveBeenCalledOnce();
    });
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
    await settle(() => {
      expect(changed).toHaveBeenCalledOnce();
    });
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
    await settle(() => {
      expect(signals).toHaveLength(1);
    });
    expect(signals.map((signal) => signal.aborted)).toStrictEqual([false]);
    await act(async () => {
      finish(true);
      await held;
    });
  });
});

/** Runs `onShown` after the effects of what comes before it, each time they run. */
const After = ({ onShown }: { onShown: () => void }) => {
  useEffect(() => {
    onShown();
  });
  return null;
};

/**
 * What the form would send under `name` at each point it could be sent while the page wakes: as
 * each draw is done (before the browser paints or takes an event), and after the effects that run
 * once the draw is shown.
 */
const Sampled = ({
  name,
  into,
  children,
}: {
  name: string;
  into: string[][];
  children: ReactElement;
}) => {
  const sample = () => {
    const form = document.querySelector("form");
    if (form !== null) {
      into.push(
        new FormData(form)
          .getAll(name)
          .map((part) => (part instanceof File ? part.name : part))
      );
    }
  };
  return (
    <form>
      <Profiler id={name} onRender={sample}>
        {children}
        <After onShown={sample} />
      </Profiler>
    </form>
  );
};

describe("a form round an upload woken with a file chosen before its script ran", () => {
  afterEach(unmountAll);

  test.each([
    {
      kind: "an image upload",
      upload: <ImageUpload fallback="LV" name="picture" />,
      slot: "image-upload-input",
    },
    {
      kind: "a file upload",
      upload: <FileUpload name="picture" />,
      slot: "file-upload-input",
    },
  ])(
    "carries the file once at every point it could be sent: $kind",
    async ({ upload, slot }) => {
      const samples: string[][] = [];
      await wake(
        <Sampled name="picture" into={samples}>
          {upload}
        </Sampled>,
        slot,
        [picture("face.png")]
      );
      await settle(() => {
        expect(document.querySelector(`[data-slot=${slot}]`)).toBeNull();
      });
      expect(samples.length).toBeGreaterThan(1);
      expect(new Set(samples.map((sample) => sample.join(",")))).toStrictEqual(
        new Set(["face.png"])
      );
    }
  );
});

/** A picture the page keeps (`value`), the way a settings page holds what it saved. */
const Kept = ({
  defaultValue,
  changed,
}: {
  defaultValue?: string;
  changed: (value: string | null) => void;
}) => {
  const [value, setValue] = useState<string | null>(FIRST);
  return (
    <form>
      <ImageUpload
        fallback="LV"
        name="picture"
        value={value}
        defaultValue={defaultValue}
        onValueChange={(next) => {
          changed(next);
          setValue(next);
        }}
      />
    </form>
  );
};

describe("a form reset round an image upload", () => {
  afterEach(unmountAll);

  test("kept by the page with no first picture of its own, it leaves the page's picture alone", async () => {
    const changed = vi.fn<(value: string | null) => void>();
    const page = await draw(<Kept changed={changed} />);
    await pick(page, [picture("face.png")]);
    await settle(() => {
      expect(changed).toHaveBeenCalledOnce();
    });
    const chosen = shownIn(page);
    await reset(page);
    expect(changed).toHaveBeenCalledOnce();
    expect(shownIn(page)).toBe(chosen);
  });

  test("kept by the page with a first picture, it tells the page to show that one again", async () => {
    const changed = vi.fn<(value: string | null) => void>();
    const page = await draw(<Kept defaultValue={FIRST} changed={changed} />);
    await pick(page, [picture("face.png")]);
    await settle(() => {
      expect(changed).toHaveBeenCalledOnce();
    });
    await reset(page);
    expect(changed).toHaveBeenLastCalledWith(FIRST);
    expect(shownIn(page)).toBe(FIRST);
  });

  test("of its own, removed, it shows its first picture again", async () => {
    const page = await draw(
      <form>
        <ImageUpload fallback="LV" name="picture" defaultValue={FIRST} />
      </form>
    );
    expect(shownIn(page)).toBe(FIRST);
    await remove(page);
    expect(shownIn(page)).toBeNull();
    await reset(page);
    expect(shownIn(page)).toBe(FIRST);
  });

  test("a refusal with nothing chosen goes", async () => {
    const page = await draw(
      <form>
        <ImageUpload fallback="LV" name="picture" />
      </form>
    );
    await pick(page, [
      new File(["notes"], "notes.txt", { type: "text/plain" }),
    ]);
    expect(page.querySelector("[data-slot=image-upload-error]")).not.toBeNull();
    await reset(page);
    expect(page.querySelector("[data-slot=image-upload-error]")).toBeNull();
  });

  test("kept by the page with no first picture of its own, the form still sends the picture shown, not read again", async () => {
    const changed = vi.fn<(value: string | null) => void>();
    const reads = vi.spyOn(FileReader.prototype, "readAsDataURL");
    const page = await draw(<Kept changed={changed} />);
    await pick(page, [picture("face.png")]);
    await settle(() => {
      expect(changed).toHaveBeenCalledOnce();
    });
    await reset(page);
    expect(reads).toHaveBeenCalledOnce();
    reads.mockRestore();
    const form = page.querySelector("form");
    expect(
      form === null
        ? []
        : new FormData(form)
            .getAll("picture")
            .map((part) => (part instanceof File ? part.name : part))
    ).toStrictEqual(["face.png"]);
    expect(changed).toHaveBeenCalledOnce();
  });

  test("taken off the page right after a reset, it tells its page nothing more", async () => {
    const changed = vi.fn<(value: string | null) => void>();
    const page = await draw(
      <form>
        <ImageUpload
          fallback="LV"
          name="picture"
          defaultValue={FIRST}
          onValueChange={changed}
        />
      </form>
    );
    await remove(page);
    expect(changed).toHaveBeenCalledOnce();
    act(() => {
      page.querySelector("form")?.reset();
      roots.pop()?.unmount();
    });
    await aMoment();
    expect(changed).toHaveBeenCalledOnce();
  });

  test("resets in one turn tell its page once, and a stopped last one does not undo the others", async () => {
    const changed = vi.fn<(value: string | null) => void>();
    const page = await draw(
      <form>
        <ImageUpload
          fallback="LV"
          name="picture"
          defaultValue={FIRST}
          onValueChange={changed}
        />
      </form>
    );
    await remove(page);
    const form = page.querySelector("form");
    act(() => {
      form?.reset();
      form?.reset();
      form?.addEventListener(
        "reset",
        (event) => {
          event.preventDefault();
        },
        { once: true }
      );
      form?.reset();
    });
    await aMoment();
    expect(changed.mock.calls.map(([value]) => value)).toStrictEqual([
      null,
      FIRST,
    ]);
    expect(shownIn(page)).toBe(FIRST);
  });

  test.each([
    {
      ending: "resolves",
      end: (save: PromiseWithResolvers<string>) => {
        save.resolve(FIRST);
      },
    },
    {
      ending: "fails",
      end: (save: PromiseWithResolvers<string>) => {
        save.reject(new Error("offline"));
      },
    },
  ])(
    "a save on its way is stopped, and when it $ending late the well stays empty, not failed",
    async ({ end }) => {
      const save = Promise.withResolvers<string>();
      const signals: AbortSignal[] = [];
      const page = await draw(
        <form>
          <ImageUpload
            fallback="LV"
            name="picture"
            onUpload={async (_file, signal) => {
              signals.push(signal);
              return await save.promise;
            }}
          />
        </form>
      );
      await pick(page, [picture("face.png")]);
      await settle(() => {
        expect(signals).toHaveLength(1);
      });
      await reset(page);
      expect(signals.map((signal) => signal.aborted)).toStrictEqual([true]);
      await act(async () => {
        end(save);
        await save.promise.catch(() => null);
      });
      await aMoment();
      expect(shownIn(page)).toBeNull();
      expect(
        page.querySelector<HTMLElement>("[data-slot=image-upload]")?.dataset
          .state
      ).toBe("idle");
    }
  );
});

describe("a form reset round a file upload", () => {
  afterEach(unmountAll);

  test("a refusal with nothing chosen goes", async () => {
    const page = await draw(
      <form>
        <FileUpload name="notes" maxFileSize={1} />
      </form>
    );
    await pick(page, [picture("large.png")]);
    expect(page.querySelector("[data-slot=file-upload-errors]")).not.toBeNull();
    expect(
      page.querySelector("[data-slot=file-upload-live-region]")?.textContent
    ).not.toBe("");
    await reset(page);
    expect(page.querySelector("[data-slot=file-upload-errors]")).toBeNull();
    // Said no more, so the same refusal again is heard again.
    expect(
      page.querySelector("[data-slot=file-upload-live-region]")?.textContent
    ).toBe("");
  });
});
