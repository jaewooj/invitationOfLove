import { useEffect, useRef, useState } from 'react';
import { FiMapPin, FiCopy, FiRefreshCw, FiNavigation } from 'react-icons/fi';
import { useWedding } from '../context/WeddingContext';
import { loadKakaoMap } from '../utils/kakaoMap';
import { copyText } from '../utils/clipboard';
import DirectionDt from './DirectionDt';

export default function WeddingMap() {
  const { wedding } = useWedding();
  const container = useRef(null);
  const [status, setStatus] = useState('loading');
  const [attempt, setAttempt] = useState(0);
  const [notice, setNotice] = useState('');
  const kakaoUrl = wedding.latitude == null || wedding.longitude == null ? `https://map.kakao.com/link/search/${encodeURIComponent(wedding.address + ' ' + wedding.venue)}` : `https://map.kakao.com/link/to/${encodeURIComponent(wedding.venue)},${wedding.latitude},${wedding.longitude}`;
  useEffect(() => {
    let cancelled = false, observer;
    if (wedding.latitude == null || wedding.longitude == null) { setStatus('unlocated'); return; }
    setStatus('loading');
    loadKakaoMap().then(maps => {
      if (cancelled || !container.current) return;
      const center = new maps.LatLng(wedding.latitude, wedding.longitude);
      container.current.replaceChildren();
      const map = new maps.Map(container.current, { center, level: 3 });
      map.setDraggable(false);
      map.setZoomable(false);
      map.addControl(new maps.ZoomControl(), maps.ControlPosition.RIGHT);
      new maps.Marker({ position: center, map });
      observer = new ResizeObserver(() => { map.relayout(); map.setCenter(center); });
      observer.observe(container.current);
      setStatus('ready');
    }).catch(() => { if (!cancelled) setStatus('error'); });
    return () => { cancelled = true; observer?.disconnect(); };
  }, [attempt, wedding.latitude, wedding.longitude]);
  async function copyAddress() {
    try { await copyText(wedding.address); setNotice('주소를 복사했어요.'); }
    catch { setNotice('복사하지 못했어요. 아래 주소를 길게 눌러 복사해주세요.'); }
  }
  return <section id="location" className="section location-section"><p className="eyebrow">LOCATION</p><h2>만나는 곳</h2><p className="venue-name">{wedding.venue}</p><p className="venue-address"><FiMapPin aria-hidden="true" />{wedding.address}</p><button className="text-button" onClick={copyAddress}><FiCopy aria-hidden="true" /> 주소 복사</button><p className="inline-notice" role="status">{notice}</p>
    <div className="map-frame"><div ref={container} className="kakao-map" aria-label={`${wedding.venue} 위치 지도`} />{status !== 'ready' && <div className="map-state">{status === 'loading' ? <><span className="spinner" /><p>오시는 길을 불러오고 있어요.</p></> : <><FiMapPin /><p>지도를 불러오지 못했어요.</p><span>아래 길찾기로 위치를 확인해주세요.</span><button className="text-button" onClick={() => setAttempt(n => n + 1)}><FiRefreshCw /> 다시 불러오기</button></>}</div>}</div>
    <div className="navigation-links"><a className="button kakao-link" href={kakaoUrl} target="_blank" rel="noopener noreferrer"><FiNavigation aria-hidden="true" /> 카카오맵 길찾기</a><a className="button button-outline" href={`https://map.naver.com/p/search/${encodeURIComponent(wedding.venue)}`} target="_blank" rel="noopener noreferrer">네이버지도</a></div>
    <DirectionDt />
  </section>;
}
