import { FiMap, FiTruck } from 'react-icons/fi';
import { MdOutlineDirectionsSubway } from 'react-icons/md';
import { useWedding } from '../context/WeddingContext';
export default function DirectionDt() {
  const { wedding } = useWedding();
  return <div className="directions">{[
    ['subway', '지하철로 오시는 길', <MdOutlineDirectionsSubway key="subway" />],
    ['bus', '버스로 오시는 길', <FiMap key="bus" />],
    ['parking', '자가용 및 주차 안내', <FiTruck key="parking" />],
  ].filter(([field]) => wedding[field]).map(([field, title, icon]) => <article key={field}>{icon}<div><h3>{title}</h3><p style={{ whiteSpace: 'pre-line' }}>{wedding[field]}</p></div></article>)}</div>;
}
