import { useState, useEffect } from 'react';
import { useWedding } from '../context/WeddingContext';

export default function CountDown() {
  const { wedding } = useWedding();
  const target = new Date(wedding.date).getTime();
  const [now, setNow] = useState(Date.now);
  useEffect(() => { const timer = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(timer); }, []);
  const difference = target - now;
  if (difference <= 0) return <p className="anniversary-message">부부로 함께 걸어온 <strong>{Math.floor((now - target) / 86400000) + 1}일</strong><br /><span>그날의 설렘을, 오늘도 기억합니다.</span></p>;
  const values = [Math.floor(difference / 86400000), Math.floor(difference / 3600000) % 24, Math.floor(difference / 60000) % 60, Math.floor(difference / 1000) % 60];
  return <div className="countdown" aria-label="결혼식까지 남은 시간">{values.map((value, i) => <div key={i}><strong>{String(value).padStart(2, '0')}</strong><small>{['DAYS', 'HOURS', 'MIN', 'SEC'][i]}</small></div>)}</div>;
}
