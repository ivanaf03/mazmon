const ELLIPSIS = '.';

export function fitText(label, value, maxWidth) {
  label.setText(value);
  for (let length = value.length - 1; label.width > maxWidth && length > 0; length -= 1) {
    label.setText(`${value.slice(0, length)}${ELLIPSIS}`);
  }
}
