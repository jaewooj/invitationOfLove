import { useState, useEffect, useCallback } from 'react';
import { FiMessageSquare, FiRefreshCw } from 'react-icons/fi';
import { apiBase } from '../config/wedding';
import { requestJson } from '../utils/request';
import { useWedding } from '../context/WeddingContext';

export default function GuestBook() {
  const { demo, slug } = useWedding();
  const endpoint = slug ? `${apiBase}/invitations/${encodeURIComponent(slug)}/guestbook` : `${apiBase}/guestbook`;
  const [entries, setEntries] = useState([]);
  const [name, setName] = useState('');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [notice, setNotice] = useState('');
  const [visible, setVisible] = useState(3);
  const fetchEntries = useCallback(async signal => {
    if (demo) { setLoading(false); return; }
    setLoading(true); setLoadError('');
    try {
      const data = await requestJson(endpoint, { signal });
      if (!Array.isArray(data)) throw new Error('Invalid response');
      setEntries(data);
    } catch {
      if (signal?.aborted) return;
      setLoadError('축하 메시지를 불러오지 못했어요. 잠시 후 다시 시도해주세요.');
    } finally { if (!signal?.aborted) setLoading(false); }
  }, [demo, endpoint]);
  useEffect(() => { const request = new AbortController(); fetchEntries(request.signal); return () => request.abort(); }, [fetchEntries]);
  async function handleSubmit(event) {
    event.preventDefault();
    if (demo) { setNotice('미리보기에서는 메시지가 저장되지 않아요.'); return; }
    if (saving) return;
    if (!name.trim() || !message.trim()) { setNotice('이름과 축하 메시지를 입력해주세요.'); return; }
    setSaving(true); setNotice('');
    try {
      await requestJson(endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: name.trim(), message: message.trim() }) });
      setName(''); setMessage(''); setNotice('따뜻한 축하 메시지를 남겨주셔서 감사합니다.');
      await fetchEntries();
    } catch { setNotice('저장 결과를 확인하지 못했어요. 새로고침으로 등록 여부를 확인한 뒤 다시 시도해주세요.'); }
    finally { setSaving(false); }
  }
  return <section id="guestbook" className="section guestbook-section"><p className="eyebrow">GUEST BOOK</p><h2>따뜻한 한마디</h2><p className="section-description">두 사람의 시작에 축하의 마음을 남겨주세요.</p>
    <form className="guestbook-form" onSubmit={handleSubmit}><label htmlFor="guest-name">보내는 분</label><input id="guest-name" autoComplete="name" placeholder="이름을 입력해주세요" maxLength={100} value={name} onChange={e => setName(e.target.value)} required disabled={saving} /><label htmlFor="guest-message">축하 메시지</label><textarea id="guest-message" placeholder="오래도록 기억할 따뜻한 마음을 전해주세요." rows={4} maxLength={1000} value={message} onChange={e => setMessage(e.target.value)} required disabled={saving} /><span className="character-count">{message.length} / 1,000</span><button className="button button-primary" disabled={saving} type="submit"><FiMessageSquare aria-hidden="true" />{saving ? '마음을 전하고 있어요…' : '축하의 마음 남기기'}</button><p className="inline-notice" role="status">{notice}</p></form>
    <div className="guestbook-list-heading"><h3>함께 보내주신 마음 <span>{entries.length}</span></h3><button className="text-button" onClick={() => fetchEntries()} disabled={loading} aria-label="방명록 새로고침"><FiRefreshCw /></button></div>
    {loading ? <p className="empty-state" role="status">축하 메시지를 불러오고 있어요.</p> : loadError ? <div className="empty-state" role="status"><p>{loadError}</p><button className="text-button" onClick={() => fetchEntries()}>다시 불러오기</button></div> : !entries.length ? <p className="empty-state">가장 먼저 두 사람을 축하해주세요.</p> : <ul className="guestbook-list">{entries.slice(0, visible).map(entry => <li key={entry.id}><div><strong>{entry.name}</strong>{entry.created_at && !Number.isNaN(Date.parse(entry.created_at)) && <time dateTime={entry.created_at}>{new Date(entry.created_at).toLocaleDateString('ko-KR', { timeZone: 'Asia/Seoul' })}</time>}</div><p>{entry.message}</p></li>)}</ul>}
    {entries.length > visible && <button className="button button-outline" onClick={() => setVisible(n => n + 5)}>축하 메시지 더 보기</button>}
  </section>;
}
