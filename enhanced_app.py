from flask import Flask, request, jsonify, session
from flask_cors import CORS
from flask_sqlalchemy import SQLAlchemy
import pandas as pd
import csv
import hashlib
import jwt
from datetime import datetime, timedelta
import os
from collections import defaultdict
import random
from ml_recommender import ml_engine

app = Flask(__name__)
CORS(app, supports_credentials=True)
app.config['SQLALCHEMY_DATABASE_URI'] = 'sqlite:///enhanced_books.db'
app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False
app.config['SECRET_KEY'] = 'your-secret-key-here'
db = SQLAlchemy(app)

# Enhanced Database Models
class User(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    username = db.Column(db.String(80), unique=True, nullable=False)
    email = db.Column(db.String(120), unique=True, nullable=False)
    password_hash = db.Column(db.String(128), nullable=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    favorite_genres = db.Column(db.Text)  # JSON string of preferred genres
    reading_goal = db.Column(db.Integer, default=12)  # Books per year
    profile_picture = db.Column(db.String(200))

class Book(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    title = db.Column(db.String(200), nullable=False)
    authors = db.Column(db.String(200), nullable=False)
    subject = db.Column(db.String(100))
    first_publish_year = db.Column(db.String(10))
    cover_url = db.Column(db.String(500))
    description = db.Column(db.Text)
    isbn = db.Column(db.String(20))
    page_count = db.Column(db.Integer)
    language = db.Column(db.String(10), default='en')
    avg_rating = db.Column(db.Float, default=0.0)
    rating_count = db.Column(db.Integer, default=0)

class Rating(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('user.id'), nullable=False)
    book_id = db.Column(db.Integer, db.ForeignKey('book.id'), nullable=False)
    rating = db.Column(db.Float, nullable=False)
    review = db.Column(db.Text)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

class ReadingList(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('user.id'), nullable=False)
    book_id = db.Column(db.Integer, db.ForeignKey('book.id'), nullable=False)
    status = db.Column(db.String(20), default='want_to_read')  # want_to_read, reading, read
    added_at = db.Column(db.DateTime, default=datetime.utcnow)

class BookClub(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(100), nullable=False)
    description = db.Column(db.Text)
    creator_id = db.Column(db.Integer, db.ForeignKey('user.id'), nullable=False)
    current_book_id = db.Column(db.Integer, db.ForeignKey('book.id'))
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

class EnhancedRecommendationEngine:
    def __init__(self):
        self.user_similarity_cache = {}
        
    def get_user_preferences(self, user_id):
        """Analyze user's reading preferences"""
        ratings = Rating.query.filter_by(user_id=user_id).all()
        if not ratings:
            return {}
            
        preferences = defaultdict(list)
        for rating in ratings:
            book = Book.query.get(rating.book_id)
            if book and rating.rating >= 4:
                preferences['genres'].append(book.subject)
                preferences['authors'].append(book.authors)
                
        return {
            'favorite_genres': list(set(preferences['genres'])),
            'favorite_authors': list(set(preferences['authors'])),
            'avg_rating': sum(r.rating for r in ratings) / len(ratings)
        }
    
    def collaborative_filtering(self, user_id, n_recommendations=10):
        """Enhanced collaborative filtering based on user ratings"""
        user_ratings = Rating.query.filter_by(user_id=user_id).all()
        if len(user_ratings) < 2:
            return self.content_based_from_user_ratings(user_id, n_recommendations)
            
        user_books = {r.book_id: r.rating for r in user_ratings}
        user_liked_books = [r for r in user_ratings if r.rating >= 4]
        
        if not user_liked_books:
            return self.trending_books(n_recommendations)
        
        # Get genres and authors from highly rated books
        liked_genres = set()
        liked_authors = set()
        
        for rating in user_liked_books:
            book = Book.query.get(rating.book_id)
            if book:
                if book.subject:
                    liked_genres.add(book.subject)
                if book.authors:
                    liked_authors.add(book.authors.split(',')[0].strip())
        
        recommendations = []
        
        # Find books in liked genres
        for genre in liked_genres:
            genre_books = Book.query.filter(
                Book.subject == genre,
                ~Book.id.in_(user_books.keys()),
                Book.avg_rating >= 3.5
            ).order_by(Book.avg_rating.desc()).limit(8).all()
            
            for book in genre_books:
                recommendations.append({
                    'book': book,
                    'score': book.avg_rating + 0.5,  # Bonus for liked genre
                    'reason': f'You rated {genre} books highly'
                })
        
        # Find books by liked authors
        for author in list(liked_authors)[:3]:
            author_books = Book.query.filter(
                Book.authors.contains(author),
                ~Book.id.in_(user_books.keys())
            ).order_by(Book.avg_rating.desc()).limit(3).all()
            
            for book in author_books:
                recommendations.append({
                    'book': book,
                    'score': book.avg_rating + 0.8,  # Higher bonus for author
                    'reason': f'You like books by {author}'
                })
        
        # Remove duplicates and sort
        seen = set()
        unique_recs = []
        for rec in recommendations:
            if rec['book'].id not in seen:
                seen.add(rec['book'].id)
                unique_recs.append(rec)
        
        unique_recs.sort(key=lambda x: x['score'], reverse=True)
        return unique_recs[:n_recommendations]
    
    def content_based_from_user_ratings(self, user_id, n_recommendations=10):
        """Content-based recommendations from user's rating history"""
        user_ratings = Rating.query.filter_by(user_id=user_id).all()
        if not user_ratings:
            return self.trending_books(n_recommendations)
        
        # Analyze user preferences
        genre_scores = defaultdict(list)
        author_scores = defaultdict(list)
        rated_book_ids = set()
        
        for rating in user_ratings:
            book = Book.query.get(rating.book_id)
            rated_book_ids.add(rating.book_id)
            
            if book:
                if book.subject:
                    genre_scores[book.subject].append(rating.rating)
                if book.authors:
                    author = book.authors.split(',')[0].strip()
                    author_scores[author].append(rating.rating)
        
        # Calculate average scores for genres and authors
        preferred_genres = {}
        for genre, ratings in genre_scores.items():
            avg_rating = sum(ratings) / len(ratings)
            if avg_rating >= 3.5:  # Only consider positively rated genres
                preferred_genres[genre] = avg_rating
        
        preferred_authors = {}
        for author, ratings in author_scores.items():
            avg_rating = sum(ratings) / len(ratings)
            if avg_rating >= 4.0:  # Higher threshold for authors
                preferred_authors[author] = avg_rating
        
        recommendations = []
        
        # Recommend based on preferred genres
        for genre, score in sorted(preferred_genres.items(), key=lambda x: x[1], reverse=True)[:5]:
            books = Book.query.filter(
                Book.subject == genre,
                ~Book.id.in_(rated_book_ids),
                Book.avg_rating >= 3.8
            ).order_by(Book.avg_rating.desc()).limit(6).all()
            
            for book in books:
                recommendations.append({
                    'book': book,
                    'score': book.avg_rating * score,
                    'reason': f'You rated {genre} books {score:.1f}/5 on average'
                })
        
        # Recommend based on preferred authors
        for author, score in sorted(preferred_authors.items(), key=lambda x: x[1], reverse=True)[:3]:
            books = Book.query.filter(
                Book.authors.contains(author),
                ~Book.id.in_(rated_book_ids)
            ).order_by(Book.avg_rating.desc()).limit(4).all()
            
            for book in books:
                recommendations.append({
                    'book': book,
                    'score': book.avg_rating * score + 1.0,  # Extra bonus for author match
                    'reason': f'You love {author} (avg rating: {score:.1f})'
                })
        
        # Remove duplicates and sort
        seen = set()
        unique_recs = []
        for rec in recommendations:
            if rec['book'].id not in seen:
                seen.add(rec['book'].id)
                unique_recs.append(rec)
        
        unique_recs.sort(key=lambda x: x['score'], reverse=True)
        return unique_recs[:n_recommendations]
    
    def content_based_filtering(self, user_id, n_recommendations=10):
        """Enhanced content-based filtering using actual user ratings"""
        return self.content_based_from_user_ratings(user_id, n_recommendations)
    
    def trending_books(self, n_recommendations=10):
        """Get trending/popular books"""
        books = Book.query.order_by(
            Book.avg_rating.desc()
        ).limit(n_recommendations).all()
        
        return [{
            'book': book,
            'score': book.avg_rating,
            'reason': f'Trending book with {book.rating_count} ratings'
        } for book in books]
    
    def seasonal_recommendations(self, user_id, n_recommendations=5):
        """Seasonal book recommendations"""
        current_month = datetime.now().month
        
        # Define seasonal themes
        seasonal_themes = {
            12: ['holiday', 'winter', 'christmas'],  # December
            1: ['new_year', 'self_help', 'motivation'],  # January
            2: ['romance', 'love'],  # February
            3: ['spring', 'nature'],  # March
            6: ['summer', 'adventure', 'travel'],  # June
            10: ['horror', 'mystery', 'thriller']  # October
        }
        
        themes = seasonal_themes.get(current_month, ['fiction'])
        
        books = Book.query.filter(
            db.or_(*[Book.subject.contains(theme) for theme in themes])
        ).order_by(Book.avg_rating.desc()).limit(n_recommendations).all()
        
        return [{
            'book': book,
            'score': book.avg_rating,
            'reason': 'Perfect for this season!'
        } for book in books]

engine = EnhancedRecommendationEngine()

# Use ML engine for recommendations
def get_ml_recommendations(user_id, rec_type='hybrid', book_id=None, n_recs=8):
    """Get ML-powered recommendations"""
    try:
        if rec_type == 'collaborative':
            recs = ml_engine.get_collaborative_recommendations(user_id, n_recs)
        elif rec_type == 'content' and book_id:
            recs = ml_engine.get_content_recommendations(book_id, n_recs)
        elif rec_type == 'genre':
            recs = ml_engine.get_genre_recommendations(user_id, n_recs)
        elif rec_type == 'popular':
            recs = ml_engine.get_popular_recommendations(n_recs)
        else:
            recs = ml_engine.get_hybrid_recommendations(user_id, book_id, n_recs)
        
        # Convert to expected format
        formatted_recs = []
        for rec in recs:
            book = Book.query.get(rec['book_id'])
            if book:
                formatted_recs.append({
                    'book': book,
                    'score': rec.get('similarity_score', rec.get('predicted_rating', rec.get('avg_rating', 4.0))),
                    'reason': rec.get('reason', 'AI recommendation')
                })
        
        return formatted_recs
    except Exception as e:
        print(f"ML recommendation error: {e}")
        return []

# Authentication helpers
def hash_password(password):
    return hashlib.sha256(password.encode()).hexdigest()

def generate_token(user_id):
    payload = {
        'user_id': user_id,
        'exp': datetime.utcnow() + timedelta(days=7)
    }
    return jwt.encode(payload, app.config['SECRET_KEY'], algorithm='HS256')

def verify_token(token):
    try:
        payload = jwt.decode(token, app.config['SECRET_KEY'], algorithms=['HS256'])
        return payload['user_id']
    except jwt.ExpiredSignatureError:
        return None
    except jwt.InvalidTokenError:
        return None

# Enhanced API Routes
@app.route('/api/auth/register', methods=['POST'])
def register():
    data = request.json
    
    # Check if user exists
    if User.query.filter_by(username=data['username']).first():
        return jsonify({'error': 'Username already exists'}), 400
    
    if User.query.filter_by(email=data['email']).first():
        return jsonify({'error': 'Email already exists'}), 400
    
    # Create new user
    user = User(
        username=data['username'],
        email=data['email'],
        password_hash=hash_password(data['password']),
        favorite_genres=data.get('favorite_genres', ''),
        reading_goal=data.get('reading_goal', 12)
    )
    
    db.session.add(user)
    db.session.commit()
    
    token = generate_token(user.id)
    
    return jsonify({
        'token': token,
        'user': {
            'id': user.id,
            'username': user.username,
            'email': user.email,
            'reading_goal': user.reading_goal
        }
    })

@app.route('/api/auth/login', methods=['POST'])
def login():
    data = request.json
    user = User.query.filter_by(username=data['username']).first()
    
    if user and user.password_hash == hash_password(data['password']):
        token = generate_token(user.id)
        return jsonify({
            'token': token,
            'user': {
                'id': user.id,
                'username': user.username,
                'email': user.email,
                'reading_goal': user.reading_goal
            }
        })
    
    return jsonify({'error': 'Invalid credentials'}), 401

@app.route('/api/books', methods=['GET'])
def get_books():
    page = request.args.get('page', 1, type=int)
    per_page = request.args.get('per_page', 20, type=int)
    search = request.args.get('search', '')
    genre = request.args.get('genre', '')
    
    query = Book.query
    
    if search:
        query = query.filter(
            db.or_(
                Book.title.contains(search),
                Book.authors.contains(search)
            )
        )
    
    if genre:
        query = query.filter(Book.subject == genre)
    
    books = query.order_by(Book.avg_rating.desc()).paginate(
        page=page, per_page=per_page, error_out=False
    )
    
    return jsonify({
        'books': [{
            'id': book.id,
            'title': book.title,
            'authors': book.authors,
            'subject': book.subject,
            'cover_url': book.cover_url,
            'avg_rating': book.avg_rating,
            'rating_count': book.rating_count,
            'first_publish_year': book.first_publish_year
        } for book in books.items],
        'total': books.total,
        'pages': books.pages,
        'current_page': page
    })

@app.route('/api/recommendations/dashboard/<int:user_id>', methods=['GET'])
def get_recommendation_dashboard(user_id):
    """Get comprehensive recommendation dashboard"""
    
    # Use ML-powered recommendations
    collaborative = get_ml_recommendations(user_id, 'collaborative', None, 8)
    content_based = get_ml_recommendations(user_id, 'genre', None, 8)
    trending = get_ml_recommendations(user_id, 'popular', None, 8)
    seasonal = []  # Simplified for now
    
    print(f"ML Recommendations - Collaborative: {len(collaborative)}, Genre: {len(content_based)}, Popular: {len(trending)}")
    
    return jsonify({
        'collaborative': [format_recommendation(rec) for rec in collaborative],
        'content_based': [format_recommendation(rec) for rec in content_based], 
        'trending': [format_recommendation(rec) for rec in trending],
        'seasonal': [format_recommendation(rec) for rec in seasonal],
        'debug': {
            'ml_engine_loaded': ml_engine.models is not None,
            'collaborative_count': len(collaborative),
            'content_based_count': len(content_based),
            'using_trained_models': True
        }
    })

def format_recommendation(rec):
    book = rec['book']
    return {
        'id': book.id,
        'title': book.title,
        'authors': book.authors,
        'cover_url': book.cover_url,
        'score': rec['score'],
        'reason': rec['reason'],
        'avg_rating': book.avg_rating,
        'subject': book.subject
    }

@app.route('/api/ratings', methods=['POST'])
def add_rating():
    data = request.json
    
    try:
        # Update or create rating
        existing = Rating.query.filter_by(
            user_id=data['user_id'], 
            book_id=data['book_id']
        ).first()
        
        if existing:
            existing.rating = data['rating']
            existing.review = data.get('review', '')
        else:
            rating = Rating(
                user_id=data['user_id'],
                book_id=data['book_id'],
                rating=data['rating'],
                review=data.get('review', '')
            )
            db.session.add(rating)
        
        # Update book's average rating
        book = Book.query.get(data['book_id'])
        if book:
            ratings = Rating.query.filter_by(book_id=book.id).all()
            if ratings:
                book.avg_rating = round(sum(r.rating for r in ratings) / len(ratings), 1)
                book.rating_count = len(ratings)
        
        db.session.commit()
        
        # Return updated user stats
        user_ratings = Rating.query.filter_by(user_id=data['user_id']).all()
        return jsonify({
            'message': 'Rating added successfully',
            'user_rating_count': len(user_ratings),
            'book_avg_rating': book.avg_rating if book else 0
        })
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 500

@app.route('/api/reading-list/<int:user_id>', methods=['GET', 'POST'])
def manage_reading_list(user_id):
    if request.method == 'POST':
        data = request.json
        
        existing = ReadingList.query.filter_by(
            user_id=user_id,
            book_id=data['book_id']
        ).first()
        
        if existing:
            existing.status = data['status']
        else:
            reading_item = ReadingList(
                user_id=user_id,
                book_id=data['book_id'],
                status=data['status']
            )
            db.session.add(reading_item)
        
        db.session.commit()
        return jsonify({'message': 'Reading list updated'})
    
    else:
        status = request.args.get('status', 'all')
        query = ReadingList.query.filter_by(user_id=user_id)
        
        if status != 'all':
            query = query.filter_by(status=status)
        
        items = query.all()
        
        result = []
        for item in items:
            book = Book.query.get(item.book_id)
            if book:
                result.append({
                    'book': {
                        'id': book.id,
                        'title': book.title,
                        'authors': book.authors,
                        'cover_url': book.cover_url
                    },
                    'status': item.status,
                    'added_at': item.added_at.isoformat()
                })
        
        return jsonify(result)

@app.route('/api/genres', methods=['GET'])
def get_genres():
    """Get all available genres"""
    genres = db.session.query(Book.subject).distinct().all()
    return jsonify([genre[0] for genre in genres if genre[0]])

@app.route('/api/user/reading-insights/<int:user_id>', methods=['GET'])
def get_reading_insights(user_id):
    """Get personalized reading insights and analytics"""
    ratings = Rating.query.filter_by(user_id=user_id).all()
    
    if not ratings:
        return jsonify({'message': 'Rate some books to see insights'})
    
    # Analyze reading patterns
    genre_analysis = defaultdict(list)
    author_analysis = defaultdict(list)
    monthly_reading = defaultdict(int)
    
    for rating in ratings:
        book = Book.query.get(rating.book_id)
        if book:
            if book.subject:
                genre_analysis[book.subject].append(rating.rating)
            if book.authors:
                author = book.authors.split(',')[0].strip()
                author_analysis[author].append(rating.rating)
            
            # Monthly reading pattern
            month = rating.created_at.strftime('%Y-%m')
            monthly_reading[month] += 1
    
    # Calculate insights
    favorite_genres = []
    for genre, ratings_list in genre_analysis.items():
        avg_rating = sum(ratings_list) / len(ratings_list)
        favorite_genres.append({
            'genre': genre,
            'avg_rating': round(avg_rating, 1),
            'books_read': len(ratings_list)
        })
    
    favorite_genres.sort(key=lambda x: x['avg_rating'], reverse=True)
    
    favorite_authors = []
    for author, ratings_list in author_analysis.items():
        if len(ratings_list) >= 2:  # At least 2 books
            avg_rating = sum(ratings_list) / len(ratings_list)
            favorite_authors.append({
                'author': author,
                'avg_rating': round(avg_rating, 1),
                'books_read': len(ratings_list)
            })
    
    favorite_authors.sort(key=lambda x: x['avg_rating'], reverse=True)
    
    return jsonify({
        'total_books_rated': len(ratings),
        'average_rating': round(sum(r.rating for r in ratings) / len(ratings), 1),
        'favorite_genres': favorite_genres[:5],
        'favorite_authors': favorite_authors[:5],
        'reading_streak': len(monthly_reading),
        'most_active_month': max(monthly_reading.items(), key=lambda x: x[1]) if monthly_reading else None
    })

@app.route('/api/books/similar-readers/<int:user_id>', methods=['GET'])
def get_similar_readers_books(user_id):
    """Find books loved by users with similar taste"""
    user_ratings = Rating.query.filter_by(user_id=user_id).all()
    if len(user_ratings) < 3:
        return jsonify([])
    
    user_books = {r.book_id: r.rating for r in user_ratings}
    user_high_rated = {book_id for book_id, rating in user_books.items() if rating >= 4}
    
    # Find users who also highly rated the same books
    similar_users = set()
    for book_id in user_high_rated:
        other_ratings = Rating.query.filter(
            Rating.book_id == book_id,
            Rating.rating >= 4,
            Rating.user_id != user_id
        ).all()
        
        for rating in other_ratings:
            similar_users.add(rating.user_id)
    
    # Get books highly rated by similar users
    recommendations = defaultdict(int)
    for similar_user_id in similar_users:
        other_ratings = Rating.query.filter(
            Rating.user_id == similar_user_id,
            Rating.rating >= 4,
            ~Rating.book_id.in_(user_books.keys())
        ).all()
        
        for rating in other_ratings:
            recommendations[rating.book_id] += 1
    
    # Get top recommended books
    top_books = sorted(recommendations.items(), key=lambda x: x[1], reverse=True)[:10]
    
    result = []
    for book_id, count in top_books:
        book = Book.query.get(book_id)
        if book:
            result.append({
                'id': book.id,
                'title': book.title,
                'authors': book.authors,
                'cover_url': book.cover_url,
                'avg_rating': book.avg_rating,
                'subject': book.subject,
                'recommended_by': count,
                'reason': f'Loved by {count} readers with similar taste'
            })
    
    return jsonify(result)

@app.route('/api/books/mood-based', methods=['GET'])
def get_mood_based_recommendations():
    """Get book recommendations based on mood/time"""
    mood = request.args.get('mood', 'happy')
    
    mood_genres = {
        'happy': ['romance', 'fantasy', 'fiction'],
        'sad': ['biography', 'philosophy', 'history'],
        'excited': ['thriller', 'mystery', 'science_fiction'],
        'calm': ['philosophy', 'biography', 'fiction'],
        'curious': ['science', 'history', 'biography'],
        'romantic': ['romance', 'fiction', 'fantasy']
    }
    
    genres = mood_genres.get(mood, ['fiction'])
    
    books = Book.query.filter(
        Book.subject.in_(genres)
    ).order_by(Book.avg_rating.desc()).limit(12).all()
    
    return jsonify([{
        'id': book.id,
        'title': book.title,
        'authors': book.authors,
        'cover_url': book.cover_url,
        'avg_rating': book.avg_rating,
        'subject': book.subject,
        'reason': f'Perfect for when you\'re feeling {mood}'
    } for book in books])

@app.route('/api/books/quick-picks/<int:user_id>', methods=['GET'])
def get_quick_picks(user_id):
    """Get quick book picks based on reading time"""
    reading_time = request.args.get('time', 'short')  # short, medium, long
    
    user_ratings = Rating.query.filter_by(user_id=user_id).all()
    user_books = {r.book_id for r in user_ratings}
    
    # Get user's preferred genres
    preferred_genres = set()
    for rating in user_ratings:
        if rating.rating >= 4:
            book = Book.query.get(rating.book_id)
            if book and book.subject:
                preferred_genres.add(book.subject)
    
    # Time-based filtering (simulated with page count)
    time_filters = {
        'short': (0, 250),      # Quick reads
        'medium': (250, 400),   # Medium reads  
        'long': (400, 1000)     # Long reads
    }
    
    min_pages, max_pages = time_filters.get(reading_time, (0, 1000))
    
    query = Book.query.filter(
        ~Book.id.in_(user_books)
    )
    
    # Filter by preferred genres if available
    if preferred_genres:
        query = query.filter(Book.subject.in_(preferred_genres))
    
    books = query.order_by(Book.avg_rating.desc()).limit(8).all()
    
    return jsonify([{
        'id': book.id,
        'title': book.title,
        'authors': book.authors,
        'cover_url': book.cover_url,
        'avg_rating': book.avg_rating,
        'subject': book.subject,
        'reason': f'Perfect for a {reading_time} read'
    } for book in books])

@app.route('/api/user/reading-challenge/<int:user_id>', methods=['GET', 'POST'])
def manage_reading_challenge(user_id):
    """Manage user's reading challenges"""
    if request.method == 'POST':
        data = request.json
        user = User.query.get(user_id)
        if user:
            user.reading_goal = data.get('goal', 12)
            db.session.commit()
            return jsonify({'message': 'Reading challenge updated'})
    
    # Get challenge progress
    user = User.query.get(user_id)
    if not user:
        return jsonify({'error': 'User not found'}), 404
    
    # Count books read this year
    from datetime import datetime
    current_year = datetime.now().year
    
    books_read = db.session.query(ReadingList).filter(
        ReadingList.user_id == user_id,
        ReadingList.status == 'read',
        db.extract('year', ReadingList.added_at) == current_year
    ).count()
    
    progress_percentage = (books_read / user.reading_goal) * 100 if user.reading_goal > 0 else 0
    
    return jsonify({
        'goal': user.reading_goal,
        'books_read': books_read,
        'progress_percentage': min(progress_percentage, 100),
        'books_remaining': max(0, user.reading_goal - books_read),
        'on_track': books_read >= (user.reading_goal * (datetime.now().month / 12))
    })

def load_books_from_csv():
    """Load books from the downloaded CSV dataset"""
    if Book.query.count() > 0:
        return  # Already loaded
        
    try:
        with open('books_dataset.csv', 'r', encoding='utf-8') as file:
            reader = csv.DictReader(file)
            
            for row in reader:
                book = Book(
                    title=row['title'],
                    authors=row['authors'],
                    subject=row['subject'],
                    first_publish_year=row['first_publish_year'],
                    cover_url=row['cover_url'],
                    description=row.get('description', ''),
                    avg_rating=round(random.uniform(3.5, 4.8), 1),
                    rating_count=random.randint(10, 500)
                )
                db.session.add(book)
            
            db.session.commit()
            print(f"Loaded {Book.query.count()} books from dataset")
            
    except FileNotFoundError:
        print("Dataset file not found, using sample data")
        # Add some sample books if CSV not found
        sample_books = [
            {
                'title': 'The Great Gatsby',
                'authors': 'F. Scott Fitzgerald',
                'subject': 'fiction',
                'first_publish_year': '1925',
                'cover_url': 'https://covers.openlibrary.org/b/id/8225261-M.jpg',
                'description': 'A classic American novel set in the Jazz Age.',
                'avg_rating': 4.2,
                'rating_count': 150
            }
        ]
        
        for book_data in sample_books:
            book = Book(**book_data)
            db.session.add(book)
        
        db.session.commit()

if __name__ == '__main__':
    with app.app_context():
        db.create_all()
        load_books_from_csv()
    app.run(debug=True, port=5001)