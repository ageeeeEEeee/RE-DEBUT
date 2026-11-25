import { StrictMode, useEffect, useLayoutEffect, useState, type CSSProperties, type FormEvent, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import { HashRouter, Link, NavLink, Route, Routes, useLocation, useNavigate, useParams } from 'react-router-dom';
import { Archive, ArrowUpRight, AudioLines, Bookmark, CalendarDays, Check, ChevronLeft, ChevronRight, CircleDot,
  Clock3, Disc3, Download, Film, Globe2, Orbit, Pause, Play, Search, Settings2, Sparkles, UserRound } from 'lucide-react';
import { addDays, changeJourney, createJourney, dayNumber, formatJourneyDay, isoDay, isDay, journeyView, jumpJourney, speeds, type Journey } from '../domain/timeline';
import { catalog, earliestJourneyDate, eventsBetween, findGroup, group, groupCatalog, groups, kinds, latestIllustratedRecord, type Group, type RecordItem } from '../data/catalog';
import { artworkPalettes } from '../data/artwork-palettes';
import { coverDesigns, coverPatterns, defaultCoverDesign, type CoverDesign, type CoverPattern } from '../data/cover-designs';
import { bundledCover, coverPatternAsset, journeyExtension, journeyPanorama } from '../data/cover-assets';
import JourneyDate from './JourneyDate';
import { emptyState, loadState, parseState, storageKey, switchGroup, type Mark, type Saved } from '../storage/state';
import coverVisual from '../assets/cover-disc.webp';
import TypographyPage from './TypographyPage';
import GroupMark from './GroupMark';
import { readTheme, normalizeTheme, themeKey, type ThemeId } from '../styles/themes';
import '../styles/theme.css';
import '../styles/app.css';
import '../assets/fonts/cover-dates/faces.css';
import '../styles/cjk.css';

const defaultZone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
const readInitial = () => {
  try { return { saved: loadState(localStorage), message: '' }; }
  catch { return { saved: emptyState, message: '无法读取本地进度。可在「我的」中导入备份。' }; }
};
const dateLabel = (date: string) => date.replaceAll('-', '.');
const viewDate = (date: string, gap = '') =>
  [date.slice(0, 4), '年', Number(date.slice(5, 7)), '月', Number(date.slice(8)), '日'].join(gap);

function Badge({ children }: { children: ReactNode }) {
  return <span className="badge">{children}</span>;
}

type JourneyArtwork = {
  id: string;
  source?: string;
  design: CoverDesign;
  pattern?: CoverPattern;
  patternSource?: string;
};

function Cover({ children, artwork, badge, controls }: { children: ReactNode; artwork?: JourneyArtwork; badge?: ReactNode; controls?: ReactNode }) {
  const [dimensions, setDimensions] = useState<{ source: string; ratio: number }>();
  const extension = artwork?.source && journeyExtension(artwork.id);
  const panorama = artwork?.source && journeyPanorama(artwork.id);
  const solid = Boolean(artwork?.source && (extension || !artwork.pattern));
  const ratio = dimensions && dimensions.source === artwork?.source ? dimensions.ratio : 1;
  const colors: CSSProperties | undefined = artwork?.source ? {
    '--cover-background': artwork.design[0],
    '--cover-ink': artwork.design[1],
    backgroundImage: artwork.patternSource && !extension ? `url("${artwork.patternSource}")` : undefined,
    '--cover-tile-size': artwork.pattern?.mode === 'tile' ? artwork.pattern.tileSize + 'px' : undefined,
    '--art-ratio': solid ? ratio : undefined
  } as CSSProperties : undefined;
  const poster = <section className={'cover' + (artwork?.source ? ' cover--original' : '') + (badge ? ' cover--journey' : '') + (solid ? ' cover--solid' : '')} style={colors}
    data-wide-art={solid && ratio > 1.25 ? true : undefined}
    data-date-cover={artwork?.id} data-date-style={artwork?.design[2]} data-date-layout={artwork?.design[3]} data-pattern={artwork?.pattern?.mode}>
    {!artwork?.source && <img className="cover-visual" src={coverVisual} alt="" fetchPriority="high"/>}
    {badge && <div className="kicker">{badge}</div>}
    <div className="cover-content">{children}{!solid && controls}</div>
    {artwork?.source && !panorama && <img className="cover-original" src={artwork.source} alt="" fetchPriority="high" referrerPolicy="no-referrer"
      onLoad={solid ? event => {
        const image = event.currentTarget;
        if (artwork.source && image.naturalHeight) setDimensions({ source: artwork.source, ratio: image.naturalWidth / image.naturalHeight });
      } : undefined}/>}
    {extension && <div className={panorama ? 'cover-extension cover-panorama' : 'cover-extension'} aria-hidden="true"><img src={extension} alt="" fetchPriority="high"/></div>}
  </section>;
  return solid ? <div className="journey-poster" style={colors} data-extension={extension ? artwork?.id : undefined}>{poster}<div className="journey-poster-tools">{controls}</div></div> : poster;
}

function useHistoryArtwork(item: RecordItem | undefined): JourneyArtwork | undefined {
  const url = item?.artwork;
  const matchedCover = item && url && journeyExtension(item.id) ? bundledCover(url) : undefined;
  const [loadedUrl, setLoadedUrl] = useState<string>();
  useEffect(() => {
    if (!url || matchedCover) return;
    let active = true;
    const image = new Image();
    image.referrerPolicy = 'no-referrer';
    image.fetchPriority = 'high';
    image.src = url;
    void image.decode().then(() => {
      if (active) setLoadedUrl(url);
    }, () => {
      if (active) setLoadedUrl(undefined);
    });
    return () => { active = false; };
  }, [url, matchedCover]);

  const source = matchedCover || (url && (loadedUrl === url ? url : bundledCover(url)));
  const palette = source && item ? artworkPalettes[item.id] : undefined;
  useLayoutEffect(() => {
    if (!palette) return;
    const root = document.documentElement;
    root.dataset.historyTheme = 'artwork';
    root.style.setProperty('--history-hue', String(palette[0]));
    root.style.setProperty('--history-saturation', palette[1] + '%');
    return () => {
      delete root.dataset.historyTheme;
      root.style.removeProperty('--history-hue');
      root.style.removeProperty('--history-saturation');
    };
  }, [palette]);
  if (!item?.artwork) return undefined;
  return {
    id: item.id,
    source: source || undefined,
    design: coverDesigns[item.id] ?? defaultCoverDesign,
    pattern: coverPatterns[item.id],
    patternSource: coverPatternAsset(item.id),
  };
}

function Artwork({ item, className, priority = false }: { item: RecordItem; className?: string; priority?: boolean }) {
  const [failed, setFailed] = useState<string[]>([]);
  if (!item.artwork) return null;
  const source = failed.includes(item.artwork) ? bundledCover(item.artwork) : item.artwork;
  if (!source || failed.includes(source)) return null;
  return <img className={className} src={source} alt="" loading={priority ? "eager" : "lazy"} fetchPriority={priority ? "high" : undefined} decoding="async"
    referrerPolicy="no-referrer" onError={() => setFailed(previous => [...previous, source])}/>;
}

type RecordJourneyAction = 'start' | 'jump';
type RecordTravel = (item: RecordItem, action: RecordJourneyAction) => void;

function RecordJourneyActions({ item, travel, className = 'actions' }: {
  item: RecordItem; travel: RecordTravel; className?: string
}) {
  return <div className={className} role="group" aria-label={item.title + '的旅程操作'}>
    <button type="button" className="primary" onClick={() => travel(item, 'start')}><Play size={16}/> 从这里开始</button>
    <button type="button" className="secondary" onClick={() => travel(item, 'jump')}><CalendarDays size={17}/> 跳到这一天</button>
  </div>;
}

function Card({ item, mark, toggle, returnTo = '/archive', travel }: {
  item: RecordItem; mark?: Mark; toggle: (id: string, key: 'favorite' | 'watched') => void; returnTo?: string; travel?: RecordTravel
}) {
  const showTravel = !!travel && item.precision === 'day';
  return <article className={showTravel ? 'record record--travel' : 'record'}>
    <span className={'record-icon ' + (item.kind === '单曲' ? 'violet' : '')} aria-hidden="true">
      {item.kind === '单曲' ? <AudioLines/> : item.kind === '影像' ? <Film/> : <Disc3/>}
      <Artwork item={item}/>
    </span>
    <div className="record-copy">
      <div className="metadata record-meta">
        <time dateTime={item.date}>{dateLabel(item.date)}</time><span>{item.kind}</span>
        {mark?.watched && <span className="checked">已看</span>}
      </div>
      <Link className="record-title" lang={item.titleLanguage} to={'/record/' + item.id} state={{ returnTo }}>{item.title}</Link>
      <div className="metadata record-meta"><span>{item.region}</span><span>{item.status}</span></div>
    </div>
    <button type="button" className="icon-button" onClick={() => toggle(item.id, 'favorite')}
      aria-label={(mark?.favorite ? '取消收藏 ' : '收藏 ') + item.title} aria-pressed={!!mark?.favorite}>
      <Bookmark size={19} fill={mark?.favorite ? 'currentColor' : 'none'}/>
    </button>
    {showTravel && <RecordJourneyActions item={item} travel={travel} className="record-travel-actions"/>}
  </article>;
}

function Empty({ children }: { children: ReactNode }) {
  return <div className="empty"><CircleDot size={21} aria-hidden="true"/><div>{children}</div></div>;
}

function JourneyPage({ artist, saved, current, today, artwork, start, update, renderCard }: {
  artist: Group; saved: Saved; current: ReturnType<typeof journeyView> | null;
  today: RecordItem[]; artwork?: JourneyArtwork; start: (artist: Group) => void;
  update: (journey: Journey) => void; renderCard: (item: RecordItem, from?: string) => ReactNode
}) {
  const [selected, setSelected] = useState(artist);
  const hasJourney = !!saved.otherJourneys[selected.id];
  if (!saved.journey || !current) return <>
    <Cover>
      <div className="kicker"><Orbit size={17}/> 历史时间机</div>
      <h1>回到出道那天</h1>
      <p>从出道日启程，按当年的顺序重温每次发行。</p>
    </Cover>
    <section className="section">
      <div className="section-title"><h2>选择团体</h2></div>
      <div className="group-options" role="group" aria-label="选择团体">
        {groups.map(option => {
          const debut = groupCatalog(option.id).find(item => item.date === option.debut);
          return <button type="button" key={option.id} className="group-option"
            aria-pressed={selected.id === option.id} onClick={() => setSelected(option)}>
            <span className="record-icon" aria-hidden="true"><AudioLines/>{debut && <Artwork item={debut}/>}</span>
            <span><strong lang="en">{option.name}</strong>
              <small className="debut-date"><time dateTime={option.debut}>{dateLabel(option.debut)}</time> 出道</small>
            </span>
            <span className="radio" aria-hidden="true">{selected.id === option.id && <Check size={15}/>}</span>
          </button>;
        })}
      </div>
      <div className="start-row"><p>{hasJourney ? '继续该团体已保存的旅程。' : '从出道日开始，按 1× 速度前进。'}</p>
        <button className="primary" onClick={() => start(selected)}><Play size={16}/> {hasJourney ? '继续旅程' : '开启旅程'}</button></div>
    </section>
  </>;
  const journey = saved.journey;
  const change = (options: Parameters<typeof changeJourney>[2]) => update(changeJourney(journey, Date.now(), options));
  const suggested = groupCatalog(artist.id).find(item => item.date < current.from && !saved.marks[item.id]?.watched);
  return <>
    <Cover artwork={artwork} badge={<>
      <GroupMark groupId={artist.id}/> <span lang="en">{artist.name}</span> <span>·</span> 历史旅程
    </>} controls={<>
      <p>{formatJourneyDay(current.day, '个历史日')} <span className="muted">·</span> {current.paused ? '已暂停' : '旅程进行中'}</p>
      <Link className="button secondary cover-calendar" to="/calendar" aria-label="历史日历">
        <span className="cover-calendar-icon" aria-hidden="true"><CalendarDays size={17}/></span>
        <span className="cover-calendar-label" aria-hidden="true">历史日历</span>
      </Link>
    </>}>
      <JourneyDate date={current.date} coverId={artwork?.id}/>
    </Cover>
    <section className="controls" aria-label="旅程控制">
      <div><Clock3 size={19} aria-hidden="true"/><strong>旅程速度</strong></div>
      <div className="segmented" role="group" aria-label="选择倍速">{speeds.map(speed =>
        <button key={speed} aria-pressed={current.speed === speed} onClick={() => { if (speed !== current.speed) change({ speed }); }}>{speed}×</button>
      )}</div>
      <button className="secondary" onClick={() => change({ paused: !current.paused })}>
        {current.paused ? <Play size={16}/> : <Pause size={16}/>} {current.paused ? '恢复' : '暂停'}
      </button>
    </section>
    <section className="section">
      <div className="section-title history-heading">
        <h2>今日历史</h2>
        <span className="metadata">{current.from === current.date
          ? <time dateTime={current.date}>{viewDate(current.date)}</time>
          : <><time dateTime={current.from}>{dateLabel(current.from)}</time> 至 <time dateTime={current.date}>{dateLabel(current.date)}</time></>}</span>
      </div>
      {today.length ? <div className="records">{today.map(item => renderCard(item, '/'))}</div> :
        <Empty><strong>今天没有已收录的新事件</strong><p>可查看历史日历，或进入档案馆自由补档。</p><Link to="/archive">打开档案馆</Link></Empty>}
      {today.length === 0 && suggested && <div className="section"><h2>往期未看</h2>{renderCard(suggested, '/')}</div>}
    </section>
  </>;
}

function Calendar({ artist, journey, now, renderCard }: { artist: Group; journey: Journey | null; now: number; renderCard: (item: RecordItem, from?: string) => ReactNode }) {
  const current = journey ? journeyView(journey, now).date : artist.debut;
  const [selected, setSelected] = useState<string | null>(null);
  const [viewedMonth, setViewedMonth] = useState<string | null>(null);
  const month = viewedMonth ?? current.slice(0, 7);
  const first = month + '-01';
  const next = isoDay(dayNumber(month + '-28') + 4).slice(0, 7) + '-01';
  const dayCount = dayNumber(next) - dayNumber(first);
  const blanks = (new Date(first + 'T00:00:00Z').getUTCDay() + 6) % 7;
  const changeMonth = (amount: number) => {
    const target = amount > 0 ? next : addDays(first, -1);
    setViewedMonth(target.slice(0, 7));
    setSelected(null);
  };
  const reached = groupCatalog(artist.id).filter(item => item.precision === 'day' && item.date <= current);
  const byDay = new Map<string, RecordItem[]>();
  for (const item of reached) {
    const entries = byDay.get(item.date);
    if (entries) entries.push(item);
    else byDay.set(item.date, [item]);
  }
  const records = selected ? byDay.get(selected) ?? [] : reached.reverse();
  return <>
    <Link className="back" to="/"><ChevronLeft size={18}/> 返回旅程</Link>
    <h1>历史日历</h1>
    <div className="calendar-layout">
      <div className="panel calendar">
        <div className="calendar-head">
          <button className="icon-button" aria-label="上个月" disabled={month <= '1900-01'} onClick={() => changeMonth(-1)}><ChevronLeft/></button>
          <h2><time dateTime={month}>{month.slice(0, 4)} 年 {Number(month.slice(5))} 月</time></h2>
          <button className="icon-button" aria-label="下个月" disabled={month >= '9999-11'} onClick={() => changeMonth(1)}><ChevronRight/></button>
        </div>
        <button className="secondary calendar-today" onClick={() => { setViewedMonth(null); setSelected(null); }}>回到当前历史日</button>
        <div className="calendar-grid">
          {['一', '二', '三', '四', '五', '六', '日'].map(day => <span key={day} className="metadata">{day}</span>)}
          {Array.from({ length: blanks }, (_, i) => <span key={'blank' + i}/>)}
          {Array.from({ length: dayCount }, (_, i) => {
            const date = addDays(first, i);
            const dayItems = byDay.get(date) ?? [];
            const dayCover = dayItems.find(item => item.artwork);
            return <button key={date} aria-label={viewDate(date, ' ') + (dayItems.length ? ' 有收录事件' : '')} aria-pressed={selected === date}
              aria-current={date === current ? 'date' : undefined} onClick={() => setSelected(date)}><span>{i + 1}</span>{dayCover && <Artwork item={dayCover} className="day-art"/>}{dayItems.length > 0 && <i/>}</button>;
          })}
        </div>
      </div>
      <section className="calendar-activities" aria-labelledby="calendar-activities-title">
        <div className="section-title history-heading">
          <div>
            <h2 id="calendar-activities-title">{selected
              ? <time dateTime={selected}>{viewDate(selected)}</time>
              : '已走过的活动'}</h2>
            <p className="metadata calendar-summary" aria-live="polite">
              {!selected && <>截至 <time dateTime={current}>{viewDate(current)}</time> · </>}{records.length} 条
            </p>
          </div>
          {selected && <button type="button" className="secondary" onClick={() => setSelected(null)}>查看全部</button>}
        </div>
        {records.length ? <div className="records">{records.map(item => renderCard(item, '/calendar'))}</div> :
          <Empty>{selected && selected > current ? '旅程尚未到达这一天。' :
            selected ? '这一天没有收录活动。' : '截至当前历史日，还没有收录活动。'}</Empty>}
      </section>
    </div>
  </>;
}

function ArchivePage({ artist, saved, renderCard }: { artist: Group; saved: Saved; renderCard: (item: RecordItem) => ReactNode }) {
  const [query, search] = useState('');
  const [year, setYear] = useState('');
  const [kind, setKind] = useState('');
  const [member, setMember] = useState('');
  const [progress, setProgress] = useState('');
  const [order, setOrder] = useState('asc');
  const atom = query.trim().toLocaleLowerCase();
  const records = groupCatalog(artist.id);
  const indexedMembers = artist.members.filter(name => records.some(item => item.members.includes(name)));
  const years = [...new Set(records.map(item => item.date.slice(0, 4)))];
  const results = records.filter(item => (!year || item.date.startsWith(year)) && (!kind || item.kind === kind) &&
    (!member || item.members.includes(member)) &&
    (!progress || (progress === 'favorite' ? saved.marks[item.id]?.favorite : progress === 'watched' ? saved.marks[item.id]?.watched : !saved.marks[item.id]?.watched)) &&
    (!atom || [item.title, item.date, item.kind, item.description, item.region, ...item.members].join(' ').toLocaleLowerCase().includes(atom)));
  if (order === 'desc') results.reverse();
  return <>
    <div className="page-heading"><div className="kicker"><Archive size={18}/> <span lang="en">{artist.name}</span></div><h1>档案馆</h1><p>从记录卡片选定旅程起点，或跳到事件发生的那一天。</p></div>
    <div className="panel filters">
      <label className="search"><Search size={20}/><input type="search" aria-label="搜索档案" placeholder="搜索作品、成员或关键词" value={query} onChange={event => search(event.target.value)}/></label>
      <div className="filter-row">
        <Select label="年份" value={year} onChange={setYear} values={years} blank="全部年份"/>
        <Select label="类型" value={kind} onChange={setKind} values={kinds} blank="全部类型"/>
        {indexedMembers.length > 0 && <Select label="成员" value={member} onChange={setMember} values={indexedMembers} blank="全部成员"/>}
        <label className="field">进度<select value={progress} onChange={event => setProgress(event.target.value)}><option value="">全部进度</option><option value="favorite">已收藏</option><option value="watched">已看</option><option value="unwatched">未看</option></select></label>
      </div>
    </div>
    <section className="section"><div className="section-title"><h2>全部记录 <span className="count" aria-live="polite">{results.length}</span></h2><select value={order} aria-label="排序" onChange={event => setOrder(event.target.value)}><option value="asc">从早到晚</option><option value="desc">从晚到早</option></select></div>
      {results.length ? <div className="records archive-records">{results.map(item => renderCard(item))}</div> :
        <Empty>没有找到匹配的记录。 <button className="text-button" onClick={() => { search(''); setYear(''); setKind(''); setMember(''); setProgress(''); }}>清空筛选</button></Empty>}
    </section>
  </>;
}

function Select({ label, value, onChange, values, blank }: { label: string; value: string; onChange: (value: string) => void; values: readonly string[]; blank?: string }) {
  return <label className="field">{label}<select value={value} onChange={event => onChange(event.target.value)}>
    {blank && <option value="">{blank}</option>}
    {values.map(option => <option key={option}>{option}</option>)}
  </select></label>;
}

function DetailBack() {
  const { state } = useLocation();
  const returnTo = typeof state?.returnTo === 'string' && ['/', '/archive', '/me', '/calendar'].includes(state.returnTo) ? state.returnTo : '/archive';
  const labels: Record<string, string> = { '/': '旅程', '/archive': '档案馆', '/me': '我的', '/calendar': '历史日历' };
  return <Link className="back" to={returnTo}><ChevronLeft size={18}/> 返回{labels[returnTo]}</Link>;
}

function Detail({ saved, toggle, travel }: {
  saved: Saved; toggle: (id: string, key: 'favorite' | 'watched') => void;
  travel: RecordTravel
}) {
  const { id } = useParams();
  const item = catalog.find(entry => entry.id === id);
  if (!item) return <><h1>找不到这条记录</h1><Link to="/archive">返回档案馆</Link></>;
  const mark = saved.marks[item.id];
  return <>
    <DetailBack/>
    <article className="release">
      <div className="release-overview">
        {item.artwork && <div className="record-icon release-cover"><Disc3 size={52} aria-hidden="true"/><Artwork item={item} priority/></div>}
        <header className="release-intro">
          <div className="release-kind"><Disc3 size={17} aria-hidden="true"/> <span lang="en">{findGroup(item.groupId)?.name}</span> · {item.kind}</div>
          <h1 lang={item.titleLanguage}>{item.title}</h1>
          <p className="release-date"><time dateTime={item.date}>{dateLabel(item.date)}</time> <span>·</span> {item.region}</p>
          <p className="release-description">{item.description}</p>
          {item.precision === 'day' && <RecordJourneyActions item={item} travel={travel}/>}
          <div className="actions">
            <button className="primary" aria-pressed={!!mark?.watched} onClick={() => toggle(item.id, 'watched')}><Check size={18}/> {mark?.watched ? '取消已看' : '标记已看'}</button>
            <button className="secondary" aria-pressed={!!mark?.favorite} onClick={() => toggle(item.id, 'favorite')}><Bookmark size={17} fill={mark?.favorite ? 'currentColor' : 'none'}/> {mark?.favorite ? '取消收藏' : '收藏'}</button>
          </div>
        </header>
      </div>
      <section className="release-facts" aria-labelledby="release-facts-title">
        <div className="section-title"><h2 id="release-facts-title">发行资料</h2><Badge>{item.status}</Badge></div>
        <dl>
          {item.members.length > 0 && <div><dt>相关成员</dt><dd><ul className="member-list" role="list">
            {item.members.map((name, index) => <li key={name}>{name}{index < item.members.length - 1 && <span aria-hidden="true">、</span>}</li>)}
          </ul></dd></div>}
          <div><dt>日期精度</dt><dd>{{ day: '日', month: '月', year: '年' }[item.precision]}</dd></div>
          {item.source && <>
            <div><dt>来源</dt><dd lang="en">{item.source.publisher}</dd></div>
            <div><dt>核验日期</dt><dd><time dateTime={item.source.checkedAt}>{item.source.checkedAt}</time></dd></div>
          </>}
        </dl>
        {item.source && <a className="button secondary" href={item.source.url} target="_blank" rel="noreferrer">打开官方来源 <ArrowUpRight size={16}/></a>}
      </section>
    </article>
  </>;
}

function Me({ artist, saved, now, write, renderCard }: {
  artist: Group; saved: Saved; now: number; write: (state: Saved) => void; renderCard: (item: RecordItem, from?: string) => ReactNode;
}) {
  const journey = saved.journey;
  const current = journey ? journeyView(journey, now) : null;
  const earliest = earliestJourneyDate(artist);
  const [start, setStart] = useState(journey?.start ?? artist.debut);
  const [timezone, setTimezone] = useState(current?.clock.timezone ?? defaultZone);
  const [boundary, setBoundary] = useState(current?.clock.boundary ?? 0);
  const [feedback, setFeedback] = useState('');
  const widgetResources = import.meta.env.BASE_URL + 're-debut-artwork.json';
  const widgetScript = import.meta.env.BASE_URL + 're-debut-widget.js';
  const navigate = useNavigate();
  const records = groupCatalog(artist.id);
  const favorites = records.filter(item => saved.marks[item.id]?.favorite);
  const watched = records.filter(item => saved.marks[item.id]?.watched).length;

  function saveSettings(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!journey || !current || !isDay(start) || start < earliest || start > '2099-12-31') return;
    try { new Intl.DateTimeFormat('zh-CN', { timeZone: timezone }); }
    catch { setFeedback('请输入有效时区，例如 Asia/Shanghai。'); return; }
    const clock = { timezone, boundary };
    if (start !== journey.start && !window.confirm('切换起点会从所选历史日期重新开始旅程。继续吗？')) return;
    const at = Date.now();
    const next = start === journey.start ? changeJourney(journey, at, { clock }) : createJourney(artist.id, start, at, clock, current.speed);
    write({ ...saved, journey: next });
    setFeedback('旅程设置已保存。');
  }

  function exportState() {
    const url = URL.createObjectURL(new Blob([JSON.stringify(saved, null, 2)], { type: 'application/json' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = 're-debut-backup.json';
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  async function importState(file: File | undefined) {
    if (!file) return;
    try {
      if (file.size > 2_000_000) throw new Error('文件过大');
      const imported = parseState(await file.text());
      if (!window.confirm('用此备份替换当前设备中的旅程与进度？')) return;
      write(imported);
      const restored = imported.journey?.segments.at(-1);
      setStart(imported.journey?.start ?? artist.debut);
      setTimezone(restored?.clock.timezone ?? defaultZone);
      setBoundary(restored?.clock.boundary ?? 0);
      setFeedback('备份已导入。');
    } catch { setFeedback('无法导入。请选择由 RE:DEBUT 导出的有效 JSON 备份。'); }
  }

  return <>
    <div className="page-heading"><div className="kicker"><UserRound size={18}/> 本机进度</div><h1>我的</h1><p><span lang="en">{artist.name}</span> · {current ? formatJourneyDay(current.day, '个历史日') : '尚未开启旅程'}</p></div>
    <div className="stats"><div className="panel"><strong>{watched}</strong><span>已看</span></div><div className="panel"><strong>{favorites.length}</strong><span>收藏</span></div></div>
    <div className="actions"><Link className="button secondary" to="/typography"><Settings2 size={17}/> 字体与排版</Link></div>
    <section className="section"><h2>收藏</h2>{favorites.length ? <div className="records">{favorites.map(item => renderCard(item, '/me'))}</div> : <Empty>收藏的发行记录会显示在这里。</Empty>}</section>
    {journey && <section className="section panel settings"><h2><Settings2 size={21}/> 旅程设置</h2>
      <form onSubmit={saveSettings}>
        <div className="filter-row">
          <label className="field">历史起点<input type="date" required min={earliest} max="2099-12-31" value={start} onChange={event => setStart(event.target.value)}/></label>
          <label className="field">时区<input required value={timezone} maxLength={64} onChange={event => setTimezone(event.target.value.trim())}/></label>
          <label className="field">日界线<select value={boundary} onChange={event => setBoundary(Number(event.target.value))}>{Array.from({ length: 24 }, (_, hour) => <option key={hour} value={hour}>{String(hour).padStart(2, '0')}:00</option>)}</select></label>
        </div>
        <button className="primary" type="submit">保存设置</button>
      </form>
    </section>}
    <section className="section panel settings"><h2><Orbit size={21}/> iPhone 主屏幕小组件</h2>
      <p>将脚本和图片资源包保存到 iPhone。在 Scriptable 中粘贴并运行脚本，选「安装或更新图片资源」并打开下载的 JSON。长按主屏幕小组件，在「编辑小组件 → Script」选中这个脚本。</p>
      <div className="actions"><a className="button secondary" href={widgetScript} download="re-debut-widget.txt"><Download size={17}/> 下载小组件脚本</a><a className="button secondary" href={widgetResources} download="re-debut-artwork.json"><Download size={17}/> 下载图片资源包</a></div>
    </section>
    <section className="section panel settings"><h2><Globe2 size={21}/> 本地数据</h2>
      <p>旅程、收藏和观看状态保存在当前浏览器。可以导出备份，或导入到另一台设备。</p>
      <div className="actions">
        <button className="secondary" onClick={exportState}><Download size={17}/> 导出 JSON</button>
        <label className="button secondary import">导入 JSON<input type="file" accept=".json,application/json" aria-label="导入 JSON" onChange={event => { void importState(event.target.files?.[0]); event.target.value = ''; }}/></label>
        <button className="secondary danger" onClick={() => { if (window.confirm('删除本机全部旅程、收藏与观看记录？')) { write(emptyState); navigate('/'); } }}>清除进度</button>
      </div>
      {feedback && <p role="status">{feedback}</p>}
    </section>
  </>;
}

function App() {
  const { pathname, state: routeState } = useLocation();
  const navigate = useNavigate();
  const navSection = pathname === '/typography' ? '/me' : pathname === '/calendar' ? '/' :
    pathname.startsWith('/record/') ? (routeState?.returnTo ?? '/archive') : pathname;
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  const [initial] = useState(readInitial);
  const [saved, setSaved] = useState(initial.saved);
  const artist = findGroup(saved.groupId) ?? group;
  const [message, setMessage] = useState(initial.message);
  const [now, setNow] = useState(Date.now);
  const current = saved.journey ? journeyView(saved.journey, now) : null;
  const today = current ? eventsBetween(current.from, current.date, artist.id) : [];
  // At higher speeds the current window may include several dates. Use the latest illustrated event.
  const heroRecord = latestIllustratedRecord(today);
  const artwork = useHistoryArtwork(heroRecord);
  const [theme, setTheme] = useState(readTheme);
  useLayoutEffect(() => { document.documentElement.dataset.typeTheme = theme; }, [theme]);
  const applyTheme = (id: ThemeId) => {
    setTheme(id);
    try { localStorage.setItem(themeKey, id); return true; }
    catch { return false; }
  };
  useEffect(() => {
    const update = () => setNow(Date.now());
    const timer = window.setInterval(update, 15_000);
    window.addEventListener('focus', update);
    document.addEventListener('visibilitychange', update);
    return () => { clearInterval(timer); window.removeEventListener('focus', update); document.removeEventListener('visibilitychange', update); };
  }, []);
  useEffect(() => {
    const sync = (event: StorageEvent) => {
      if (event.key === themeKey || event.key === null) setTheme(normalizeTheme(event.newValue));
      if (event.key !== storageKey) return;
      try { setSaved(event.newValue ? parseState(event.newValue) : emptyState); }
      catch { setMessage('另一个标签页的进度无法读取。'); }
    };
    window.addEventListener('storage', sync);
    return () => window.removeEventListener('storage', sync);
  }, []);
  const write = (state: Saved) => {
    setSaved(state);
    setNow(Date.now());
    try { localStorage.setItem(storageKey, JSON.stringify(state)); setMessage(''); }
    catch { setMessage('浏览器无法保存进度。刷新前可在「我的」中导出备份。'); }
  };
  const startJourney = (artist: Group) => {
    const next = switchGroup(saved, artist.id);
    const journey = next.journey ?? createJourney(artist.id, artist.debut, Date.now(), { timezone: defaultZone, boundary: 0 });
    write({ ...next, journey });
  };
  const travelFromRecord = (item: RecordItem, action: RecordJourneyAction) => {
    const target = findGroup(item.groupId);
    if (!target || item.precision !== 'day') return;
    const next = switchGroup(saved, target.id);
    if (action === 'start' && next.journey &&
        !window.confirm('将 ' + dateLabel(item.date) + ' 设为旅程第 1 天？此操作会重设该团体的旅程进度。')) return;
    const at = Date.now();
    const last = next.journey?.segments.at(-1);
    const clock = last?.clock ?? { timezone: defaultZone, boundary: 0 };
    const journey = action === 'start'
      ? createJourney(target.id, item.date, at, clock, last?.speed)
      : jumpJourney(next.journey ?? createJourney(target.id, target.debut, at, clock), item.date, at);
    write({ ...next, journey });
    navigate('/');
  };
  const selectGroup = (groupId: string) => {
    write(switchGroup(saved, groupId));
    if (pathname.startsWith('/record/')) navigate('/archive');
  };
  const toggle = (id: string, key: 'favorite' | 'watched') => {
    const mark = saved.marks[id] ?? { watched: false, favorite: false };
    write({ ...saved, marks: { ...saved.marks, [id]: { ...mark, [key]: !mark[key], updatedAt: Date.now() } } });
  };
  const renderCard = (item: RecordItem, from?: string, travel?: RecordTravel) =>
    <Card key={item.id} item={item} mark={saved.marks[item.id]} toggle={toggle} returnTo={from} travel={travel}/>;
  return <>
    <a href="#main-content" className="skip" onClick={event => { event.preventDefault(); document.getElementById('main-content')?.focus(); }}>跳到主要内容</a>
    <header className="top"><div className="top-inner">
      <Link className="brand" lang="en" to="/"><span className="brand-icon"><Orbit size={21}/></span><span>RE<i>:</i>DEBUT</span></Link>
      <label className="group-switch">
        <span>团体</span>
        <select aria-label="切换团体" value={artist.id} onChange={event => selectGroup(event.target.value)}>
          {groups.map(option => <option key={option.id} value={option.id} lang="en">{option.name}</option>)}
        </select>
      </label>
      <nav className="nav" aria-label="主导航">
        <NavLink to="/" end className={() => ["/", "/calendar"].includes(navSection) ? "active" : undefined}><Orbit size={19}/> <span>旅程</span></NavLink>
        <NavLink to="/archive" className={() => navSection === "/archive" ? "active" : undefined}><Archive size={19}/> <span>档案馆</span></NavLink>
        <NavLink to="/me" className={() => navSection === "/me" ? "active" : undefined}><UserRound size={19}/> <span>我的</span></NavLink>
      </nav>
    </div></header>
    <main id="main-content" tabIndex={-1}>
      {message && <div className="notice" role="status">{message}</div>}
      <Routes>
        <Route path="/" element={<JourneyPage key={artist.id} artist={artist} saved={saved} current={current} today={today} artwork={artwork}
          start={startJourney} update={journey => write({ ...saved, journey })} renderCard={renderCard}/>}/>
        <Route path="/calendar" element={<Calendar key={artist.id} artist={artist} journey={saved.journey} now={now} renderCard={renderCard}/>}/>
        <Route path="/archive" element={<ArchivePage key={artist.id} artist={artist} saved={saved}
          renderCard={item => renderCard(item, '/archive', travelFromRecord)}/>}/>
        <Route path="/record/:id" element={<Detail saved={saved} toggle={toggle} travel={travelFromRecord}/>}/>
        <Route path="/me" element={<Me key={artist.id} artist={artist} saved={saved} now={now} write={write} renderCard={renderCard}/>}/>
        <Route path="/typography" element={<TypographyPage active={theme} onApply={applyTheme}/>}/>
        <Route path="*" element={<><h1>页面不存在</h1><Link to="/">返回旅程</Link></>}/>
      </Routes>
    </main>
    <footer><Sparkles size={14}/> RE:DEBUT <span>·</span> 非官方粉丝项目</footer>
  </>;
}

if ('serviceWorker' in navigator) {
  let controlled = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    const hasController = !!navigator.serviceWorker.controller;
    // Browse-only archive routes can safely reload when a new build takes control.
    if (controlled && hasController && /^#\/(archive(?:$|[/?])|record\/)/.test(window.location.hash)) window.location.reload();
    controlled = hasController;
  });
}

createRoot(document.getElementById('root')!).render(<StrictMode><HashRouter><App/></HashRouter></StrictMode>);
