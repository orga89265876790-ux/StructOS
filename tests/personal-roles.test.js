import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeRoles, personalRoleCopy, roleSummary, roleFields, loadRoles, confirmRoles } from '../personal-roles.js';

const tr = key => personalRoleCopy.RU[key];
const roles = ['customer', 'executor', 'supplier'];

test('all eight checkbox combinations render and keep a stable order', () => {
  for (let mask = 0; mask < 8; mask++) {
    const selected = roles.filter((role, i) => mask & (1 << i));
    const html = roleFields([...selected].reverse(), tr);
    assert.equal(html.match(/type="checkbox"/g).length, 3);
    assert.deepEqual([...html.matchAll(/value="(\w+)" checked/g)].map(match => match[1]), selected);
  }
  assert.equal(roleSummary(roles, tr), 'Заказчик, Исполнитель, Поставщик');
});

test('only known activities are accepted, without duplicates', () => {
  assert.deepEqual(normalizeRoles(['supplier', 'customer', 'supplier', 'admin']), ['customer', 'supplier']);
  assert.deepEqual(normalizeRoles('customer'), []);
  assert.deepEqual(normalizeRoles(null), []);
  for (const locale of Object.values(personalRoleCopy)) {
    assert.doesNotMatch(roleFields(roles, key => locale[key]), /undefined/);
  }
});

test('existing registration can seed a role, but an explicit empty choice wins', () => {
  const load = metadata => loadRoles('one', metadata, () => null);
  assert.deepEqual(load({ primary_role: 'Пользователь' }), []);
  assert.deepEqual(load({ primary_role: 'Исполнитель' }), ['executor']);
  assert.deepEqual(load({ primary_role: 'Исполнитель', activity_roles: [] }), []);
  assert.deepEqual(load({ activity_roles: roles }), roles);
});

test('drafts are isolated and a late server response cannot remove newer choices', () => {
  const storage = new Map([['structos-activity-roles-v1:one', JSON.stringify(roles)]]);
  const read = key => JSON.parse(storage.get(key) || 'null');
  const api = { getItem: key => storage.get(key), removeItem: key => storage.delete(key) };
  assert.deepEqual(loadRoles('one', {}, read), roles);
  assert.deepEqual(loadRoles('two', {}, read), []);
  confirmRoles('one', ['customer'], api);
  assert.deepEqual(loadRoles('one', {}, read), roles);
  confirmRoles('one', roles, api);
  assert.equal(storage.size, 0);
});

test('both personal data forms use the official StructOS channels in TG, MAX order', async () => {
  const { readFile } = await import('node:fs/promises');
  const html = await readFile(new URL('../dashboard.html', import.meta.url), 'utf8');
  const links = html.match(/<div [^>]*data-structos-channels>([\s\S]*?)<\/div>/)[1];
  const anchors = [...links.matchAll(/<a ([^>]+)>[\s\S]*?<strong data-i18n="([^"]+)">([^<]+)<\/strong>/g)];
  assert.deepEqual(anchors.map(([, attrs]) => attrs.match(/href="([^"]+)"/)[1]),
    ['https://t.me/structOS', 'https://max.ru/channel_StructOS']);
  assert.deepEqual(anchors.map(([, , key]) => tr(key)), ['TG канал', 'MAX канал']);
  for (const [, attrs, key, label] of anchors) {
    assert.match(attrs, /target="_blank"/);
    assert.match(attrs, /rel="noopener noreferrer"/);
    assert.equal(label, tr(key));
    for (const locale of Object.values(personalRoleCopy)) assert.ok(locale[key]);
  }
});
