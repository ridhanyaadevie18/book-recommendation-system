import React, { useState, useEffect } from 'react';
import axios from 'axios';

const RecommendationCard = ({ book, reason, score }) => (
  <div className="recommendation-card">
    <img src={book.cover_url} alt={book.title} style={{ width: '80px', height: '120px', objectFit: 'cover', borderRadius: '6px', marginBottom: '10px' }} />
    <h4 style={{ fontSize: '1rem', marginBottom: '5px', color: '#2c3e50' }}>{book.title}</h4>
    <p style={{ fontSize: '0.8rem', color: '#666', marginBottom: '8px' }}>by {book.authors}</p>
    
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '5px', marginBottom: '8px' }}>
      <span style={{ color: '#f39c12' }}>{'★'.repeat(Math.floor(book.avg_rating))}</span>
      <span style={{ fontSize: '0.8rem', color: '#666' }}>{book.avg_rating}</span>
    </div>
    
    {book.subject && (
      <span style={{ 
        background: '#3498db', 
        color: 'white', 
        padding: '2px 8px', 
        borderRadius: '12px', 
        fontSize: '0.7rem',
        marginBottom: '8px',
        display: 'inline-block'
      }}>
        {book.subject}
      </span>
    )}
    
    <div className="recommendation-reason">{reason}</div>
    
    {score && (
      <div style={{ fontSize: '0.7rem', color: '#666', marginTop: '5px' }}>
        Match: {(score * 100).toFixed(0)}%
      </div>
    )}
  </div>
);

const RecommendationDashboard = ({ user }) => {
  const [recommendations, setRecommendations] = useState({
    collaborative: [],
    content_based: [],
    trending: [],
    seasonal: []
  });
  const [loading, setLoading] = useState(true);
  const [selectedBook, setSelectedBook] = useState('');
  const [books, setBooks] = useState([]);
  const [contentRecs, setContentRecs] = useState([]);

  useEffect(() => {
    fetchRecommendations();
    fetchBooks();
  }, [user]);

  const fetchRecommendations = async () => {
    try {
      const response = await axios.get(`/api/recommendations/dashboard/${user.id}`);
      setRecommendations(response.data);
      setLoading(false);
    } catch (error) {
      console.error('Error fetching recommendations:', error);
      setLoading(false);
    }
  };

  const fetchBooks = async () => {
    try {
      const response = await axios.get('/api/books?per_page=100');
      setBooks(response.data.books);
    } catch (error) {
      console.error('Error fetching books:', error);
    }
  };

  const fetchContentRecommendations = async (bookId) => {
    try {
      const response = await axios.get(`/api/recommendations/content/${bookId}`);
      setContentRecs(response.data);
    } catch (error) {
      console.error('Error fetching content recommendations:', error);
    }
  };

  const handleBookSelect = (e) => {
    const bookId = e.target.value;
    setSelectedBook(bookId);
    if (bookId) {
      fetchContentRecommendations(bookId);
    } else {
      setContentRecs([]);
    }
  };

  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: '50px' }}>
        <div className="loading-spinner"></div>
        <p>Loading your personalized recommendations...</p>
      </div>
    );
  }

  return (
    <div>
      <div style={{ marginBottom: '30px' }}>
        <h1 style={{ color: '#2c3e50', marginBottom: '10px' }}>
          ✨ Your Personalized Recommendations
        </h1>
        <p style={{ color: '#666', fontSize: '1.1rem' }}>
          Discover books tailored just for you based on your reading preferences
        </p>
      </div>

      {/* Collaborative Filtering Recommendations */}
      <div className="recommendation-section">
        <h2>🤝 Because Readers Like You Enjoyed</h2>
        <p style={{ color: '#666', marginBottom: '20px' }}>
          Based on users with similar reading tastes
        </p>
        
        {recommendations.collaborative.length > 0 ? (
          <div className="recommendation-grid">
            {recommendations.collaborative.map((rec, index) => (
              <RecommendationCard
                key={index}
                book={rec}
                reason={rec.reason}
                score={rec.score}
              />
            ))}
          </div>
        ) : (
          <div style={{ 
            background: 'white', 
            padding: '30px', 
            borderRadius: '15px',
            textAlign: 'center',
            boxShadow: '0 8px 25px rgba(0, 0, 0, 0.1)'
          }}>
            <div style={{ fontSize: '3rem', marginBottom: '15px' }}>📚</div>
            <h3 style={{ color: '#2c3e50', marginBottom: '10px' }}>
              Rate some books to get personalized recommendations!
            </h3>
            <p style={{ color: '#666' }}>
              The more books you rate, the better our recommendations become.
            </p>
          </div>
        )}
      </div>

      {/* Content-Based Recommendations */}
      <div className="recommendation-section">
        <h2>📖 Similar Books You Might Like</h2>
        <p style={{ color: '#666', marginBottom: '20px' }}>
          Find books similar to ones you've enjoyed
        </p>
        
        <div style={{ marginBottom: '25px' }}>
          <select 
            value={selectedBook} 
            onChange={handleBookSelect}
            style={{ 
              padding: '12px 15px', 
              borderRadius: '8px', 
              border: '2px solid #ddd',
              fontSize: '1rem',
              minWidth: '300px'
            }}
          >
            <option value="">Select a book to find similar ones...</option>
            {books.map((book) => (
              <option key={book.id} value={book.id}>
                {book.title} by {book.authors}
              </option>
            ))}
          </select>
        </div>
        
        {contentRecs.length > 0 && (
          <div className="recommendation-grid">
            {contentRecs.map((rec, index) => (
              <RecommendationCard
                key={index}
                book={rec}
                reason={rec.reason}
                score={rec.score}
              />
            ))}
          </div>
        )}

        {recommendations.content_based.length > 0 && contentRecs.length === 0 && (
          <div className="recommendation-grid">
            {recommendations.content_based.map((rec, index) => (
              <RecommendationCard
                key={index}
                book={rec}
                reason={rec.reason}
                score={rec.score}
              />
            ))}
          </div>
        )}
      </div>

      {/* Trending Books */}
      <div className="recommendation-section">
        <h2>🔥 Trending Now</h2>
        <p style={{ color: '#666', marginBottom: '20px' }}>
          Popular books that everyone's talking about
        </p>
        
        <div className="recommendation-grid">
          {recommendations.trending.map((rec, index) => (
            <RecommendationCard
              key={index}
              book={rec}
              reason={rec.reason}
              score={rec.score}
            />
          ))}
        </div>
      </div>

      {/* Seasonal Recommendations */}
      {recommendations.seasonal.length > 0 && (
        <div className="recommendation-section">
          <h2>🌟 Perfect for This Season</h2>
          <p style={{ color: '#666', marginBottom: '20px' }}>
            Books that match the current mood and season
          </p>
          
          <div className="recommendation-grid">
            {recommendations.seasonal.map((rec, index) => (
              <RecommendationCard
                key={index}
                book={rec}
                reason={rec.reason}
                score={rec.score}
              />
            ))}
          </div>
        </div>
      )}

      {/* Tips for Better Recommendations */}
      <div style={{ 
        background: 'linear-gradient(135deg, #3498db, #2980b9)',
        color: 'white',
        padding: '30px',
        borderRadius: '15px',
        marginTop: '40px'
      }}>
        <h3 style={{ marginBottom: '15px' }}>💡 Get Better Recommendations</h3>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '20px' }}>
          <div>
            <h4 style={{ marginBottom: '8px' }}>⭐ Rate More Books</h4>
            <p style={{ fontSize: '0.9rem', opacity: 0.9 }}>
              Rate books you've read to help us understand your preferences
            </p>
          </div>
          <div>
            <h4 style={{ marginBottom: '8px' }}>📚 Explore Different Genres</h4>
            <p style={{ fontSize: '0.9rem', opacity: 0.9 }}>
              Try books from various genres to diversify your recommendations
            </p>
          </div>
          <div>
            <h4 style={{ marginBottom: '8px' }}>📋 Use Reading Lists</h4>
            <p style={{ fontSize: '0.9rem', opacity: 0.9 }}>
              Add books to your reading list to track your interests
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default RecommendationDashboard;