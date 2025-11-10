import pandas as pd
import numpy as np
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity
from sklearn.decomposition import TruncatedSVD
import pickle
import sqlite3

def create_training_data():
    """Create synthetic training data from book dataset"""
    
    # Load books from CSV
    books_df = pd.read_csv('books_dataset.csv')
    print(f"Loaded {len(books_df)} books")
    
    # Create synthetic user ratings
    np.random.seed(42)
    n_users = 100
    n_ratings_per_user = np.random.randint(5, 20, n_users)
    
    ratings_data = []
    user_id = 1
    
    for i in range(n_users):
        # Select random books for this user
        n_ratings = n_ratings_per_user[i]
        book_indices = np.random.choice(len(books_df), n_ratings, replace=False)
        
        # Generate ratings based on genre preferences
        user_genre_pref = np.random.choice(['fiction', 'science_fiction', 'fantasy', 'mystery', 'romance', 'thriller'])
        
        for book_idx in book_indices:
            book = books_df.iloc[book_idx]
            
            # Higher rating if book matches user's preferred genre
            if book['subject'] == user_genre_pref:
                rating = np.random.choice([4, 5], p=[0.3, 0.7])
            else:
                rating = np.random.choice([1, 2, 3, 4, 5], p=[0.1, 0.2, 0.4, 0.2, 0.1])
            
            ratings_data.append({
                'user_id': user_id,
                'book_id': book_idx + 1,  # 1-indexed
                'rating': rating,
                'book_title': book['title'],
                'book_subject': book['subject']
            })
        
        user_id += 1
    
    ratings_df = pd.DataFrame(ratings_data)
    print(f"Generated {len(ratings_df)} synthetic ratings")
    
    return books_df, ratings_df

def train_content_based_model(books_df):
    """Train content-based recommendation model"""
    
    # Combine title, authors, and subject for content features
    books_df['content'] = books_df['title'].fillna('') + ' ' + \
                         books_df['authors'].fillna('') + ' ' + \
                         books_df['subject'].fillna('')
    
    # Create TF-IDF vectors
    tfidf = TfidfVectorizer(max_features=1000, stop_words='english')
    content_matrix = tfidf.fit_transform(books_df['content'])
    
    # Calculate similarity matrix
    similarity_matrix = cosine_similarity(content_matrix)
    
    print("Content-based model trained")
    return tfidf, similarity_matrix

def train_collaborative_model(ratings_df):
    """Train collaborative filtering model"""
    
    # Create user-item matrix
    user_item_matrix = ratings_df.pivot(index='user_id', columns='book_id', values='rating').fillna(0)
    
    # Apply SVD for dimensionality reduction
    svd = TruncatedSVD(n_components=50, random_state=42)
    user_factors = svd.fit_transform(user_item_matrix)
    item_factors = svd.components_
    
    print("Collaborative filtering model trained")
    return svd, user_factors, item_factors, user_item_matrix

def save_models(tfidf, similarity_matrix, svd, user_factors, item_factors, user_item_matrix, books_df, ratings_df):
    """Save trained models"""
    
    models = {
        'tfidf': tfidf,
        'similarity_matrix': similarity_matrix,
        'svd': svd,
        'user_factors': user_factors,
        'item_factors': item_factors,
        'user_item_matrix': user_item_matrix,
        'books_df': books_df,
        'ratings_df': ratings_df
    }
    
    with open('trained_models.pkl', 'wb') as f:
        pickle.dump(models, f)
    
    print("Models saved to trained_models.pkl")

def populate_database(books_df, ratings_df):
    """Populate SQLite database with training data"""
    
    conn = sqlite3.connect('enhanced_books.db')
    
    # Create tables if they don't exist
    conn.execute('''
        CREATE TABLE IF NOT EXISTS book (
            id INTEGER PRIMARY KEY,
            title TEXT NOT NULL,
            authors TEXT NOT NULL,
            subject TEXT,
            first_publish_year TEXT,
            cover_url TEXT,
            description TEXT,
            avg_rating REAL DEFAULT 0.0,
            rating_count INTEGER DEFAULT 0
        )
    ''')
    
    conn.execute('''
        CREATE TABLE IF NOT EXISTS user (
            id INTEGER PRIMARY KEY,
            username TEXT UNIQUE NOT NULL,
            email TEXT UNIQUE NOT NULL,
            password_hash TEXT NOT NULL,
            reading_goal INTEGER DEFAULT 12
        )
    ''')
    
    conn.execute('''
        CREATE TABLE IF NOT EXISTS rating (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER,
            book_id INTEGER,
            rating REAL NOT NULL,
            FOREIGN KEY (user_id) REFERENCES user (id),
            FOREIGN KEY (book_id) REFERENCES book (id)
        )
    ''')
    
    # Insert books
    for _, book in books_df.iterrows():
        conn.execute('''
            INSERT OR REPLACE INTO book 
            (id, title, authors, subject, first_publish_year, cover_url, description, avg_rating, rating_count)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        ''', (
            book.name + 1,  # 1-indexed
            book['title'],
            book['authors'],
            book['subject'],
            book['first_publish_year'],
            book['cover_url'],
            book.get('description', ''),
            np.random.uniform(3.5, 4.8),  # Random avg rating
            np.random.randint(10, 100)     # Random rating count
        ))
    
    # Insert synthetic users
    for user_id in range(1, 101):
        conn.execute('''
            INSERT OR REPLACE INTO user (id, username, email, password_hash, reading_goal)
            VALUES (?, ?, ?, ?, ?)
        ''', (user_id, f'user{user_id}', f'user{user_id}@test.com', 'dummy_hash', 12))
    
    # Insert ratings
    for _, rating in ratings_df.iterrows():
        conn.execute('''
            INSERT OR REPLACE INTO rating (user_id, book_id, rating)
            VALUES (?, ?, ?)
        ''', (rating['user_id'], rating['book_id'], rating['rating']))
    
    conn.commit()
    conn.close()
    print("Database populated with training data")

if __name__ == "__main__":
    print("Starting ML model training...")
    
    # Create training data
    books_df, ratings_df = create_training_data()
    
    # Train models
    tfidf, similarity_matrix = train_content_based_model(books_df)
    svd, user_factors, item_factors, user_item_matrix = train_collaborative_model(ratings_df)
    
    # Save models
    save_models(tfidf, similarity_matrix, svd, user_factors, item_factors, user_item_matrix, books_df, ratings_df)
    
    # Populate database
    populate_database(books_df, ratings_df)
    
    print("=" * 50)
    print("[SUCCESS] AI/ML TRAINING COMPLETED!")
    print("=" * 50)
    print(f"Books loaded: {len(books_df)}")
    print(f"Synthetic users: {ratings_df['user_id'].nunique()}")
    print(f"Training ratings: {len(ratings_df)}")
    print(f"ML Models trained: Content-Based + Collaborative")
    print(f"Models saved: trained_models.pkl")
    print(f"Database populated: enhanced_books.db")
    print("=" * 50)
    print("Ready to run: python enhanced_app.py")
    print("=" * 50)