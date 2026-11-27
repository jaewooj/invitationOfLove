// 예식 정보는 이 파일에서 한 번에 수정합니다. 계좌와 연락처는 실제 정보만 입력하세요.
export const wedding = {
  groom: '정지훈',
  bride: '서예진',
  groomShort: '지훈',
  brideShort: '예진',
  date: '2027-01-16T12:10:00+09:00',
  dateLabel: '2027년 1월 16일 토요일 낮 12시 10분',
  venue: '웨스턴팰리스웨딩하우스',
  address: '인천 부평구 부평대로 283',
  latitude: 37.51583923789284,
  longitude: 126.72252151056179,
  groomPhone: '',
  bridePhone: '',
  accounts: { groom: [], bride: [] },
  images: Array.from({ length: 10 }, (_, index) => `/images/images${index + 1}.jpg`),
};
export const kakaoKey = import.meta.env.VITE_KAKAO_JAVASCRIPT_KEY || 'a2b4c623febe8248c9f1b791cebccc13';
export const apiBase = (import.meta.env.VITE_API_BASE_URL || (import.meta.env.DEV ? '/api' : 'https://invitationoflove.up.railway.app/api')).replace(/\/$/, '');
