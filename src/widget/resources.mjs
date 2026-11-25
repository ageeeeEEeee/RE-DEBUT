/* global Data, DocumentPicker, FileManager, config, __WIDGET_RESOURCE_ID__, __WIDGET_RESOURCE_COUNT__ */
const folderName = 're-debut-artwork';
const resourceId = __WIDGET_RESOURCE_ID__;

function directory(files) {
  return files.joinPath(files.documentsDirectory(), folderName);
}

export function localImage(name) {
  if (!name) return undefined;
  const files = FileManager.local();
  const path = files.joinPath(directory(files), name);
  try {
    return files.fileExists(path) ? files.readImage(path) : undefined;
  } catch {
    return undefined;
  }
}

export async function installResources() {
  if (config.runsInWidget) return false;
  const selected = await DocumentPicker.openFile();
  const path = Array.isArray(selected) ? selected[0] : selected;
  if (!path) return false;
  const files = FileManager.local();
  const pack = JSON.parse(files.readString(path).replace(/^\uFEFF/, ''));
  if (pack?.id !== resourceId || !Array.isArray(pack.images) || pack.images.length !== __WIDGET_RESOURCE_COUNT__) {
    throw new Error('请选择与这份脚本一起下载的 re-debut-artwork.json。');
  }
  const seen = new Set();
  for (const [name, encoded] of pack.images) {
    if (!/^[0-9a-f]{64}\.(?:png|jpeg|webp)$/.test(name) || seen.has(name) || typeof encoded !== 'string' || !encoded.length) {
      throw new Error('图片资源包不完整，请重新选择。');
    }
    seen.add(name);
  }
  const root = directory(files);
  files.createDirectory(root, true);
  const temporary = files.joinPath(root, 'import-' + Date.now() + '-' + Math.random().toString(36).slice(2));
  try {
    for (const [name, encoded] of pack.images) {
      const data = Data.fromBase64String(encoded);
      if (!data) throw new Error('图片数据无法读取，请重新下载资源包。');
      files.write(temporary, data);
      files.move(temporary, files.joinPath(root, name));
    }
  } finally {
    if (files.fileExists(temporary)) files.remove(temporary);
  }
  return true;
}
