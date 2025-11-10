import pickle
import numpy as np
import pandas as pd
from sklearn.metrics.pairwise import cosine_similarity
from collections import defaultdict

class MLRecommendationEngine:
    def __init__(self):
        self.models = None
        self.load_models()
    
    def load_models(self):
        """Load trained ML models"""
        try:
            with open('trained_models.pkl', 'rb') as f:
                self.models = pickle.load(f)
            print("[SUCCESS] ML models loaded successfully")
        except FileNotFoundError:
            print("[ERROR] No trained models found. Run train_model.py first.")
            self.models = None
    
    def get_content_recommendations(self, book_id, n_recommendations=10):
        """Get content-based recommendations using trained model"""
        if not self.models:
            return []
        
        try:
            similarity_matrix = self.models['similarity_matrix']
            books_df = self.models['books_df']
            
            # Get book index (0-based for similarity matrix)
            book_idx = book_id - 1
            
            if book_idx >= len(similarity_matrix):
                return []
            
            # Get similarity scores
            sim_scores = list(enumerate(similarity_matrix[book_idx]))
            sim_scores = sorted(sim_scores, key=lambda x: x[1], reverse=True)
            
            # Get top similar books (excluding the book itself)
            recommendations = []
            for i, score in sim_scores[1:n_recommendations+1]:
                if i < len(books_df):
                    book = books_df.iloc[i]
                    recommendations.append({
                        'book_id': i + 1,  # Convert back to 1-indexed
                        'title': book['title'],
                        'authors': book['authors'],
                        'subject': book['subject'],
                        'cover_url': book['cover_url'],
                        'similarity_score': float(score),
                        'reason': f'Similar content to books you liked'
                    })
            
            return recommendations
            
        except Exception as e:
            print(f"Error in content recommendations: {e}")
            return []
    
    def get_collaborative_recommendations(self, user_id, n_recommendations=10):
        """Get collaborative filtering recommendations using trained model"""
        if not self.models:
            return []
        
        try:
            svd = self.models['svd']
            user_factors = self.models['user_factors']
            item_factors = self.models['item_factors']
            user_item_matrix = self.models['user_item_matrix']
            books_df = self.models['books_df']
            
            # Check if user exists in training data
            if user_id not in user_item_matrix.index:
                # For new users, return popular books
                return self.get_popular_recommendations(n_recommendations)
            
            # Get user index
            user_idx = list(user_item_matrix.index).index(user_id)
            
            # Calculate predicted ratings for all items
            user_vector = user_factors[user_idx]
            predicted_ratings = np.dot(user_vector, item_factors)
            
            # Get books user hasn't rated
            rated_books = set(user_item_matrix.columns[user_item_matrix.loc[user_id] > 0])
            
            # Create recommendations
            recommendations = []
            book_scores = []
            
            for book_id, score in enumerate(predicted_ratings, 1):
                if book_id not in rated_books and book_id <= len(books_df):
                    book_scores.append((book_id, score))
            
            # Sort by predicted rating
            book_scores.sort(key=lambda x: x[1], reverse=True)
            
            # Format recommendations
            for book_id, score in book_scores[:n_recommendations]:
                book_idx = book_id - 1
                if book_idx < len(books_df):
                    book = books_df.iloc[book_idx]
                    recommendations.append({
                        'book_id': book_id,
                        'title': book['title'],
                        'authors': book['authors'],
                        'subject': book['subject'],
                        'cover_url': book['cover_url'],
                        'predicted_rating': float(score),
                        'reason': 'Recommended based on users with similar taste'
                    })
            
            return recommendations
            
        except Exception as e:
            print(f"Error in collaborative recommendations: {e}")
            return []
    
    def get_popular_recommendations(self, n_recommendations=10):
        """Get popular book recommendations"""
        if not self.models:
            return []
        
        try:
            ratings_df = self.models['ratings_df']
            books_df = self.models['books_df']
            
            # Calculate popularity scores
            book_stats = ratings_df.groupby('book_id').agg({
                'rating': ['mean', 'count']
            }).round(2)
            
            book_stats.columns = ['avg_rating', 'rating_count']
            book_stats = book_stats.reset_index()
            
            # Sort by average rating and count
            book_stats = book_stats.sort_values(['avg_rating', 'rating_count'], ascending=False)
            
            recommendations = []
            for _, stats in book_stats.head(n_recommendations).iterrows():
                book_id = int(stats['book_id'])
                book_idx = book_id - 1
                
                if book_idx < len(books_df):
                    book = books_df.iloc[book_idx]
                    recommendations.append({
                        'book_id': book_id,
                        'title': book['title'],
                        'authors': book['authors'],
                        'subject': book['subject'],
                        'cover_url': book['cover_url'],
                        'avg_rating': float(stats['avg_rating']),
                        'rating_count': int(stats['rating_count']),
                        'reason': f'Popular book with {stats["rating_count"]} ratings'
                    })
            
            return recommendations
            
        except Exception as e:
            print(f"Error in popular recommendations: {e}")
            return []
    
    def get_genre_recommendations(self, user_id, n_recommendations=10):
        """Get recommendations based on user's genre preferences"""
        if not self.models:
            return []
        
        try:
            ratings_df = self.models['ratings_df']
            books_df = self.models['books_df']
            
            # Get user's genre preferences from ratings
            user_ratings = ratings_df[ratings_df['user_id'] == user_id]
            
            if user_ratings.empty:
                return self.get_popular_recommendations(n_recommendations)
            
            # Calculate genre preferences
            genre_scores = user_ratings.groupby('book_subject')['rating'].mean()
            favorite_genres = genre_scores[genre_scores >= 4.0].index.tolist()
            
            if not favorite_genres:
                return self.get_popular_recommendations(n_recommendations)
            
            # Get books from favorite genres that user hasn't rated
            rated_books = set(user_ratings['book_id'])
            
            recommendations = []
            for genre in favorite_genres:
                genre_books = books_df[books_df['subject'] == genre]
                
                for _, book in genre_books.iterrows():
                    book_id = book.name + 1
                    if book_id not in rated_books and len(recommendations) < n_recommendations:
                        recommendations.append({
                            'book_id': book_id,
                            'title': book['title'],
                            'authors': book['authors'],
                            'subject': book['subject'],
                            'cover_url': book['cover_url'],
                            'genre_score': float(genre_scores[genre]),
                            'reason': f'You love {genre} books (avg rating: {genre_scores[genre]:.1f})'
                        })
            
            return recommendations[:n_recommendations]
            
        except Exception as e:
            print(f"Error in genre recommendations: {e}")
            return []
    
    def get_hybrid_recommendations(self, user_id, book_id=None, n_recommendations=10):
        """Get hybrid recommendations combining multiple approaches"""
        
        recommendations = []
        
        # Get collaborative filtering recommendations
        collab_recs = self.get_collaborative_recommendations(user_id, n_recommendations//2)
        recommendations.extend(collab_recs)
        
        # Get genre-based recommendations
        genre_recs = self.get_genre_recommendations(user_id, n_recommendations//2)
        recommendations.extend(genre_recs)
        
        # If specific book provided, get content-based recommendations
        if book_id:
            content_recs = self.get_content_recommendations(book_id, n_recommendations//3)
            recommendations.extend(content_recs)
        
        # Remove duplicates and limit results
        seen_books = set()
        unique_recommendations = []
        
        for rec in recommendations:
            if rec['book_id'] not in seen_books:
                seen_books.add(rec['book_id'])
                unique_recommendations.append(rec)
        
        return unique_recommendations[:n_recommendations]

# Global instance
ml_engine = MLRecommendationEngine()