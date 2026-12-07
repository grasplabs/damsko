import { Field, FieldLabel } from "@grasp-os/ui/components/field";
import { FileUpload } from "@grasp-os/ui/components/file-upload";
import { media, space } from "@grasp-os/ui/lib/tokens.stylex";
import * as stylex from "@stylexjs/stylex";

const layout = stylex.create({
  field: { width: "100%", maxWidth: 440 },
  // The page's main question: a taller well, less tall on a phone.
  well: {
    minHeight: {
      default: `calc(${space["24"]} * 2)`,
      [media.maxSm]: `calc(${space["24"]} + ${space["12"]})`,
    },
  },
});

// The upload as a page's one question: made taller by a minHeight, its icon and line stay together
// in its middle. A press anywhere on it opens the picker.
export default function FileUploadTall() {
  return (
    <Field name="documents" style={layout.field}>
      <FieldLabel>Documents</FieldLabel>
      <FileUpload
        multiple
        description="PDF, Word or text, up to 20 MB each"
        accept={[".pdf", ".docx", ".txt"]}
        maxFileSize={20_000_000}
        style={layout.well}
      />
    </Field>
  );
}
