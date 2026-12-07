// FileUploads a spec measures (tests/file-upload.spec.ts): out of use through its Field
// (`<Field disabled>`) and through a disabled fieldset round it, each a dropzone that answers no
// pointer and words that look and act out of use.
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
    </div>
  );
}
