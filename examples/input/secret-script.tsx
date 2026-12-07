// SecretInputs a spec measures (tests/input.spec.ts): with an action at its end at each size, one
// whose action is left out by a condition (a false child), one read only, which a paste leaves
// alone, and its three forms (plain, saved, with an action) each alone in a flex row and in a grid
// that sets its items at the start, where each fills its row as the plain one does.
"use client";

import { Field, FieldLabel } from "@grasp-os/ui/components/field";
import { SecretInput } from "@grasp-os/ui/components/input";
import { InputGroupButton } from "@grasp-os/ui/components/input-group";
import { space } from "@grasp-os/ui/lib/tokens.stylex";
import * as stylex from "@stylexjs/stylex";

const layout = stylex.create({
  column: { display: "grid", gap: space[5], width: "100%", maxWidth: 360 },
  flexRow: { display: "flex", width: 500 },
  startGrid: { display: "grid", justifyItems: "start", width: 500 },
});

const forms = {
  plain: <SecretInput aria-label="Plain" placeholder="sk-…" />,
  saved: <SecretInput aria-label="Saved" maskedValue="9c1e" />,
  action: (
    <SecretInput aria-label="With action" placeholder="sk-…">
      <InputGroupButton type="submit">Connect</InputGroupButton>
    </SecretInput>
  ),
};

const sizes = ["sm", "default", "lg"] as const;
const offers = false;

export default function InputSecretScript() {
  return (
    <div {...stylex.props(layout.column)}>
      {sizes.map((size) => (
        <Field key={size}>
          <FieldLabel>{`Key, ${size}`}</FieldLabel>
          <SecretInput size={size} placeholder="sk-…">
            <InputGroupButton type="submit">Connect</InputGroupButton>
          </SecretInput>
        </Field>
      ))}
      <Field>
        <FieldLabel>Key, no action</FieldLabel>
        <SecretInput placeholder="sk-…">
          {offers && <InputGroupButton>Connect</InputGroupButton>}
        </SecretInput>
      </Field>
      {(["flexRow", "startGrid"] as const).flatMap((box) =>
        Object.entries(forms).map(([form, field]) => (
          <div
            key={`${box}-${form}`}
            data-box={box}
            {...stylex.props(layout[box])}
          >
            {field}
          </div>
        ))
      )}
      <Field>
        <FieldLabel>Key, read only</FieldLabel>
        <SecretInput readOnly defaultValue="sk-ant-kept" placeholder="sk-…">
          <InputGroupButton type="submit">Connect</InputGroupButton>
        </SecretInput>
      </Field>
    </div>
  );
}
