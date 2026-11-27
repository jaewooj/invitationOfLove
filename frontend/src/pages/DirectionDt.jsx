import { FiMap, FiTruck } from 'react-icons/fi';
import { MdOutlineDirectionsSubway } from 'react-icons/md';
export default function DirectionDt() {
  return <div className="directions"><article><MdOutlineDirectionsSubway aria-hidden="true" /><div><h3>지하철로 오시는 길</h3><p>인천 1호선 갈산역 2번 출구<br />부평역에서 인천 1호선으로 환승</p></div></article><article><FiMap aria-hidden="true" /><div><h3>버스로 오시는 길</h3><p>일반 90 · 간선 12, 30, 34, 67-1<br />지선 555, 584-1, 526</p></div></article><article><FiTruck aria-hidden="true" /><div><h3>자가용 및 주차 안내</h3><p>부평 유림라이온스밸리 주차장<br />인천 부평구 부평대로 283<br />주차 후 예식장까지 도보로 이동해주세요.</p></div></article></div>;
}
