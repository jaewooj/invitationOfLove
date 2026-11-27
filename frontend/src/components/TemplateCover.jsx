import { getTemplate } from '../config/templates';
import { prepareWedding, useWedding } from '../context/WeddingContext';

function CoverDrawing({ theme }) {
  return <svg className="cover-drawing" viewBox="0 0 360 650" preserveAspectRatio="none" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {theme === 'ink' ? <>
      <path d="M31 462q-18-29 2-62m-2 38q-22-3-16-17 15-2 16 17Zm0-18q17-2 16-16-17 0-16 16ZM65 617q64-22 120 0t112-2M98 612q-4-19 11-17 3 14-11 17Zm71 3q-2 18 12 16 3-11-12-16Zm54 6q-3-19 11-19 5 12-11 19Zm48-3q-3-17 10-20 6 12-10 20Z" />
      <path d="m151 35 5 22q4 12 14 5l3-25Zm11 30-2 14m-9 0h18m20-45-1 23q0 12 12 8l9-24Zm8 34 3 13m-5 4 15-4m-31-56 2-5m7 8 5-1" />
      <path d="m44 51 2 7 6 2-6 2-2 7-2-7-6-2 6-2Zm268 123 3 8 7 2-7 3-3 8-2-8-7-3 7-2Z" />
    </> : theme === 'blush' ? <>
      <path d="M25 9q31 32 4 73m7-57q-19-3-18 10 15 3 18-10Zm5 14q20-2 17 12-13 3-17-12ZM31 61q-19-3-20 10 17 5 20-10Zm305-52q-31 32-4 73m-7-57q19-3 18 10-15 3-18-10Zm-5 14q-20-2-17 12 13 3 17-12Zm10 22q19-3 20 10-17 5-20-10Z" />
      <path d="M58 603q32-17 67 0t69 0 94 0m-183-4q-13-15-13-2t13 2q13-15 13-2t-13 2Zm73 4q-12-15-12-2t12 2q12-15 12-2t-12 2Zm66-3q-12-15-12-2t12 2q12-15 12-2t-12 2Z" />
      <path d="m292 133 8-7 8 7-8 8Zm-3 1h22m-11-12v24M44 478q-10-17-12-2t12 2q13-15 14-2t-14 2Z" />
    </> : <>
      <circle cx="40" cy="42" r="10" /><path d="M40 24v-5m0 46v-5M22 42h-5m46 0h-5M27 29l-4-4m30 30 4 4M27 55l-4 4m30-30 4-4m-22 9h1m8 0h1m-10 8q5 5 10 0" />
      <path d="M294 42q-4-12 8-14 7-14 17-1 13-2 14 15Zm-285 105q-3-10 7-12 7-11 15 0 12-2 14 12Zm107 468q-2-10 8-11 6-12 15-2 13-3 14 13Zm-50 1h43m48 0h44m-73-31q4-5 8 0 4-5 8 0m143-475q4-5 8 0 4-5 8 0" />
      <path d="M299 172c-27 0-25 30-12 43l5 10h15l5-10c14-15 15-43-13-43Zm0 0q-15 30 0 53m0-53q14 30 0 53m-23-37h46m-37 22h29m-22 15v9h15v-9M19 326q45-48 70-11m-63-14-9-9 18 1-9 8-1 14-8-23" />
      <path d="m285 560 4-3m-13 11h-4m17 4 3 4" />
    </>}
  </svg>;
}

export default function TemplateCover({ data, template, compact = false }) {
  const context = useWedding();
  const wedding = data ? prepareWedding(data) : context.wedding;
  const design = getTemplate(template || wedding.template);
  const title = wedding.coverTitle || design.title;
  const photos = wedding.images;
  return <section className={`template-cover cover-${design.id} ${compact ? 'compact' : ''}`} aria-label={`${design.name} 표지`} aria-hidden={compact || undefined}>
    <CoverDrawing theme={design.id} />
    <div className="cover-title"><p className="cover-kicker">THE WEDDING INVITATION</p><h1>{title}</h1><p className="cover-date">{new Date(wedding.date).toLocaleDateString('sv-SE', { timeZone: 'Asia/Seoul' }).replaceAll('-', ' · ')}</p></div>
    <div className="cover-photo-composition">
      <div className="cover-main-photo"><img src={photos[0]} alt={compact ? '' : `${wedding.groom} · ${wedding.bride}의 대표 사진`} loading={compact ? 'lazy' : 'eager'} /><span className="polaroid-date">{new Date(wedding.date).toLocaleDateString('sv-SE', { timeZone: 'Asia/Seoul' }).replaceAll('-', '.')}</span></div>
      {[1, 2, 3].map((offset, index) => <div key={offset} className={`cover-mini cover-mini-${index + 1}`} aria-hidden="true"><img src={photos[offset % photos.length]} alt="" loading="lazy" /></div>)}
    </div>
    <div className="cover-names">{wedding.groomShort} <span>{design.id === 'ink' ? '+' : '&'}</span> {wedding.brideShort}</div>
    <div className="cover-details"><p>{wedding.dateLabel}</p><p>{wedding.venue}{wedding.hall ? ` · ${wedding.hall}` : ''}</p></div>
    {!compact && wedding.tagline && <p className="cover-tagline">{wedding.tagline}</p>}
    <span className="cover-bottom" aria-hidden="true">♡</span>
  </section>;
}
