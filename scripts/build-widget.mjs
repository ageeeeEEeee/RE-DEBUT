import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { build } from 'vite';

const entry = fileURLToPath(new URL('../src/widget/scriptable.mjs', import.meta.url));
const destination = new URL('../public/re-debut-widget.js', import.meta.url);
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
await writeFile(destination, '// RE:DEBUT v' + version + ' · iPhone Scriptable 主屏幕小组件 · MIT\n' + chunk.code, 'utf8');
