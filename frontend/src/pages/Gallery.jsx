import { useEffect, useRef, useState } from 'react';
import { FiX, FiChevronLeft, FiChevronRight, FiMaximize2 } from 'react-icons/fi';
import { useWedding } from '../context/WeddingContext';

export default function Gallery() {
  const { wedding } = useWedding();
  const [selection, setSelected] = useState(0);
  const [expanded, setExpanded] = useState(false);
  const dialog = useRef(null);
  const touch = useRef(null);
  const swiped = useRef(false);
  const images = wedding.images;
  const selected = Math.min(selection, images.length - 1);

  useEffect(() => {
    if (!expanded) return;
    const modal = dialog.current;
    if (!modal.open) modal.showModal();
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = overflow; };
  }, [expanded]);

  const move = step => setSelected(current => (Math.min(current, images.length - 1) + step + images.length) % images.length);
  function close() {
    dialog.current.close();
    setExpanded(false);
  }
  function startTouch(event) {
    const { clientX, clientY } = event.touches[0];
    touch.current = { x: clientX, y: clientY };
    swiped.current = false;
  }
  function endTouch(event) {
    if (!touch.current) return;
    const deltaX = touch.current.x - event.changedTouches[0].clientX;
    const deltaY = touch.current.y - event.changedTouches[0].clientY;
    if (Math.abs(deltaX) > 45 && Math.abs(deltaX) > Math.abs(deltaY)) {
      swiped.current = true;
      move(deltaX > 0 ? 1 : -1);
    }
    touch.current = null;
  }
  function handleKeys(event) {
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      move(event.key === 'ArrowLeft' ? -1 : 1);
    }
  }

  return <section id="gallery" className="section gallery-section">
    <p className="eyebrow">OUR MOMENTS</p>
    <h2>함께라서 빛나는 순간</h2>
    <p className="section-description">우리의 소소한 일상이, 가장 특별한 기억으로.</p>

    <div className="gallery-album" role="region" aria-label="두 사람의 사진 앨범">
      <button className="gallery-featured" onClick={() => { if (!swiped.current) setExpanded(true); swiped.current = false; }} onTouchStart={startTouch} onTouchEnd={endTouch} onTouchCancel={() => { touch.current = null; }} onKeyDown={handleKeys} aria-label={`사진 ${selected + 1} 크게 보기`}>
        <img src={images[selected]} alt={`두 사람의 추억 ${selected + 1}`} draggable={false} />
        <span className="gallery-expand"><FiMaximize2 aria-hidden="true" /> 크게 보기</span>
      </button>
      <div className="gallery-controls">
        <button onClick={() => move(-1)} aria-label="이전 사진"><FiChevronLeft aria-hidden="true" /></button>
        <span className="gallery-position" aria-live="polite" aria-atomic="true"><strong>{String(selected + 1).padStart(2, '0')}</strong><span aria-hidden="true"> / </span><span className="sr-only">번째 사진, 전체 </span>{String(images.length).padStart(2, '0')}</span>
        <button onClick={() => move(1)} aria-label="다음 사진"><FiChevronRight aria-hidden="true" /></button>
      </div>
      <div className="gallery-thumbnails" role="group" aria-label="사진 선택">
        {images.map((src, index) => <button key={src} className={`gallery-thumbnail ${selected === index ? 'is-selected' : ''}`} onClick={() => setSelected(index)} aria-label={`사진 ${index + 1} 선택`} aria-pressed={selected === index}>
          <img src={src} alt="" loading="lazy" draggable={false} />
        </button>)}
      </div>
    </div>
    <p className="gallery-note">작은 사진을 눌러 골라보세요.<br />큰 사진은 옆으로 넘기거나 눌러서 확대할 수 있어요.</p>

    <dialog ref={dialog} className="photo-dialog" aria-label="사진 크게 보기" onCancel={() => setExpanded(false)} onClose={() => setExpanded(false)} onClick={event => { if (event.target === dialog.current) close(); }} onKeyDown={handleKeys}>
      {expanded && <div className="photo-dialog-inner">
        <button className="dialog-close" onClick={close} aria-label="사진 닫기"><FiX /></button>
        <img src={images[selected]} alt={`두 사람의 사진 ${selected + 1}`} onTouchStart={startTouch} onTouchEnd={endTouch} onTouchCancel={() => { touch.current = null; }} draggable={false} />
        <div className="dialog-controls">
          <button onClick={() => move(-1)} aria-label="확대 사진 이전"><FiChevronLeft /></button>
          <span aria-live="polite">{selected + 1} / {images.length}</span>
          <button onClick={() => move(1)} aria-label="확대 사진 다음"><FiChevronRight /></button>
        </div>
      </div>}
    </dialog>
  </section>;
}
