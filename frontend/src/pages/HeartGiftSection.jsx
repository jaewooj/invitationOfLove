import { useState } from 'react';
import { FiHeart, FiCopy, FiPlus } from 'react-icons/fi';
import { useWedding } from '../context/WeddingContext';
import { copyText } from '../utils/clipboard';

export default function HeartGiftSection() {
  const { wedding } = useWedding();
  const [notice, setNotice] = useState('');
  async function copy(account) {
    try { await copyText(account.account); setNotice(`${account.name}님의 계좌번호를 복사했어요.`); }
    catch { setNotice('계좌번호를 길게 눌러 직접 복사해주세요.'); }
  }
  return <section id="gift" className="section gift-section"><FiHeart className="section-icon" aria-hidden="true" /><p className="eyebrow">WITH GRATITUDE</p><h2>마음 전하실 곳</h2><p className="section-description">멀리서도 축복을 전해주시는 마음,<br />감사히 간직하겠습니다.</p><div className="account-groups">{[['groom', '신랑 측'], ['bride', '신부 측']].map(([side, label]) => <details key={side}><summary>{label} 계좌번호 <FiPlus aria-hidden="true" /></summary><div className="account-content">{wedding.accounts[side].length ? wedding.accounts[side].map(account => <div className="account-row" key={account.account}><div><strong>{account.name}</strong><p>{account.bank} {account.account}</p></div><button className="text-button" onClick={() => copy(account)} aria-label={`${account.name} 계좌번호 복사`}><FiCopy /> 복사</button></div>) : <p className="empty-account">계좌 정보는 준비 중입니다.<br />함께 축하해주시는 마음에 감사드립니다.</p>}</div></details>)}</div><p role="status" className="inline-notice">{notice}</p></section>;
}
