import { FiHeart, FiPhone, FiMessageCircle } from 'react-icons/fi';
import { wedding } from '../config/wedding';

export default function IntroSection() {
  return <section id="invitation" className="section invitation-section">
    <p className="eyebrow">INVITATION</p><h2>소중한 당신을 초대합니다</h2><div className="floral-divider" aria-hidden="true">✳</div>
    <p className="invitation-poem">서로의 하루에 스며들어<br />가장 편안한 안식처가 된 두 사람.<br /><br />이제 같은 곳을 바라보며<br />한 걸음씩 함께 걸어가려 합니다.<br /><br />저희의 새로운 시작에 함께하시어<br />따뜻한 축복으로 자리를 빛내주세요.</p>
    <div className="couple-signature"><span><small>신랑</small>{wedding.groom}</span><FiHeart aria-hidden="true" /><span><small>신부</small>{wedding.bride}</span></div>
    {(wedding.groomPhone || wedding.bridePhone) && <div className="contact-row">{[['신랑', wedding.groomPhone], ['신부', wedding.bridePhone]].filter(([, phone]) => phone).map(([label, phone]) => <div key={label}><span>{label}에게 연락하기</span><a href={`tel:${phone}`} aria-label={`${label}에게 전화`}><FiPhone /></a><a href={`sms:${phone}`} aria-label={`${label}에게 문자`}><FiMessageCircle /></a></div>)}</div>}
  </section>;
}
