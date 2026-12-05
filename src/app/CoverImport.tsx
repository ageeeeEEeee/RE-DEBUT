import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { ArrowDownToLine, ArrowLeft, Check, CheckCheck, FileArchive, Pipette } from 'lucide-react';
import { classifyCover } from './coverClassifier.ts';
import { readImportFiles } from './ImportManifest.ts';
import { addPosterDate, canvasBlob, colorAt, decodeCover, initialSample, renderImportPoster } from './ImportPoster.ts';
import type { PosterSetup, Sample } from './ImportPoster.ts';
import { downloadBlob, makeImportTemplate } from './ImportTemplate.ts';
import { layoutChoices, type ImportMetadata, type ImportMode, type ImportSaveItem } from './ImportTypes.ts';
import '../styles/import.css';

type Draft = PosterSetup & { meta: ImportMetadata; cover: Blob; approved: boolean; edited?: boolean;
  recommendation: Awaited<ReturnType<typeof classifyCover>> | null };
const labels: Record<ImportMode, string> = { solid: '纯色填充', texture: '纹理延展', soft: '柔和延展', preserve: '保留原构图' };
const materials: Record<NonNullable<Draft['recommendation']>['material'], string> = {
  solid: '纯色背景', periodic: '有规律的重复花纹', irregular: '规律不清晰的意象', landscape: '风景', mixed:'混合构图',
};
const descriptions: Record<ImportMode, string> = {
  solid: '沿用封面底色，留出日期位置。', texture: '沿取样区的方向和间距续接花纹。',
  soft: '从选区提取颜色过渡，适合无法反复拼接的底材。', preserve: '完整显示封面，适合风景和主体占满的画面。',
};
const reasons = { network: '轻量 CNN', 'uniform-border': '多处边缘同色', 'periodic-border': '多处边缘周期一致',
  transfer:'整图特征与局部边缘' };
const message = (error: unknown) => error instanceof Error ? error.message : String(error);
type Props = { onSave: (records: ImportSaveItem[]) => Promise<void>; onClose: () => void };

function PosterPreview({ draft, onChange, locked }: {
  draft: Draft; onChange: (changes: Partial<PosterSetup>) => void; locked: boolean;
}) {
  const original = useRef<HTMLDivElement>(null), poster = useRef<HTMLDivElement>(null);
  const source = useRef<HTMLCanvasElement | null>(null);
  const anchor = useRef<{ x: number; y: number } | null>(null);
  const [brush, setBrush] = useState<Sample | null>(null);
  const [imageVersion, setImageVersion] = useState(0);
  const [error, setError] = useState(''), [irregular, setIrregular] = useState(false);
  useEffect(() => {
    let mounted = true;
    source.current = null;
    original.current?.replaceChildren(); poster.current?.replaceChildren(); setError(''); setBrush(null);
    decodeCover(draft.cover, 1200).then(canvas => {
      if (!mounted) return;
      canvas.setAttribute('aria-label', draft.meta.title + ' 原图'); canvas.setAttribute('role', 'img');
      source.current = canvas; original.current?.replaceChildren(canvas); setImageVersion(v => v + 1);
    }).catch(error => { if (mounted) setError(message(error)); });
    return () => { mounted = false; };
  }, [draft.cover, draft.meta.title]);
  useEffect(() => {
    if (!source.current) return;
    try {
      const result = renderImportPoster(source.current, draft, 860);
      addPosterDate(result.canvas, draft.meta.date, result.ink);
      result.canvas.setAttribute('role', 'img');
      result.canvas.setAttribute('aria-label', draft.meta.title + ' 海报，日期 ' + draft.meta.date);
      poster.current?.replaceChildren(result.canvas);
      setIrregular(draft.mode === 'texture' && !result.regular); setError('');
    } catch (e) { setError(message(e)); }
  }, [draft, imageVersion]);
  const point = (e: ReactPointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    return { x: Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width)),
      y: Math.min(1, Math.max(0, (e.clientY - rect.top) / rect.height)) };
  };
  const selection = (x: number, y: number): Sample => {
    const from = anchor.current!;
    const w = Math.abs(x - from.x), h = Math.abs(y - from.y);
    if (w < .025 || h < .025) return { x: Math.max(0, Math.min(.80, x - .1)),
      y: Math.max(0, Math.min(.80, y - .1)), w: .2, h: .2 };
    return { x: Math.min(from.x, x), y: Math.min(from.y, y), w, h };
  };
  const sample = brush ?? draft.sample;
  const usesSample = draft.mode === 'texture' || draft.mode === 'soft';
  async function downloadPoster() {
    if (!source.current) return;
    try {
      const result = renderImportPoster(source.current, draft);
      addPosterDate(result.canvas, draft.meta.date, result.ink);
      downloadBlob(await canvasBlob(result.canvas), draft.meta.title.replace(/[<>:"/\\|?*]/g, '-') + '-' + draft.meta.date + '.png');
    } catch (e) { setError(message(e)); }
  }
  return <>
    <div className="import-mode" role="group" aria-label="海报方案">
      {layoutChoices.map(mode => <button type="button" key={mode} aria-pressed={draft.mode === mode}
        disabled={locked} onClick={() => onChange({ mode })}>{labels[mode]}</button>)}
    </div>
    <p className="import-note">{descriptions[draft.mode]}</p>
    <div className="import-poster" ref={poster}/>
    {error && <p role="alert">{error}</p>}
    {irregular && <p className="import-note">取样区暂未检出稳定周期，预览使用该区域的底色和细颗粒。可框选两次以上重复的图案再试。</p>}
    <div className="import-preview-tools">
      <button className="import-text-button" disabled={locked} type="button" onClick={downloadPoster}><ArrowDownToLine size={16}/>下载日期海报</button>
    </div>
    <div className="import-sampling">
      <div className="import-sample-frame" style={{ touchAction: 'none' }}
        onPointerDown={e => { if (locked || !source.current) return; e.currentTarget.setPointerCapture(e.pointerId); anchor.current = point(e); }}
        onPointerMove={e => { if (!anchor.current || !usesSample) return; const p = point(e); setBrush(selection(p.x, p.y)); }}
        onPointerCancel={() => { anchor.current = null; setBrush(null); }}
        onPointerUp={e => {
          if (!anchor.current || !source.current || locked) return;
          const p = point(e);
          if (usesSample) onChange({ sample: selection(p.x, p.y) });
          else onChange({ color: colorAt(source.current, p.x, p.y) });
          anchor.current = null; setBrush(null);
        }}>
        <div ref={original}/>
        {usesSample && <span className="import-sample-selection" style={{
          left: sample.x * 100 + '%', top: sample.y * 100 + '%', width: sample.w * 100 + '%', height: sample.h * 100 + '%' }}/>}
      </div>
      <div className="import-sample-controls">
        <strong><Pipette size={16}/>{usesSample ? '背景取样' : '封面取色'}</strong>
        <p>{draft.mode === 'texture' ? '拖选至少包含两次重复的花纹，避开标题和人物。'
          : draft.mode === 'soft' ? '拖选有代表性的底材或光影，避开封面主体。' : '点击原图取色，或从色板指定背景色。'}</p>
        {usesSample ? <details><summary>调整取样位置</summary>
          {(['x','y','w','h'] as const).map((key, i) => <label className="import-range" key={key}>
            {['左边距','上边距','宽度','高度'][i]}<input type="range" aria-label={['左边距','上边距','取样宽度','取样高度'][i]}
              min={i < 2 ? 0 : 3} max={Math.round((key === 'x' ? 1 - sample.w : key === 'y' ? 1 - sample.h :
                key === 'w' ? 1 - sample.x : 1 - sample.y) * 100)}
              value={Math.round(sample[key] * 100)} disabled={locked}
              onChange={e => onChange({ sample: { ...sample, [key]: Number(e.target.value) / 100 } })}/></label>)}
        </details> : <label className="import-swatch"><input type="color" aria-label="海报背景色" value={draft.color}
          disabled={locked} onChange={e => onChange({ color: e.target.value })}/>{draft.color.toUpperCase()}</label>}
      </div>
    </div>
  </>;
}

export function CoverImport({ onSave, onClose }: Props) {
  const [zip, setZip] = useState<File | null>(null), [csv, setCsv] = useState<File | null>(null);
  const [drafts, setDrafts] = useState<Draft[]>([]), [selected, setSelected] = useState(0);
  const [busy, setBusy] = useState(''), [error, setError] = useState(''), [saved, setSaved] = useState(false);
  const running = useRef(false), active = useRef(true);
  useEffect(() => { active.current = true; return () => { active.current = false; }; }, []);
  const current = drafts[selected], approved = drafts.filter(d => d.approved).length;
  async function perform(task: () => Promise<void>) {
    if (running.current) return;
    running.current = true; setError('');
    try { await task(); } catch (e) { if (active.current) setError(message(e)); }
    finally { running.current = false; if (active.current) setBusy(''); }
  }
  async function load() {
    if (!zip) return;
    await perform(async () => {
      setBusy('校验 ZIP 与 CSV…');
      const records = await readImportFiles(zip, csv ?? undefined);
      const next: Draft[] = [];
      for (const [i, { meta, image }] of records.entries()) {
        if (!active.current) return;
        setBusy('分析封面 ' + (i + 1) + ' / ' + records.length);
        const cover = new Blob([await image.read()], { type: /\.png$/i.test(meta.filename) ? 'image/png' : 'image/jpeg' });
        try {
          const canvas = await decodeCover(cover, 320);
          const recommendation = await classifyCover(canvas).catch(() => null);
          const initial = initialSample(canvas);
          next.push({ meta, cover, approved: false, recommendation, mode: recommendation?.mode ?? 'preserve',
            color: initial.color, sample: recommendation?.sample ?? initial.sample, repeat: recommendation?.repeat });
        } catch (e) { throw Error(meta.filename + '：' + message(e)); }
      }
      if (active.current) { setDrafts(next); setSelected(0); setSaved(false); }
    });
  }
  function changeEntry(changes: Partial<PosterSetup>) {
    setDrafts(entries => entries.map((d, i) => i === selected
      ? { ...d, ...changes, repeat: changes.sample ? undefined : d.repeat, approved: false, edited: true } : d));
  }
  function confirm() {
    const next = drafts.map((d, i) => i === selected ? { ...d, approved: true } : d);
    setDrafts(next);
    const nextIndex = next.findIndex((d, i) => !d.approved && i > selected);
    const target = nextIndex >= 0 ? nextIndex : next.findIndex(d => !d.approved);
    if (target >= 0) setSelected(target);
  }
  async function save() {
    if (!drafts.length || approved !== drafts.length) return;
    await perform(async () => {
      const items: ImportSaveItem[] = [];
      for (const [i, draft] of drafts.entries()) {
        if (!active.current) return;
        setBusy('生成海报 ' + (i + 1) + ' / ' + drafts.length);
        const original = await decodeCover(draft.cover, 1400);
        const { canvas, ink } = renderImportPoster(original, draft);
        const backdrop = await canvasBlob(canvas, 'image/jpeg');
        items.push({ ...draft.meta, cover: draft.cover, poster: backdrop, mode: draft.mode, color: draft.color, ink });
      }
      setBusy('保存到本浏览器…'); await onSave(items);
      if (active.current) setSaved(true);
    });
  }
  const disabled = Boolean(busy);
  return <div className="cover-import">
    <button type="button" className="import-back" disabled={disabled} onClick={onClose}><ArrowLeft size={16}/>返回档案</button>
    <header className="import-heading"><h1>导入个人档案</h1><p>用 CSV 和封面图片创建记录。导入内容仅保存在当前浏览器。</p>
      <p>四类封面识别为实验功能，请逐条确认排版预览。</p></header>
    {error && <p className="import-error" role="alert">{error}</p>}
    {busy && <p className="import-status" role="status">{busy}</p>}
    {saved ? <section className="import-panel import-success"><CheckCheck size={27}/><h2>已保存 {drafts.length} 条记录</h2>
      <button type="button" className="import-primary" onClick={onClose}>返回档案</button></section> :
    !current ? <section className="import-panel import-upload">
      <div className="import-panel-heading"><div><h2>选择资料包</h2><p>ZIP 中放一份 CSV 和对应的 JPG、PNG 图片。</p></div>
        <button type="button" onClick={() => perform(async () => { setBusy('准备示例…'); downloadBlob(await makeImportTemplate(), 'RE-DEBUT-导入示例.zip'); })}
          disabled={disabled}><ArrowDownToLine size={16}/>下载示例 ZIP</button></div>
      <label className="import-file-box"><FileArchive size={28}/><span>{zip?.name ?? '选择 ZIP 文件'}</span>
        <input aria-label="导入 ZIP" type="file" accept=".zip,application/zip" disabled={disabled}
          onChange={e => { setZip(e.target.files?.[0] ?? null); setError(''); }}/></label>
      <details><summary>使用单独的 CSV 或查看模板列名</summary>
        <p>团名、出道日期、作品/活动名、事件日期、类型、图片文件名。日期格式为 YYYY-MM-DD，类型可填专辑、单曲、影像、活动。</p>
        <label>单独的 CSV（选填）<input type="file" aria-label="单独的 CSV" accept=".csv,text/csv" disabled={disabled}
          onChange={e => setCsv(e.target.files?.[0] ?? null)}/></label>
      </details>
      <button className="import-primary" type="button" disabled={!zip || disabled} onClick={load}>读取文件</button>
    </section> : <>
      <div className="import-batch">
        <div><strong>{approved} / {drafts.length} 已确认</strong><small>{drafts.length - approved} 条待复核</small></div>
      </div>
      <div className="import-editor">
        <nav className="import-queue" aria-label="待导入记录">
          {drafts.map((d, i) => <button key={i} type="button" aria-current={i === selected ? 'true' : undefined}
            disabled={disabled} onClick={() => setSelected(i)}><span>{d.meta.title}</span>
            <small>{d.approved ? '已确认' : '需确认'}</small></button>)}
        </nav>
        <section className="import-panel import-record"><div className="import-record-head"><p>{current.meta.group} · {current.meta.kind} · {current.meta.date}</p>
          <h2>{current.meta.title}</h2>{current.recommendation && <p className="import-material">
            封面识别 · <strong>{materials[current.recommendation.material]}</strong>
            {current.recommendation.uncertain && <span className="import-review"> · 待复核</span>}</p>}
          <p>{current.edited ? '已手动选择 · ' + labels[current.mode]
            : current.recommendation ? <>系统建议 · {labels[current.recommendation.mode]}
              <span className="import-reason">（{reasons[current.recommendation.source]}）</span></> : '暂时没有系统建议，请手动选择海报方案。'}</p></div>
          <PosterPreview draft={current} onChange={changeEntry} locked={disabled}/>
          <button type="button" className="import-primary" onClick={confirm} disabled={disabled || current.approved}>
            <Check size={16}/>{current.approved ? '此条已确认' : '确认此条'}</button>
        </section>
      </div>
      <footer className="import-actions"><button type="button" disabled={disabled} onClick={() => { setDrafts([]); setSelected(0); setError(''); }}>重新选择文件</button>
        <button type="button" className="import-primary" disabled={disabled || approved !== drafts.length} onClick={save}>保存到我的档案</button></footer>
    </>}
  </div>;
}
