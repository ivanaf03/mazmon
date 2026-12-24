export const SEPARATOR = ' › ';

function fileLabel(path) {
  return path.replace(/^\.\//, '');
}

export function filesIn(files, folder) {
  return Object.entries(files)
    .map(([path, data]) => [fileLabel(path), data])
    .filter(([label]) => label.startsWith(folder));
}

export function deepFreeze(value) {
  if (value === null || typeof value !== 'object') return value;
  Object.values(value).forEach(deepFreeze);
  return Object.freeze(value);
}

export function validate(schema, data, location, errors) {
  const result = schema.safeParse(data);
  if (result.success) return result.data;
  for (const issue of result.error.issues) {
    errors.push(`${location}${SEPARATOR}${issue.path.join('.')}: ${issue.message}`);
  }
  return null;
}

export function addUnique(byId, entry, errors) {
  if (byId.has(entry.value.id)) {
    errors.push(`${entry.location}${SEPARATOR}id: Repeated id`);
    return;
  }
  byId.set(entry.value.id, entry);
}

export function readFolder(files, folder, schema, errors) {
  const byId = new Map();
  for (const [location, data] of filesIn(files, folder)) {
    const value = validate(schema, data, location, errors);
    if (value) addUnique(byId, { value, location }, errors);
  }
  return byId;
}
