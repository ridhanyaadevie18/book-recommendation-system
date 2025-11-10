from flask import Flask, request, jsonify
from flask_cors import CORS
from flask_sqlalchemy import SQLAlchemy
import json
import math

app = Flask(__name__)
CORS(app)
app.config['SQLALCHEMY_DATABASE_URI'] = 'sqlite:///books.db'
app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False
db = SQLAlchemy(app)

# Database Models
class Book(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    title = db.Column(db.String(200), nullable=False)
    author = db.Column(db.String(100), nullable=False)
    tags = db.Column(db.Text)
    cover_url = db.Column(db.String(500))
    description = db.Column(db.Text)

class User(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    username = db.Column(db.String(80), unique=True, nullable=False)

class Rating(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('user.id'), nullable=False)
    book_id = db.Column(db.Integer, db.ForeignKey('book.id'), nullable=False)
    rating = db.Column(db.Float, nullable=False)

class SimpleRecommendationEngine:
    def content_based_recommendations(self, book_id, n_recommendations=5):
        target_book = Book.query.get(book_id)
        if not target_book:
            return []
        
        recommendations = []
        
        # Find books with same genre
        if target_book.subject:
            genre_books = Book.query.filter(
                Book.subject == target_book.subject,
                Book.id != book_id
            ).order_by(Book.avg_rating.desc()).limit(10).all()
            
            for book in genre_books:
                recommendations.append({
                    'id': book.id,
                    'title': book.title,
                    'authors': book.authors,
                    'cover_url': book.cover_url,
                    'avg_rating': book.avg_rating,
                    'subject': book.subject,
                    'score': book.avg_rating,
                    'reason': f'Similar {target_book.subject} book'
                })
        
        # Find books by same author
        if target_book.authors:
            author_books = Book.query.filter(
                Book.authors.contains(target_book.authors.split(',')[0].strip()),
                Book.id != book_id
            ).order_by(Book.avg_rating.desc()).limit(5).all()
            
            for book in author_books:
                recommendations.append({
                    'id': book.id,
                    'title': book.title,
                    'authors': book.authors,
                    'cover_url': book.cover_url,
                    'avg_rating': book.avg_rating,
                    'subject': book.subject,
                    'score': book.avg_rating + 0.2,  # Bonus for same author
                    'reason': f'Same author: {book.authors}'
                })
        
        # Remove duplicates and sort
        seen = set()
        unique_recs = []
        for rec in recommendations:
            if rec['id'] not in seen:
                seen.add(rec['id'])
                unique_recs.append(rec)
        
        unique_recs.sort(key=lambda x: x['score'], reverse=True)
        return unique_recs[:n_recommendations]
    
    def collaborative_filtering_recommendations(self, user_id, n_recommendations=5):
        user_ratings = db.session.query(Rating).filter_by(user_id=user_id).all()
        if len(user_ratings) < 2:
            return self.content_based_from_ratings(user_id, n_recommendations)
        
        user_books = {r.book_id: r.rating for r in user_ratings}
        user_liked_genres = set()
        
        # Get user's preferred genres from high ratings
        for rating in user_ratings:
            if rating.rating >= 4:
                book = Book.query.get(rating.book_id)
                if book and book.subject:
                    user_liked_genres.add(book.subject)
        
        # If no collaborative data, use content-based on liked genres
        if not user_liked_genres:
            return self.popular_books(n_recommendations)
        
        # Find books in liked genres that user hasn't rated
        recommendations = []
        for genre in user_liked_genres:
            genre_books = Book.query.filter(
                Book.subject == genre,
                ~Book.id.in_(user_books.keys())
            ).order_by(Book.avg_rating.desc()).limit(10).all()
            
            for book in genre_books:
                recommendations.append({
                    'id': book.id,
                    'title': book.title,
                    'authors': book.authors,
                    'cover_url': book.cover_url,
                    'avg_rating': book.avg_rating,
                    'subject': book.subject,
                    'score': book.avg_rating,
                    'reason': f'You enjoyed other {genre} books'
                })
        
        # Remove duplicates and sort by rating
        seen = set()
        unique_recs = []
        for rec in recommendations:
            if rec['id'] not in seen:
                seen.add(rec['id'])
                unique_recs.append(rec)
        
        unique_recs.sort(key=lambda x: x['score'], reverse=True)
        return unique_recs[:n_recommendations]
    
    def content_based_from_ratings(self, user_id, n_recommendations=5):
        """Get recommendations based on user's rated books"""
        user_ratings = db.session.query(Rating).filter_by(user_id=user_id).all()
        if not user_ratings:
            return self.popular_books(n_recommendations)
        
        liked_books = [r for r in user_ratings if r.rating >= 4]
        if not liked_books:
            return self.popular_books(n_recommendations)
        
        # Get genres and authors from liked books
        liked_genres = set()
        liked_authors = set()
        rated_book_ids = {r.book_id for r in user_ratings}
        
        for rating in liked_books:
            book = Book.query.get(rating.book_id)
            if book:
                if book.subject:
                    liked_genres.add(book.subject)
                if book.authors:
                    liked_authors.add(book.authors)
        
        recommendations = []
        
        # Genre-based recommendations
        for genre in liked_genres:
            books = Book.query.filter(
                Book.subject == genre,
                ~Book.id.in_(rated_book_ids)
            ).order_by(Book.avg_rating.desc()).limit(5).all()
            
            for book in books:
                recommendations.append({
                    'id': book.id,
                    'title': book.title,
                    'authors': book.authors,
                    'cover_url': book.cover_url,
                    'avg_rating': book.avg_rating,
                    'subject': book.subject,
                    'score': book.avg_rating + 0.2,  # Bonus for genre match
                    'reason': f'You like {genre} books'
                })
        
        # Author-based recommendations
        for author in list(liked_authors)[:3]:  # Limit to top 3 authors
            books = Book.query.filter(
                Book.authors.contains(author),
                ~Book.id.in_(rated_book_ids)
            ).order_by(Book.avg_rating.desc()).limit(3).all()
            
            for book in books:
                recommendations.append({
                    'id': book.id,
                    'title': book.title,
                    'authors': book.authors,
                    'cover_url': book.cover_url,
                    'avg_rating': book.avg_rating,
                    'subject': book.subject,
                    'score': book.avg_rating + 0.3,  # Higher bonus for author match
                    'reason': f'More books by {author}'
                })
        
        # Remove duplicates and sort
        seen = set()
        unique_recs = []
        for rec in recommendations:
            if rec['id'] not in seen:
                seen.add(rec['id'])
                unique_recs.append(rec)
        
        unique_recs.sort(key=lambda x: x['score'], reverse=True)
        return unique_recs[:n_recommendations]
    
    def popular_books(self, n_recommendations=5):
        popular = db.session.query(
            Book.id, Book.title, Book.author, Book.cover_url,
            db.func.avg(Rating.rating).label('avg_rating'),
            db.func.count(Rating.id).label('rating_count')
        ).join(Rating).group_by(Book.id).order_by(
            db.desc('rating_count'), db.desc('avg_rating')
        ).limit(n_recommendations).all()
        
        return [{
            'id': book.id,
            'title': book.title,
            'author': book.author,
            'cover_url': book.cover_url,
            'score': float(book.avg_rating)
        } for book in popular]

engine = SimpleRecommendationEngine()

# API Routes
@app.route('/api/books', methods=['GET'])
def get_books():
    search = request.args.get('search', '')
    books = Book.query.filter(
        Book.title.contains(search) | Book.author.contains(search)
    ).all()
    
    return jsonify([{
        'id': book.id,
        'title': book.title,
        'author': book.author,
        'tags': book.tags,
        'cover_url': book.cover_url,
        'description': book.description
    } for book in books])

@app.route('/api/books/<int:book_id>', methods=['GET'])
def get_book(book_id):
    book = Book.query.get_or_404(book_id)
    return jsonify({
        'id': book.id,
        'title': book.title,
        'author': book.author,
        'tags': book.tags,
        'cover_url': book.cover_url,
        'description': book.description
    })

@app.route('/api/users', methods=['POST'])
def create_user():
    data = request.json
    user = User(username=data['username'])
    db.session.add(user)
    db.session.commit()
    return jsonify({'id': user.id, 'username': user.username})

@app.route('/api/users/<username>', methods=['GET'])
def get_user(username):
    user = User.query.filter_by(username=username).first()
    if user:
        return jsonify({'id': user.id, 'username': user.username})
    return jsonify({'error': 'User not found'}), 404

@app.route('/api/ratings', methods=['POST'])
def add_rating():
    data = request.json
    # Check if rating already exists
    existing = Rating.query.filter_by(user_id=data['user_id'], book_id=data['book_id']).first()
    if existing:
        existing.rating = data['rating']
    else:
        rating = Rating(
            user_id=data['user_id'],
            book_id=data['book_id'],
            rating=data['rating']
        )
        db.session.add(rating)
    db.session.commit()
    return jsonify({'message': 'Rating added successfully'})

@app.route('/api/recommendations/collaborative/<int:user_id>', methods=['GET'])
def get_collaborative_recommendations(user_id):
    recommendations = engine.collaborative_filtering_recommendations(user_id)
    return jsonify(recommendations)

@app.route('/api/recommendations/content/<int:book_id>', methods=['GET'])
def get_content_recommendations(book_id):
    recommendations = engine.content_based_recommendations(book_id)
    return jsonify(recommendations)

@app.route('/api/recommendations/popular', methods=['GET'])
def get_popular_recommendations():
    recommendations = engine.popular_books()
    return jsonify(recommendations)

def init_sample_data():
    if Book.query.count() == 0:
        sample_books = [
            {
                'title': 'The Great Gatsby',
                'author': 'F. Scott Fitzgerald',
                'tags': 'classic literature american dream jazz age',
                'cover_url': 'https://covers.openlibrary.org/b/id/8225261-M.jpg',
                'description': 'A classic American novel set in the Jazz Age.'
            },
            {
                'title': 'To Kill a Mockingbird',
                'author': 'Harper Lee',
                'tags': 'classic literature civil rights coming of age',
                'cover_url': 'https://covers.openlibrary.org/b/id/8226374-M.jpg',
                'description': 'A gripping tale of racial injustice and childhood innocence.'
            },
            {
                'title': 'Dune',
                'author': 'Frank Herbert',
                'tags': 'science fiction space opera politics ecology',
                'cover_url': 'https://covers.openlibrary.org/b/id/8225207-M.jpg',
                'description': 'Epic science fiction novel about desert planet Arrakis.'
            },
            {
                'title': 'Pride and Prejudice',
                'author': 'Jane Austen',
                'tags': 'romance classic literature regency england',
                'cover_url': 'https://covers.openlibrary.org/b/id/8225348-M.jpg',
                'description': 'Romantic novel about Elizabeth Bennet and Mr. Darcy.'
            },
            {
                'title': '1984',
                'author': 'George Orwell',
                'tags': 'dystopian science fiction totalitarianism surveillance',
                'cover_url': 'https://covers.openlibrary.org/b/id/8225542-M.jpg',
                'description': 'Dystopian novel about totalitarian surveillance state.'
            },
            {
                'title': 'Harry Potter and the Philosopher\'s Stone',
                'author': 'J.K. Rowling',
                'tags': 'fantasy magic wizards young adult adventure',
                'cover_url': 'https://covers.openlibrary.org/b/id/10521270-M.jpg',
                'description': 'The magical story of a young wizard discovering his destiny.'
            },
            {
                'title': 'The Lord of the Rings',
                'author': 'J.R.R. Tolkien',
                'tags': 'fantasy epic adventure middle earth magic',
                'cover_url': 'https://covers.openlibrary.org/b/id/8225261-M.jpg',
                'description': 'Epic fantasy adventure in Middle-earth.'
            },
            {
                'title': 'The Catcher in the Rye',
                'author': 'J.D. Salinger',
                'tags': 'coming of age classic literature teenage rebellion',
                'cover_url': 'https://covers.openlibrary.org/b/id/8225348-M.jpg',
                'description': 'A controversial coming-of-age story.'
            }
        ]
        
        for book_data in sample_books:
            book = Book(**book_data)
            db.session.add(book)
        
        db.session.commit()

if __name__ == '__main__':
    with app.app_context():
        db.create_all()
        init_sample_data()
    app.run(debug=True, port=5000)