const FIELD_CLASS = 'soft-keyboard';
const FIELD_ATTRIBUTES = {
  type: 'text',
  autocapitalize: 'off',
  autocomplete: 'off',
  autocorrect: 'off',
  spellcheck: 'false',
  enterkeyhint: 'done',
};
const DONE_KEY = 'Enter';

function createField(value) {
  const field = document.createElement('input');
  Object.entries(FIELD_ATTRIBUTES).forEach(([name, content]) => field.setAttribute(name, content));
  field.className = FIELD_CLASS;
  field.value = value;
  return field;
}

export function openSoftKeyboard({ value, clean, onInput, onClose }) {
  const field = createField(value);
  let isOpen = true;

  function close() {
    if (!isOpen) return;
    isOpen = false;
    field.remove();
    onClose();
  }

  field.addEventListener('input', () => {
    const cleaned = clean(field.value);
    if (cleaned !== field.value) field.value = cleaned;
    onInput(cleaned);
  });
  field.addEventListener('keydown', (event) => {
    event.stopPropagation();
    if (event.key === DONE_KEY) close();
  });
  field.addEventListener('keyup', (event) => event.stopPropagation());
  field.addEventListener('blur', close);
  document.body.append(field);
  field.focus();
  return { close };
}
