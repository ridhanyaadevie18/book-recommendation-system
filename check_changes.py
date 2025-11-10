import os
import sqlite3
import pickle

def check_project_status():
    """Check what has changed and current project status"""
    
    print("=" * 60)
    print("PROJECT STATUS CHECK")
    print("=" * 60)
    
    # Check files created
    files_to_check = {
        'books_dataset.csv': 'Book dataset (500+ books)',
        'trained_models.pkl': 'Trained ML models',
        'enhanced_books.db': 'Database with training data',
        'ml_recommender.py': 'ML recommendation engine',
        'train_model.py': 'ML training script',
        'enhanced_app.py': 'AI-powered Flask backend'
    }
    
    print("FILES STATUS:")
    for file, description in files_to_check.items():
        if os.path.exists(file):
            size = os.path.getsize(file)
            print(f"[OK] {file} ({size:,} bytes) - {description}")
        else:
            print(f"[MISSING] {file}")
    
    print("\n" + "=" * 60)
    
    # Check database contents
    if os.path.exists('enhanced_books.db'):
        print("DATABASE CONTENTS:")
        conn = sqlite3.connect('enhanced_books.db')
        
        try:
            # Count books
            book_count = conn.execute("SELECT COUNT(*) FROM book").fetchone()[0]
            print(f"Books: {book_count}")
            
            # Count users
            user_count = conn.execute("SELECT COUNT(*) FROM user").fetchone()[0]
            print(f"Users: {user_count}")
            
            # Count ratings
            rating_count = conn.execute("SELECT COUNT(*) FROM rating").fetchone()[0]
            print(f"Ratings: {rating_count}")
            
            # Sample genres
            genres = conn.execute("SELECT DISTINCT subject FROM book LIMIT 5").fetchall()
            print(f"Sample Genres: {', '.join([g[0] for g in genres])}")
            
        except Exception as e:
            print(f"❌ Database error: {e}")
        finally:
            conn.close()
    
    print("\n" + "=" * 60)
    
    # Check ML models
    if os.path.exists('trained_models.pkl'):
        print("ML MODELS STATUS:")
        try:
            with open('trained_models.pkl', 'rb') as f:
                models = pickle.load(f)
            
            print(f"[OK] TF-IDF Vectorizer: {type(models['tfidf']).__name__}")
            print(f"[OK] Similarity Matrix: {models['similarity_matrix'].shape}")
            print(f"[OK] SVD Model: {type(models['svd']).__name__}")
            print(f"[OK] User Factors: {models['user_factors'].shape}")
            print(f"[OK] Training Data: {len(models['ratings_df'])} ratings")
            
        except Exception as e:
            print(f"❌ ML models error: {e}")
    
    print("\n" + "=" * 60)
    
    # Check what's different from basic version
    print("WHAT CHANGED FROM BASIC VERSION:")
    print("[NEW] Added ML training pipeline (train_model.py)")
    print("[NEW] Added real ML algorithms (ml_recommender.py)")
    print("[NEW] Generated synthetic training data (1,227 ratings)")
    print("[NEW] Trained Content-Based model (TF-IDF + Cosine Similarity)")
    print("[NEW] Trained Collaborative Filtering (SVD Matrix Factorization)")
    print("[NEW] Added AI-powered recommendation engine")
    print("[NEW] Enhanced Flask app with ML integration")
    print("[NEW] Added reading insights and analytics")
    print("[NEW] Added mood-based recommendations")
    print("[NEW] Added user similarity detection")
    
    print("\n" + "=" * 60)
    print("TO RUN THE AI/ML PROJECT:")
    print("1. python enhanced_app.py")
    print("2. npm start")
    print("3. Open: http://localhost:3000")
    print("=" * 60)

if __name__ == "__main__":
    check_project_status()