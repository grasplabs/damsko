// ImageUpload's own marker: its layers follow the well's hover, focus and state through it.
import * as stylex from "@stylexjs/stylex";

export const wellMarker = stylex.defineMarker();

// FileUpload's dropzone: its tint follows the zone's hover and the files over it through it.
export const zoneMarker = stylex.defineMarker();
