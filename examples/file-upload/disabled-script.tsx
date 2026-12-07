// FileUploads a spec measures (tests/file-upload.spec.ts): out of use through its Field
// (`<Field disabled>`) and through a disabled fieldset round it, each a dropzone that answers no
// pointer and words that look and act out of use; one in a fieldset a spec disables later, and one
// in the first legend of a disabled fieldset, which a disabled fieldset leaves in use. Then one out
// of use by its own `disabled`, and one whose `disabled={false}` its Field out of use overrules.
"use client";

import { Field, FieldLabel } from "@grasp-os/ui/components/field";
import { FileUpload } from "@grasp-os/ui/components/file-upload";
import { space } from "@grasp-os/ui/lib/tokens.stylex";
import * as stylex from "@stylexjs/stylex";

const layout = stylex.create({
  column: { display: "grid", gap: space[6], width: "100%", maxWidth: 440 },
  plain: { margin: 0, padding: 0, borderWidth: 0 },
});

export default function FileUploadDisabledScript() {
  return (
    <div {...stylex.props(layout.column)}>
      <Field name="by-field" disabled>
        <FieldLabel>By its field</FieldLabel>
        <FileUpload multiple />
      </Field>
      <fieldset disabled {...stylex.props(layout.plain)}>
        <Field name="by-fieldset">
          <FieldLabel>By its fieldset</FieldLabel>
          <FileUpload multiple />
        </Field>
      </fieldset>
      <fieldset {...stylex.props(layout.plain)}>
        <Field name="later">
          <FieldLabel>In a fieldset disabled later</FieldLabel>
          <FileUpload multiple />
        </Field>
      </fieldset>
      <fieldset disabled {...stylex.props(layout.plain)}>
        <legend>
          <Field name="in-legend">
            <FieldLabel>In its first legend</FieldLabel>
            <FileUpload multiple />
          </Field>
        </legend>
      </fieldset>
      <section aria-label="By its own disabled">
        <FileUpload multiple disabled />
      </section>
      <Field name="field-over-own" disabled>
        <FieldLabel>By its field over its own</FieldLabel>
        <FileUpload multiple disabled={false} />
      </Field>
    </div>
  );
}
