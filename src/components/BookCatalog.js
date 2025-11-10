import React, { useState, useEffect } from 'react';
import axios from 'axios';

const StarRating = ({ onRate, currentRating = 0, readonly = false }) => {
  const [hover, setHover] = useState(0);

  return (
    <div className="star-rating">
      {[1, 2, 3, 4, 5].map((star) => (
        <span
          key={star}
          className={`star ${star <= (hover || currentRating) ? 'filled' : ''}`}
          onClick={() => !readonly && onRate && onRate(star)}
          onMouseEnter={() => !readonly && setHover(star)}
          onMouseLeave={() => !readonly && setHover(0)}
          style={{ cursor: readonly ? 'default' : 'pointer' }}
        >
          ★
        </span>
      ))}
    </div>
  );
};

const BookCard = ({ book, user, onRate, onAddToList }) => {
  const [showDetails, setShowDetails] = useState(false);

  return (
    <div className="book-card">
      <img src={book.cover_url} alt={book.title} className="book-cover" />
      
      <div className="book-title">{book.title}</div>
      <div className="book-author">by {book.authors}</div>
      
      {book.subject && (
        <span className="book-genre">{book.subject}</span>
      )}
      
      <div className="book-rating">
        <StarRating currentRating={book.avg_rating} readonly={true} />
        <span className="rating-text">
          {book.avg_rating} ({book.rating_count} ratings)
        </span>
      </div>

      {book.first_publish_year && (
        <div style={{ color: '#666', fontSize: '0.9rem', marginBottom: '10px' }}>
          Published: {book.first_publish_year}
        </div>
      )}

      <div style={{ display: 'flex', gap: '10px', marginBottom: '15px' }}>
        <button 
          className="btn btn-primary"
          style={{ flex: 1, fontSize: '0.8rem', padding: '8px' }}
          onClick={() => onAddToList(book.id, 'want_to_read')}
        >
          📚 Want to Read
        </button>
        <button 
          className="btn btn-success"
          style={{ flex: 1, fontSize: '0.8rem', padding: '8px' }}
          onClick={() => onAddToList(book.id, 'reading')}
        >
          📖 Reading
        </button>
      </div>

      {user && (
        <div>
          <div style={{ fontSize: '0.9rem', marginBottom: '5px', color: '#666' }}>
            Rate this book:
          </div>
          <StarRating onRate={(rating) => onRate(book.id, rating)} />
          <div style={{ fontSize: '0.8rem', color: '#888', marginTop: '5px' }}>
            Your rating helps improve recommendations
          </div>
        </div>
      )}

      <button 
        className="btn btn-secondary"
        style={{ width: '100%', marginTop: '10px', fontSize: '0.8rem' }}
        onClick={() => setShowDetails(!showDetails)}
      >
        {showDetails ? 'Hide Details' : 'Show Details'}
      </button>

      {showDetails && book.description && (
        <div style={{ 
          marginTop: '15px', 
          padding: '15px', 
          background: '#f8f9fa', 
          borderRadius: '8px',
          fontSize: '0.9rem',
          color: '#555'
        }}>
          {book.description}
        </div>
      )}
    </div>
  );
};

const BookCatalog = ({ user }) => {
  const [books, setBooks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedGenre, setSelectedGenre] = useState('');
  const [genres, setGenres] = useState([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  useEffect(() => {
    fetchBooks();
    fetchGenres();
  }, [currentPage, searchTerm, selectedGenre]);

  const fetchBooks = async () => {
    setLoading(true);
    try {
      const response = await axios.get('/api/books', {
        params: {
          page: currentPage,
          per_page: 20,
          search: searchTerm,
          genre: selectedGenre
        }
      });
      
      setBooks(response.data.books);
      setTotalPages(response.data.pages);
      setLoading(false);
    } catch (error) {
      console.error('Error fetching books:', error);
      setLoading(false);
    }
  };

  const fetchGenres = async () => {
    try {
      const response = await axios.get('/api/genres');
      setGenres(response.data);
    } catch (error) {
      console.error('Error fetching genres:', error);
    }
  };

  const handleRating = async (bookId, rating) => {
    try {
      const response = await axios.post('/api/ratings', {
        user_id: user.id,
        book_id: bookId,
        rating: rating
      });
      
      // Update the book's rating in the local state
      setBooks(books.map(book => 
        book.id === bookId 
          ? { ...book, avg_rating: response.data.book_avg_rating || book.avg_rating }
          : book
      ));
      
      // Show success message with user stats
      alert(`Rating submitted! You've now rated ${response.data.user_rating_count} books.`);
      
      // Refresh recommendations after rating
      setTimeout(() => {
        window.location.reload();
      }, 1000);
      
    } catch (error) {
      console.error('Error submitting rating:', error);
      alert('Error submitting rating. Please try again.');
    }
  };

  const handleAddToList = async (bookId, status) => {
    try {
      await axios.post(`/api/reading-list/${user.id}`, {
        book_id: bookId,
        status: status
      });
      
      alert(`Book added to ${status.replace('_', ' ')} list!`);
    } catch (error) {
      console.error('Error adding to reading list:', error);
      alert('Error adding to reading list. Please try again.');
    }
  };

  const handleSearch = (e) => {
    e.preventDefault();
    setCurrentPage(1);
    fetchBooks();
  };

  return (
    <div>
      <div style={{ marginBottom: '30px' }}>
        <h1 style={{ color: '#2c3e50', marginBottom: '10px' }}>
          📖 Book Catalog
        </h1>
        <p style={{ color: '#666' }}>
          Discover your next favorite book from our extensive collection
        </p>
      </div>

      {/* Search and Filters */}
      <div className="search-filters">
        <form onSubmit={handleSearch} className="search-bar">
          <input
            type="text"
            placeholder="Search books by title or author..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
          <button type="submit" className="btn btn-primary">
            🔍 Search
          </button>
        </form>

        <div className="filters">
          <select 
            value={selectedGenre} 
            onChange={(e) => {
              setSelectedGenre(e.target.value);
              setCurrentPage(1);
            }}
          >
            <option value="">All Genres</option>
            {genres.map((genre) => (
              <option key={genre} value={genre}>
                {genre.charAt(0).toUpperCase() + genre.slice(1)}
              </option>
            ))}
          </select>

          <button 
            className="btn btn-secondary"
            onClick={() => {
              setSearchTerm('');
              setSelectedGenre('');
              setCurrentPage(1);
            }}
          >
            Clear Filters
          </button>
        </div>
      </div>

      {/* Loading State */}
      {loading && (
        <div style={{ textAlign: 'center', padding: '50px' }}>
          <div className="loading-spinner"></div>
          <p>Loading books...</p>
        </div>
      )}

      {/* Books Grid */}
      {!loading && (
        <>
          <div style={{ 
            display: 'flex', 
            justifyContent: 'space-between', 
            alignItems: 'center',
            marginBottom: '20px'
          }}>
            <p style={{ color: '#666' }}>
              Showing {books.length} books
              {searchTerm && ` for "${searchTerm}"`}
              {selectedGenre && ` in ${selectedGenre}`}
            </p>
            
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <span style={{ fontSize: '0.9rem', color: '#666' }}>
                Page {currentPage} of {totalPages}
              </span>
            </div>
          </div>

          <div className="book-grid">
            {books.map((book) => (
              <BookCard
                key={book.id}
                book={book}
                user={user}
                onRate={handleRating}
                onAddToList={handleAddToList}
              />
            ))}
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div style={{ 
              display: 'flex', 
              justifyContent: 'center', 
              gap: '10px',
              marginTop: '40px'
            }}>
              <button 
                className="btn btn-secondary"
                onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
                disabled={currentPage === 1}
              >
                ← Previous
              </button>
              
              {[...Array(Math.min(5, totalPages))].map((_, i) => {
                const pageNum = Math.max(1, currentPage - 2) + i;
                if (pageNum > totalPages) return null;
                
                return (
                  <button
                    key={pageNum}
                    className={`btn ${pageNum === currentPage ? 'btn-primary' : 'btn-secondary'}`}
                    onClick={() => setCurrentPage(pageNum)}
                  >
                    {pageNum}
                  </button>
                );
              })}
              
              <button 
                className="btn btn-secondary"
                onClick={() => setCurrentPage(Math.min(totalPages, currentPage + 1))}
                disabled={currentPage === totalPages}
              >
                Next →
              </button>
            </div>
          )}
        </>
      )}

      {!loading && books.length === 0 && (
        <div style={{ 
          textAlign: 'center', 
          padding: '50px',
          background: 'white',
          borderRadius: '15px',
          boxShadow: '0 8px 25px rgba(0, 0, 0, 0.1)'
        }}>
          <div style={{ fontSize: '4rem', marginBottom: '20px' }}>📚</div>
          <h3 style={{ color: '#2c3e50', marginBottom: '10px' }}>
            No books found
          </h3>
          <p style={{ color: '#666' }}>
            Try adjusting your search terms or filters
          </p>
        </div>
      )}
    </div>
  );
};

export default BookCatalog;