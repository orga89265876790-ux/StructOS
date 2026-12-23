import { professions, findProfessions, specialtiesFor } from './professions.js';

const labels = {
  ru: ['Уточнить', 'Ничего не найдено. Попробуйте другое название или сокращение.'],
  en: ['Refine', 'No results. Try another name or abbreviation.'],
  ky: ['Тактоо', 'Табылган жок. Башка аталышты же кыскартууну колдонуп көрүңүз.'],
  tg: ['Дақиқтар', 'Ёфт нашуд. Номи дигар ё ихтисораро санҷед.'],
  tr: ['Daralt', 'Sonuç bulunamadı. Başka bir ad veya kısaltma deneyin.']
};
const pageSize = 36;

// One combobox for registration, profile and each row of the builder's passport.
// Only an explicit choice changes the saved profession.
export function bindProfessionPicker({ input, list, toggle, onSelect, onEdit, onCancel }) {
  const wrapper = input.parentElement;
  let results = [];
  let rendered = 0;
  let active = -1;
  let blurTimer;
  let refinedRole;
  const messages = () => labels[document.documentElement.lang] || labels.ru;
  input.setAttribute('role', 'combobox');
  list.classList.add('trade-results');

  function close(cancel = false) {
    clearTimeout(blurTimer);
    list.hidden = true;
    wrapper.classList.remove('is-open');
    input.setAttribute('aria-expanded', 'false');
    input.removeAttribute('aria-activedescendant');
    active = -1;
    results = [];
    list.replaceChildren();
    if (cancel) onCancel?.();
  }

  function option(name, action, text) {
    const button = document.createElement('button');
    button.type = 'button';
    button.tabIndex = -1;
    button.setAttribute('role', 'option');
    button.setAttribute('aria-selected', 'false');
    button.dataset[action] = name;
    button.textContent = text;
    return button;
  }

  function appendPage() {
    const end = Math.min(results.length, rendered + pageSize);
    const fragment = document.createDocumentFragment();
    for (; rendered < end; rendered++) {
      const { ru, specialtyCount } = results[rendered];
      const row = document.createElement('div');
      row.className = 'trade-choice';
      row.setAttribute('role', 'presentation');
      const pick = option(ru, 'smartOption', ru);
      pick.id = list.id + '-trade-' + rendered;
      row.append(pick);
      if (specialtyCount && refinedRole !== ru) {
        const refine = option(ru, 'refineTrade', messages()[0] + ' ›');
        refine.id = pick.id + '-refine';
        refine.setAttribute('aria-label', messages()[0] + ' — ' + ru);
        row.append(refine);
      }
      fragment.append(row);
    }
    list.append(fragment);
  }

  function open(parent) {
    clearTimeout(blurTimer);
    active = -1;
    input.removeAttribute('aria-activedescendant');
    refinedRole = parent;
    results = parent ? specialtiesFor(parent) : findProfessions(input.value, professions.length);
    list.replaceChildren();
    rendered = 0;
    appendPage();
    if (!results.length) {
      const empty = document.createElement('p');
      empty.textContent = messages()[1];
      list.append(empty);
    }
    list.hidden = false;
    list.scrollTop = 0;
    wrapper.classList.add('is-open');
    input.setAttribute('aria-expanded', 'true');
    const rect = input.getBoundingClientRect();
    const below = (window.visualViewport?.height || innerHeight) - rect.bottom;
    list.classList.toggle('trade-above', below < 235 && rect.top > below);
  }

  function choose(button) {
    if (!button) return;
    if (button.dataset.refineTrade) {
      const parent = button.dataset.refineTrade;
      input.value = parent + ' ';
      onEdit?.();
      input.focus({ preventScroll: true });
      open(parent);
      return;
    }
    const name = button.dataset.smartOption;
    close();
    input.value = name;
    onSelect(name);
  }

  list.addEventListener('scroll', () => {
    if (rendered < results.length && list.scrollTop + list.clientHeight >= list.scrollHeight - 100) appendPage();
  }, { passive: true });
  list.addEventListener('pointerdown', event => event.preventDefault());
  list.addEventListener('click', event => {
    event.preventDefault();
    choose(event.target.closest('button'));
  });
  input.addEventListener('input', () => { onEdit?.(); open(); });
  input.addEventListener('focus', () => { clearTimeout(blurTimer); open(); });
  input.addEventListener('click', () => { if (list.hidden) open(); });
  input.addEventListener('blur', () => { blurTimer = setTimeout(() => close(true), 140); });
  toggle?.addEventListener('pointerdown', event => event.preventDefault());
  toggle?.addEventListener('click', () => {
    if (!list.hidden) close(true);
    else {
      input.focus({ preventScroll: true });
      if (list.hidden) open();
    }
  });
  input.addEventListener('keydown', event => {
    if (event.isComposing) return;
    if (event.key === 'Escape' && !list.hidden) {
      event.preventDefault();
      close(true);
      return;
    }
    if (event.key === 'Enter' && !list.hidden) {
      event.preventDefault();
      if (active >= 0 || input.value.trim()) choose(list.querySelectorAll('button')[Math.max(active, 0)]);
      return;
    }
    if (!['ArrowDown', 'ArrowUp'].includes(event.key)) return;
    event.preventDefault();
    if (list.hidden) open();
    const step = event.key === 'ArrowDown' ? 1 : -1;
    let buttons = list.querySelectorAll('button');
    if (!buttons.length) return;
    if (active + step >= buttons.length && rendered < results.length) {
      appendPage();
      buttons = list.querySelectorAll('button');
    }
    buttons[active]?.setAttribute('aria-selected', 'false');
    active = Math.max(0, Math.min(buttons.length - 1, active + step));
    buttons[active].setAttribute('aria-selected', 'true');
    input.setAttribute('aria-activedescendant', buttons[active].id);
    buttons[active].scrollIntoView({ block: 'nearest' });
  });
  return { refresh() { if (!list.hidden) open(); } };
}
