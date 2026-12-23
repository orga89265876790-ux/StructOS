import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

test('landing links follow the four statistics and precede the commercial proposal', async () => {
  const page = await readFile(new URL('../index.html', import.meta.url), 'utf8');
  const section = page.match(/<section class="stats"[^>]*>([\s\S]*?)<\/section>\s*<nav class="landing-channels"[^>]*>([\s\S]*?)<\/nav>\s*<section class="proposal-lead"/);
  assert.ok(section);
  assert.equal(section[1].match(/class="stat-card"/g).length, 4);
  const links = [...section[2].matchAll(/<a ([^>]+)>([\s\S]*?)<\/a>/g)];
  assert.deepEqual(links.map(([, attrs, body]) => {
    assert.match(attrs, /target="_blank"/);
    assert.match(attrs, /rel="noopener noreferrer"/);
    return [attrs.match(/href="([^"]+)"/)[1], body.match(/<strong[^>]*>([^<]+)<\/strong>/)[1]];
  }), [['https://t.me/structOS', 'TG канал'], ['https://max.ru/channel_StructOS', 'MAX канал']]);
});
