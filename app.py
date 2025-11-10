from flask import Flask, request, jsonify
from flask_cors import CORS
from flask_sqlalchemy import SQLAlchemy
import pandas as pd
import numpy as np
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity
from sklearn.decomposition import TruncatedSVD
import json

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

class RecommendationEngine:
    def __init__(self):
        self.tfidf = TfidfVectorizer(stop_words='english')
        self.svd = TruncatedSVD(n_components=50, random_state=42)
        
    def content_based_recommendations(self, book_id, n_recommendations=5):
        books = Book.query.all()
        if not books:
            return []
            
        book_tags = [book.tags or '' for book in books]
        tfidf_matrix = self.tfidf.fit_transform(book_tags)
        
        target_book = Book.query.get(book_id)
        if not target_book:
            return []
            
        target_idx = next((i for i, book in enumerate(books) if book.id == book_id), None)
        if target_idx is None:
            return []
            
        cosine_sim = cosine_similarity(tfidf_matrix[target_idx:target_idx+1], tfidf_matrix).flatten()
        similar_indices = cosine_sim.argsort()[-n_recommendations-1:-1][::-1]
        
        recommendations = []
        for idx in similar_indices:
            if books[idx].id != book_id:
                recommendations.append({
                    'id': books[idx].id,
                    'title': books[idx].title,
                    'author': books[idx].author,
                    'cover_url': books[idx].cover_url,
                    'score': float(cosine_sim[idx])
                })
        
        return recommendations[:n_recommendations]
    
    def collaborative_filtering_recommendations(self, user_id, n_recommendations=5):
        ratings_data = db.session.query(Rating).all()
        if not ratings_data:
            return []
            
        # Create user-item matrix
        df = pd.DataFrame([(r.user_id, r.book_id, r.rating) for r in ratings_data], 
                         columns=['user_id', 'book_id', 'rating'])
        
        if df.empty or user_id not in df['user_id'].values:
            return self.popular_books(n_recommendations)
            
        user_item_matrix = df.pivot(index='user_id', columns='book_id', values='rating').fillna(0)
        
        if user_item_matrix.shape[0] < 2:
            return self.popular_books(n_recommendations)
            
        # Apply SVD
        matrix_sparse = user_item_matrix.values
        svd_matrix = self.svd.fit_transform(matrix_sparse)
        
        # Get user similarities
        user_idx = list(user_item_matrix.index).index(user_id)
        user_similarities = cosine_similarity([svd_matrix[user_idx]], svd_matrix).flatten()
        
        # Find similar users
        similar_users = user_similarities.argsort()[-6:-1][::-1]  # Top 5 similar users
        
        # Get recommendations from similar users
        user_books = set(user_item_matrix.columns[user_item_matrix.loc[user_id] > 0])
        recommendations = {}
        
        for similar_user_idx in similar_users:
            similar_user_id = user_item_matrix.index[similar_user_idx]
            similar_user_books = user_item_matrix.loc[similar_user_id]
            
            for book_id, rating in similar_user_books.items():
                if rating > 3 and book_id not in user_books:
                    if book_id not in recommendations:
                        recommendations[book_id] = []
                    recommendations[book_id].append(rating * user_similarities[similar_user_idx])
        
        # Sort by average weighted rating
        book_scores = {book_id: np.mean(scores) for book_id, scores in recommendations.items()}
        top_books = sorted(book_scores.items(), key=lambda x: x[1], reverse=True)[:n_recommendations]
        
        result = []
        for book_id, score in top_books:
            book = Book.query.get(book_id)
            if book:
                result.append({
                    'id': book.id,
                    'title': book.title,
                    'author': book.author,
                    'cover_url': book.cover_url,
                    'score': float(score)
                })
        
        return result
    
    def popular_books(self, n_recommendations=5):
        # Fallback: return most rated books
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

engine = RecommendationEngine()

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
    app.run(debug=True)