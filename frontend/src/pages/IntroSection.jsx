import { FiHeart, FiPhone, FiMessageCircle } from 'react-icons/fi';
import { useWedding } from '../context/WeddingContext';

export default function IntroSection() {
  const { wedding } = useWedding();
  return <section id="invitation" className="section invitation-section">
    <p className="eyebrow">INVITATION</p><h2>{wedding.invitationTitle || '소중한 당신을 초대합니다'}</h2><div className="floral-divider" aria-hidden="true">✳</div>
    <div className="invitation-poem">{wedding.invitationMessage.split(/\n\s*\n/).map((paragraph, index) => <p key={index} style={{ whiteSpace: 'pre-line' }}>{paragraph}</p>)}</div>
    {(wedding.groomFather || wedding.groomMother || wedding.brideFather || wedding.brideMother) && <div className="family-introduction">{(wedding.groomFather || wedding.groomMother) && <p>{[wedding.groomFather, wedding.groomMother].filter(Boolean).join(' · ')}의 아들 <strong>{wedding.groom}</strong></p>}{(wedding.brideFather || wedding.brideMother) && <p>{[wedding.brideFather, wedding.brideMother].filter(Boolean).join(' · ')}의 딸 <strong>{wedding.bride}</strong></p>}</div>}
    <div className="couple-signature"><span><small>신랑</small>{wedding.groom}</span><FiHeart aria-hidden="true" /><span><small>신부</small>{wedding.bride}</span></div>
    {(wedding.groomPhone || wedding.bridePhone) && <div className="contact-row">{[['신랑', wedding.groomPhone], ['신부', wedding.bridePhone]].filter(([, phone]) => phone).map(([label, phone]) => <div key={label}><span>{label}에게 연락하기</span><a href={`tel:${phone}`} aria-label={`${label}에게 전화`}><FiPhone /></a><a href={`sms:${phone}`} aria-label={`${label}에게 문자`}><FiMessageCircle /></a></div>)}</div>}
  </section>;
}
