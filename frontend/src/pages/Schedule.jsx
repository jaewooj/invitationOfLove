import { useWedding } from '../context/WeddingContext';
import CountDown from './CountDown';

export default function Schedule() {
  const { wedding, slug } = useWedding();
  const date = new Date(wedding.date);
  const parts = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Seoul', year: 'numeric', month: 'numeric', day: 'numeric' }).formatToParts(date).map(p => [p.type, p.value]));
  const year = Number(parts.year), month = Number(parts.month), day = Number(parts.day);
  const firstDay = new Date(Date.UTC(year, month - 1, 1)).getUTCDay();
  const days = new Date(Date.UTC(year, month, 0)).getUTCDate();
  function downloadCalendar() {
    const format = d => d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z/, 'Z');
    const escape = value => value.replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/,/g, '\\,').replace(/;/g, '\\;').replace(/\r/g, '');
    const uid = encodeURIComponent(slug || wedding.groom + wedding.bride + wedding.date);
    const event = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Invitation of Love//KO', 'BEGIN:VEVENT', `UID:${uid}@invitation.local`, `DTSTAMP:${format(new Date())}`, `DTSTART:${format(date)}`, `DTEND:${format(new Date(date.getTime() + 3600000))}`, `SUMMARY:${escape(wedding.groom + ' · ' + wedding.bride)}의 결혼식`, `LOCATION:${escape(wedding.venue + ' ' + wedding.address)}`, 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
    const url = URL.createObjectURL(new Blob([event], { type: 'text/calendar;charset=utf-8' }));
    const link = document.createElement('a'); link.href = url; link.download = 'wedding.ics'; link.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  return <section id="wedding-day" className="section schedule-section"><p className="eyebrow">SAVE THE DATE</p><h2>우리, 결혼합니다</h2><p className="section-description">{wedding.dateLabel}</p>
    <div className="calendar"><div className="calendar-heading"><span>{String(month).padStart(2, '0')}</span><p>{year}<br />{date.toLocaleDateString('en-US', { month: 'long', timeZone: 'Asia/Seoul' })}</p></div><div className="calendar-grid" role="img" aria-label={`${year}년 ${month}월 ${day}일 예식일 달력`}>{['일', '월', '화', '수', '목', '금', '토'].map((label, i) => <span key={label} className={`weekday ${i === 0 ? 'sunday' : ''}`}>{label}</span>)}{Array.from({ length: firstDay }, (_, i) => <span key={`blank-${i}`} />)}{Array.from({ length: days }, (_, i) => <span key={i} className={`${(firstDay + i) % 7 === 0 ? 'sunday' : ''} ${i + 1 === day ? 'wedding-day' : ''}`}>{i + 1}</span>)}</div></div>
    {wedding.sections.countdown && <CountDown />}<button className="button button-outline" onClick={downloadCalendar}>캘린더에 일정 저장</button>
  </section>;
}
