// FileUploads a spec measures (tests/file-upload.spec.ts): sized by the page in each way its layout
// style allows (none, a minHeight, a set height, a share of a flex column, a minHeight that is a
// share of its container, a share of a flex column it may shrink in), as a dropzone and as a button,
// so a spec can see the upload take the size the page gives it, each part at its own height.
"use client";

import { FileUpload } from "@grasp-os/ui/components/file-upload";
import { space } from "@grasp-os/ui/lib/tokens.stylex";
import * as stylex from "@stylexjs/stylex";
import { useState } from "react";

const layout = stylex.create({
  column: { display: "grid", gap: space[6], width: "100%", maxWidth: 440 },
  none: {},
  minHeight: { minHeight: 192 },
  height: { height: 260 },
  flexColumn: { display: "flex", flexDirection: "column", height: 300 },
  grow: { flexGrow: 1 },
  growShrink: { flexGrow: 1, minHeight: 0 },
  box: { height: 300 },
  fill: { minHeight: "100%" },
  list: { display: "grid" },
});

const ways = [
  { name: "No size", own: layout.none, around: layout.none },
  { name: "A minHeight", own: layout.minHeight, around: layout.none },
  { name: "A set height", own: layout.height, around: layout.none },
  {
    name: "A share of a flex column",
    own: layout.grow,
    around: layout.flexColumn,
  },
  { name: "A share of its container", own: layout.fill, around: layout.box },
  {
    name: "A share of a flex column it may shrink in",
    own: layout.growShrink,
    around: layout.flexColumn,
  },
];

export default function FileUploadSizesScript() {
  const [listContainer, setListContainer] = useState<HTMLDivElement | null>(
    null
  );
  return (
    <div {...stylex.props(layout.column)}>
      {ways.flatMap((way) =>
        (["dropzone", "button"] as const).map((variant) => (
          <section
            key={`${way.name}-${variant}`}
            aria-label={`${way.name}, ${variant}`}
            {...stylex.props(way.around)}
          >
            <FileUpload
              variant={variant}
              multiple
              accept={[".pdf"]}
              description="PDF only"
              style={way.own}
            />
          </section>
        ))
      )}
      <section aria-label="A button with its list elsewhere">
        <FileUpload
          variant="button"
          multiple
          accept={[".pdf"]}
          description="PDF only"
          listContainer={listContainer}
        />
        <div ref={setListContainer} {...stylex.props(layout.list)} />
      </section>
    </div>
  );
}
