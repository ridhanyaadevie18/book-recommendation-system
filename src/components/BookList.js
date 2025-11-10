import React, { useState } from 'react';

const StarRating = ({ onRate, currentRating = 0 }) => {
  const [hover, setHover] = useState(0);

  return (
    <div className="star-rating">
      {[1, 2, 3, 4, 5].map((star) => (
        <span
          key={star}
          className={`star ${star <= (hover || currentRating) ? 'filled' : ''}`}
          onClick={() => onRate(star)}
          onMouseEnter={() => setHover(star)}
          onMouseLeave={() => setHover(0)}
        >
          ★
        </span>
      ))}
    </div>
  );
};

const BookCard = ({ book, onRate, user }) => {
  return (
    <div className="book-card">
      {book.cover_url && (
        <img src={book.cover_url} alt={book.title} className="book-cover" />
      )}
      <div className="book-title">{book.title}</div>
      <div className="book-author">by {book.author}</div>
      {book.tags && (
        <div className="book-tags">Tags: {book.tags}</div>
      )}
      {book.description && (
        <div className="book-description">{book.description}</div>
      )}
      
      {user && (
        <div className="rating-section">
          <span>Rate this book:</span>
          <StarRating onRate={(rating) => onRate(book.id, rating)} />
        </div>
      )}
    </div>
  );
};

const BookList = ({ books, onRate, user }) => {
  return (
    <div className="book-grid">
      {books.map((book) => (
        <BookCard
          key={book.id}
          book={book}
          onRate={onRate}
          user={user}
        />
      ))}
    </div>
  );
};

export default BookList;