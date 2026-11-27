import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { FiHeart } from 'react-icons/fi';
import { useAuth } from '../context/AuthContext';
export default function StudioHeader() {
  const { user, loading, logout } = useAuth();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();
  async function signOut() {
    setBusy(true); setError('');
    try { await logout(); navigate('/'); } catch (error) { setError(error.message); } finally { setBusy(false); }
  }
  return <><header className="studio-header"><Link className="studio-brand" to="/"><FiHeart aria-hidden="true" /><span>초대의 순간<small>INVITATION OF LOVE</small></span></Link><nav aria-label="사이트 메뉴"><Link to="/#templates">템플릿</Link>{!loading && (user ? <><Link to="/my">내 청첩장</Link>{user.role === 'admin' && <Link to="/admin">관리자</Link>}<Link className="studio-button studio-button-dark" to="/create">만들기</Link><span className="nav-username">{user.username}님</span><button className="text-button" disabled={busy} onClick={signOut}>로그아웃</button></> : <><Link to="/login">로그인</Link><Link className="studio-button studio-button-dark" to="/register">회원가입</Link></>)}</nav></header>{error && <p className="auth-notice" role="alert">{error}</p>}</>;
}
