import { kakaoKey } from '../config/wedding';
let loading;
export function loadKakaoMap() {
  if (loading) return loading;
  loading = new Promise((resolve, reject) => {
    let finished = false;
    let script;
    const timer = setTimeout(() => fail(new Error('지도 연결 시간이 초과되었습니다.')), 12000);
    function fail(error) {
      if (finished) return;
      finished = true; clearTimeout(timer); script?.remove(); reject(error);
    }
    function ready() {
      if (!window.kakao?.maps) { fail(new Error('지도 서비스를 사용할 수 없습니다.')); return; }
      window.kakao.maps.load(() => {
        if (finished) return;
        finished = true; clearTimeout(timer); resolve(window.kakao.maps);
      });
    }
    if (window.kakao?.maps) { ready(); return; }
    script = document.createElement('script');
    script.src = `https://dapi.kakao.com/v2/maps/sdk.js?appkey=${encodeURIComponent(kakaoKey)}&autoload=false&libraries=services`;
    script.async = true;
    script.onload = ready;
    script.onerror = () => fail(new Error('지도를 불러오지 못했습니다.'));
    document.head.appendChild(script);
  }).catch(error => { loading = null; throw error; });
  return loading;
}
