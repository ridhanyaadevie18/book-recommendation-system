import React, { useState, useEffect } from 'react';
import axios from 'axios';

const Dashboard = ({ user }) => {
  const [stats, setStats] = useState({
    totalRatings: 0,
    averageRating: 0,
    readingListCount: 0,
    favoriteGenre: 'Unknown'
  });
  const [recentBooks, setRecentBooks] = useState([]);
  const [quickRecommendations, setQuickRecommendations] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboardData();
  }, [user]);

  const fetchDashboardData = async () => {
    try {
      // Fetch user stats and recent activity
      const [recommendationsRes, readingListRes] = await Promise.all([
        axios.get(`/api/recommendations/dashboard/${user.id}`),
        axios.get(`/api/reading-list/${user.id}`)
      ]);

      // Set quick recommendations (trending books)
      setQuickRecommendations(recommendationsRes.data.trending.slice(0, 4));
      
      // Calculate stats from reading list
      const readingList = readingListRes.data;
      setStats({
        totalRatings: readingList.filter(item => item.status === 'read').length,
        averageRating: 4.2, // Placeholder
        readingListCount: readingList.length,
        favoriteGenre: 'Fiction' // Placeholder
      });

      setRecentBooks(readingList.slice(0, 3));
      setLoading(false);
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
      setLoading(false);
    }
  };

  const StatCard = ({ icon, title, value, subtitle }) => (
    <div className="dashboard-card">
      <div style={{ fontSize: '2rem', marginBottom: '10px' }}>{icon}</div>
      <h3>{title}</h3>
      <div style={{ fontSize: '2rem', fontWeight: 'bold', color: '#3498db', marginBottom: '5px' }}>
        {value}
      </div>
      {subtitle && <p style={{ color: '#666', fontSize: '0.9rem' }}>{subtitle}</p>}
    </div>
  );

  const QuickBookCard = ({ book, reason }) => (
    <div style={{ 
      display: 'flex', 
      gap: '15px', 
      padding: '15px', 
      background: '#f8f9fa', 
      borderRadius: '10px',
      marginBottom: '15px'
    }}>
      <img 
        src={book.cover_url} 
        alt={book.title}
        style={{ width: '60px', height: '90px', objectFit: 'cover', borderRadius: '6px' }}
      />
      <div style={{ flex: 1 }}>
        <h4 style={{ color: '#2c3e50', marginBottom: '5px', fontSize: '1rem' }}>
          {book.title}
        </h4>
        <p style={{ color: '#666', fontSize: '0.9rem', marginBottom: '5px' }}>
          by {book.authors}
        </p>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <span style={{ color: '#f39c12' }}>
            {'★'.repeat(Math.floor(book.avg_rating))}
          </span>
          <span style={{ fontSize: '0.8rem', color: '#666' }}>
            {book.avg_rating}
          </span>
        </div>
        {reason && (
          <p style={{ 
            fontSize: '0.8rem', 
            color: '#3498db', 
            marginTop: '5px',
            fontStyle: 'italic'
          }}>
            {reason}
          </p>
        )}
      </div>
    </div>
  );

  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: '50px' }}>
        <div className="loading-spinner"></div>
        <p>Loading your dashboard...</p>
      </div>
    );
  }

  return (
    <div>
      <div style={{ marginBottom: '30px' }}>
        <h1 style={{ color: '#2c3e50', marginBottom: '10px' }}>
          Welcome back, {user.username}! 📖
        </h1>
        <p style={{ color: '#666', fontSize: '1.1rem' }}>
          Here's what's happening in your reading world
        </p>
      </div>

      {/* Stats Grid */}
      <div className="dashboard" style={{ marginBottom: '40px' }}>
        <StatCard
          icon="📚"
          title="Books Read"
          value={stats.totalRatings}
          subtitle="This year"
        />
        <StatCard
          icon="⭐"
          title="Average Rating"
          value={stats.averageRating.toFixed(1)}
          subtitle="Your ratings"
        />
        <StatCard
          icon="📋"
          title="Reading List"
          value={stats.readingListCount}
          subtitle="Books to read"
        />
        <StatCard
          icon="🎯"
          title="Reading Goal"
          value={`${Math.round((stats.totalRatings / user.reading_goal) * 100)}%`}
          subtitle={`${stats.totalRatings}/${user.reading_goal} books`}
        />
      </div>

      {/* Quick Recommendations */}
      <div className="dashboard-card" style={{ marginBottom: '30px' }}>
        <h3 style={{ marginBottom: '20px' }}>🔥 Trending Now</h3>
        <div>
          {quickRecommendations.map((rec, index) => (
            <QuickBookCard 
              key={index} 
              book={rec} 
              reason={rec.reason}
            />
          ))}
        </div>
        <button 
          className="btn btn-primary"
          style={{ width: '100%', marginTop: '15px' }}
          onClick={() => window.location.hash = '#recommendations'}
        >
          View All Recommendations
        </button>
      </div>

      {/* Reading Progress */}
      <div className="dashboard-card">
        <h3 style={{ marginBottom: '20px' }}>📈 Reading Progress</h3>
        
        {/* Progress Bar */}
        <div style={{ marginBottom: '20px' }}>
          <div style={{ 
            display: 'flex', 
            justifyContent: 'space-between', 
            marginBottom: '8px' 
          }}>
            <span style={{ fontSize: '0.9rem', color: '#666' }}>
              Annual Reading Goal
            </span>
            <span style={{ fontSize: '0.9rem', color: '#666' }}>
              {stats.totalRatings}/{user.reading_goal}
            </span>
          </div>
          <div style={{ 
            background: '#ecf0f1', 
            height: '10px', 
            borderRadius: '5px',
            overflow: 'hidden'
          }}>
            <div style={{ 
              background: 'linear-gradient(90deg, #3498db, #2980b9)',
              height: '100%',
              width: `${Math.min((stats.totalRatings / user.reading_goal) * 100, 100)}%`,
              transition: 'width 0.3s ease'
            }}></div>
          </div>
        </div>

        {/* Recent Activity */}
        <h4 style={{ color: '#2c3e50', marginBottom: '15px' }}>Recent Activity</h4>
        {recentBooks.length > 0 ? (
          recentBooks.map((item, index) => (
            <div key={index} style={{ 
              display: 'flex', 
              justifyContent: 'space-between', 
              alignItems: 'center',
              padding: '10px 0',
              borderBottom: index < recentBooks.length - 1 ? '1px solid #ecf0f1' : 'none'
            }}>
              <div>
                <p style={{ fontWeight: '500', color: '#2c3e50' }}>
                  {item.book.title}
                </p>
                <p style={{ fontSize: '0.8rem', color: '#666' }}>
                  Added to {item.status.replace('_', ' ')}
                </p>
              </div>
              <span style={{ 
                background: item.status === 'read' ? '#27ae60' : 
                          item.status === 'reading' ? '#f39c12' : '#3498db',
                color: 'white',
                padding: '4px 8px',
                borderRadius: '12px',
                fontSize: '0.7rem'
              }}>
                {item.status.replace('_', ' ')}
              </span>
            </div>
          ))
        ) : (
          <p style={{ color: '#666', fontStyle: 'italic' }}>
            Start adding books to your reading list to see activity here!
          </p>
        )}
      </div>
    </div>
  );
};

export default Dashboard;