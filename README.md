# Book Recommendation System

A web application that provides personalized book recommendations using collaborative filtering and content-based filtering algorithms.

## Features

- **Book Catalog**: Browse and search through available books
- **User Authentication**: Simple login/signup system
- **Rating System**: Rate books to improve recommendations
- **Collaborative Filtering**: Get recommendations based on similar users' preferences
- **Content-Based Filtering**: Find similar books based on tags and content
- **Popular Books**: Discover trending and highly-rated books
- **Responsive Design**: Works on desktop and mobile devices

## Technology Stack

### Backend
- **Flask**: Python web framework
- **SQLAlchemy**: Database ORM
- **scikit-learn**: Machine learning algorithms
- **pandas/numpy**: Data processing

### Frontend
- **React**: JavaScript UI library
- **Axios**: HTTP client for API calls
- **CSS3**: Responsive styling

## Installation & Setup

### Prerequisites
- Python 3.8+
- Node.js 14+
- npm or yarn

### Backend Setup

1. Install Python dependencies:
```bash
pip install -r requirements.txt
```

2. Run the Flask server:
```bash
python app.py
```

The backend will start on `http://localhost:5000`

### Frontend Setup

1. Install Node.js dependencies:
```bash
npm install
```

2. Start the React development server:
```bash
npm start
```

The frontend will start on `http://localhost:3000`

## Usage

1. **Browse Books**: View all available books in the catalog
2. **Search**: Use the search bar to find specific books or authors
3. **Create Account**: Sign up with a username to get personalized features
4. **Rate Books**: Give star ratings to books you've read
5. **Get Recommendations**: 
   - View personalized recommendations based on your ratings
   - Find similar books by selecting a book you like
   - Discover popular books rated highly by other users

## API Endpoints

- `GET /api/books` - Get all books (with optional search)
- `GET /api/books/<id>` - Get specific book details
- `POST /api/users` - Create new user
- `GET /api/users/<username>` - Get user by username
- `POST /api/ratings` - Submit book rating
- `GET /api/recommendations/collaborative/<user_id>` - Get collaborative filtering recommendations
- `GET /api/recommendations/content/<book_id>` - Get content-based recommendations
- `GET /api/recommendations/popular` - Get popular book recommendations

## Algorithms

### Collaborative Filtering
- Uses Singular Value Decomposition (SVD) for dimensionality reduction
- Finds similar users based on rating patterns
- Recommends books liked by similar users

### Content-Based Filtering
- Uses TF-IDF vectorization on book tags
- Calculates cosine similarity between books
- Recommends books with similar content features

## Database Schema

- **Books**: id, title, author, tags, cover_url, description
- **Users**: id, username
- **Ratings**: id, user_id, book_id, rating

## Future Enhancements

- Advanced user profiles with preferences
- Book reviews and comments
- Social features (following users, sharing recommendations)
- More sophisticated recommendation algorithms
- Book availability and purchase integration
- Reading lists and favorites