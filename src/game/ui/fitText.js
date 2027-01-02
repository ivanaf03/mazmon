const ELLIPSIS = '.';
export const SMALLEST_SIZE = 8;

export function fontSizeOf(label) {
  return Number.parseFloat(label.style.fontSize);
}

export function shrinkText(
  label,
  { width = Infinity, height = Infinity },
  fullSize = fontSizeOf(label),
) {
  const overflows = () => label.width > width || label.height > height;
  label.setFontSize(fullSize);
  for (let size = fullSize - 1; overflows() && size >= SMALLEST_SIZE; size -= 1) {
    label.setFontSize(size);
  }
  return label;
}

export function createTextFitter(label, box) {
  const fullSize = fontSizeOf(label);
  return (value) => shrinkText(label.setText(value), box, fullSize);
}

export function fitText(label, value, maxWidth) {
  label.setText(value);
  for (let length = value.length - 1; label.width > maxWidth && length > 0; length -= 1) {
    label.setText(`${value.slice(0, length)}${ELLIPSIS}`);
  }
}
