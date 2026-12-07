// FileUploads a spec measures (tests/file-upload.spec.ts): sized by the page in each way its layout
// style allows, a set height, a share of a flex column and a minHeight that is a share of its
// container, so a spec can see the dropzone fill what the page gives it and a file's row keep its
// own height.
"use client";

import { FileUpload } from "@grasp-os/ui/components/file-upload";
import { space } from "@grasp-os/ui/lib/tokens.stylex";
import * as stylex from "@stylexjs/stylex";

const layout = stylex.create({
  column: { display: "grid", gap: space[6], width: "100%", maxWidth: 440 },
  height: { height: 260 },
  flexColumn: { display: "flex", flexDirection: "column", height: 300 },
  grow: { flexGrow: 1 },
  box: { height: 300 },
  fill: { minHeight: "100%" },
});

export default function FileUploadSizesScript() {
  return (
    <div {...stylex.props(layout.column)}>
      <section aria-label="A set height">
        <FileUpload multiple style={layout.height} />
      </section>
      <section
        aria-label="A share of a flex column"
        {...stylex.props(layout.flexColumn)}
      >
        <FileUpload multiple style={layout.grow} />
      </section>
      <section
        aria-label="A share of its container"
        {...stylex.props(layout.box)}
      >
        <FileUpload multiple style={layout.fill} />
      </section>
    </div>
  );
}
