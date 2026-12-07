// The handover both uploads make as the page wakes: until its script runs, the browser's own file
// input does the work, wired to its Field as the live control is; then the live control is drawn
// in its place. A person who had already reached that input by keyboard keeps their place: focus
// goes on to the live control, not to the page. What they chose there moves over with them.
"use client";

import * as stylex from "@stylexjs/stylex";
import type { FileInputController } from "@ui-sdk/react/file-input";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { RefObject } from "react";

import type { FieldControlProps } from "./field";

const styles = stylex.create({
  // Unseen over the dropzone, the button or the well, it takes a click or a drop.
  native: {
    position: "absolute",
    zIndex: 1,
    inset: 0,
    width: "100%",
    height: "100%",
    opacity: 0,
    cursor: { default: "pointer", ":disabled": "not-allowed" },
  },
});

/** Ids joined for aria-describedby or aria-labelledby, or nothing. */
export const joined = (ids: (string | undefined)[]) =>
  ids.filter(Boolean).join(" ") || undefined;

/**
 * Out of use by its own word or its Field's: either puts it out of use, as UI SDK's File Input
 * reads them once the script runs.
 */
export const outOfUse = (
  own: boolean | undefined,
  field: { disabled?: boolean } | null | undefined
) => own === true || field?.disabled === true;

/**
 * An upload's control wired to the Field round it: its id (its own, else the Field's, which the
 * label's `for` names), its name (the label's words, then its own), what describes it (its own
 * words, then the Field's description and error) and whether it is wrong.
 */
export const fieldWiringOf = ({
  field,
  id,
  describedBy,
}: {
  field: FieldControlProps | null;
  id?: string;
  describedBy?: string;
}) => {
  const own = id ?? field?.id;
  return {
    id: own,
    "aria-labelledby":
      field?.["aria-labelledby"] === undefined
        ? undefined
        : joined([field["aria-labelledby"], own]),
    "aria-describedby": joined([describedBy, field?.["aria-describedby"]]),
    "aria-invalid": field?.["aria-invalid"],
  };
};

/**
 * The names an upload is sent under: `native` for the browser's own input until the script runs,
 * `live` for UI SDK's File Input after. One that saves its own files (`onUpload`) sends none with
 * its form, and until the script runs the browser's own input alone carries the name. The live one
 * is empty, not missing, when it carries none: without a name, File Input takes its Field's.
 */
export const namesOf = ({
  sentAs,
  savesItsOwn,
  mounted,
}: {
  /** Its own name, else its Field's. */
  sentAs: string | undefined;
  /** Whether it saves its own files (`onUpload`). */
  savesItsOwn: boolean;
  mounted: boolean;
}) => ({
  native: savesItsOwn ? undefined : sentAs,
  live: savesItsOwn || !mounted ? "" : sentAs,
});

/**
 * The props of the browser's own file input, until the script runs: the control then, unseen over
 * what it stands in for, wired to its Field as the live control is after. Each upload draws it as
 * `<input ref={native} {...nativeInputOf(…)} />`.
 */
export const nativeInputOf = ({
  slot,
  wiring,
  "aria-label": label,
  name,
  accept,
  multiple,
  required,
  disabled,
}: {
  /** Its `data-slot`, its upload's. */
  slot: string;
  /** Its Field's wiring (fieldWiringOf). */
  wiring: ReturnType<typeof fieldWiringOf>;
  /** Its own name, after its label's. */
  "aria-label": string;
  /** What it is sent under: the only input that carries it until the script runs. */
  name: string | undefined;
  accept: string | readonly string[] | undefined;
  multiple?: boolean;
  required?: boolean;
  disabled: boolean;
}) => ({
  ...wiring,
  "data-slot": slot,
  type: "file",
  name,
  accept: typeof accept === "string" ? accept : accept?.join(","),
  multiple,
  required,
  disabled,
  "aria-label": label,
  ...stylex.props(styles.native),
});

/**
 * The files chosen in the browser's own input, copied, and the input emptied: a second mount
 * (StrictMode's) finds nothing to take again.
 */
const takeFiles = (input: HTMLInputElement | null): File[] => {
  const chosen = [...(input?.files ?? [])];
  if (input !== null && chosen.length > 0) {
    input.value = "";
  }
  return chosen;
};

/**
 * Whether the page runs its script: false as the server draws it, true from then on. `native` is
 * the browser's own input, drawn only until then; files chosen in it move over to `files`, the live
 * File Input's controller, once. `takeFocus` gives focus to the control that takes its place, and
 * runs when the input had it.
 */
export const useHandover = (
  native: RefObject<HTMLInputElement | null>,
  files: Pick<FileInputController, "addFiles">,
  takeFocus: () => void
): boolean => {
  const [mounted, setMounted] = useState(false);
  const held = useRef(false);
  // What was chosen before the script ran, taken out of the browser's own input as the page wakes.
  const early = useRef<File[]>([]);

  useEffect(() => {
    const input = native.current;
    held.current = input !== null && input === document.activeElement;
    const taken = takeFiles(input);
    if (taken.length > 0) {
      early.current = taken;
    }
    // oxlint-disable-next-line react/set-state-in-effect -- the browser's own input hands over only once the page runs its script
    setMounted(true);
  }, [native]);

  // Added once the live control is there, after StrictMode's mount, unmount and mount, so what
  // the upload does with them (a preview, a send) is not stopped by the unmount between.
  useEffect(() => {
    if (!mounted || early.current.length === 0) {
      return;
    }
    const taken = early.current;
    early.current = [];
    files.addFiles(taken);
  }, [mounted, files]);

  // As the input leaves, before the browser takes a key: none falls on the page in between.
  useLayoutEffect(() => {
    if (mounted && held.current) {
      held.current = false;
      takeFocus();
    }
  }, [mounted, takeFocus]);

  return mounted;
};
