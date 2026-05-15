import { useState, useEffect } from 'react';
import { HashRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import LoginPage from './pages/LoginPage';
import UploadPage from './pages/UploadPage';
import GeneratePage from './pages/GeneratePage';
import DownloadPage from './pages/DownloadPage';
import './styles/index.css';

const App = () => {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [currentPage, setCurrentPage] = useState('upload');

  useEffect(() => {
    const token = localStorage.getItem('token');
    setIsLoggedIn(!!token);
  }, []);

  const handleLogin = () => {
    setIsLoggedIn(true);
  };

  if (!isLoggedIn) {
    return <LoginPage onLogin={handleLogin} />;
  }

  return (
    <Router>
      <Layout currentPage={currentPage} onPageChange={setCurrentPage}>
        <Routes>
          <Route path="/upload" element={<UploadPage />} />
          <Route path="/generate" element={<GeneratePage />} />
          <Route path="/download" element={<DownloadPage />} />
          <Route path="/" element={<Navigate to="/upload" />} />
        </Routes>
      </Layout>
    </Router>
  );
};

export default App;
