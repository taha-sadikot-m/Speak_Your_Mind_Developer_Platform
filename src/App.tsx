import React from 'react';
import { BrowserRouter, Routes, Route, Navigate, Outlet, useLocation } from 'react-router-dom';
import { isLoggedIn } from './services/auth';
import { AskProvider } from './components/ui';
import Layout from './components/Layout';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import QuestionSets from './pages/QuestionSets';
import SetDetail from './pages/SetDetail';
import APIKeys from './pages/APIKeys';
import Sessions from './pages/Sessions';
import SessionDetail from './pages/SessionDetail';
import ProgressReports from './pages/ProgressReports';
import Docs from './pages/Docs';
import Sandbox from './pages/Sandbox';

const SignedIn: React.FC = () => {
  const { pathname, search } = useLocation();
  if (!isLoggedIn()) {
    if (pathname !== '/dashboard') sessionStorage.setItem('dev_return_to', pathname + search);
    return <Navigate to="/login" replace />;
  }
  return <Layout><Outlet /></Layout>;
};

const App: React.FC = () => (
  <BrowserRouter>
    <AskProvider>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route element={<SignedIn />}>
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/sets" element={<QuestionSets />} />
          <Route path="/sets/:id" element={<SetDetail />} />
          <Route path="/api-keys" element={<APIKeys />} />
          <Route path="/sessions" element={<Sessions />} />
          <Route path="/sessions/:roomId" element={<SessionDetail />} />
          <Route path="/progress-reports" element={<ProgressReports />} />
          <Route path="/docs" element={<Docs />} />
          <Route path="/sandbox" element={<Sandbox />} />
        </Route>
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </AskProvider>
  </BrowserRouter>
);

export default App;
