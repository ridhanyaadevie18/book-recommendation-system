import React, { useState, useEffect } from 'react';
import axios from 'axios';
import LoginPage from './components/LoginPage';
import Dashboard from './components/Dashboard';
import BookCatalog from './components/BookCatalog';
import RecommendationDashboard from './components/RecommendationDashboard';
import ReadingList from './components/ReadingList';
import UserProfile from './components/UserProfile';
import ReadingInsights from './components/ReadingInsights';
import './App.css';

// Set axios base URL
// axios.defaults.baseURL = 'http://localhost:5001'; // Using proxy instead

function App() {
  const [user, setUser] = useState(null);
  const [activeTab, setActiveTab] = useState('dashboard');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Check for stored token
    const token = localStorage.getItem('token');
    if (token) {
      axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
      // Verify token is still valid by making a test request
      setUser(JSON.parse(localStorage.getItem('user') || '{}'));
    }
    setLoading(false);
  }, []);

  const handleLogin = (userData, token) => {
    setUser(userData);
    localStorage.setItem('token', token);
    localStorage.setItem('user', JSON.stringify(userData));
    axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
  };

  const handleLogout = () => {
    setUser(null);
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    delete axios.defaults.headers.common['Authorization'];
    setActiveTab('dashboard');
  };

  if (loading) {
    return (
      <div className="loading-screen">
        <div className="loading-spinner"></div>
        <p>Loading Book Recommendation System...</p>
      </div>
    );
  }

  if (!user) {
    return <LoginPage onLogin={handleLogin} />;
  }

  return (
    <div className="app">
      <header className="header">
        <div className="header-left">
          <h1>📚 BookWise</h1>
          <p className="tagline">Discover your next favorite book</p>
        </div>
        <div className="header-right">
          <span className="welcome-text">Welcome, {user.username}!</span>
          <button className="logout-btn" onClick={handleLogout}>
            Logout
          </button>
        </div>
      </header>

      <nav className="main-nav">
        <button 
          className={activeTab === 'dashboard' ? 'active' : ''}
          onClick={() => setActiveTab('dashboard')}
        >
          🏠 Dashboard
        </button>
        <button 
          className={activeTab === 'recommendations' ? 'active' : ''}
          onClick={() => setActiveTab('recommendations')}
        >
          ✨ Recommendations
        </button>
        <button 
          className={activeTab === 'catalog' ? 'active' : ''}
          onClick={() => setActiveTab('catalog')}
        >
          📖 Book Catalog
        </button>
        <button 
          className={activeTab === 'reading-list' ? 'active' : ''}
          onClick={() => setActiveTab('reading-list')}
        >
          📋 My Reading List
        </button>
        <button 
          className={activeTab === 'insights' ? 'active' : ''}
          onClick={() => setActiveTab('insights')}
        >
          📊 Insights
        </button>
        <button 
          className={activeTab === 'profile' ? 'active' : ''}
          onClick={() => setActiveTab('profile')}
        >
          👤 Profile
        </button>
      </nav>

      <main className="main-content">
        {activeTab === 'dashboard' && <Dashboard user={user} />}
        {activeTab === 'recommendations' && <RecommendationDashboard user={user} />}
        {activeTab === 'catalog' && <BookCatalog user={user} />}
        {activeTab === 'reading-list' && <ReadingList user={user} />}
        {activeTab === 'insights' && <ReadingInsights user={user} />}
        {activeTab === 'profile' && <UserProfile user={user} setUser={setUser} />}
      </main>
    </div>
  );
}

export default App;