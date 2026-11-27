import Dashboard from './pages/Dashboard';
import Footer from './components/Footer';
import './App.css';

export default function App() {
  return <div className="invitation"><a className="skip-link" href="#invitation">초대글로 바로가기</a><main><Dashboard /></main><Footer /></div>;
}
