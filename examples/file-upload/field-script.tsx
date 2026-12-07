// FileUploads a spec reads (tests/file-upload.spec.ts): in a Field with its label, its description
// and an error the page decided, as a dropzone and as a button, so a spec can read what Choose files
// is named and described by.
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

export default function FileUploadFieldScript() {
  return (
    <div {...stylex.props(layout.column)}>
      <Field name="contracts" data-invalid>
        <FieldLabel>Contracts</FieldLabel>
        <FileUpload
          multiple
          description="PDF, up to 10 MB each"
          accept={[".pdf"]}
        />
        <FieldDescription>Signed copies only.</FieldDescription>
        <FieldError>Add the signed contract.</FieldError>
      </Field>
      <Field name="receipts">
        <FieldLabel>Receipts</FieldLabel>
        <FileUpload variant="button" multiple />
        <FieldDescription>One file for each receipt.</FieldDescription>
      </Field>
    </div>
  );
}
