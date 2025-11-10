import React, { useState, useEffect } from 'react';
import axios from 'axios';

const RecommendationCard = ({ book }) => {
  return (
    <div className="recommendation-card">
      {book.cover_url && (
        <img src={book.cover_url} alt={book.title} />
      )}
      <div className="book-title">{book.title}</div>
      <div className="book-author">by {book.author}</div>
      <div className="recommendation-score">
        Score: {book.score?.toFixed(2) || 'N/A'}
      </div>
    </div>
  );
};

const Recommendations = ({ user }) => {
  const [collaborativeRecs, setCollaborativeRecs] = useState([]);
  const [contentRecs, setContentRecs] = useState([]);
  const [popularRecs, setPopularRecs] = useState([]);
  const [selectedBookId, setSelectedBookId] = useState('');
  const [books, setBooks] = useState([]);

  useEffect(() => {
    fetchBooks();
    fetchPopularRecommendations();
    if (user) {
      fetchCollaborativeRecommendations();
    }
  }, [user]);

  const fetchBooks = async () => {
    try {
      const response = await axios.get('/api/books');
      setBooks(response.data);
    } catch (error) {
      console.error('Error fetching books:', error);
    }
  };

  const fetchCollaborativeRecommendations = async () => {
    if (!user) return;
    
    try {
      const response = await axios.get(`/api/recommendations/collaborative/${user.id}`);
      setCollaborativeRecs(response.data);
    } catch (error) {
      console.error('Error fetching collaborative recommendations:', error);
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

  const fetchPopularRecommendations = async () => {
    try {
      const response = await axios.get('/api/recommendations/popular');
      setPopularRecs(response.data);
    } catch (error) {
      console.error('Error fetching popular recommendations:', error);
    }
  };

  const handleBookSelect = (e) => {
    const bookId = e.target.value;
    setSelectedBookId(bookId);
    if (bookId) {
      fetchContentRecommendations(bookId);
    } else {
      setContentRecs([]);
    }
  };

  return (
    <div>
      {user && (
        <div className="recommendations-section">
          <h2>🤝 Personalized Recommendations (Collaborative Filtering)</h2>
          {collaborativeRecs.length > 0 ? (
            <div className="recommendation-grid">
              {collaborativeRecs.map((book) => (
                <RecommendationCard key={book.id} book={book} />
              ))}
            </div>
          ) : (
            <p>Rate some books to get personalized recommendations!</p>
          )}
        </div>
      )}

      <div className="recommendations-section">
        <h2>📖 Similar Books (Content-Based)</h2>
        <div style={{ marginBottom: '20px' }}>
          <select 
            value={selectedBookId} 
            onChange={handleBookSelect}
            style={{ padding: '8px', borderRadius: '4px', border: '1px solid #ddd' }}
          >
            <option value="">Select a book to find similar ones...</option>
            {books.map((book) => (
              <option key={book.id} value={book.id}>
                {book.title} by {book.author}
              </option>
            ))}
          </select>
        </div>
        
        {contentRecs.length > 0 && (
          <div className="recommendation-grid">
            {contentRecs.map((book) => (
              <RecommendationCard key={book.id} book={book} />
            ))}
          </div>
        )}
      </div>

      <div className="recommendations-section">
        <h2>🔥 Popular Books</h2>
        {popularRecs.length > 0 ? (
          <div className="recommendation-grid">
            {popularRecs.map((book) => (
              <RecommendationCard key={book.id} book={book} />
            ))}
          </div>
        ) : (
          <p>No popular books available yet.</p>
        )}
      </div>
    </div>
  );
};

export default Recommendations;