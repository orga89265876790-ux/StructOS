// These describe the user's activities. They never grant account permissions.
const roles = ['customer', 'executor', 'supplier'];

export const personalRoleCopy = {
  RU: {
    structosTgChannel: 'TG канал', structosMaxChannel: 'MAX канал',
    activityRoles: 'Кем вы являетесь?', roleHint: 'Можно выбрать один или несколько вариантов',
    activity_customer: 'Заказчик', activity_executor: 'Исполнитель', activity_supplier: 'Поставщик'
  },
  EN: {
    structosTgChannel: 'TG channel', structosMaxChannel: 'MAX channel',
    activityRoles: 'What is your role?', roleHint: 'Select one or more options',
    activity_customer: 'Customer', activity_executor: 'Contractor', activity_supplier: 'Supplier'
  },
  KY: {
    structosTgChannel: 'TG каналы', structosMaxChannel: 'MAX каналы',
    activityRoles: 'Сиз кимсиз?', roleHint: 'Бир же бир нече вариантты тандасаңыз болот',
    activity_customer: 'Буюртмачы', activity_executor: 'Аткаруучу', activity_supplier: 'Жеткирүүчү'
  },
  TJ: {
    structosTgChannel: 'Канали TG', structosMaxChannel: 'Канали MAX',
    activityRoles: 'Шумо кистед?', roleHint: 'Як ё якчанд вариантро интихоб карда метавонед',
    activity_customer: 'Фармоишгар', activity_executor: 'Иҷрокунанда', activity_supplier: 'Таъминкунанда'
  }
};

export function normalizeRoles(values) {
  return Array.isArray(values) ? roles.filter(role => values.includes(role)) : [];
}

export function roleSummary(values, tr) {
  return normalizeRoles(values).map(role => tr('activity_' + role)).join(', ');
}

export function roleFields(values, tr) {
  const selected = normalizeRoles(values);
  return `<fieldset class="personal-roles">
    <legend>${tr('activityRoles')}</legend>
    <p>${tr('roleHint')}</p>
    <div>${roles.map(role => `<label>
      <input type="checkbox" name="activityRoles" data-activity-role value="${role}"${selected.includes(role) ? ' checked' : ''}>
      <span>${tr('activity_' + role)}</span>
    </label>`).join('')}</div>
  </fieldset>`;
}

// Retain unsaved choices across reloads, isolated by the signed-in user.
const draftKey = owner => 'structos-activity-roles-v1:' + owner;

export function loadRoles(owner, metadata, readJSON) {
  const draft = readJSON(draftKey(owner), null);
  if (Array.isArray(draft)) return normalizeRoles(draft);
  if (Array.isArray(metadata.activity_roles)) return normalizeRoles(metadata.activity_roles);
  return roles.filter(role => personalRoleCopy.RU['activity_' + role] === metadata.primary_role);
}

export function confirmRoles(owner, values, storage) {
  const key = draftKey(owner);
  if (storage.getItem(key) === JSON.stringify(values)) storage.removeItem(key);
}

// Reuse the profile's channel links, including their destinations and icons.
function addChannelLinks(scope) {
  const source = document.querySelector('[data-structos-channels]');
  const fields = scope.querySelector('.personal-roles');
  if (!source || !fields || scope.querySelector('.personal-channels')) return;
  const links = source.cloneNode(true);
  links.removeAttribute('data-structos-channels');
  links.classList.add('personal-channels');
  for (const link of links.querySelectorAll('a')) {
    link.removeAttribute('aria-label');
  }
  fields.after(links);
}

export function bindRoleFields(scope, owner, onChange) {
  addChannelLinks(scope);
  const inputs = [...scope.querySelectorAll('[data-activity-role]')];
  function update() {
    const selected = normalizeRoles(inputs.filter(input => input.checked).map(input => input.value));
    localStorage.setItem(draftKey(owner), JSON.stringify(selected));
    // The profile dialog can close without re-rendering the underlying passport.
    for (const input of document.querySelectorAll('[data-activity-role]')) {
      input.checked = selected.includes(input.value);
    }
    onChange(selected);
  }
  for (const input of inputs) input.addEventListener('change', update);
}
