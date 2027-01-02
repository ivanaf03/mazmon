import { ALL_GROUPS } from '../../core/wiki/itemQuery.js';
import { openChoiceMenu } from '../ui/choiceMenu.js';
import { fillTemplate } from '../ui/format.js';
import { createSelect } from '../ui/kit/select.js';
import { createTextField } from '../ui/kit/textField.js';

const FIELD_HEIGHT = 14;
const ROW_STEP = 16;
const SEARCH_LENGTH = 14;
const FIELD_ORDER = ['search', 'group'];
const NO_FIELD = -1;

export function createItemFilters(scene, { x, y, width, text, groups, onChange }) {
  const labels = text.wiki.items;
  let filters = { group: ALL_GROUPS, search: '' };
  let focused = NO_FIELD;
  const search = createTextField(scene, {
    x,
    y,
    width,
    height: FIELD_HEIGHT,
    template: text.wiki.filters.search,
    maxLength: SEARCH_LENGTH,
    onChange: (value) => update({ search: value }),
    onTyping: () => focus(NO_FIELD),
  });
  const group = createSelect(scene, {
    x,
    y: y + ROW_STEP,
    width,
    height: FIELD_HEIGHT,
    onPress: () => openGroups(),
  });
  const fields = { search, group };

  function render() {
    const { label } = groups.find(({ value }) => value === filters.group);
    group.setLabel(fillTemplate(labels.show, { value: label }));
    group.setChanged(filters.group !== ALL_GROUPS);
  }

  function update(changes) {
    filters = { ...filters, ...changes };
    render();
    onChange(filters);
  }

  function openGroups() {
    search.stopTyping();
    openChoiceMenu(scene, {
      title: labels.showTitle,
      options: groups,
      current: filters.group,
      onPick: (value) => update({ group: value }),
    });
  }

  function focus(index) {
    focused = index;
    FIELD_ORDER.forEach((key, fieldIndex) => fields[key].setFocused(fieldIndex === focused));
  }

  function leave() {
    search.stopTyping();
    focus(NO_FIELD);
  }

  render();
  return {
    isTyping: search.isTyping,
    hasFocus: () => focused !== NO_FIELD,
    enter() {
      search.stopTyping();
      focus(FIELD_ORDER.length - 1);
    },
    move(step) {
      search.stopTyping();
      const next = focused + step;
      focus(next >= FIELD_ORDER.length ? NO_FIELD : Math.max(next, 0));
    },
    press: () => fields[FIELD_ORDER[focused]].press(),
    leave,
    stop: search.stop,
  };
}
