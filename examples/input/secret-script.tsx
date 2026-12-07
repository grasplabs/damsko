// SecretInputs a spec measures (tests/input.spec.ts): with an action at its end at each size, one
// whose action is left out by a condition (a false child), and one read only, which a paste leaves
// alone.
"use client";

import { Field, FieldLabel } from "@grasp-os/ui/components/field";
import { SecretInput } from "@grasp-os/ui/components/input";
import { InputGroupButton } from "@grasp-os/ui/components/input-group";
import { space } from "@grasp-os/ui/lib/tokens.stylex";
import * as stylex from "@stylexjs/stylex";

const layout = stylex.create({
  column: { display: "grid", gap: space[5], width: "100%", maxWidth: 360 },
});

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
      <Field>
        <FieldLabel>Key, read only</FieldLabel>
        <SecretInput readOnly defaultValue="sk-ant-kept" placeholder="sk-…">
          <InputGroupButton type="submit">Connect</InputGroupButton>
        </SecretInput>
      </Field>
    </div>
  );
}
