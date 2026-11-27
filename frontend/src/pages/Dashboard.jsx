import { useRef, useState } from 'react';
import { FiMusic, FiPause, FiHeart } from 'react-icons/fi';
import { useWedding } from '../context/WeddingContext';
import TemplateCover from '../components/TemplateCover';
import IntroSection from './IntroSection';
import Schedule from './Schedule';
import Gallery from './Gallery';
import WeddingMap from './WeddingMap';
import HeartGiftSection from './HeartGiftSection';
import GuestBook from './GuestBook';

export default function Dashboard() {
  const { wedding, embedded } = useWedding();
  const audio = useRef(null);
  const [playing, setPlaying] = useState(false);
  const [musicError, setMusicError] = useState('');
  async function toggleMusic() {
    setMusicError('');
    try {
      if (audio.current.paused) await audio.current.play();
      else audio.current.pause();
    } catch { setMusicError('음악을 재생할 수 없습니다. 잠시 후 다시 눌러주세요.'); }
  }
  return <>
    <TemplateCover />
    <nav className="section-nav" aria-label="청첩장 메뉴"><a href="#invitation">초대합니다</a>{wedding.sections.gallery && <a href="#gallery">우리의 순간</a>}{wedding.sections.location && <a href="#location">오시는 길</a>}{wedding.sections.guestbook && <a href="#guestbook">축하의 말</a>}</nav>
    <IntroSection /><Schedule />
    {wedding.sections.gallery && <Gallery />}
    {wedding.sections.location && <WeddingMap />}
    {wedding.sections.gift && <HeartGiftSection />}
    {wedding.sections.guestbook && <GuestBook />}
    <section className="closing"><FiHeart aria-hidden="true" /><p style={{ whiteSpace: 'pre-line' }}>{wedding.closingMessage}</p><span>{wedding.groom} · {wedding.bride} 드림</span></section>
    {wedding.sections.music && !embedded && <>
      <audio ref={audio} src="/music/music1.mp3" loop preload="none" onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} onError={() => { setPlaying(false); setMusicError('음악 파일을 불러올 수 없습니다.'); }} />
      <button className={`music-button ${playing ? 'is-playing' : ''}`} onClick={toggleMusic} aria-label={playing ? '배경음악 끄기' : '배경음악 켜기'} aria-pressed={playing}>{playing ? <FiPause /> : <FiMusic />}</button>
      {musicError && <p className="music-error" role="status">{musicError}</p>}
    </>}
  </>;
}
