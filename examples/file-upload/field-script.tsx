// FileUploads a spec reads (tests/file-upload.spec.ts): in a Field with its label and its
// description, as a dropzone and as a button, each with and without an error the page decided, and
// one in a Field out of use, so a spec can read what Choose files, and the browser's own input
// before the script runs, is named and described by.
"use client";

import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@grasp-os/ui/components/field";
import { FileUpload } from "@grasp-os/ui/components/file-upload";
import { space } from "@grasp-os/ui/lib/tokens.stylex";
import * as stylex from "@stylexjs/stylex";

const layout = stylex.create({
  column: { display: "grid", gap: space[6], width: "100%", maxWidth: 440 },
});

/** Each form, once with an error the page decided and once without. */
const fields = [
  { name: "contracts", label: "Contracts", variant: "dropzone", error: true },
  { name: "photos", label: "Photos", variant: "dropzone", error: false },
  { name: "invoices", label: "Invoices", variant: "button", error: true },
  { name: "receipts", label: "Receipts", variant: "button", error: false },
] as const;

export default function FileUploadFieldScript() {
  return (
    <div {...stylex.props(layout.column)}>
      {fields.map((field) => (
        <Field key={field.name} name={field.name} data-invalid={field.error}>
          <FieldLabel>{field.label}</FieldLabel>
          <FileUpload
            variant={field.variant}
            multiple
            description="PDF, up to 10 MB each"
            accept={[".pdf"]}
          />
          <FieldDescription>Signed copies only.</FieldDescription>
          {field.error ? <FieldError>Add the signed copy.</FieldError> : null}
        </Field>
      ))}
      <Field name="archive" disabled>
        <FieldLabel>Archive</FieldLabel>
        <FileUpload multiple />
      </Field>
    </div>
  );
}
