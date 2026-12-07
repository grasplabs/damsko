"use client";

import {
  Field,
  FieldDescription,
  FieldLabel,
} from "@grasp-os/ui/components/field";
import { SecretInput } from "@grasp-os/ui/components/input";
import { InputGroupButton } from "@grasp-os/ui/components/input-group";
import { space } from "@grasp-os/ui/lib/tokens.stylex";
import * as stylex from "@stylexjs/stylex";
import { useState } from "react";

const layout = stylex.create({
  column: { display: "grid", gap: space[5], width: "100%", maxWidth: 360 },
});

// A key, pasted once: masked, never offered to a password manager, pasted whole. Once saved, the
// field shows only its last four, with Replace. With an action at its end, inside its edge: the
// form's Connect, so no row of buttons stands under it.
export default function InputSecret() {
  const [saved, setSaved] = useState<string | undefined>("9c1e");
  const [sent, setSent] = useState<string | null>(null);
  return (
    <div {...stylex.props(layout.column)}>
      <Field>
        <FieldLabel>Key</FieldLabel>
        <SecretInput placeholder="sk-ant-…" />
        <FieldDescription>
          Only its last four characters are shown again.
        </FieldDescription>
      </Field>
      <Field>
        <FieldLabel>Saved key</FieldLabel>
        <SecretInput
          maskedValue={saved}
          placeholder="sk-ant-…"
          onReplace={() => {
            setSaved(undefined);
          }}
        />
      </Field>
      <form
        aria-label="Connect a key"
        onSubmit={(event) => {
          event.preventDefault();
          const key = new FormData(event.currentTarget).get("key");
          setSent(typeof key === "string" ? key.slice(-4) : null);
        }}
      >
        <Field name="key">
          <FieldLabel>Key to connect</FieldLabel>
          <SecretInput placeholder="sk-ant-…" required>
            <InputGroupButton type="submit">Connect</InputGroupButton>
          </SecretInput>
          <FieldDescription>
            {sent === null ? "Tested once, then kept." : `Connected, …${sent}`}
          </FieldDescription>
        </Field>
      </form>
    </div>
  );
}
