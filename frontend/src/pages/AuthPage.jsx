import { useState } from 'react';
import { Link, Navigate, useSearchParams } from 'react-router-dom';
import { FiHeart, FiEye, FiEyeOff } from 'react-icons/fi';
import { useAuth } from '../context/AuthContext';
import StudioHeader from '../components/StudioHeader';

export default function AuthPage({ mode }) {
  const { user, loading, authenticate } = useAuth();
  const [search] = useSearchParams();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [visible, setVisible] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const register = mode === 'register';
  const requested = search.get('next') || '/';
  const next = requested.startsWith('/') && !requested.startsWith('//') && !/^\/(login|register)(\?|$)/.test(requested) ? requested : '/';
  const alternate = `${register ? '/login' : '/register'}?next=${encodeURIComponent(next)}`;
  if (!loading && user) return <Navigate to={next} replace />;
  async function submit(event) {
    event.preventDefault(); setError(''); setBusy(true);
    try { await authenticate(mode, username, password); }
    catch (error) { setError(error.message); }
    finally { setBusy(false); }
  }
  return <div className="studio-page"><StudioHeader /><main className="auth-main"><section className="auth-card"><FiHeart className="auth-heart" aria-hidden="true" /><span className="studio-eyebrow">YOUR STORY STARTS HERE</span><h1>{register ? '우리의 초대, 여기서 시작해요' : '다시 만나 반가워요'}</h1><p>{register ? '청첩장을 만들기 전에 먼저 회원가입해주세요.\n아이디와 비밀번호만 있으면 시작할 수 있어요.' : '로그인하고 내 청첩장을 이어서 만들어보세요.'}</p><form onSubmit={submit}><label htmlFor="auth-username">아이디</label><input id="auth-username" autoComplete="username" required pattern="[A-Za-z0-9_]{3,24}" minLength={3} maxLength={24} placeholder="영문·숫자·밑줄 3~24자" value={username} onChange={event => setUsername(event.target.value)} disabled={busy || loading} /><label htmlFor="auth-password">비밀번호</label><div className="auth-password"><input id="auth-password" autoComplete={register ? 'new-password' : 'current-password'} type={visible ? 'text' : 'password'} required minLength={8} maxLength={128} placeholder="8자 이상 입력해주세요" value={password} onChange={event => setPassword(event.target.value)} disabled={busy || loading} /><button type="button" onClick={() => setVisible(value => !value)} aria-label={visible ? '비밀번호 숨기기' : '비밀번호 보기'}>{visible ? <FiEyeOff /> : <FiEye />}</button></div>{error && <p className="editor-error" role="alert">{error}</p>}<button className="studio-button studio-button-dark auth-submit" disabled={busy || loading}>{busy ? '잠시만 기다려주세요…' : register ? '회원가입' : '로그인'}</button></form><div className="auth-alternate">{register ? '이미 가입하셨나요?' : '아직 계정이 없으신가요?'} <Link to={alternate}>{register ? '로그인' : '회원가입'}</Link></div></section></main></div>;
}
