import { build } from 'esbuild';
import { zipSync } from 'fflate';
import { readFile, rm, mkdir, writeFile } from 'node:fs/promises';
import assert from 'node:assert/strict';

const read = path => readFile(path, 'utf8');
const pkg = JSON.parse(await read('package.json'));
const manifest = JSON.parse(await read('public/manifest.json'));
const { major, minor, patch } = manifest.version;
assert.equal(pkg.version, `${major}.${minor}.${patch}`);
assert.equal(pkg.name, manifest.id);
assert.equal(pkg.author, manifest.author);

await rm('PluginZip.zip', { force: true });
await rm('dist', { recursive: true, force: true });
await mkdir('dist');
const files = {};
for (const name of ['manifest.json', 'index.html', 'App.css', 'logo.svg', 'logo.png', 'screenshot.png', 'dark.png']) {
  files[name] = await readFile(`public/${name}`);
}
// Public assets sit beside the README in the installation ZIP.
files['LICENSE.txt'] = await readFile('LICENSE.txt');
files['README.md'] = Buffer.from((await read('README.md')).replaceAll('](public/', ']('));
let notices = await read('THIRD-PARTY.txt');
for (const name of ['react', 'react-dom', 'scheduler', 'object-assign', 'mitt', 'nanoid', 'underscore', 'zod']) {
  const file = name === 'object-assign' ? 'license' : 'LICENSE';
  notices += `\n${name}\n${await read(`node_modules/${name}/${file}`)}\n`;
}
files['THIRD-PARTY.txt'] = Buffer.from(notices);
const result = await build({
  entryPoints: ['src/widgets/index.ts', 'src/widgets/preview.tsx'],
  outdir: 'dist', bundle: true, write: false, platform: 'browser', format: 'iife',
  define: { 'process.env.NODE_ENV': '"production"' },
  target: 'es2020', minify: true, legalComments: 'inline',
});
for (const output of result.outputFiles) files[output.path.split(/[\\/]/).pop()] = output.contents;
for (const [name, data] of Object.entries(files)) await writeFile(`dist/${name}`, data);
await writeFile('PluginZip.zip', zipSync(files, { level: 9 }));
console.log('Built PluginZip.zip:', Object.keys(files).join(', '));
