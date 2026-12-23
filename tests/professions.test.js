import test from 'node:test';
import assert from 'node:assert/strict';
import { findProfessions, professions, specialtiesFor } from '../professions.js';

const first = query => findProfessions(query, 1)[0]?.ru;
const titles = rows => rows.map(p => p.ru);

test('all catalog entries fit the passport and are unique after normalization', () => {
  const keys = titles(professions).map(name => name.toLowerCase().replaceAll('ё', 'е').replace(/[^а-яa-z0-9]+/gu, ' ').trim());
  assert.equal(new Set(keys).size, professions.length);
  for (const { ru } of professions) {
    assert.ok(ru.length > 1 && ru.length <= 140 && ru.trim() === ru);
    assert.doesNotMatch(ru, /undefined|\s{2}|\|/);
  }
  assert.deepEqual(findProfessions('', professions.length), professions);
});

test('general foreman and named crews are the first four selectable options', () => {
  const expected = ['Прораб', 'Прораб отделочников', 'Прораб общестроительных работ', 'Прораб электромонтажников'];
  assert.deepEqual(titles(findProfessions('прораб', 4)), expected);
  assert.deepEqual(titles(specialtiesFor('Прораб').slice(0, 4)), expected);
  for (const name of expected) assert.equal(first(name), name);
});

test('narrowing keeps the general option and includes all direct specialties beyond page one', () => {
  for (const { ru, specialtyCount } of professions.filter(p => p.specialtyCount)) {
    const choices = specialtiesFor(ru);
    assert.equal(choices[0].ru, ru);
    assert.equal(choices.length, specialtyCount + 1, ru);
  }
  assert.ok(specialtiesFor('Прораб').length > 100);
  assert.ok(findProfessions('Прораб', professions.length).length > 40);
  assert.deepEqual(specialtiesFor('Нет такой должности'), []);
});

test('job titles and disciplines can be combined in different orders', () => {
  for (const [query, expected] of [
    ['отделочных работ прораб', 'Прораб отделочников'],
    ['прораб электрика', 'Прораб электромонтажников'],
    ['прораб общестрой', 'Прораб общестроительных работ'],
    ['производитель работ', 'Прораб'],
    ['нач участка овик', 'Начальник участка монтажа ОВиК'],
    ['начальник участка электрика', 'Начальник участка электромонтажных работ'],
    ['бригадир отделка', 'Бригадир отделочников'],
    ['мастер электрики', 'Мастер электромонтажных работ'],
    ['инженер пто электрика', 'Инженер ПТО по электромонтажным работам'],
    ['ГИП', 'Главный инженер проекта'],
    ['гап', 'Главный архитектор проекта'],
    ['прораб скуд', 'Прораб по монтажу СКУД'],
    ['ПТО СКУД', 'Инженер ПТО по монтажу СКУД'],
    ['TIG', 'Сварщик-аргонщик'],
    ['машинист мини экскаватора', 'Машинист мини-экскаватора'],
    ['prorab', 'Прораб'], ['ghjhf,', 'Прораб'], ['проаб', 'Прораб']
  ]) assert.equal(first(query), expected, query);
  assert.ok(!findProfessions('нач участка овик').some(({ ru }) => ru.includes('лифт')));
  assert.deepEqual(findProfessions('несуществующаяспециальность'), []);
});

test('management, engineering and trade roles can be selected both generally and specifically', () => {
  for (const role of ['Генеральный директор', 'Руководитель проекта', 'Главный инженер', 'Главный энергетик',
    'Начальник участка', 'Начальник ПТО', 'Старший прораб', 'Бригадир', 'Мастер', 'Инженер ПТО', 'Геодезист',
    'Электромонтажник', 'Сварщик', 'Машинист', 'Сантехник', 'Плиточник', 'Кровельщик', 'Реставратор']) {
    assert.equal(first(role), role);
    const choices = specialtiesFor(role);
    assert.ok(choices.length > 1, role);
    assert.equal(first(choices.at(-1).ru), choices.at(-1).ru);
  }
});
