// FileUploads a spec sends (tests/file-upload.spec.ts): in a form that posts its files, one required
// and taking several, one taking a single file, and one that sends its files itself (`onUpload`),
// so a spec can see what the form sends, before the script runs and after.
"use client";

import { Button } from "@grasp-os/ui/components/button";
import { Field, FieldLabel } from "@grasp-os/ui/components/field";
import { FileUpload } from "@grasp-os/ui/components/file-upload";
import { space } from "@grasp-os/ui/lib/tokens.stylex";
import * as stylex from "@stylexjs/stylex";

// A stand-in for the real send: each file is sent at once.
const send = async () => {
  await Promise.resolve();
};

const layout = stylex.create({
  form: { display: "grid", gap: space[6], width: "100%", maxWidth: 440 },
});

export default function FileUploadFormScript() {
  return (
    <form
      action="/examples/file-upload/sent"
      method="post"
      encType="multipart/form-data"
      {...stylex.props(layout.form)}
    >
      <Field name="contracts">
        <FieldLabel>Contracts</FieldLabel>
        <FileUpload multiple required />
      </Field>
      <Field name="cover">
        <FieldLabel>Cover letter</FieldLabel>
        <FileUpload variant="button" />
      </Field>
      <Field name="attachments">
        <FieldLabel>Attachments</FieldLabel>
        <FileUpload multiple name="attachment-files" onUpload={send} />
      </Field>
      <Button type="submit">Send</Button>
    </form>
  );
}
