import { isDay } from '../domain/timeline.ts';
import type { ImportMode } from '../app/ImportTypes.ts';
import { artworkById } from './artwork.ts';
import { blackpinkReleases, itzyReleases, seventeenReleases } from './group-releases.ts';
import { earlyIlifeMembers, ilifeReleases } from './ilife-releases.ts';
import { iznaDebutMembers, iznaMembers, iznaReleases } from './izna-releases.ts';
import { aespaReleases, iveReleases } from './ive-aespa-releases.ts';

export const group = {
  id: 'twice', name: 'TWICE', debut: '2015-10-20', region: '韩国', type: '女子组合',
  members: ['NAYEON', 'JEONGYEON', 'MOMO', 'SANA', 'JIHYO', 'MINA', 'DAHYUN', 'CHAEYOUNG', 'TZUYU']
};
const blackpink = { id: 'blackpink', name: 'BLACKPINK', debut: '2016-08-08', region: '韩国', type: '女子组合',
  members: ['JISOO', 'JENNIE', 'ROSÉ', 'LISA'] };
const itzy = { id: 'itzy', name: 'ITZY', debut: '2019-02-12', region: '韩国', type: '女子组合',
  members: ['YEJI', 'LIA', 'RYUJIN', 'CHAERYEONG', 'YUNA'] };
const seventeen = { id: 'seventeen', name: 'SEVENTEEN', debut: '2015-05-26', region: '韩国', type: '男子组合',
  members: ['S.COUPS', 'JEONGHAN', 'JOSHUA', 'JUN', 'HOSHI', 'WONWOO', 'WOOZI', 'THE 8', 'MINGYU', 'DK', 'SEUNGKWAN', 'VERNON', 'DINO'] };
const ilife = { id: 'ilife', name: 'iLiFE!', debut: '2020-07-19', region: '日本', type: '女子组合',
  members: ['あいす', '空詩かれん', '心花りり', '福丸うさ', '若葉のあ', '虹羽みに', '小熊まむ', '純嶺みき', '真守みゅう', ...earlyIlifeMembers] };
const izna = { id: 'izna', name: 'izna', debut: '2024-11-25', region: '韩国', type: '女子组合', members: iznaDebutMembers };
const ive = { id: 'ive', name: 'IVE', debut: '2021-12-01', region: '韩国', type: '女子组合',
  members: ['YUJIN', 'GAEUL', 'REI', 'WONYOUNG', 'LIZ', 'LEESEO'] };
const aespa = { id: 'aespa', name: 'aespa', debut: '2020-11-17', region: '韩国', type: '女子组合',
  members: ['KARINA', 'GISELLE', 'WINTER', 'NINGNING'] };
export const groups = [group, seventeen, blackpink, itzy, ilife, izna, ive, aespa];
export const builtInGroups = groups.slice();
export type Group = typeof group;
export const findGroup = (id: unknown) => groups.find(entry => entry.id === id);
export const kinds = ['专辑', '单曲', '影像', '活动'] as const;
type Kind = typeof kinds[number];
type Row = [id: string, date: string, title: string, kind: Kind, source: string, member?: string, description?: string];
const jp = 'https://www.twicejapan.com/discography/';
const rows: Row[] = [
  ['story-begins', '2015-10-20', 'THE STORY BEGINS', '专辑', 'https://twice.jype.com/discography/jqpvqq2k', undefined, 'TWICE 发行出道迷你专辑，主打曲为《Like OOH-AHH》。'],
  ['page-two', '2016-04-25', 'PAGE TWO', '专辑', 'https://twice.jype.com/discography/yw7w9t50', undefined, '第二张迷你专辑，主打曲为《CHEER UP》。'],
  ['lane-one', '2016-10-24', 'TWICEcoaster : LANE 1', '专辑', 'https://twice.jype.com/discography/lef4i7ot'],
  ['lane-two', '2017-02-20', 'TWICEcoaster : LANE 2', '专辑', 'https://twice.jype.com/discography/z54kph06'],
  ['signal', '2017-05-15', 'SIGNAL', '专辑', 'https://twice.jype.com/discography/cipjnact'],
  ['twice-jp', '2017-06-28', '#TWICE', '专辑', 'https://www.twicejapan.com/discography/detail/13/', undefined, 'TWICE 在日本发行的出道精选专辑。'],
  ['twicetagram', '2017-10-30', 'twicetagram', '专辑', 'https://twice.jype.com/discography/cpzs0rno'],
  ['merry-happy', '2017-12-11', 'Merry & Happy', '专辑', 'https://twice.jype.com/discography/hu3q4v3u'],
  ['what-is-love', '2018-04-09', 'What is Love?', '专辑', 'https://twice.jype.com/discography/qcczo1so'],
  ['wake-me-up', '2018-05-16', 'Wake Me Up', '单曲', 'https://www.twicejapan.com/discography/detail/20/'],
  ['summer-nights', '2018-07-09', 'Summer Nights', '专辑', 'https://twice.jype.com/discography/7gkmbgb3'],
  ['yes-or-yes', '2018-11-05', 'YES or YES', '专辑', 'https://twice.jype.com/discography/tp6h5wwe'],
  ['year-of-yes', '2018-12-12', 'The year of "YES"', '专辑', 'https://twice.jype.com/discography/gkkqf2fu'],
  ['fancy-you', '2019-04-22', 'FANCY YOU', '专辑', 'https://twice.jype.com/discography/dwedyf51'],
  ['happy-happy', '2019-07-17', 'HAPPY HAPPY', '单曲', 'https://www.twicejapan.com/discography/detail/33/'],
  ['breakthrough', '2019-07-24', 'Breakthrough', '单曲', 'https://www.twicejapan.com/discography/detail/34/'],
  ['feel-special', '2019-09-23', 'Feel Special', '专辑', 'https://twice.jype.com/discography/l0pfxbun'],
  ['more-and-more', '2020-06-01', 'MORE & MORE', '专辑', 'https://twice.jype.com/discography/4rqihebg'],
  ['fanfare', '2020-07-08', 'Fanfare', '单曲', 'https://www.twicejapan.com/discography/detail/42/'],
  ['twice-three', '2020-09-16', '#TWICE3', '专辑', 'https://www.twicejapan.com/discography/detail/43/'],
  ['eyes-wide-open', '2020-10-26', 'Eyes wide open', '专辑', 'https://twice.jype.com/discography/zcbhuzwj'],
  ['better', '2020-11-18', 'BETTER', '单曲', 'https://www.twicejapan.com/discography/detail/44/'],
  ['cry-for-me', '2020-12-18', 'CRY FOR ME', '单曲', 'https://twice.jype.com/discography/6iu6xp8b'],
  ['kura-kura', '2021-05-12', 'Kura Kura', '单曲', 'https://www.twicejapan.com/discography/detail/46/'],
  ['taste-of-love', '2021-06-09', 'Taste of Love', '专辑', 'https://twice.jype.com/discography/sltqfp9k', undefined, '日期沿用 JYP 官方目录，具体发行版本可能采用其他日期。'],
  ['perfect-world', '2021-07-28', 'Perfect World', '专辑', 'https://www.twicejapan.com/discography/detail/48/'],
  ['the-feels', '2021-10-01', 'The Feels', '单曲', 'https://twice.jype.com/discography/o8rz2o45'],
  ['formula', '2021-11-12', 'Formula of Love: O+T=<3', '专辑', 'https://twice.jype.com/discography/oj4hhlps'],
  ['doughnut', '2021-12-15', 'Doughnut', '单曲', 'https://www.twicejapan.com/discography/detail/50/'],
  ['twice-four', '2022-03-16', '#TWICE4', '专辑', 'https://www.twicejapan.com/discography/detail/52/'],
  ['im-nayeon', '2022-06-24', 'IM NAYEON', '专辑', 'https://twice.jype.com/discography/u57q98rr', 'NAYEON'],
  ['celebrate', '2022-07-27', 'Celebrate', '专辑', 'https://www.twicejapan.com/discography/detail/54/'],
  ['between', '2022-08-26', 'BETWEEN 1&2', '专辑', 'https://twice.jype.com/discography/0o2oljcg'],
  ['moonlight', '2023-01-20', 'MOONLIGHT SUNRISE', '单曲', 'https://twice.jype.com/discography/wlk99h6x'],
  ['ready-to-be', '2023-03-10', 'READY TO BE', '专辑', 'https://twice.jype.com/discography/wv20mp61'],
  ['hare-hare', '2023-05-31', 'Hare Hare', '单曲', 'https://www.twicejapan.com/discography/detail/60/'],
  ['zone', '2023-08-18', 'ZONE', '专辑', 'https://twice.jype.com/discography/50vn3nvv', 'JIHYO'],
  ['i-got-you', '2024-02-02', 'I GOT YOU', '单曲', 'https://twice.jype.com/discography/pwmxbqmn'],
  ['with-you-th', '2024-02-23', 'With YOU-th', '专辑', 'https://twice.jype.com/discography/jfzzhl4x'],
  ['na', '2024-06-14', 'NA', '专辑', 'https://twice.jype.com/discography/9g1kq9h8', 'NAYEON'],
  ['dive', '2024-07-17', 'DIVE', '专辑', 'https://www.twicejapan.com/discography/detail/77/'],
  ['aboutzu', '2024-09-06', 'abouTZU', '专辑', 'https://twice.jype.com/discography/oikypz9f', 'TZUYU'],
  ['strategy', '2024-12-06', 'STRATEGY', '专辑', 'https://twice.jype.com/discography/1xokcjbo'],
  ['ready-to-be-live', '2025-03-19', "READY TO BE in JAPAN SPECIAL", '影像', 'https://www.twicejapan.com/discography/detail/83/'],
  ['twice-five', '2025-05-14', '#TWICE5', '专辑', 'https://www.twicejapan.com/discography/detail/85/'],
  ['this-is-for', '2025-07-11', 'THIS IS FOR', '专辑', 'https://twice.jype.com/discography/7lpxlcye'],
  ['enemy', '2025-08-27', 'ENEMY', '专辑', 'https://www.twicejapan.com/discography/detail/88/'],
  ['lil-fantasy', '2025-09-12', 'LIL FANTASY vol.1', '专辑', 'https://twice.jype.com/discography/d6kjdlvw', 'CHAEYOUNG'],
  ['ten', '2025-10-10', 'TEN: The Story Goes On', '专辑', 'https://twice.jype.com/discography/srviv59i']
];

export type RecordItem = {
  id: string; groupId: string; title: string; titleLanguage: string; date: string; kind: Kind;
  precision: 'day' | 'month' | 'year';
  members: string[]; description: string; region: string; artwork?: string;
  status: '已核验' | '待核验' | '演示数据' | '个人导入';
  importedPoster?: { url: string; color: string; ink: string; mode: ImportMode };
  source?: { publisher: string; url: string; checkedAt: string };
};

const twiceCatalog: RecordItem[] = rows.map(([id, date, title, kind, url, member, description]) => {
  const japanese = url.startsWith(jp);
  return {
    id, groupId: group.id, title, titleLanguage: id === 'kura-kura' || id === 'hare-hare' ? 'ja-Latn' : 'en',
    date, kind, precision: 'day', status: '已核验',
    members: member ? [member] : group.members,
    description: description ?? (member ? member + ' 的个人发行。' : '收录于 TWICE' + (japanese ? ' 日本' : ' JYP') + '官方发行目录。'),
    region: japanese ? '日本目录' : 'JYP 目录', artwork: artworkById[id],
    source: { url, publisher: japanese ? 'TWICE JAPAN OFFICIAL' : 'JYP ENTERTAINMENT', checkedAt: '2026-11-22' }
  } satisfies RecordItem;
});

const otherCatalogs = [
  { artist: seventeen, releases: seventeenReleases, publisher: 'SEVENTEEN OFFICIAL', region: '官方目录' },
  { artist: blackpink, releases: blackpinkReleases, publisher: 'YG ENTERTAINMENT', region: 'YG 目录' },
  { artist: itzy, releases: itzyReleases, publisher: 'JYP ENTERTAINMENT', region: 'JYP 目录' },
  { artist: ive, releases: iveReleases, publisher: 'IVE JAPAN OFFICIAL', region: '官方资料', checkedAt: '2026-11-23' },
  { artist: aespa, releases: aespaReleases, publisher: 'aespa JAPAN OFFICIAL', region: '官方资料', checkedAt: '2026-11-23' }
];

export const catalog: RecordItem[] = [
  ...twiceCatalog,
  ...otherCatalogs.flatMap(({ artist, releases, publisher, region, checkedAt = '2026-11-22' }) => releases.map(([id, date, title, kind, url, artwork, description]) => ({
    id, groupId: artist.id, title, titleLanguage: kind === '活动' ? 'zh-CN' : 'en', date, kind, artwork, region, precision: 'day',
    status: '已核验', members: artist.members,
    description: description ?? (date === artist.debut ? artist.name + ' 的出道发行。' : '收录于 ' + artist.name + ' 官方发行目录。'),
    source: { url, publisher: url.startsWith('https://music.apple.com/') ? 'Apple Music' : publisher, checkedAt }
  } satisfies RecordItem))),
  ...iznaReleases.map(([id, date, title, kind, url, artwork, description = '']): RecordItem => ({
    id, groupId: izna.id, title, titleLanguage: kind === '活动' ? 'zh-CN' : 'en', date, kind, artwork, precision: 'day',
    region: id === 'izna-handle-with-care' ? '日本发行' : izna.region,
    status: '已核验', members: date === izna.debut ? iznaDebutMembers : iznaMembers, description,
    source: { url, checkedAt: '2026-11-23', publisher: kind === '活动' ? 'Mnet Plus · WAKEONE' :
      url.startsWith('https://wake-one.com/') ? 'WAKEONE' : 'Apple Music' }
  })),
  ...ilifeReleases.map(([id, date, title, kind, url, artwork, description = '', members = []]): RecordItem => {
    const publisher = url.startsWith('https://artist-guide.net/') ? 'Artist Guide' :
      url.startsWith('https://music.apple.com/') ? 'Apple Music' : 'iLiFE! OFFICIAL';
    const japaneseTitle = /[\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Han}]/u.test(title);
    return {
      id, groupId: ilife.id, title, titleLanguage: kind === '活动' ? 'zh-CN' : japaneseTitle ? 'ja' : 'en',
      date, kind, artwork, region: ilife.region, precision: 'day', status: '已核验', members, description,
      source: { url, publisher, checkedAt: '2026-11-22' }
    };
  })
].sort((a, b) => a.date.localeCompare(b.date));

export const builtInCatalog = catalog.slice();
export function showImportedCatalog(artists: Group[], items: RecordItem[]) {
  groups.splice(0, groups.length, ...builtInGroups, ...artists);
  catalog.splice(0, catalog.length, ...builtInCatalog, ...items);
  catalog.sort((a, b) => a.date.localeCompare(b.date));
}

export const groupCatalog = (groupId: string) => catalog.filter(item => item.groupId === groupId);
export const latestIllustratedRecord = (items: RecordItem[]) => items.filter(item => item.artwork).at(-1);

const sourceHosts = new Set(['twice.jype.com', 'www.twicejapan.com', 'itzy.jype.com', 'www.ygfamily.com',
  'www.pledis.co.kr', 'www.seventeen-17.jp', 'www.youtube.com', 'ilife-heroines.com', 'artist-guide.net', 'music.apple.com',
  'wake-one.com', 'artist.mnetplus.world', 'ive-official.jp', 'aespa-official.jp']);

export function validateCatalog(items: RecordItem[]) {
  const ids = new Set<string>();
  const keys = new Set<string>();
  for (const item of items) {
    const key = item.groupId + '/' + item.date + '/' + item.title.toLowerCase();
    const validDate = item.precision === 'day' ? isDay(item.date) :
      item.precision === 'month' ? /^\d{4}-(0[1-9]|1[0-2])$/.test(item.date) : /^\d{4}$/.test(item.date);
    const image = item.artwork ? new URL(item.artwork) : null;
    const artist = findGroup(item.groupId);
    const validImage = !image || (image.protocol === 'https:' && (
      (['twice.jype.com', 'itzy.jype.com'].includes(image.hostname) && image.pathname === '/_next/image') ||
      (image.hostname === 's3-aop.plusmember.jp' && image.pathname.startsWith('/prod/public/twice/contents/discography/')) ||
      (image.hostname === 's3-ap-northeast-1.amazonaws.com' && image.pathname.startsWith('/pf-web/fanclubs/15/posts/')) ||
      (image.hostname === 'is1-ssl.mzstatic.com' && image.pathname.startsWith('/image/thumb/Music')) ||
      (image.hostname === 'ive-official.jp' && image.pathname.startsWith('/img/1/')) ||
      (image.hostname === 'aespa-official.jp' && image.pathname.startsWith('/aspect/wp-content/uploads/')) ||
      (image.hostname === 'image.static.bstage.in' && image.pathname.startsWith('/cdn-cgi/image/metadata=none/izna/')) ||
      (image.hostname === 'i.ytimg.com' && /^\/vi\/[\w-]{11}\/hqdefault\.jpg$/.test(image.pathname)) ||
      (image.hostname === 'www.ygfamily.com' && image.pathname.startsWith('/contents/images/'))));
    if (!artist || !validImage || ids.has(item.id) || keys.has(key) || !validDate || !item.title.trim() ||
        item.members.some(member => !artist.members.includes(member)) ||
        (item.status === '已核验' && (!item.source || !isDay(item.source.checkedAt) ||
          !sourceHosts.has(new URL(item.source.url).hostname)))) {
      throw new Error('资料记录无效或重复 ' + item.id);
    }
    ids.add(item.id);
    keys.add(key);
  }
}

export const eventsBetween = (start: string, end: string, groupId = group.id) =>
  groupCatalog(groupId).filter(item => item.precision === 'day' && item.date >= start && item.date <= end);

export function earliestJourneyDate(artist: Group, items = catalog) {
  const earliest = items.find(item => item.groupId === artist.id && item.precision === 'day')?.date;
  return earliest && earliest < artist.debut ? earliest : artist.debut;
}
