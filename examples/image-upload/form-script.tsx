// ImageUploads a spec sends (tests/file-upload.spec.ts): in a form that posts its files, one whose
// picture goes with the form, one that saves its own (`onUpload`) under a name of its own, one in a
// Field out of use, one whose own name outranks its Field's, one whose save waits until it is
// stopped, and one in a fieldset out of use, so a spec can see what the form sends, what a reset
// does and how the well looks, before the script runs and after. Large, as a form of its own on a
// page has them.
"use client";

import { Button } from "@grasp-os/ui/components/button";
import { Field, FieldLabel } from "@grasp-os/ui/components/field";
import { ImageUpload } from "@grasp-os/ui/components/image-upload";
import { space } from "@grasp-os/ui/lib/tokens.stylex";
import * as stylex from "@stylexjs/stylex";

// A stand-in for the real save: each picture is kept at once.
const save = async () => {
  await Promise.resolve();
  return undefined;
};

// A save still on its way: it ends only when it is stopped.
const waits = async (_file: File, signal: AbortSignal) => {
  const stopped = Promise.withResolvers<undefined>();
  signal.addEventListener("abort", () => {
    stopped.resolve(undefined);
  });
  return await stopped.promise;
};

const layout = stylex.create({
  form: { display: "grid", gap: space[6], width: "100%", maxWidth: 440 },
  set: { display: "grid", gap: space[6], margin: 0, padding: 0, border: 0 },
});

export default function ImageUploadFormScript() {
  return (
    <form
      action="/examples/image-upload/sent"
      method="post"
      encType="multipart/form-data"
      {...stylex.props(layout.form)}
    >
      <Field name="picture">
        <FieldLabel>Your picture</FieldLabel>
        <ImageUpload fallback="LV" size="lg" />
      </Field>
      <Field name="logo">
        <FieldLabel>Logo</FieldLabel>
        <ImageUpload fallback="NF" size="lg" name="logo-file" onUpload={save} />
      </Field>
      <Field name="badge" disabled>
        <FieldLabel>Badge</FieldLabel>
        <ImageUpload fallback="B" size="lg" />
      </Field>
      <Field name="cover">
        <FieldLabel>Cover</FieldLabel>
        <ImageUpload fallback="C" size="lg" name="cover-file" />
      </Field>
      <Field name="banner">
        <FieldLabel>Banner</FieldLabel>
        <ImageUpload fallback="BN" size="lg" onUpload={waits} />
      </Field>
      <fieldset disabled {...stylex.props(layout.set)}>
        <Field name="stamp">
          <FieldLabel>Stamp</FieldLabel>
          <ImageUpload fallback="S" size="lg" />
        </Field>
      </fieldset>
      <Button type="submit">Send</Button>
    </form>
  );
}
