import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { FiHeart, FiCheck, FiEdit3, FiLink, FiPlus } from 'react-icons/fi';
import StudioHeader from '../components/StudioHeader';
import TemplateCover from '../components/TemplateCover';
import { templates } from '../config/templates';
import { defaultInvitation } from '../context/WeddingContext';
import { readOwned } from '../utils/drafts';
import { useAuth } from '../context/AuthContext';
import { apiBase } from '../config/wedding';
import { requestJson } from '../utils/request';

export default function HomePage() {
  const { user } = useAuth();
  return <div className="studio-page"><StudioHeader />
    <main>
      <section className="studio-intro"><span className="studio-eyebrow"><FiHeart aria-hidden="true" /> A LITTLE LETTER, A BIG BEGINNING</span><h1>우리의 이야기가<br />한 장의 초대가 되는 순간</h1><p>마음에 드는 디자인을 고르고, 두 사람의 이야기를 채워보세요.<br />소중한 분들에게 전할 청첩장, 직접 만들 수 있어요.</p><div className="studio-benefits"><span><FiCheck /> 아이디·비밀번호로 간편 가입</span><span><FiCheck /> 사진과 문구를 내 마음대로</span><span><FiCheck /> 나만의 공유 주소</span></div>{!user && <p className="auth-notice">청첩장을 만들기 전에 먼저 <Link to="/register">회원가입</Link>해주세요. 이미 가입하셨다면 <Link to="/login">로그인</Link>해주세요.</p>}</section>
      <section id="templates" className="templates-section"><div className="studio-section-heading"><div><span className="studio-eyebrow">CHOOSE YOUR MOOD</span><h2>어떤 분위기의 초대를 전할까요?</h2></div><span className="template-count">3가지 취향, 하나의 특별한 날</span></div>
        <div className="template-cards">{templates.map(template => <article className="template-card" key={template.id}>
          <Link to={`/templates/${template.id}`} className="template-card-preview" aria-label={`${template.name} 템플릿 구경하기`}><div className="template-preview-frame"><TemplateCover compact template={template.id} data={defaultInvitation} /></div><span className="preview-hover-label">전체 청첩장 구경하기</span></Link>
          <div className="template-card-copy"><div className="template-card-title"><span style={{ background: template.color }} /><h3>{template.name}</h3><small>{template.english}</small></div><p>{template.description}</p><div className="template-card-actions"><Link to={`/templates/${template.id}`}>미리보기</Link><Link to={user ? `/create?template=${template.id}` : `/register?next=${encodeURIComponent(`/create?template=${template.id}`)}`}>{user ? '이 디자인으로 만들기' : '회원가입하고 시작하기'} <FiPlus aria-hidden="true" /></Link></div></div>
        </article>)}</div>
      </section>
      <section className="how-it-works"><span className="studio-eyebrow">MADE BY YOU, WITH LOVE</span><h2>생각보다 간단한, 우리의 초대</h2><div>{[[FiHeart, '취향을 고르세요', '세 가지 템플릿을 실제 청첩장처럼 둘러보세요.'], [FiEdit3, '이야기를 채워주세요', '이름, 사진, 예식 정보가 미리보기에 바로 반영돼요.'], [FiLink, '우리의 주소를 전하세요', '직접 정한 주소로 생성하고 소중한 분들에게 공유하세요.']].map(([Icon, title, text]) => <article key={title}><Icon aria-hidden="true" /><h3>{title}</h3><p>{text}</p></article>)}</div><Link className="studio-button studio-button-dark" to={user ? '/create' : '/register'}>{user ? '나만의 청첩장 만들기' : '회원가입하고 시작하기'}</Link></section>
    </main><footer className="studio-footer"><span>초대의 순간</span><p>당신의 가장 빛나는 시작을 함께합니다.</p><small>Invitation of Love</small></footer>
  </div>;
}

export function MyInvitationsPage() {
  const { user } = useAuth();
  const [entries, setEntries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  const [claiming, setClaiming] = useState(false);
  const [notice, setNotice] = useState('');
  const legacy = readOwned().filter(entry => entry.editToken && !entries.some(owned => owned.slug === entry.slug));
  useEffect(() => {
    const controller = new AbortController();
    setLoading(true); setError('');
    requestJson(`${apiBase}/invitations/mine`, { signal: controller.signal }).then(setEntries).catch(error => { if (!controller.signal.aborted) setError(error.message); }).finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [user.id, attempt]);
  async function claimLegacy() {
    setClaiming(true); let count = 0;
    for (const entry of legacy) {
      try { await requestJson(`${apiBase}/invitations/${encodeURIComponent(entry.slug)}/claim`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ editToken: entry.editToken }) }); count++; } catch { /* Already owned or invalid legacy credentials remain unclaimed. */ }
    }
    setNotice(`${count}개의 기존 청첩장을 연결했어요. 이미 다른 계정에 연결되었거나 편집 키가 없는 청첩장은 가져올 수 없어요.`);
    setClaiming(false); setAttempt(value => value + 1);
  }
  return <div className="studio-page"><StudioHeader /><main className="my-invitations"><span className="studio-eyebrow">YOUR LITTLE LETTERS</span><h1>내 청첩장</h1><p>{user.username}님 계정에서 만든 청첩장입니다. 다른 기기에서도 로그인하면 수정할 수 있어요.</p>{legacy.length > 0 && <div className="auth-notice"><p>회원 기능 도입 전에 이 브라우저에서 만든 청첩장이 있나요?</p><button className="studio-button" disabled={claiming} onClick={claimLegacy}>{claiming ? '연결 중…' : '기존 청첩장을 내 계정에 연결'}</button></div>}{notice && <p role="status">{notice}</p>}{loading ? <p role="status">청첩장을 불러오고 있어요…</p> : error ? <div role="alert"><p>{error}</p><button className="studio-button" onClick={() => setAttempt(value => value + 1)}>다시 시도</button></div> : entries.length ? <div className="owned-list">{entries.map(entry => <article key={entry.slug}><span className="owned-symbol"><FiHeart /></span><div><h2>{entry.title}</h2><p>/i/{entry.slug}</p><small className="watermark-status">{entry.watermarkRemoved ? '워터마크 해제됨' : '워터마크 표시 중 · 관리자 승인 후 해제'}</small></div><Link className="studio-button" to={`/i/${entry.slug}`}>보기</Link><Link className="studio-button studio-button-dark" to={`/edit/${entry.slug}`}>수정</Link></article>)}</div> : <div className="studio-empty"><FiEdit3 /><h2>첫 초대장을 만들어볼까요?</h2><p>마음에 드는 템플릿으로 두 사람의 이야기를 담아보세요.</p><Link className="studio-button studio-button-dark" to="/create">청첩장 만들기</Link></div>}</main></div>;
}
