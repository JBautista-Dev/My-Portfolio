export const projectImageFits = {
  cover: { label: "Cover", className: "object-cover", hint: "Fills the frame and crops as needed." },
  contain: { label: "Fit", className: "object-contain", hint: "Shows the entire image and keeps its proportions." },
  fill: { label: "Fill", className: "object-fill", hint: "Stretches the image to fill the frame." },
  "scale-down": { label: "Scale down", className: "object-scale-down", hint: "Fits the entire image and keeps smaller images at their original size." },
  none: { label: "Original size", className: "object-none", hint: "Keeps the image at its original size. Large images may be cropped." },
};

export const projectImagePositions = {
  center: { label: "Center", className: "object-center" },
  top: { label: "Top", className: "object-top" },
  bottom: { label: "Bottom", className: "object-bottom" },
  left: { label: "Left", className: "object-left" },
  right: { label: "Right", className: "object-right" },
};

export type ProjectImageFit = keyof typeof projectImageFits;
export type ProjectImagePosition = keyof typeof projectImagePositions;

export function isProjectImageFit(value: string): value is ProjectImageFit {
  return Object.hasOwn(projectImageFits, value);
}

export function isProjectImagePosition(value: string): value is ProjectImagePosition {
  return Object.hasOwn(projectImagePositions, value);
}

export function projectImageClass(fit: ProjectImageFit = "cover", position: ProjectImagePosition = "center") {
  return `${projectImageFits[fit].className} ${projectImagePositions[position].className}`;
}
