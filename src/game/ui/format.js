const PLACEHOLDER = /\{(\w+)\}/g;
const SIGNIFICANT_DIGITS = 2;

export function fillTemplate(template, values) {
  return template.replace(PLACEHOLDER, (match, name) => String(values[name] ?? match));
}

export function formatPercent(value, text) {
  const formatter = new Intl.NumberFormat(text.locale, {
    maximumSignificantDigits: SIGNIFICANT_DIGITS,
  });
  return fillTemplate(text.percent, { value: formatter.format(value) });
}
