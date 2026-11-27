import { useRef } from 'react';
import { WeddingProvider } from '../context/WeddingContext';
import useScrollReveal from '../utils/useScrollReveal';
import Dashboard from '../pages/Dashboard';
import Footer from './Footer';

export default function InvitationView({ data, slug, demo = false, embedded = false, watermarkRemoved = false }) {
  const container = useRef(null);
  useScrollReveal(container, !embedded);
  return <WeddingProvider data={data} slug={slug} demo={demo} embedded={embedded}>
    <div ref={container} className={`invitation theme-${data.template || 'ink'} ${embedded ? 'is-embedded' : ''}`}>
      <a className="skip-link" href="#invitation">초대글로 바로가기</a>
      <main><Dashboard /></main><Footer />
      {!watermarkRemoved && <div className="invitation-watermark" aria-label="미리보기용 청첩장. 결제 확인 후 워터마크가 해제됩니다."><span aria-hidden="true">♡</span> 미리보기용 청첩장 <small>결제 확인 후 워터마크가 해제됩니다</small></div>}
    </div>
  </WeddingProvider>;
}
