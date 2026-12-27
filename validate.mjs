import { readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';

// SDK 0.0.46's browser bundle expects self. Its CLI resolves paths from Git.
globalThis.self = globalThis;
const { default: sdk } = await import('@remnote/plugin-sdk');
const result = sdk.parseManifest(JSON.parse(await readFile('public/manifest.json', 'utf8')));
assert.ok(result.success, JSON.stringify(result.errors));
for (const file of ['README.md', 'public/logo.svg']) assert.ok((await readFile(file, 'utf8')).trim(), file);
for (const file of ['public/logo.png', 'public/screenshot.png', 'public/dark.png']) {
  const header = (await readFile(file)).subarray(0, 8);
  assert.ok(header.equals(Buffer.from('89504e470d0a1a0a', 'hex')), file);
}
console.log('SDK manifest OK, README, logo and screenshots present');
