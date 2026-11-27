import test from 'node:test';
import assert from 'node:assert/strict';
import { readdir, readFile, realpath, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../skills/eye-candy-motion/', import.meta.url));

async function* filesBelow(directory) {
  for (const item of await readdir(directory, { withFileTypes: true })) {
    const name = path.join(directory, item.name);
    if (item.isDirectory()) yield* filesBelow(name);
    else yield name;
  }
}

test('installed guides resolve every local resource inside the portable skill', async () => {
  const packageRoot = await realpath(root);
  for await (const file of filesBelow(root)) {
    if (!file.endsWith('.md')) continue;
    const content = await readFile(file, 'utf8');
    for (const match of content.matchAll(/\[[^\]]*\]\(([^)\s]+)\)/g)) {
      const target = match[1].split('#')[0];
      if (!target || /^https?:\/\//.test(target)) continue;
      const resource = await realpath(path.resolve(path.dirname(file), decodeURIComponent(target)));
      const relative = path.relative(packageRoot, resource);
      assert.ok(!path.isAbsolute(relative) && !relative.split(path.sep).includes('..'), target);
      assert.ok((await stat(resource)).isFile(), target);
    }
  }
});

test('an installed copy includes the project and upstream license notices', async () => {
  const project = await readFile(path.join(root, 'LICENSE.txt'), 'utf8');
  const upstream = await readFile(path.join(root, 'assets/pump-cutaway/vendor/LICENSE'), 'utf8');
  const notice = await readFile(path.join(root, 'assets/pump-cutaway/NOTICE.md'), 'utf8');
  for (const license of [project, upstream]) assert.match(license, /Permission is hereby granted/);
  assert.match(upstream, /three\.js authors/i);
  assert.match(notice, /https:\/\/registry\.npmjs\.org\/three\/0\.180\.0/);
});
