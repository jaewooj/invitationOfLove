import { useState } from 'react';
import { FiShare2, FiLink, FiHeart } from 'react-icons/fi';
import { useWedding } from '../context/WeddingContext';
import { copyText } from '../utils/clipboard';

export default function Footer() {
  const { wedding, demo } = useWedding();
  const [notice, setNotice] = useState('');
  const url = window.location.origin + window.location.pathname;
  async function copy() {
    if (demo) { setNotice('청첩장을 생성한 후 우리만의 주소를 공유할 수 있어요.'); return; }
    try { await copyText(url); setNotice('청첩장 주소를 복사했어요. 소중한 분께 전해주세요.'); }
    catch { setNotice(`아래 주소를 길게 눌러 복사해주세요: ${url}`); }
  }
  async function share() {
    if (demo) { setNotice('청첩장을 생성한 후 우리만의 주소를 공유할 수 있어요.'); return; }
    if (!navigator.share) { await copy(); return; }
    try { await navigator.share({ title: `${wedding.groom} · ${wedding.bride}의 결혼식`, text: `${wedding.dateLabel}, ${wedding.venue}에서 만나요.`, url }); }
    catch (error) { if (error.name !== 'AbortError') await copy(); }
  }
  return <footer className="footer"><div className="share-buttons"><button className="button button-outline" onClick={share}><FiShare2 aria-hidden="true" /> 청첩장 공유</button><button className="button button-outline" onClick={copy}><FiLink aria-hidden="true" /> 링크 복사</button></div><p className="inline-notice" role="status">{notice}</p><div className="footer-mark"><FiHeart aria-hidden="true" /><span>with love, always</span></div><p className="footer-date">{wedding.groom} & {wedding.bride} · {new Date(wedding.date).toLocaleDateString('en-US', { timeZone: 'Asia/Seoul', year: 'numeric', month: 'long', day: 'numeric' }).toUpperCase()}</p><a href="#" className="back-to-top">맨 위로</a></footer>;
}
