import { readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';

// SDK 0.0.46's browser bundle expects self. Its CLI resolves paths from Git.
globalThis.self = globalThis;
const { default: sdk } = await import('@remnote/plugin-sdk');
const result = sdk.parseManifest(JSON.parse(await readFile('public/manifest.json', 'utf8')));
assert.ok(result.success, JSON.stringify(result.errors));
for (const file of ['README.md', 'public/logo.svg', 'public/palettes.svg']) assert.ok((await readFile(file, 'utf8')).trim(), file);
console.log('SDK manifest OK, README and both SVGs present');
