import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { build } from 'vite';
import { createHash } from 'node:crypto';

const entry = fileURLToPath(new URL('../src/widget/scriptable.mjs', import.meta.url));
const destination = new URL('../public/re-debut-widget.js', import.meta.url);
const licenseDirectory = new URL('../src/assets/fonts/cover-dates/licenses/', import.meta.url);
const projectLicense = await readFile(new URL('../LICENSE', import.meta.url), 'utf8');
const licenseFiles = (await readdir(licenseDirectory)).sort();
const sourceLicenses = await Promise.all(licenseFiles.map(async name =>
  name + '\n\n' + (await readFile(new URL(name, licenseDirectory), 'utf8')).replaceAll('\r\n', '\n').trim()
));
const notices = [
  'RE:DEBUT cover date typefaces',
  'Numeral outlines were subsetted and adapted to each cover. Licenses from the upstream projects follow.',
  projectLicense.replaceAll('\r\n', '\n').trim(),
  ...sourceLicenses
].join('\n\n---\n\n');
const { version } = JSON.parse(await readFile(new URL('../package.json', import.meta.url), 'utf8'));
const output = await build({
  configFile: false,
  publicDir: false,
  logLevel: 'warn',
  build: {
    write: false,
    target: 'safari15.4',
    minify: false,
    lib: { entry, name: 'ReDebutWidget', formats: ['iife'] },
    rollupOptions: { output: { footer: 'await ReDebutWidget.run();' } }
  }
});
const bundle = Array.isArray(output) ? output[0] : output;
const chunk = bundle?.output.find(item => item.type === 'chunk' && item.isEntry);
if (!chunk) throw new Error('Scriptable bundle not produced');
await mkdir(new URL('../public/', import.meta.url), { recursive: true });
await writeFile(new URL('../public/licenses/cover-dates-NOTICES.txt', import.meta.url), notices + '\n', 'utf8');
const header = '// RE:DEBUT v' + version + ' · iPhone Scriptable 主屏幕小组件\n';
// Collect only artwork that survived Rollup tree-shaking. Scriptable's Home
// Screen process should never have to parse the entire image library.
const images = new Map();
const digest = data => createHash('sha256').update(data).digest('hex');
const script = chunk.code.replace(/"data:image\/(png|jpeg|webp);base64,([A-Za-z0-9+/=]+)"/g,
  (_, type, encoded) => {
    const name = digest(Buffer.from(encoded, 'base64')) + '.' + type;
    images.set(name, encoded);
    return JSON.stringify(name);
  });
if (!images.size || script.includes('data:image/')) throw new Error('Unexpected widget image encoding');
const id = digest([...images.keys()].sort().join('\n'));
const runtime = script.replaceAll('__WIDGET_RESOURCE_ID__', JSON.stringify(id))
  .replaceAll('__WIDGET_RESOURCE_COUNT__', String(images.size));
await writeFile(new URL('../public/re-debut-artwork.json', import.meta.url), JSON.stringify({ id, images: [...images] }), 'utf8');
await writeFile(destination, header + '/*\n' + notices.replaceAll('*/', '* /') + '\n*/\n' + runtime, 'utf8');
