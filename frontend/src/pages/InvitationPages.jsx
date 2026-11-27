import { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { FiArrowLeft, FiCopy, FiEdit3, FiCheck, FiHeart } from 'react-icons/fi';
import InvitationView from '../components/InvitationView';
import { defaultInvitation } from '../context/WeddingContext';
import { templates, getTemplate } from '../config/templates';
import { apiBase } from '../config/wedding';
import { requestJson } from '../utils/request';
import { copyText } from '../utils/clipboard';
import { useAuth } from '../context/AuthContext';

export function TemplatePage() {
  const { templateId } = useParams();
  const { user } = useAuth();
  if (!templates.some(template => template.id === templateId)) return <NotFoundPage />;
  const template = getTemplate(templateId);
  const startUrl = user ? `/create?template=${templateId}` : `/register?next=${encodeURIComponent(`/create?template=${templateId}`)}`;
  return <div className="template-demo-page"><div className="demo-toolbar"><Link to="/"><FiArrowLeft /> 템플릿 목록</Link><nav aria-label="다른 템플릿">{templates.map(item => <Link key={item.id} className={item.id === templateId ? 'active' : ''} to={`/templates/${item.id}`}>{item.name}</Link>)}</nav><Link className="studio-button studio-button-dark" to={startUrl}>{user ? '이 템플릿으로 만들기' : '회원가입하고 시작하기'}</Link></div><p className="demo-notice">{template.name} 미리보기 · 예시 내용이며 방명록은 저장되지 않아요. {!user && '청첩장을 만들기 전에 먼저 회원가입해주세요.'}</p><InvitationView key={templateId} data={{ ...defaultInvitation, template: templateId }} demo /><Link className="demo-bottom-create studio-button studio-button-dark" to={startUrl}>{user ? '이 디자인으로 내 청첩장 만들기' : '회원가입하고 시작하기'}</Link></div>;
}

export function PublishedInvitationPage() {
  const { slug } = useParams();
  const location = useLocation();
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  const [notice, setNotice] = useState('');
  const { user } = useAuth();
  useEffect(() => {
    const controller = new AbortController();
    setResult(null); setError('');
    requestJson(`${apiBase}/invitations/${encodeURIComponent(slug)}`, { signal: controller.signal }).then(setResult).catch(error => { if (!controller.signal.aborted) setError(error.status === 404 ? '청첩장을 찾을 수 없어요. 주소를 다시 확인해주세요.' : error.message); });
    return () => controller.abort();
  }, [slug, attempt, user?.id]);
  useEffect(() => {
    if (!result) return;
    const previous = document.title;
    document.title = `${result.data.groom} · ${result.data.bride}의 결혼식에 초대합니다`;
    return () => { document.title = previous; };
  }, [result]);
  async function copy(value, message) { try { await copyText(value); setNotice(message); } catch { setNotice('복사하지 못했어요. 주소창의 주소를 직접 복사해주세요.'); } }
  if (error) return <div className="studio-state-page"><FiHeart /><h1>잠시 확인해주세요</h1><p>{error}</p><button className="studio-button" onClick={() => setAttempt(value => value + 1)}>다시 시도</button><Link className="studio-button studio-button-dark" to="/">처음으로</Link></div>;
  if (!result) return <div className="studio-state-page" role="status"><span className="spinner" /><p>소중한 초대를 불러오고 있어요.</p></div>;
  return <div className="published-page">
    {user && result.canEdit && <div className="owner-toolbar"><Link to="/my"><FiArrowLeft /> 내 청첩장</Link><span><FiCheck />{location.state?.created ? '청첩장이 생성되었어요' : '내 청첩장'}</span><div><button onClick={() => copy(window.location.origin + '/i/' + slug, '청첩장 주소를 복사했어요.')}><FiCopy /> 주소 복사</button><Link to={`/edit/${slug}`}><FiEdit3 /> 수정하기</Link></div>{notice && <p role="status">{notice}</p>}</div>}
    <InvitationView key={slug} data={result.data} slug={slug} watermarkRemoved={result.watermarkRemoved} />
  </div>;
}
export function NotFoundPage() {
  return <div className="studio-state-page"><FiHeart /><h1>페이지를 찾을 수 없어요</h1><p>주소를 확인하거나 마음에 드는 템플릿을 찾아보세요.</p><Link className="studio-button studio-button-dark" to="/">템플릿 보러가기</Link></div>;
}
