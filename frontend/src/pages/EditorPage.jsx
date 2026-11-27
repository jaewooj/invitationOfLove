import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { FiArrowLeft, FiCheck, FiImage, FiMapPin, FiPlus, FiSave, FiSmartphone, FiX, FiEye } from 'react-icons/fi';
import InvitationView from '../components/InvitationView';
import { defaultInvitation } from '../context/WeddingContext';
import { templates, getTemplate } from '../config/templates';
import { apiBase } from '../config/wedding';
import { requestJson } from '../utils/request';
import { loadKakaoMap } from '../utils/kakaoMap';
import { readDraft, saveDraft, removeDraft } from '../utils/drafts';
import { useAuth } from '../context/AuthContext';

function Field({ label, hint, multiline = false, ...props }) {
  const Control = multiline ? 'textarea' : 'input';
  return <label className="editor-field"><span>{label}</span><Control {...props} />{hint && <small>{hint}</small>}</label>;
}
function newToken() {
  return Array.from(crypto.getRandomValues(new Uint8Array(32)), byte => byte.toString(16).padStart(2, '0')).join('');
}
async function preparePhoto(file) {
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) throw new Error('JPG, PNG, WebP 사진을 선택해주세요. HEIC 사진은 JPG로 변환해주세요.');
  if (file.size > 15 * 1024 * 1024) throw new Error('원본 사진은 한 장에 15MB 이내로 선택해주세요.');
  const url = URL.createObjectURL(file);
  try {
    const image = await new Promise((resolve, reject) => { const image = new Image(); image.onload = () => resolve(image); image.onerror = () => reject(new Error('사진을 읽을 수 없어요. 다른 파일을 선택해주세요.')); image.src = url; });
    const scale = Math.min(1, 1600 / Math.max(image.naturalWidth, image.naturalHeight));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
    const context = canvas.getContext('2d');
    context.fillStyle = '#ffffff'; context.fillRect(0, 0, canvas.width, canvas.height); context.drawImage(image, 0, 0, canvas.width, canvas.height);
    let quality = .86, encoded = canvas.toDataURL('image/jpeg', quality);
    while (encoded.length > 2700000 && quality > .4) { quality -= .15; encoded = canvas.toDataURL('image/jpeg', quality); }
    if (encoded.length > 2700000) throw new Error('사진 용량을 줄인 뒤 다시 선택해주세요.');
    return encoded;
  } finally { URL.revokeObjectURL(url); }
}

export default function EditorPage() {
  const { slug: editingSlug } = useParams();
  const [search] = useSearchParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [data, setData] = useState(defaultInvitation);
  const [slug, setSlug] = useState('');
  const [ready, setReady] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [saveStatus, setSaveStatus] = useState('');
  const [error, setError] = useState('');
  const [publishing, setPublishing] = useState(false);
  const [photoBusy, setPhotoBusy] = useState(false);
  const [geocoding, setGeocoding] = useState(false);
  const [mapNotice, setMapNotice] = useState('');
  const [availability, setAvailability] = useState({ state: 'idle', message: '' });
  const [checkAttempt, setCheckAttempt] = useState(0);
  const [watermarkRemoved, setWatermarkRemoved] = useState(false);
  const [mobileTab, setMobileTab] = useState('edit');
  const creationToken = useRef(null);
  if (!creationToken.current) creationToken.current = newToken();
  const preview = useRef(null);
  const draftKey = `account:${user.id}:` + (editingSlug ? 'edit:' + editingSlug : 'new');
  const requestedTemplate = search.get('template');

  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    setReady(false); setLoadError(''); setError('');
    (async () => {
      const saved = await readDraft(draftKey).catch(() => null);
      let initial = { ...defaultInvitation, template: getTemplate(requestedTemplate).id };
      if (editingSlug) {
        const published = await requestJson(`${apiBase}/invitations/${encodeURIComponent(editingSlug)}`, { signal: controller.signal });
        if (!published.canEdit) throw new Error('본인 계정에서 만든 청첩장만 수정할 수 있어요.');
        if (active) setWatermarkRemoved(published.watermarkRemoved);
        initial = saved?.savedAt > Date.parse(published.updatedAt) ? saved.data : published.data;
      } else if (saved?.data) initial = { ...saved.data, ...(requestedTemplate ? { template: getTemplate(requestedTemplate).id } : {}) };
      if (!active) return;
      setData(initial);
      setSlug(editingSlug || saved?.slug || '');
      if (saved?.creationToken) creationToken.current = saved.creationToken;
      setSaveStatus(saved ? '저장된 작성 내용을 불러왔어요' : '작성 내용은 이 브라우저에 자동 저장돼요');
      setReady(true);
    })().catch(error => { if (active) setLoadError(error.message); });
    return () => { active = false; controller.abort(); };
  }, [draftKey, editingSlug, requestedTemplate]);

  useEffect(() => {
    if (!ready || publishing) return;
    let active = true;
    setSaveStatus('저장 중…');
    const timer = setTimeout(() => {
      saveDraft(draftKey, { data, slug, creationToken: creationToken.current, savedAt: Date.now() })
        .then(() => { if (active) setSaveStatus('이 브라우저에 자동 저장됨'); })
        .catch(() => { if (active) setSaveStatus('자동 저장을 사용할 수 없어요. 창을 닫기 전에 생성해주세요.'); });
    }, 650);
    return () => { active = false; clearTimeout(timer); };
  }, [data, slug, draftKey, ready, publishing]);

  useEffect(() => {
    if (editingSlug) { setAvailability({ state: 'available', message: '생성된 URL 이름은 유지됩니다.' }); return; }
    if (!slug) { setAvailability({ state: 'idle', message: '영문 소문자, 숫자, 하이픈으로 3~40자를 입력해주세요.' }); return; }
    if (!/^[a-z0-9][a-z0-9-]{1,38}[a-z0-9]$/.test(slug)) { setAvailability({ state: 'invalid', message: '3~40자의 영문 소문자·숫자·하이픈을 사용하고, 처음과 끝에는 하이픈을 넣지 마세요.' }); return; }
    const controller = new AbortController();
    setAvailability({ state: 'checking', message: '주소를 확인하고 있어요…' });
    const timer = setTimeout(() => requestJson(`${apiBase}/invitations/availability?slug=${encodeURIComponent(slug)}`, { signal: controller.signal })
      .then(result => setAvailability({ state: result.available ? 'available' : 'invalid', message: result.reason }))
      .catch(error => { if (!controller.signal.aborted) setAvailability({ state: 'error', message: error.message }); }), 450);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [slug, editingSlug, checkAttempt]);

  function patch(fields) { setData(current => ({ ...current, ...fields })); }
  function field(name, label, options = {}) {
    return <Field label={label} value={data[name] || ''} onChange={event => patch({ [name]: event.target.value, ...(name === 'groom' ? { groomShort: event.target.value } : name === 'bride' ? { brideShort: event.target.value } : {}) })} {...options} />;
  }
  function toggle(name) { setData(current => ({ ...current, sections: { ...current.sections, [name]: !current.sections?.[name] } })); }
  function sectionToggle(name, label) { return <label className="editor-toggle"><span>{label}</span><input type="checkbox" checked={data.sections?.[name] !== false} onChange={() => toggle(name)} /><span className="toggle-track" aria-hidden="true" /></label>; }

  async function addPhotos(event) {
    const input = event.target;
    const files = Array.from(input.files || []);
    if (!files.length) return;
    const base = data.images.every(src => src.startsWith('/images/')) ? [] : data.images;
    if (base.length + files.length > 10) { setError('사진은 총 10장까지 등록할 수 있어요. 기존 사진을 지우거나 선택한 수를 줄여주세요.'); input.value = ''; return; }
    setPhotoBusy(true); setError('');
    try {
      const photos = [];
      for (const file of files) photos.push(await preparePhoto(file));
      setData(current => ({ ...current, images: [...base, ...photos] }));
    } catch (error) { setError(error.message); }
    finally { setPhotoBusy(false); input.value = ''; }
  }
  async function findLocation() {
    if (!data.address.trim()) { setMapNotice('먼저 예식장 주소를 입력해주세요.'); return; }
    setGeocoding(true); setMapNotice('');
    const address = data.address;
    try {
      const maps = await loadKakaoMap();
      if (!maps.services) throw new Error('지도 검색을 사용할 수 없어요. 주소를 확인한 뒤 다시 시도해주세요.');
      const result = await new Promise((resolve, reject) => {
        const timer = setTimeout(() => reject(new Error('위치 검색 시간이 초과되었어요. 다시 시도해주세요.')), 10000);
        new maps.services.Geocoder().addressSearch(address, (results, status) => { clearTimeout(timer); if (status === maps.services.Status.OK && results.length) resolve(results[0]); else reject(new Error('주소를 찾지 못했어요. 도로명 주소를 확인해주세요.')); });
      });
      setData(current => current.address === address ? { ...current, latitude: Number(result.y), longitude: Number(result.x) } : current);
      setMapNotice('지도 위치를 찾았어요. 오른쪽 미리보기에서 확인해주세요.');
    } catch (error) { setMapNotice(error.message); }
    finally { setGeocoding(false); }
  }

  function accountField(side, index, name, value) {
    setData(current => ({ ...current, accounts: { ...current.accounts, [side]: current.accounts[side].map((entry, position) => position === index ? { ...entry, [name]: value } : entry) } }));
  }
  async function publish(event) {
    event.preventDefault(); setError('');
    if (publishing || photoBusy) return;
    if (availability.state !== 'available') { setError('사용 가능한 URL 이름을 확인해주세요.'); return; }
    setPublishing(true);
    try {
      const result = await requestJson(editingSlug ? `${apiBase}/invitations/${encodeURIComponent(editingSlug)}` : `${apiBase}/invitations`, {
        method: editingSlug ? 'PUT' : 'POST',
        timeout: 60000,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ slug, data, creationToken: creationToken.current }),
      });
      await removeDraft(draftKey).catch(() => {});
      navigate('/i/' + result.slug, { state: { created: !editingSlug } });
    } catch (error) { setError(error.message || '생성하지 못했어요. 입력 내용은 보관되어 있으니 다시 시도해주세요.'); }
    finally { setPublishing(false); }
  }
  function scrollPreview(id) {
    preview.current?.querySelector(id === 'cover' ? '.template-cover' : '#' + id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    setMobileTab('preview');
  }

  if (loadError) return <div className="studio-state-page"><h1>편집 화면을 열지 못했어요</h1><p>{loadError}</p><Link className="studio-button" to="/">처음으로</Link><button className="studio-button studio-button-dark" onClick={() => window.location.reload()}>다시 시도</button></div>;
  if (!ready) return <div className="studio-state-page" role="status"><span className="spinner" /><p>편집 화면을 준비하고 있어요.</p></div>;
  const day = data.eventDay ?? data.date.slice(0, 10);
  const clock = data.eventClock ?? data.date.slice(11, 16);
  return <div className="editor-page">
    <header className="editor-header"><Link to="/" className="editor-home"><FiArrowLeft /> 템플릿 목록</Link><div><strong>{editingSlug ? '청첩장 수정' : '우리의 청첩장 만들기'}</strong><span><FiSave />{saveStatus}</span></div><button className="studio-button studio-button-dark" type="submit" form="invitation-editor" disabled={publishing || photoBusy || availability.state !== 'available'}>{publishing ? '저장하고 있어요…' : editingSlug ? '수정 완료' : '생성하기'}</button></header>
    <div className="editor-mobile-tabs"><button className={mobileTab === 'edit' ? 'active' : ''} onClick={() => setMobileTab('edit')}>내용 편집</button><button className={mobileTab === 'preview' ? 'active' : ''} onClick={() => setMobileTab('preview')}><FiEye /> 실시간 미리보기</button></div>
    <div className={`editor-layout mobile-${mobileTab}`}>
      <form id="invitation-editor" className="editor-panel" onSubmit={publish} onInvalidCapture={event => { const details = event.target.closest('details'); if (details) details.open = true; setMobileTab('edit'); }}>
        <div className="editor-panel-intro"><span className="studio-eyebrow">MAKE IT YOURS</span><h1>두 사람의 이야기를 담아주세요</h1><p>작성한 내용은 미리보기에 바로 반영돼요.</p></div>
        {error && <p className="editor-error" role="alert">{error}</p>}
        <fieldset disabled={publishing}>
          <details className="editor-group" open><summary><span>디자인 선택</span><FiPlus /></summary><div className="editor-group-content"><div className="editor-template-options">{templates.map(template => <button type="button" key={template.id} className={data.template === template.id ? 'selected' : ''} onClick={() => patch({ template: template.id })}><span style={{ background: template.color }} />{template.name}{data.template === template.id && <FiCheck />}</button>)}</div>{field('coverTitle', '표지 제목', { multiline: true, rows: 2, maxLength: 100, placeholder: getTemplate(data.template).title, hint: '비워두면 템플릿에 어울리는 제목을 사용해요.' })}{field('tagline', '짧은 소개 문구', { maxLength: 120 })}</div></details>
          <details className="editor-group" open><summary><span>기본 정보</span><FiPlus /></summary><div className="editor-group-content"><div className="editor-field-pair">{field('groom', '신랑 이름', { required: true, maxLength: 30 })}{field('bride', '신부 이름', { required: true, maxLength: 30 })}</div><div className="editor-field-pair"><Field label="예식 날짜" type="date" min="2020-01-01" max="2100-12-31" required value={day} onChange={event => patch({ eventDay: event.target.value, date: event.target.value && clock ? `${event.target.value}T${clock}:00+09:00` : '' })} /><Field label="예식 시간 · 한국 시간" type="time" required value={clock} onChange={event => patch({ eventClock: event.target.value, date: day && event.target.value ? `${day}T${event.target.value}:00+09:00` : '' })} /></div></div></details>
          <details className="editor-group"><summary><span>초대글과 인사말</span><FiPlus /></summary><div className="editor-group-content">{field('invitationTitle', '초대글 제목', { maxLength: 80 })}{field('invitationMessage', '초대글', { multiline: true, rows: 9, required: true, maxLength: 2000, hint: '줄을 비우면 문단이 나뉘어요.' })}{field('closingMessage', '마지막 인사', { multiline: true, rows: 3, maxLength: 500 })}</div></details>
          <details className="editor-group"><summary><span>사진과 갤러리 <small>{data.images.length}장</small></span><FiPlus /></summary><div className="editor-group-content"><p className="editor-help">첫 사진이 대표 이미지로 사용돼요. 내 사진을 처음 올리면 예시 사진 전체를 교체합니다.</p><label className="photo-upload"><FiImage /><strong>{photoBusy ? '사진을 준비하고 있어요…' : '내 사진 선택하기'}</strong><span>JPG · PNG · WebP / 최대 10장</span><input type="file" accept="image/jpeg,image/png,image/webp" multiple onChange={addPhotos} disabled={photoBusy} /></label><div className="editor-photos">{data.images.map((src, index) => <div className="editor-photo" key={index}><img src={src} alt={`등록 사진 ${index + 1}`} /><div><button type="button" disabled={photoBusy || index === 0} onClick={() => patch({ images: [src, ...data.images.filter((_, position) => position !== index)] })}>{index === 0 ? '대표 사진' : '대표로 선택'}</button><button type="button" disabled={photoBusy || data.images.length === 1} aria-label={`사진 ${index + 1} 삭제`} onClick={() => patch({ images: data.images.filter((_, position) => position !== index) })}><FiX /></button></div></div>)}</div>{sectionToggle('gallery', '갤러리 표시')}</div></details>
          <details className="editor-group"><summary><span>예식 장소와 교통 안내</span><FiPlus /></summary><div className="editor-group-content">{field('venue', '예식장 이름', { required: true, maxLength: 120 })}{field('hall', '층수 · 홀 이름', { maxLength: 100, placeholder: '예: 3층 그랜드홀' })}<Field label="예식장 주소" required maxLength={200} value={data.address} onChange={event => patch({ address: event.target.value, latitude: null, longitude: null })} /><button type="button" className="studio-button editor-location-button" disabled={geocoding} onClick={findLocation}><FiMapPin />{geocoding ? '위치를 찾고 있어요…' : '주소로 지도 위치 찾기'}</button><p className="editor-help" role="status">{mapNotice || (data.latitude == null ? '지도를 표시하려면 위치 찾기를 눌러주세요. 위치를 찾지 않아도 길찾기 링크는 사용할 수 있어요.' : '지도 위치가 설정되어 있어요.')}</p>{field('subway', '지하철 안내', { multiline: true, rows: 3, maxLength: 700 })}{field('bus', '버스 안내', { multiline: true, rows: 3, maxLength: 700 })}{field('parking', '주차 안내', { multiline: true, rows: 3, maxLength: 700 })}{sectionToggle('location', '오시는 길 표시')}</div></details>
          <details className="editor-group"><summary><span>가족과 연락처</span><FiPlus /></summary><div className="editor-group-content"><p className="editor-help">비워둔 연락처는 청첩장에 표시하지 않아요.</p><div className="editor-field-pair">{field('groomPhone', '신랑 연락처', { type: 'tel', maxLength: 30 })}{field('bridePhone', '신부 연락처', { type: 'tel', maxLength: 30 })}</div><div className="editor-field-pair">{field('groomFather', '신랑 아버지', { maxLength: 30 })}{field('groomMother', '신랑 어머니', { maxLength: 30 })}</div><div className="editor-field-pair">{field('brideFather', '신부 아버지', { maxLength: 30 })}{field('brideMother', '신부 어머니', { maxLength: 30 })}</div></div></details>
          <details className="editor-group"><summary><span>마음 전하실 곳</span><FiPlus /></summary><div className="editor-group-content">{sectionToggle('gift', '계좌 정보 표시')}{['groom', 'bride'].map(side => <div className="editor-accounts" key={side}><h3>{side === 'groom' ? '신랑 측' : '신부 측'}</h3>{data.accounts[side].map((account, index) => <div className="editor-account" key={index}>{['name', 'bank', 'account'].map((name, fieldIndex) => <Field key={name} label={['예금주', '은행', '계좌번호'][fieldIndex]} maxLength={name === 'account' ? 60 : 30} required value={account[name]} onChange={event => accountField(side, index, name, event.target.value)} />)}<button className="editor-remove-account" type="button" onClick={() => setData(current => ({ ...current, accounts: { ...current.accounts, [side]: current.accounts[side].filter((_, position) => position !== index) } }))}><FiX /> 이 계좌 삭제</button></div>)}<button type="button" className="studio-button" disabled={data.accounts[side].length >= 3} onClick={() => setData(current => ({ ...current, sections: { ...current.sections, gift: true }, accounts: { ...current.accounts, [side]: [...current.accounts[side], { name: '', bank: '', account: '' }] } }))}><FiPlus /> 계좌 추가</button></div>)}</div></details>
          <details className="editor-group"><summary><span>기능 설정</span><FiPlus /></summary><div className="editor-group-content">{sectionToggle('guestbook', '방명록 사용')}{sectionToggle('countdown', '결혼식 카운트다운 표시')}{sectionToggle('music', '배경음악 버튼 표시')}<p className="editor-help">배경음악은 방문자가 음악 버튼을 누르면 재생돼요.</p></div></details>
          <details className="editor-group editor-url-group" open><summary><span>우리만의 URL</span><FiPlus /></summary><div className="editor-group-content"><label className="editor-field"><span>청첩장 URL 이름</span><div className="slug-input"><span>/i/</span><input aria-label="청첩장 URL 이름" autoComplete="off" spellCheck={false} value={slug} onChange={event => setSlug(event.target.value.toLowerCase().replace(/\s/g, '-'))} maxLength={40} required readOnly={!!editingSlug} placeholder="jihoon-yejin" /></div></label><p className={`slug-status ${availability.state}`} role="status">{availability.state === 'available' && <FiCheck />}{availability.message}</p>{availability.state === 'error' && <button type="button" className="text-button" onClick={() => setCheckAttempt(value => value + 1)}>주소 다시 확인</button>}<p className="url-preview">{window.location.origin}/i/{slug || '우리의-이름'}</p></div></details>
        </fieldset>
        {error && <p className="editor-error" role="alert">{error}</p>}
        <div className="editor-publish-note"><FiCheck /><p>생성하면 주소를 아는 누구나 볼 수 있어요.<br />연락처와 계좌 정보를 한 번 더 확인해주세요.</p></div>
        <button type="submit" className="studio-button studio-button-dark editor-submit" disabled={publishing || photoBusy || availability.state !== 'available'}>{publishing ? '저장하고 있어요…' : editingSlug ? '수정 내용 저장하기' : '청첩장 생성하기'}</button>
      </form>
      <aside className="editor-preview"><div className="editor-preview-heading"><span><FiSmartphone /> 실시간 미리보기</span><span>내용을 바꾸면 바로 반영돼요</span></div><nav className="preview-section-tabs" aria-label="미리보기 위치"><button onClick={() => scrollPreview('cover')}>표지</button><button onClick={() => scrollPreview('invitation')}>초대글</button><button onClick={() => scrollPreview('location')}>오시는 길</button></nav><div className="editor-device"><div ref={preview} className="editor-preview-scroll"><InvitationView key={data.template} data={data} demo embedded watermarkRemoved={watermarkRemoved} /></div></div><p className="preview-caption">워터마크는 관리자 승인 후 해제됩니다. 미리보기 방명록은 저장되지 않아요.</p></aside>
    </div>
  </div>;
}
