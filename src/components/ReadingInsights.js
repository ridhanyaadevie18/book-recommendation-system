import React, { useState, useEffect } from 'react';
import axios from 'axios';

const ReadingInsights = ({ user }) => {
  const [insights, setInsights] = useState(null);
  const [similarReaderBooks, setSimilarReaderBooks] = useState([]);
  const [moodBooks, setMoodBooks] = useState([]);
  const [selectedMood, setSelectedMood] = useState('happy');
  const [quickPicks, setQuickPicks] = useState([]);
  const [readingTime, setReadingTime] = useState('short');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchInsights();
    fetchSimilarReaderBooks();
    fetchMoodBooks();
    fetchQuickPicks();
  }, [user]);

  useEffect(() => {
    fetchMoodBooks();
  }, [selectedMood]);

  useEffect(() => {
    fetchQuickPicks();
  }, [readingTime]);

  const fetchInsights = async () => {
    try {
      const response = await axios.get(`/api/user/reading-insights/${user.id}`);
      setInsights(response.data);
    } catch (error) {
      console.error('Error fetching insights:', error);
    }
  };

  const fetchSimilarReaderBooks = async () => {
    try {
      const response = await axios.get(`/api/books/similar-readers/${user.id}`);
      setSimilarReaderBooks(response.data);
    } catch (error) {
      console.error('Error fetching similar reader books:', error);
    }
  };

  const fetchMoodBooks = async () => {
    try {
      const response = await axios.get(`/api/books/mood-based?mood=${selectedMood}`);
      setMoodBooks(response.data);
    } catch (error) {
      console.error('Error fetching mood books:', error);
    }
  };

  const fetchQuickPicks = async () => {
    try {
      const response = await axios.get(`/api/books/quick-picks/${user.id}?time=${readingTime}`);
      setQuickPicks(response.data);
      setLoading(false);
    } catch (error) {
      console.error('Error fetching quick picks:', error);
      setLoading(false);
    }
  };

  const BookCard = ({ book, reason }) => (
    <div style={{
      background: 'white',
      borderRadius: '10px',
      padding: '15px',
      boxShadow: '0 4px 12px rgba(0,0,0,0.1)',
      textAlign: 'center',
      transition: 'transform 0.3s ease'
    }}
    onMouseEnter={(e) => e.currentTarget.style.transform = 'translateY(-3px)'}
    onMouseLeave={(e) => e.currentTarget.style.transform = 'translateY(0)'}
    >
      <img 
        src={book.cover_url} 
        alt={book.title}
        style={{ width: '70px', height: '105px', objectFit: 'cover', borderRadius: '6px', marginBottom: '10px' }}
      />
      <h4 style={{ fontSize: '0.9rem', marginBottom: '5px', color: '#2c3e50' }}>{book.title}</h4>
      <p style={{ fontSize: '0.8rem', color: '#666', marginBottom: '8px' }}>by {book.authors}</p>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '3px', marginBottom: '8px' }}>
        <span style={{ color: '#f39c12' }}>{'★'.repeat(Math.floor(book.avg_rating))}</span>
        <span style={{ fontSize: '0.7rem', color: '#666' }}>{book.avg_rating}</span>
      </div>
      {reason && (
        <div style={{ 
          background: 'rgba(52, 152, 219, 0.1)', 
          color: '#3498db', 
          padding: '4px 8px', 
          borderRadius: '12px', 
          fontSize: '0.7rem',
          marginTop: '8px'
        }}>
          {reason}
        </div>
      )}
    </div>
  );

  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: '50px' }}>
        <div className="loading-spinner"></div>
        <p>Loading your reading insights...</p>
      </div>
    );
  }

  return (
    <div>
      <div style={{ marginBottom: '30px' }}>
        <h1 style={{ color: '#2c3e50', marginBottom: '10px' }}>
          📊 Reading Insights & Smart Picks
        </h1>
        <p style={{ color: '#666', fontSize: '1.1rem' }}>
          Discover patterns in your reading and get personalized recommendations
        </p>
      </div>

      {/* Reading Analytics */}
      {insights && insights.total_books_rated > 0 && (
        <div style={{
          background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
          color: 'white',
          padding: '30px',
          borderRadius: '15px',
          marginBottom: '30px'
        }}>
          <h3 style={{ marginBottom: '20px' }}>📈 Your Reading Analytics</h3>
          
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '20px', marginBottom: '25px' }}>
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: '2.5rem', fontWeight: 'bold' }}>{insights.total_books_rated}</div>
              <div style={{ fontSize: '0.9rem', opacity: 0.9 }}>Books Rated</div>
            </div>
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: '2.5rem', fontWeight: 'bold' }}>{insights.average_rating}</div>
              <div style={{ fontSize: '0.9rem', opacity: 0.9 }}>Average Rating</div>
            </div>
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: '2.5rem', fontWeight: 'bold' }}>{insights.reading_streak}</div>
              <div style={{ fontSize: '0.9rem', opacity: 0.9 }}>Active Months</div>
            </div>
          </div>

          {insights.favorite_genres.length > 0 && (
            <div style={{ marginBottom: '20px' }}>
              <h4 style={{ marginBottom: '10px' }}>🎭 Your Favorite Genres</h4>
              <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                {insights.favorite_genres.slice(0, 5).map((genre, index) => (
                  <span key={index} style={{
                    background: 'rgba(255, 255, 255, 0.2)',
                    padding: '6px 12px',
                    borderRadius: '20px',
                    fontSize: '0.8rem'
                  }}>
                    {genre.genre} ({genre.avg_rating}★)
                  </span>
                ))}
              </div>
            </div>
          )}

          {insights.favorite_authors.length > 0 && (
            <div>
              <h4 style={{ marginBottom: '10px' }}>✍️ Your Favorite Authors</h4>
              <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                {insights.favorite_authors.slice(0, 3).map((author, index) => (
                  <span key={index} style={{
                    background: 'rgba(255, 255, 255, 0.2)',
                    padding: '6px 12px',
                    borderRadius: '20px',
                    fontSize: '0.8rem'
                  }}>
                    {author.author} ({author.avg_rating}★)
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Similar Readers Section */}
      {similarReaderBooks.length > 0 && (
        <div style={{ marginBottom: '40px' }}>
          <h2 style={{ color: '#2c3e50', marginBottom: '15px' }}>
            👥 Loved by Readers Like You
          </h2>
          <p style={{ color: '#666', marginBottom: '20px' }}>
            Books highly rated by people with similar taste
          </p>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '20px' }}>
            {similarReaderBooks.slice(0, 8).map((book, index) => (
              <BookCard key={index} book={book} reason={book.reason} />
            ))}
          </div>
        </div>
      )}

      {/* Mood-Based Recommendations */}
      <div style={{ marginBottom: '40px' }}>
        <h2 style={{ color: '#2c3e50', marginBottom: '15px' }}>
          🎭 Books for Your Mood
        </h2>
        <div style={{ marginBottom: '20px' }}>
          <label style={{ marginRight: '10px', color: '#666' }}>How are you feeling?</label>
          <select 
            value={selectedMood} 
            onChange={(e) => setSelectedMood(e.target.value)}
            style={{ padding: '8px 12px', borderRadius: '6px', border: '2px solid #ddd' }}
          >
            <option value="happy">😊 Happy</option>
            <option value="sad">😢 Sad</option>
            <option value="excited">🤩 Excited</option>
            <option value="calm">😌 Calm</option>
            <option value="curious">🤔 Curious</option>
            <option value="romantic">💕 Romantic</option>
          </select>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '20px' }}>
          {moodBooks.slice(0, 8).map((book, index) => (
            <BookCard key={index} book={book} reason={book.reason} />
          ))}
        </div>
      </div>

      {/* Quick Picks */}
      <div style={{ marginBottom: '40px' }}>
        <h2 style={{ color: '#2c3e50', marginBottom: '15px' }}>
          ⚡ Quick Picks
        </h2>
        <div style={{ marginBottom: '20px' }}>
          <label style={{ marginRight: '10px', color: '#666' }}>Reading time available:</label>
          <select 
            value={readingTime} 
            onChange={(e) => setReadingTime(e.target.value)}
            style={{ padding: '8px 12px', borderRadius: '6px', border: '2px solid #ddd' }}
          >
            <option value="short">📖 Quick Read (1-2 hours)</option>
            <option value="medium">📚 Medium Read (3-5 hours)</option>
            <option value="long">📕 Long Read (5+ hours)</option>
          </select>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '20px' }}>
          {quickPicks.slice(0, 8).map((book, index) => (
            <BookCard key={index} book={book} reason={book.reason} />
          ))}
        </div>
      </div>

      {/* No Data Message */}
      {(!insights || insights.total_books_rated === 0) && (
        <div style={{
          background: 'white',
          padding: '40px',
          borderRadius: '15px',
          textAlign: 'center',
          boxShadow: '0 8px 25px rgba(0, 0, 0, 0.1)'
        }}>
          <div style={{ fontSize: '4rem', marginBottom: '20px' }}>📚</div>
          <h3 style={{ color: '#2c3e50', marginBottom: '15px' }}>
            Start Rating Books to See Insights!
          </h3>
          <p style={{ color: '#666', marginBottom: '20px' }}>
            Rate at least 3 books to unlock personalized reading analytics and smart recommendations.
          </p>
          <button 
            className="btn btn-primary"
            onClick={() => window.location.hash = '#catalog'}
          >
            Browse Books to Rate
          </button>
        </div>
      )}
    </div>
  );
};

export default ReadingInsights;