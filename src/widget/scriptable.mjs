/* global Alert, Color, DocumentPicker, FileManager, Font, LinearGradient, ListWidget, Point, Script, Size, UITable, UITableRow, URLScheme, config */
import { coverDesigns, defaultCoverDesign } from '../data/cover-designs.ts';
import { startWidgetJourney, importWidgetJourney, widgetSummary, nextWidgetRefresh } from './model.ts';
import { changeJourney, formatJourneyDay, speeds } from '../domain/timeline.ts';
import { catalog, groupCatalog, groups, latestIllustratedRecord } from '../data/catalog.ts';
import { parseState, switchGroup } from '../storage/state.ts';
import { widgetPoster } from './poster.mjs';
import { coverDateImage } from './date-face.mjs';
import { installResources, localImage } from './resources.mjs';
import twiceLogo from './logos/twice.png?inline';
import seventeenLogo from './logos/seventeen.png?inline';
import blackpinkLogo from './logos/blackpink.png?inline';
import itzyLogo from './logos/itzy.png?inline';
import ilifeLogo from './logos/ilife.png?inline';
import iznaLogo from './logos/izna.png?inline';
import iveLogo from './logos/ive.png?inline';
import aespaLogo from './logos/aespa.png?inline';

const stateName = 're-debut-widget-v1.json';
const timezone = () => Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
const httpsAddress = /^https:\/\/(?:[a-z0-9-]+\.)+[a-z0-9-]+(?::[0-9]{1,5})?(?:[/?#][^\s]*)?$/i;
const logos = {
  twice: twiceLogo, seventeen: seventeenLogo, blackpink: blackpinkLogo, itzy: itzyLogo,
  ilife: ilifeLogo, izna: iznaLogo, ive: iveLogo, aespa: aespaLogo
};
const defaultInk = '#282153';

function text(widget, value, font, color = defaultInk, lineLimit = 1) {
  const entry = widget.addText(value);
  entry.font = font;
  entry.textColor = new Color(color);
  entry.lineLimit = lineLimit;
  entry.minimumScaleFactor = 0.74;
}

function scheduleLabel(widget, id, title, wide, ink, settingsUrl) {
  const header = widget.addStack();
  header.layoutHorizontally();
  header.centerAlignContent();
  const source = localImage(logos[id]);
  if (source) {
    const image = header.addImage(source);
    const width = wide ? 18 : 15;
    image.imageSize = id === 'izna' ? new Size(width, width * source.size.height / source.size.width) : new Size(12, 12);
    image.tintColor = new Color(ink);
    if (wide) image.url = settingsUrl;
    image.applyFittingContentMode();
    header.addSpacer(id === 'izna' ? 3 : 5);
  }
  text(header, title, Font.semiboldSystemFont(wide ? 13 : id === 'izna' ? 10.5 : 11), ink);
  header.addSpacer();
}

function pinnedRecord(state) {
  const groupId = state.journey.groupId;
  return catalog.find(item => item.id === state.pinnedRecords[groupId] && item.groupId === groupId);
}

async function renderWidget(state, now, wide) {
  const { journey, webAddress } = state;
  const widget = new ListWidget();
  const settingsUrl = URLScheme.forRunningScript();
  widget.url = webAddress || settingsUrl;

  const summary = widgetSummary(journey, now);
  const pinned = pinnedRecord(state);
  const record = pinned ?? latestIllustratedRecord(summary.items);
  const isBlackMamba = record?.id === 'aespa-black-mamba';
  const dateDrop = isBlackMamba ? 3 : 0;
  widget.setPadding(12, 12, 10 - dateDrop, 12);
  const poster = widgetPoster(record, wide);
  if (poster) {
    widget.backgroundImage = poster.image;
  } else {
    const gradient = new LinearGradient();
    gradient.startPoint = new Point(0, 0);
    gradient.endPoint = new Point(1, 1);
    gradient.colors = [new Color('#eee5ff'), new Color('#f8f6ff'), new Color('#dff5ed')];
    gradient.locations = [0, 0.62, 1];
    widget.backgroundGradient = gradient;
  }
  widget.refreshAfterDate = nextWidgetRefresh(now, summary.clock);
  const first = pinned ?? summary.items[0];
  const prefix = summary.groupName + ' ';
  let title = first?.title ?? '今日暂无日程';
  if (first?.kind === '活动' && title.startsWith(prefix)) title = title.slice(prefix.length);
  const ink = poster?.ink ?? defaultInk;
  scheduleLabel(widget, journey.groupId, title, wide, ink, settingsUrl);
  widget.addSpacer();

  const speed = summary.paused ? '已暂停' : summary.speed + '×';
  const others = summary.items.length - 1;
  const detail = pinned ? '档案记录' : formatJourneyDay(summary.day) + ' · ' + speed + (others > 0 ? ' · +' + others : '');
  if (!wide) {
    text(widget, detail, Font.mediumSystemFont(9), ink);
    widget.addSpacer(4 + dateDrop);
  }
  const dateRow = widget.addStack();
  dateRow.layoutHorizontally();
  const smallAlign = globalThis.REDEBUT_SLEEVE_REVIEW?.[record?.id]?.align ?? 'right';
  if (!wide && smallAlign !== 'left') dateRow.addSpacer();
  if (wide && isBlackMamba) dateRow.addSpacer(10);
  const dateLabel = (pinned?.date ?? summary.date).replace(/-/g, '.');
  const layout = poster?.wideArt ? 'inline' : (coverDesigns[record?.id] ?? defaultCoverDesign)[3];
  const face = record && coverDateImage(record.id, dateLabel, layout, wide, ink, Boolean(poster?.ink));
  if (face) {
    const image = dateRow.addImage(face.image);
    image.imageSize = face.size;
    if (face.ink) image.tintColor = new Color(face.ink);
    image.applyFittingContentMode();
  } else {
    text(dateRow, dateLabel, Font.boldSystemFont(wide ? 23 : 17), ink);
  }
  if (wide) {
    dateRow.addSpacer();
    widget.addSpacer(6);
    text(widget, detail, Font.mediumSystemFont(9), ink);
  } else if (smallAlign !== 'right') dateRow.addSpacer();
  else if (isBlackMamba) dateRow.addSpacer(6);
  return widget;
}

async function showMessage(title, detail) {
  const alert = new Alert();
  alert.title = title;
  alert.message = detail;
  alert.addAction('好');
  await alert.presentAlert();
}

function localStore() {
  const files = FileManager.local();
  const path = files.joinPath(files.documentsDirectory(), stateName);
  return {
    load() {
      if (!files.fileExists(path)) {
        const initial = { journey: startWidgetJourney(Date.now(), timezone()), otherJourneys: {}, webAddress: '', pinnedRecords: {} };
        files.writeString(path, JSON.stringify(initial));
        return initial;
      }
      const saved = JSON.parse(files.readString(path));
      const { journey, otherJourneys } = parseState(JSON.stringify({
        version: 1, journey: saved.journey, otherJourneys: saved.otherJourneys, marks: {}
      }));
      if (!journey) throw new Error('未找到小组件的旅程。');
      const pinnedRecords = Object.fromEntries(Object.entries(saved.pinnedRecords ?? {}).filter(([groupId, id]) =>
        catalog.some(item => item.groupId === groupId && item.id === id)));
      return { journey, otherJourneys, webAddress: httpsAddress.test(saved.webAddress) ? saved.webAddress : '', pinnedRecords };
    },
    save(state) { files.writeString(path, JSON.stringify(state)); }
  };
}

async function pickJourney() {
  const picked = await DocumentPicker.openFile();
  const path = Array.isArray(picked) ? picked[0] : picked;
  if (!path) return null;
  const raw = FileManager.local().readString(path);
  if (typeof raw !== 'string') throw new Error('无法读取这个文件。先将备份保存到「文件」中，再重新选择。');
  return importWidgetJourney(raw.replace(/^\uFEFF/, ''));
}

async function setWebAddress(previous) {
  const alert = new Alert();
  alert.title = '设置网页地址';
  alert.message = '填入已部署的 RE:DEBUT HTTPS 地址。留空时，点按小组件会打开设置。';
  alert.addTextField('https://…', previous);
  alert.addAction('保存');
  alert.addCancelAction('取消');
  if (await alert.presentAlert() < 0) return previous;
  const entered = alert.textFieldValue(0).trim();
  if (entered && !httpsAddress.test(entered)) throw new Error('请输入以 https:// 开头的完整网页地址。');
  return entered;
}

async function pickArchiveRecord(groupId) {
  const search = new Alert();
  search.title = '选择档案记录';
  search.message = '在当前团体的档案中按标题或日期查找。留空可浏览全部记录。';
  search.addTextField('标题或日期', '');
  search.addAction('显示记录');
  search.addCancelAction('取消');
  if (await search.presentAlert() < 0) return;
  const query = search.textFieldValue(0).trim().toLowerCase();
  const dateQuery = query.replace(/\./g, '-');
  const records = groupCatalog(groupId).filter(item =>
    item.title.toLowerCase().includes(query) || item.date.includes(dateQuery)).reverse();
  if (records.length === 0) {
    await showMessage('未找到记录', '试试另一个标题或日期。');
    return;
  }

  const table = new UITable();
  table.showSeparators = true;
  let selected;
  for (const record of records) {
    const row = new UITableRow();
    row.height = 52;
    row.addText(record.title, record.date + ' · ' + record.kind);
    row.onSelect = () => { selected = record; };
    table.addRow(row);
  }
  await table.present();
  return selected;
}

async function configure(state, store) {
  const previous = widgetSummary(state.journey, Date.now());
  const groupId = state.journey.groupId;
  const pinned = pinnedRecord(state);
  const menu = new Alert();
  menu.title = 'RE:DEBUT 小组件';
  menu.message = pinned ? previous.groupName + ' · 固定展示 ' + pinned.title :
    previous.groupName + ' · ' + previous.date + ' · ' + formatJourneyDay(previous.day);
  const selectGroup = (nextGroupId) => switchGroup({ ...state, groupId }, nextGroupId);
  const actions = [
    ['安装或更新图片资源', async () => {
      if (await installResources()) await showMessage('图片资源已就绪', '可以预览小组件，然后返回主屏幕。');
    }],
    ['预览小号', async () => { await (await renderWidget(state, Date.now(), false)).presentSmall(); }],
    ['预览中号', async () => { await (await renderWidget(state, Date.now(), true)).presentMedium(); }],
    ['切换团体', async () => {
      const picker = new Alert();
      picker.title = '切换团体';
      picker.message = '当前团体为 ' + previous.groupName;
      for (const artist of groups) picker.addAction(artist.name);
      picker.addCancelAction('取消');
      const artist = groups[await picker.presentSheet()];
      if (!artist || artist.id === state.journey.groupId) return;
      const next = selectGroup(artist.id);
      store.save({ ...next, journey: next.journey ?? startWidgetJourney(Date.now(), timezone(), artist.id) });
    }],
    ['选择档案记录', async () => {
      const record = await pickArchiveRecord(groupId);
      if (!record) return;
      store.save({ ...state, pinnedRecords: { ...state.pinnedRecords, [groupId]: record.id } });
      await showMessage('已固定展示', record.title + ' · ' + record.date);
    }],
    ...(pinned ? [['跟随历史旅程', async () => {
      const pinnedRecords = { ...state.pinnedRecords };
      delete pinnedRecords[groupId];
      store.save({ ...state, pinnedRecords });
    }]] : []),
    ['导入网页旅程备份', async () => {
      const journey = await pickJourney();
      if (!journey) return;
      store.save({ ...selectGroup(journey.groupId), journey });
      await showMessage('旅程已导入', '小组件会在 iOS 下次刷新时显示更新后的旅程。');
    }],
    [previous.paused ? '恢复旅程' : '暂停旅程', async () =>
      store.save({ ...state, journey: changeJourney(state.journey, Date.now(), { paused: !previous.paused }) })],
    ['切换倍速', async () => {
      const alert = new Alert();
      alert.title = '旅程倍速';
      alert.message = '当前 ' + previous.speed + '×';
      for (const speed of speeds) alert.addAction(speed + '×');
      alert.addCancelAction('取消');
      const choice = await alert.presentAlert();
      const speed = speeds[choice];
      if (speed && speed !== previous.speed) {
        store.save({ ...state, journey: changeJourney(state.journey, Date.now(), { speed }) });
      }
    }],
    ['设置点按打开的网页', async () => store.save({ ...state, webAddress: await setWebAddress(state.webAddress) })]
  ];
  for (const [label] of actions) menu.addAction(label);
  menu.addCancelAction('关闭');
  const action = actions[await menu.presentSheet()];
  if (action) await action[1]();
}

export async function run() {
  try {
    const store = localStore();
    const state = store.load();
    if (config.runsInWidget) {
      Script.setWidget(await renderWidget(state, Date.now(), config.widgetFamily !== 'small'));
    } else {
      await configure(state, store);
    }
  } catch (error) {
    if (config.runsInWidget) {
      const widget = new ListWidget();
      widget.backgroundColor = new Color('#f3edfc');
      widget.setPadding(14, 14, 14, 14);
      text(widget, '点按打开设置', Font.mediumSystemFont(13), '#302645', 2);
      widget.url = URLScheme.forRunningScript();
      Script.setWidget(widget);
    } else {
      await showMessage('小组件设置失败', error instanceof Error ? error.message : String(error));
    }
  } finally {
    Script.complete();
  }
}
