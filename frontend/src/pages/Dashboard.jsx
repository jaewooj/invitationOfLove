import { useRef, useState } from 'react';
import { FiMusic, FiPause, FiHeart } from 'react-icons/fi';
import { wedding } from '../config/wedding';
import IntroSection from './IntroSection';
import Schedule from './Schedule';
import Gallery from './Gallery';
import WeddingMap from './WeddingMap';
import HeartGiftSection from './HeartGiftSection';
import GuestBook from './GuestBook';

export default function Dashboard() {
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
    <header className="masthead"><a href="#" className="wordmark">a day to remember</a><span>우리의 결혼식에 초대합니다</span></header>
    <section className="hero" aria-labelledby="hero-title">
      <div className="hero-heading"><p className="eyebrow">THE WEDDING OF</p><h1 id="hero-title">{wedding.groomShort} <em>&</em> {wedding.brideShort}</h1><p className="hero-tagline">서로의 계절이 되어, 함께 피어날 우리.</p></div>
      <div className="hero-photo"><img src={wedding.images[0]} alt="지훈과 예진의 대표 사진" fetchPriority="high" /><span className="photo-caption">Together, in every season.</span><div className="photo-stamp">WE ARE<br /><em>getting married</em></div></div>
      <div className="hero-details"><span className="date-numerals">{new Date(wedding.date).toLocaleDateString('sv-SE', { timeZone: 'Asia/Seoul' }).replaceAll('-', ' · ')}</span><p>{wedding.dateLabel}</p><p>{wedding.venue}</p></div>
      <a className="hero-scroll" href="#invitation">우리의 초대 <span aria-hidden="true">⌄</span></a>
    </section>
    <nav className="section-nav" aria-label="청첩장 메뉴"><a href="#invitation">초대합니다</a><a href="#gallery">우리의 순간</a><a href="#location">오시는 길</a><a href="#guestbook">축하의 말</a></nav>
    <IntroSection /><Schedule /><Gallery /><WeddingMap /><HeartGiftSection /><GuestBook />
    <section className="closing"><FiHeart aria-hidden="true" /><p>함께해 주시는 모든 마음,<br />오래도록 소중히 간직하겠습니다.</p><span>{wedding.groom} · {wedding.bride} 드림</span></section>
    <audio ref={audio} src="/music/music1.mp3" loop preload="none" onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} onError={() => { setPlaying(false); setMusicError('음악 파일을 불러올 수 없습니다.'); }} />
    <button className={`music-button ${playing ? 'is-playing' : ''}`} onClick={toggleMusic} aria-label={playing ? '배경음악 끄기' : '배경음악 켜기'} aria-pressed={playing}>{playing ? <FiPause /> : <FiMusic />}</button>
    {musicError && <p className="music-error" role="status">{musicError}</p>}
  </>;
}
