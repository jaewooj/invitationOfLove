import { useEffect } from 'react';
import { BrowserRouter, Routes, Route, useLocation } from 'react-router-dom';
import HomePage, { MyInvitationsPage } from './pages/HomePage';
import { TemplatePage, PublishedInvitationPage, NotFoundPage } from './pages/InvitationPages';
import EditorPage from './pages/EditorPage';
import AuthPage from './pages/AuthPage';
import AdminPage from './pages/AdminPage';
import { AuthProvider, RequireAuth } from './context/AuthContext';
import './App.css';
import './studio.css';

function RouteScroll() {
  const location = useLocation();
  useEffect(() => {
    if (location.hash) requestAnimationFrame(() => document.getElementById(location.hash.slice(1))?.scrollIntoView({ behavior: 'smooth' }));
    else window.scrollTo({ top: 0, behavior: 'instant' });
  }, [location.pathname, location.hash]);
  return null;
}
export default function App() {
  return <BrowserRouter><AuthProvider><RouteScroll /><Routes>
    <Route path="/" element={<HomePage />} />
    <Route path="/templates/:templateId" element={<TemplatePage />} />
    <Route path="/create" element={<RequireAuth><EditorPage /></RequireAuth>} />
    <Route path="/edit/:slug" element={<RequireAuth><EditorPage /></RequireAuth>} />
    <Route path="/i/:slug" element={<PublishedInvitationPage />} />
    <Route path="/my" element={<RequireAuth><MyInvitationsPage /></RequireAuth>} />
    <Route path="/login" element={<AuthPage key="login" mode="login" />} />
    <Route path="/register" element={<AuthPage key="register" mode="register" />} />
    <Route path="/admin" element={<RequireAuth admin><AdminPage /></RequireAuth>} />
    <Route path="*" element={<NotFoundPage />} />
  </Routes></AuthProvider></BrowserRouter>;
}
