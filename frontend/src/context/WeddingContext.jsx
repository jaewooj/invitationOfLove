import { createContext, useContext, useMemo } from 'react';
import { wedding as original } from '../config/wedding';

export const defaultInvitation = {
  ...original,
  template: 'ink',
  coverTitle: '',
  tagline: '서로의 계절이 되어, 함께 피어날 우리.',
  invitationTitle: '소중한 당신을 초대합니다',
  invitationMessage: '서로의 하루에 스며들어\n가장 편안한 안식처가 된 두 사람.\n\n이제 같은 곳을 바라보며\n한 걸음씩 함께 걸어가려 합니다.\n\n저희의 새로운 시작에 함께하시어\n따뜻한 축복으로 자리를 빛내주세요.',
  closingMessage: '함께해 주시는 모든 마음,\n오래도록 소중히 간직하겠습니다.',
  hall: '',
  groomFather: '', groomMother: '', brideFather: '', brideMother: '',
  subway: '인천 1호선 갈산역 2번 출구\n부평역에서 인천 1호선으로 환승',
  bus: '일반 90 · 간선 12, 30, 34, 67-1\n지선 555, 584-1, 526',
  parking: '부평 유림라이온스밸리 주차장\n인천 부평구 부평대로 283\n주차 후 예식장까지 도보로 이동해주세요.',
  sections: { gallery: true, location: true, gift: false, guestbook: true, countdown: true, music: true },
};

export function prepareWedding(data = {}) {
  const result = { ...defaultInvitation, ...data, sections: { ...defaultInvitation.sections, ...data.sections }, accounts: { groom: [], bride: [], ...data.accounts } };
  if (!Array.isArray(result.images) || !result.images.length) result.images = defaultInvitation.images;
  if (!Number.isFinite(Date.parse(result.date))) result.date = defaultInvitation.date;
  const date = new Date(result.date);
  const parts = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Seoul', hour: 'numeric', minute: 'numeric', hourCycle: 'h23' }).formatToParts(date).map(part => [part.type, part.value]));
  const hour = Number(parts.hour), minute = Number(parts.minute);
  result.dateLabel = date.toLocaleDateString('ko-KR', { timeZone: 'Asia/Seoul', year: 'numeric', month: 'long', day: 'numeric', weekday: 'long' }) + ` ${hour < 12 ? '오전' : hour === 12 ? '낮' : '오후'} ${hour % 12 || 12}시${minute ? ' ' + minute + '분' : ''}`;
  result.groomShort = data.groomShort || data.groom || defaultInvitation.groomShort;
  result.brideShort = data.brideShort || data.bride || defaultInvitation.brideShort;
  return result;
}

const WeddingContext = createContext({ wedding: prepareWedding(), demo: true, embedded: false, slug: null });
export function WeddingProvider({ data, slug, demo = false, embedded = false, children }) {
  const value = useMemo(() => ({ wedding: prepareWedding(data), slug, demo, embedded }), [data, slug, demo, embedded]);
  return <WeddingContext.Provider value={value}>{children}</WeddingContext.Provider>;
}
export const useWedding = () => useContext(WeddingContext);
