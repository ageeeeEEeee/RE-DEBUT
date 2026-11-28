import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';

const [runtime, resources] = await Promise.all([
  readFile(new URL('../public/re-debut-widget.js', import.meta.url), 'utf8'),
  readFile(new URL('../public/re-debut-artwork.json', import.meta.url), 'utf8'),
]);
const pack = JSON.parse(resources);
const hash = data => createHash('sha256').update(data).digest('hex');
const names = new Set();
for (const [name, encoded] of pack.images) {
  if (names.has(name) || !/^[0-9a-f]{64}\.(jpeg|png|webp)$/.test(name) ||
      hash(Buffer.from(encoded, 'base64')) !== name.split('.')[0]) {
    throw Error('Invalid artwork: ' + name);
  }
  names.add(name);
}
if (!names.size || pack.id !== hash([...names].sort().join('\n')) || !runtime.includes(pack.id)) {
  throw Error('Widget and artwork do not match');
}

// This function runs inside Scriptable. The Home Screen gets only the
// original lightweight runtime. The installer is opened once inside the app.
async function install(script, images) {
  const alert = new Alert();
  try {
    if (!config.runsInApp) throw Error('请在 Scriptable 应用中点一下安装脚本。');
    const files = FileManager.local();
    const folder = files.joinPath(files.documentsDirectory(), 're-debut-artwork');
    files.createDirectory(folder, true);
    for (const [name, encoded] of images) {
      const path = files.joinPath(folder, name);
      if (files.fileExists(path) && files.read(path)?.toBase64String() === encoded) continue;
      files.write(path, Data.fromBase64String(encoded));
      if (files.read(path)?.toBase64String() !== encoded) throw Error('图片保存失败，请再次运行安装脚本。');
    }

    const ownPath = module.filename;
    if (!ownPath || !ownPath.includes('/')) throw Error('请先将安装脚本添加到 Scriptable，再从脚本列表运行。');
    const directory = ownPath.slice(0, ownPath.lastIndexOf('/'));
    const library = files.isFileStoredIniCloud(ownPath) ? FileManager.iCloud() : files;
    const base = 'RE-DEBUT 主屏幕';
    let name = base;
    let suffix = 1;
    while (true) {
      const path = library.joinPath(directory, name + '.js');
      if (!library.fileExists(path)) {
        library.writeString(path, script);
        if (library.readString(path) !== script) throw Error('小组件脚本保存失败，请重试。');
        break;
      }
      if (library.isFileStoredIniCloud(path)) await library.downloadFileFromiCloud(path);
      if (library.readString(path) === script) break;
      name = base + ' ' + (++suffix);
    }
    alert.title = '小组件已就绪';
    alert.message = '图片已安装。已有 v0.25.2 小组件可等主屏幕刷新。首次添加时，选择 Scriptable 小组件，在 Script 一栏选「' + name + '」。';
  } catch (error) {
    alert.title = '安装未完成';
    alert.message = String(error.message || error);
  }
  alert.addAction('好');
  await alert.presentAlert();
  Script.complete();
}

const output = resolve(process.argv[2] || 'RE-DEBUT-iPhone.scriptable');
await writeFile(output, JSON.stringify({
  name: 'RE-DEBUT 离线安装',
  icon: { color: 'deep-purple', glyph: 'music' },
  always_run_in_app: true,
  share_sheet_inputs: [],
  script: 'await (' + install.toString() + ')(' + JSON.stringify(runtime) + ',' + JSON.stringify(pack.images) + ');',
}));
console.log(output, names.size + ' images');
