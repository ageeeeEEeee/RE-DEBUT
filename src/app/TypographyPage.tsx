import { useState } from 'react';
import { ChevronLeft, Code2, Disc3, FileText } from 'lucide-react';
import { Link } from 'react-router-dom';
import { group, groupCatalog } from '../data/catalog';
import { exportTheme, themes, type ThemeId } from '../styles/themes';
import '../styles/typography-preview.css';

const debut = groupCatalog(group.id)[0];

function AlbumSample() {
  const [imageFailed, setImageFailed] = useState(false);
  return <span className="type-sample" aria-hidden="true">
    <time dateTime={debut.date} className="type-sample-date">{debut.date.replaceAll('-', '.')}</time>
    <span className="type-sample-title">回到出道那天</span>
    <span className="type-sample-art">
      <Disc3 size={32}/>
      {debut.artwork && !imageFailed && <img src={debut.artwork} alt="" decoding="async"
        referrerPolicy="no-referrer" onError={() => setImageFailed(true)}/>}
    </span>
    <span className="type-sample-album" lang={debut.titleLanguage}>{debut.title}</span>
    <span className="type-sample-copy">{debut.description}</span>
  </span>;
}

export default function TypographyPage({ active, onApply }: {
  active: ThemeId;
  onApply: (id: ThemeId) => boolean;
}) {
  const [draft, setDraft] = useState<ThemeId | null>(null);
  const [feedback, setFeedback] = useState('');
  const [exporting, setExporting] = useState(false);
  const selected = draft ?? active;
  const applied = selected === active;
  const selectedName = themes.find(theme => theme.id === selected)!.name;

  function applySelection() {
    const stored = onApply(selected);
    setDraft(null);
    setFeedback(stored ? '已应用「' + selectedName + '」。' : '已在此页面应用。当前浏览器无法保存偏好。');
  }

  async function download(format: 'css' | 'md') {
    setExporting(true);
    setFeedback('');
    try {
      await exportTheme(active, format);
    } catch {
      setFeedback('文件生成失败，请重试。');
    } finally {
      setExporting(false);
    }
  }

  return <div className="type-page">
    <Link className="back" to="/me"><ChevronLeft size={18}/> 返回我的</Link>
    <header className="type-page-heading">
      <h1>字体与排版</h1>
      <p>用同一张出道专辑比较四套排版。应用后，网页会采用所选的字体、字号和间距。</p>
    </header>
    <div className="type-apply">
      <span>{applied ? '当前方案' : '待应用'}<strong>{selectedName}</strong></span>
      <button type="button" className="primary" disabled={applied} onClick={applySelection}>应用到网页</button>
    </div>
    <fieldset className="type-options">
      <legend className="type-sr-only">选择排版方案</legend>
      {themes.map(theme => <label key={theme.id} className="type-choice" data-type-theme={theme.id}
        data-selected={theme.id === selected}>
        <input type="radio" name="typography" value={theme.id} checked={theme.id === selected}
          aria-labelledby={'type-name-' + theme.id} aria-describedby={'type-summary-' + theme.id}
          onChange={() => { setDraft(theme.id); setFeedback(''); }}/>
        <AlbumSample/>
        <span className="type-caption">
          <span className="type-caption-copy">
            <strong id={'type-name-' + theme.id}>{theme.name}</strong>
            <span id={'type-summary-' + theme.id}>{theme.summary}</span>
          </span>
          <span className="type-radio" aria-hidden="true"/>
        </span>
      </label>)}
    </fieldset>
    {applied && <div className="type-exports" aria-label="导出当前方案" role="group">
      <button type="button" className="secondary" disabled={exporting} onClick={() => void download('css')}><Code2 size={17}/> 导出 theme.css</button>
      <button type="button" className="secondary" disabled={exporting} onClick={() => void download('md')}><FileText size={17}/> 导出设计规范</button>
    </div>}
    <p className="type-result" role="status">{feedback}</p>
  </div>;
}
