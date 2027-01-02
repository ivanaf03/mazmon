import { normalizeName } from './query.js';

export const ALL_GROUPS = null;

export function filterSections(sections, { group, search }) {
  const wanted = normalizeName(search);
  const matches = ({ name }) => normalizeName(name).includes(wanted);
  return sections
    .filter(({ key }) => group === ALL_GROUPS || key === group)
    .map((section) => ({ ...section, items: section.items.filter(matches) }))
    .filter(({ items }) => items.length > 0);
}
