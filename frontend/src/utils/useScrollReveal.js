import { useLayoutEffect } from 'react';

const targetsSelector = [
  '.cover-title', '.cover-main-photo', '.cover-names', '.cover-details', '.hero-heading > *', '.hero-photo', '.hero-details > *',
  '.section > .eyebrow', '.section > h2', '.section > .section-description',
  '.floral-divider', '.invitation-poem > p', '.couple-signature', '.contact-row',
  '.calendar', '.countdown', '.anniversary-message', '.schedule-section > .button',
  '.gallery-album', '.gallery-note', '.venue-name', '.venue-address',
  '.location-section > .text-button', '.map-frame', '.navigation-links',
  '.directions > article', '.section-icon', '.account-groups',
  '.guestbook-form', '.guestbook-list-heading', '.closing > *', '.footer > *',
].join(', ');

export default function useScrollReveal(containerRef, enabled = true) {
  useLayoutEffect(() => {
    if (!enabled) return;
    const container = containerRef.current;
    const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (!container || motionPreference.matches || !('IntersectionObserver' in window)) return;

    const targets = Array.from(container.querySelectorAll(targetsSelector));
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-revealed');
        observer.unobserve(entry.target);
      });
    }, { threshold: 0, rootMargin: '0px 0px -32px 0px' });

    targets.forEach(element => {
      // Nearby headings and paragraphs appear in a short, gentle sequence.
      const siblings = Array.from(element.parentElement.children)
        .filter(sibling => sibling.matches(targetsSelector));
      const delay = Math.min(siblings.indexOf(element), 3) * 70;
      element.style.setProperty('--reveal-delay', `${delay}ms`);
      element.classList.add('scroll-reveal');
      if (element.getBoundingClientRect().bottom <= 0) {
        element.classList.add('is-revealed');
      } else {
        observer.observe(element);
      }
    });

    function showAll() {
      if (!motionPreference.matches) return;
      targets.forEach(element => element.classList.add('is-revealed'));
      observer.disconnect();
    }
    motionPreference.addEventListener('change', showAll);

    return () => {
      observer.disconnect();
      motionPreference.removeEventListener('change', showAll);
      targets.forEach(element => {
        element.classList.remove('scroll-reveal', 'is-revealed');
        element.style.removeProperty('--reveal-delay');
      });
    };
  }, [containerRef, enabled]);
}
