const PLACEHOLDER = /\{(\w+)\}/g;
const SIGNIFICANT_DIGITS = 2;

export function fillTemplate(template, values) {
  return template.replace(PLACEHOLDER, (match, name) => String(values[name] ?? match));
}

export function formatNumber(value, text) {
  return new Intl.NumberFormat(text.locale, { maximumFractionDigits: SIGNIFICANT_DIGITS }).format(
    value,
  );
}

export function formatPercent(value, text) {
  const formatter = new Intl.NumberFormat(text.locale, {
    maximumSignificantDigits: SIGNIFICANT_DIGITS,
  });
  return fillTemplate(text.percent, { value: formatter.format(value) });
}

const MS_PER_SECOND = 1000;
const SECONDS_PER_MINUTE = 60;
const MINUTES_PER_HOUR = 60;
const TWO_DIGITS = 2;

const pad = (value) => String(value).padStart(TWO_DIGITS, '0');

export function formatDuration(milliseconds) {
  const totalSeconds = Math.floor(milliseconds / MS_PER_SECOND);
  const seconds = totalSeconds % SECONDS_PER_MINUTE;
  const totalMinutes = Math.floor(totalSeconds / SECONDS_PER_MINUTE);
  const hours = Math.floor(totalMinutes / MINUTES_PER_HOUR);
  const minutes = totalMinutes % MINUTES_PER_HOUR;
  if (hours === 0) return `${minutes}:${pad(seconds)}`;
  return `${hours}:${pad(minutes)}:${pad(seconds)}`;
}

const DATE_PARTS = { day: '2-digit', month: '2-digit' };

export function formatDate(timestamp, text) {
  return new Intl.DateTimeFormat(text.locale, DATE_PARTS).format(timestamp);
}

export function formatCount(count, forms, text) {
  const form = new Intl.PluralRules(text.locale).select(count) === 'one' ? forms.one : forms.other;
  return fillTemplate(form, { count: formatWhole(count, text) });
}

export function formatWhole(value, text) {
  return new Intl.NumberFormat(text.locale).format(Math.round(value));
}
