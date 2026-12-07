// The handover both uploads make as the page wakes: until its script runs, the browser's own file
// input does the work, wired to its Field as the live control is; then the live control is drawn
// in its place. A person who had already reached that input by keyboard keeps their place: focus
// goes on to the live control, not to the page.
"use client";

import * as stylex from "@stylexjs/stylex";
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
 * The browser's own file input, until the script runs: the control then, unseen over what it
 * stands in for, wired to its Field as the live control is after.
 */
export const NativeFileInput = ({
  native,
  slot,
  wiring,
  "aria-label": label,
  name,
  accept,
  multiple,
  required,
  disabled,
}: {
  native: RefObject<HTMLInputElement | null>;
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
}) => (
  <input
    ref={native}
    {...wiring}
    data-slot={slot}
    type="file"
    name={name}
    accept={typeof accept === "string" ? accept : accept?.join(",")}
    multiple={multiple}
    required={required}
    disabled={disabled}
    aria-label={label}
    {...stylex.props(styles.native)}
  />
);

/**
 * Whether the page runs its script: false as the server draws it, true from then on. `native` is
 * the browser's own input, drawn only until then; `takeFocus` gives focus to the control that
 * takes its place, and runs when the input had it.
 */
export const useHandover = (
  native: RefObject<HTMLInputElement | null>,
  takeFocus: () => void
): boolean => {
  const [mounted, setMounted] = useState(false);
  const held = useRef(false);

  useEffect(() => {
    held.current =
      native.current !== null && native.current === document.activeElement;
    // oxlint-disable-next-line react/set-state-in-effect -- the browser's own input hands over only once the page runs its script
    setMounted(true);
  }, [native]);

  // As the input leaves, before the browser takes a key: none falls on the page in between.
  useLayoutEffect(() => {
    if (mounted && held.current) {
      held.current = false;
      takeFocus();
    }
  }, [mounted, takeFocus]);

  return mounted;
};
