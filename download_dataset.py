import requests
import json
import csv
import time
from urllib.parse import quote

def download_books_dataset():
    """Download a comprehensive book dataset from Open Library API"""
    
    print("Downloading comprehensive book dataset...")
    
    # Popular book subjects to get diverse content
    subjects = [
        'fiction', 'science_fiction', 'fantasy', 'mystery', 'romance', 'thriller',
        'biography', 'history', 'science', 'philosophy', 'psychology', 'business',
        'self_help', 'health', 'cooking', 'travel', 'art', 'music', 'poetry',
        'drama', 'horror', 'adventure', 'young_adult', 'children', 'education'
    ]
    
    books = []
    book_ids = set()  # To avoid duplicates
    
    for subject in subjects:
        print(f"Fetching books for subject: {subject}")
        
        try:
            # Get books from Open Library by subject
            url = f"https://openlibrary.org/subjects/{subject}.json?limit=50"
            response = requests.get(url, timeout=10)
            
            if response.status_code == 200:
                data = response.json()
                
                for work in data.get('works', []):
                    # Skip if we already have this book
                    if work['key'] in book_ids:
                        continue
                    
                    book_ids.add(work['key'])
                    
                    # Extract book information
                    book = {
                        'title': work.get('title', 'Unknown Title'),
                        'authors': ', '.join([author.get('name', 'Unknown') for author in work.get('authors', [])]),
                        'first_publish_year': work.get('first_publish_year', 'Unknown'),
                        'subject': subject,
                        'cover_id': work.get('cover_id'),
                        'key': work['key'],
                        'description': ''
                    }
                    
                    # Generate cover URL if available
                    if book['cover_id']:
                        book['cover_url'] = f"https://covers.openlibrary.org/b/id/{book['cover_id']}-M.jpg"
                    else:
                        book['cover_url'] = "https://via.placeholder.com/150x200?text=No+Cover"
                    
                    books.append(book)
                    
                    if len(books) >= 500:  # Limit to 500 books
                        break
                        
            time.sleep(0.5)  # Be respectful to the API
            
        except Exception as e:
            print(f"Error fetching {subject}: {e}")
            continue
            
        if len(books) >= 500:
            break
    
    # Save to CSV
    with open('books_dataset.csv', 'w', newline='', encoding='utf-8') as csvfile:
        fieldnames = ['title', 'authors', 'first_publish_year', 'subject', 'cover_url', 'key', 'description']
        writer = csv.DictWriter(csvfile, fieldnames=fieldnames)
        
        writer.writeheader()
        for book in books:
            # Remove fields not in fieldnames
            clean_book = {k: v for k, v in book.items() if k in fieldnames}
            writer.writerow(clean_book)
    
    print(f"Downloaded {len(books)} books to books_dataset.csv")
    return books

if __name__ == "__main__":
    download_books_dataset()