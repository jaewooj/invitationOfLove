import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import StudioHeader from '../components/StudioHeader';
import { apiBase } from '../config/wedding';
import { requestJson } from '../utils/request';
export default function AdminPage() {
  const [overview, setOverview] = useState(null);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState('all');
  const [pending, setPending] = useState(null);
  const [notice, setNotice] = useState('');
  useEffect(() => {
    const controller = new AbortController(); setError('');
    requestJson(`${apiBase}/admin/overview`, { signal: controller.signal }).then(setOverview).catch(error => { if (!controller.signal.aborted) setError(error.message); });
    return () => controller.abort();
  }, [attempt]);
  async function toggle(entry) {
    setPending(entry.slug); setError(''); setNotice('');
    try {
      const result = await requestJson(`${apiBase}/admin/invitations/${encodeURIComponent(entry.slug)}/watermark`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ watermarkRemoved: !entry.watermarkRemoved }) });
      setOverview(current => ({ ...current, invitations: current.invitations.map(item => item.slug === result.slug ? { ...item, watermarkRemoved: result.watermarkRemoved } : item) }));
      setNotice(`${entry.title} 청첩장의 워터마크를 ${result.watermarkRemoved ? '해제' : '다시 표시'}했어요.`);
    } catch (error) { setError(error.message); } finally { setPending(null); }
  }
  const users = overview?.users.filter(user => user.username.includes(query.trim().toLowerCase())) || [];
  const invitations = overview?.invitations.filter(entry => (selected === 'all' || String(entry.ownerId) === selected) && (entry.username || '').includes(query.trim().toLowerCase())) || [];
  return <div className="studio-page"><StudioHeader /><main className="admin-page"><span className="studio-eyebrow">ADMINISTRATION</span><h1>회원과 청첩장 관리</h1><p>회원별 청첩장을 확인하고, 각 청첩장의 워터마크 표시 여부를 관리하세요.</p>{error && <div className="editor-error" role="alert">{error} <button className="text-button" onClick={() => setAttempt(value => value + 1)}>다시 불러오기</button></div>}{notice && <p className="auth-notice" role="status">{notice}</p>}{!overview ? <p role="status">관리 정보를 불러오고 있어요…</p> : <><div className="admin-stats"><div><strong>{overview.users.length}</strong><span>가입 계정</span></div><div><strong>{overview.invitations.length}</strong><span>생성한 청첩장</span></div><div><strong>{overview.invitations.filter(entry => !entry.watermarkRemoved).length}</strong><span>워터마크 표시 중</span></div></div><label className="editor-field"><span>회원 아이디 검색</span><input value={query} onChange={event => setQuery(event.target.value)} placeholder="아이디로 검색하세요" /></label><div className="admin-layout"><section className="admin-members"><h2>가입 회원</h2><button className={selected === 'all' ? 'selected' : ''} onClick={() => setSelected('all')}>전체 청첩장 보기</button>{users.map(user => <button className={selected === String(user.id) ? 'selected' : ''} key={user.id} onClick={() => setSelected(String(user.id))}><span><strong>{user.username}</strong><small>{user.role === 'admin' ? '관리자' : '회원'} · {new Date(user.createdAt).toLocaleDateString('ko-KR')}</small></span><span>{user.invitationCount}개</span></button>)}{!users.length && <p>검색된 회원이 없어요.</p>}</section><section className="admin-invitations"><h2>{selected === 'all' ? '전체 청첩장' : `${overview.users.find(user => String(user.id) === selected)?.username || ''}님의 청첩장`}</h2>{invitations.map(entry => <article className="admin-invitation" key={entry.slug}><div><span className={`admin-badge ${entry.watermarkRemoved ? 'removed' : ''}`}>{entry.watermarkRemoved ? '워터마크 해제' : '워터마크 표시'}</span><h3>{entry.title}</h3><p>{entry.username || '기존 청첩장 · 계정 미연결'} · /i/{entry.slug}</p><small>{new Date(entry.createdAt).toLocaleDateString('ko-KR')}</small></div><div className="admin-actions"><Link className="studio-button" to={`/i/${entry.slug}`} target="_blank" rel="noreferrer">청첩장 보기</Link><button className="studio-button studio-button-dark" disabled={pending !== null} onClick={() => toggle(entry)}>{pending === entry.slug ? '변경 중…' : entry.watermarkRemoved ? '워터마크 다시 표시' : '워터마크 해제'}</button></div></article>)}{!invitations.length && <div className="studio-empty"><p>해당 회원이 만든 청첩장이 없어요.</p></div>}</section></div></>}</main></div>;
}
