/* global Alert, Color, Data, DocumentPicker, FileManager, Font, Image, LinearGradient, ListWidget, Point, Script, Size, URLScheme, config */
import { startWidgetJourney, importWidgetJourney, widgetSummary, nextWidgetRefresh } from './model.ts';
import { changeJourney, speeds } from '../domain/timeline.ts';
import { groups } from '../data/catalog.ts';
import { parseState, switchGroup } from '../storage/state.ts';
import { halftone } from '../domain/halftone.ts';
import { widgetPoster } from './poster.mjs';
import twiceLogo from './logos/twice.png?inline';
import seventeenLogo from './logos/seventeen.png?inline';
import blackpinkLogo from './logos/blackpink.png?inline';
import itzyLogo from './logos/itzy.png?inline';
import ilifeLogo from './logos/ilife.png?inline';

const stateName = 're-debut-widget-v1.json';
const timezone = () => Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
const httpsAddress = /^https:\/\/(?:[a-z0-9-]+\.)+[a-z0-9-]+(?::[0-9]{1,5})?(?:[/?#][^\s]*)?$/i;
const logos = { twice: twiceLogo, seventeen: seventeenLogo, blackpink: blackpinkLogo, itzy: itzyLogo, ilife: ilifeLogo };

function text(widget, value, font, color = halftone.indigo, lineLimit = 1) {
  const entry = widget.addText(value);
  entry.font = font;
  entry.textColor = new Color(color);
  entry.lineLimit = lineLimit;
  entry.minimumScaleFactor = 0.74;
}

function label(stack) {
  const card = stack.addStack();
  card.backgroundColor = new Color(halftone.paper, .97);
  card.cornerRadius = 7;
  card.setPadding(4, 7, 4, 7);
  return card;
}

function groupLabel(widget, id, name) {
  const header = widget.addStack();
  header.layoutHorizontally();
  const group = label(header);
  group.layoutHorizontally();
  group.centerAlignContent();
  const source = logos[id];
  if (source) {
    const image = group.addImage(Image.fromData(Data.fromBase64String(source.split(',')[1])));
    image.imageSize = new Size(12, 12);
    image.applyFittingContentMode();
    group.addSpacer(5);
  }
  text(group, name, Font.semiboldSystemFont(12));
  header.addSpacer();
}

async function renderWidget(journey, now, wide, webAddress) {
  const widget = new ListWidget();
  widget.setPadding(10, 10, 10, 10);
  widget.url = webAddress || URLScheme.forRunningScript();

  const summary = widgetSummary(journey, now);
  const artwork = summary.items.filter(item => item.artwork).at(-1)?.artwork;
  const poster = await widgetPoster(artwork, wide);
  if (poster) {
    widget.backgroundImage = poster;
  } else {
    const gradient = new LinearGradient();
    gradient.startPoint = new Point(0, 0);
    gradient.endPoint = new Point(1, 1);
    gradient.colors = [new Color('#eee5ff'), new Color('#f8f6ff'), new Color('#dff5ed')];
    gradient.locations = [0, 0.62, 1];
    widget.backgroundGradient = gradient;
  }
  widget.refreshAfterDate = nextWidgetRefresh(now, summary.clock);
  groupLabel(widget, journey.groupId, summary.groupName);
  widget.addSpacer();

  const footer = widget.addStack();
  if (wide) {
    footer.layoutHorizontally();
    footer.bottomAlignContent();
  } else {
    footer.layoutVertically();
  }
  const details = label(footer);
  details.layoutVertically();
  const first = summary.items[0];
  text(details, first?.title ?? '今日暂无收录记录', Font.semiboldSystemFont(wide ? 13 : 11));
  details.addSpacer(2);
  const speed = summary.paused ? '已暂停' : summary.speed + '×';
  const others = summary.items.length - 1;
  text(details, '第 ' + summary.day + ' 天 · ' + speed + (others > 0 ? ' · +' + others : ''),
    Font.mediumSystemFont(9), '#544966');

  let dateRow;
  if (wide) {
    footer.addSpacer(8);
    footer.addSpacer();
    dateRow = footer;
  } else {
    footer.addSpacer(4);
    dateRow = footer.addStack();
    dateRow.layoutHorizontally();
    dateRow.addSpacer();
  }
  const date = label(dateRow);
  text(date, summary.date.replace(/-/g, '.'), Font.boldMonospacedSystemFont(wide ? 22 : 17));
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
        const initial = { journey: startWidgetJourney(Date.now(), timezone()), otherJourneys: {}, webAddress: '' };
        files.writeString(path, JSON.stringify(initial));
        return initial;
      }
      const saved = JSON.parse(files.readString(path));
      const { journey, otherJourneys } = parseState(JSON.stringify({
        version: 1, journey: saved.journey, otherJourneys: saved.otherJourneys, marks: {}
      }));
      if (!journey) throw new Error('未找到小组件的旅程。');
      return { journey, otherJourneys, webAddress: httpsAddress.test(saved.webAddress) ? saved.webAddress : '' };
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

async function configure(state, store) {
  const previous = widgetSummary(state.journey, Date.now());
  const menu = new Alert();
  menu.title = 'RE:DEBUT 小组件';
  menu.message = previous.groupName + ' · ' + previous.date + ' · 旅程第 ' + previous.day + ' 天';
  const selectGroup = (groupId) => switchGroup({ ...state, groupId: state.journey.groupId }, groupId);
  const actions = [
    ['预览小号', async () => { await (await renderWidget(state.journey, Date.now(), false, state.webAddress)).presentSmall(); }],
    ['预览中号', async () => { await (await renderWidget(state.journey, Date.now(), true, state.webAddress)).presentMedium(); }],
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
      Script.setWidget(await renderWidget(state.journey, Date.now(), config.widgetFamily !== 'small', state.webAddress));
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
