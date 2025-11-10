import React, { useState, useEffect } from 'react';
import axios from 'axios';

const ReadingList = ({ user }) => {
  const [readingList, setReadingList] = useState([]);
  const [activeTab, setActiveTab] = useState('all');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchReadingList();
  }, [user, activeTab]);

  const fetchReadingList = async () => {
    try {
      const status = activeTab === 'all' ? 'all' : activeTab;
      const response = await axios.get(`/api/reading-list/${user.id}?status=${status}`);
      setReadingList(response.data);
      setLoading(false);
    } catch (error) {
      console.error('Error fetching reading list:', error);
      setLoading(false);
    }
  };

  const updateBookStatus = async (bookId, newStatus) => {
    try {
      await axios.post(`/api/reading-list/${user.id}`, {
        book_id: bookId,
        status: newStatus
      });
      
      // Update local state
      setReadingList(readingList.map(item => 
        item.book.id === bookId 
          ? { ...item, status: newStatus }
          : item
      ));
      
      alert(`Book moved to ${newStatus.replace('_', ' ')} list!`);
    } catch (error) {
      console.error('Error updating book status:', error);
      alert('Error updating book status. Please try again.');
    }
  };

  const getStatusCounts = () => {
    const counts = {
      all: readingList.length,
      want_to_read: 0,
      reading: 0,
      read: 0
    };

    readingList.forEach(item => {
      counts[item.status] = (counts[item.status] || 0) + 1;
    });

    return counts;
  };

  const filteredBooks = activeTab === 'all' 
    ? readingList 
    : readingList.filter(item => item.status === activeTab);

  const counts = getStatusCounts();

  const StatusButton = ({ status, label, icon, count }) => (
    <button
      className={`reading-list-tab ${activeTab === status ? 'active' : ''}`}
      onClick={() => setActiveTab(status)}
    >
      {icon} {label} ({count})
    </button>
  );

  const BookItem = ({ item }) => (
    <div style={{
      background: 'white',
      borderRadius: '12px',
      padding: '20px',
      boxShadow: '0 6px 20px rgba(0, 0, 0, 0.1)',
      display: 'flex',
      gap: '20px',
      marginBottom: '20px',
      transition: 'transform 0.3s ease'
    }}
    onMouseEnter={(e) => e.currentTarget.style.transform = 'translateY(-2px)'}
    onMouseLeave={(e) => e.currentTarget.style.transform = 'translateY(0)'}
    >
      <img 
        src={item.book.cover_url} 
        alt={item.book.title}
        style={{ 
          width: '80px', 
          height: '120px', 
          objectFit: 'cover', 
          borderRadius: '8px',
          boxShadow: '0 4px 8px rgba(0, 0, 0, 0.1)'
        }}
      />
      
      <div style={{ flex: 1 }}>
        <h3 style={{ 
          color: '#2c3e50', 
          marginBottom: '8px',
          fontSize: '1.2rem'
        }}>
          {item.book.title}
        </h3>
        
        <p style={{ 
          color: '#666', 
          marginBottom: '10px',
          fontStyle: 'italic'
        }}>
          by {item.book.authors}
        </p>
        
        <div style={{ 
          display: 'flex', 
          alignItems: 'center', 
          gap: '15px',
          marginBottom: '15px'
        }}>
          <span style={{
            background: item.status === 'read' ? '#27ae60' : 
                      item.status === 'reading' ? '#f39c12' : '#3498db',
            color: 'white',
            padding: '6px 12px',
            borderRadius: '20px',
            fontSize: '0.8rem',
            fontWeight: '500'
          }}>
            {item.status.replace('_', ' ').toUpperCase()}
          </span>
          
          <span style={{ 
            color: '#666', 
            fontSize: '0.9rem' 
          }}>
            Added {new Date(item.added_at).toLocaleDateString()}
          </span>
        </div>
        
        <div style={{ 
          display: 'flex', 
          gap: '10px',
          flexWrap: 'wrap'
        }}>
          {item.status !== 'want_to_read' && (
            <button
              className="btn btn-secondary"
              style={{ fontSize: '0.8rem', padding: '6px 12px' }}
              onClick={() => updateBookStatus(item.book.id, 'want_to_read')}
            >
              📚 Want to Read
            </button>
          )}
          
          {item.status !== 'reading' && (
            <button
              className="btn btn-primary"
              style={{ fontSize: '0.8rem', padding: '6px 12px' }}
              onClick={() => updateBookStatus(item.book.id, 'reading')}
            >
              📖 Currently Reading
            </button>
          )}
          
          {item.status !== 'read' && (
            <button
              className="btn btn-success"
              style={{ fontSize: '0.8rem', padding: '6px 12px' }}
              onClick={() => updateBookStatus(item.book.id, 'read')}
            >
              ✅ Mark as Read
            </button>
          )}
        </div>
      </div>
    </div>
  );

  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: '50px' }}>
        <div className="loading-spinner"></div>
        <p>Loading your reading list...</p>
      </div>
    );
  }

  return (
    <div>
      <div style={{ marginBottom: '30px' }}>
        <h1 style={{ color: '#2c3e50', marginBottom: '10px' }}>
          📋 My Reading List
        </h1>
        <p style={{ color: '#666', fontSize: '1.1rem' }}>
          Track your reading journey and organize your books
        </p>
      </div>

      {/* Reading Stats */}
      <div style={{
        background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
        color: 'white',
        padding: '25px',
        borderRadius: '15px',
        marginBottom: '30px'
      }}>
        <h3 style={{ marginBottom: '15px' }}>📊 Your Reading Stats</h3>
        <div style={{ 
          display: 'grid', 
          gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', 
          gap: '20px' 
        }}>
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: '2rem', fontWeight: 'bold' }}>
              {counts.read || 0}
            </div>
            <div style={{ fontSize: '0.9rem', opacity: 0.9 }}>
              Books Read
            </div>
          </div>
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: '2rem', fontWeight: 'bold' }}>
              {counts.reading || 0}
            </div>
            <div style={{ fontSize: '0.9rem', opacity: 0.9 }}>
              Currently Reading
            </div>
          </div>
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: '2rem', fontWeight: 'bold' }}>
              {counts.want_to_read || 0}
            </div>
            <div style={{ fontSize: '0.9rem', opacity: 0.9 }}>
              Want to Read
            </div>
          </div>
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: '2rem', fontWeight: 'bold' }}>
              {Math.round((counts.read / user.reading_goal) * 100) || 0}%
            </div>
            <div style={{ fontSize: '0.9rem', opacity: 0.9 }}>
              Goal Progress
            </div>
          </div>
        </div>
      </div>

      {/* Tab Navigation */}
      <div className="reading-list-tabs">
        <StatusButton 
          status="all" 
          label="All Books" 
          icon="📚" 
          count={counts.all}
        />
        <StatusButton 
          status="want_to_read" 
          label="Want to Read" 
          icon="📖" 
          count={counts.want_to_read || 0}
        />
        <StatusButton 
          status="reading" 
          label="Currently Reading" 
          icon="📘" 
          count={counts.reading || 0}
        />
        <StatusButton 
          status="read" 
          label="Read" 
          icon="✅" 
          count={counts.read || 0}
        />
      </div>

      {/* Books List */}
      {filteredBooks.length > 0 ? (
        <div>
          <div style={{ 
            display: 'flex', 
            justifyContent: 'space-between', 
            alignItems: 'center',
            marginBottom: '20px'
          }}>
            <p style={{ color: '#666' }}>
              {filteredBooks.length} book{filteredBooks.length !== 1 ? 's' : ''} 
              {activeTab !== 'all' && ` in ${activeTab.replace('_', ' ')}`}
            </p>
          </div>

          {filteredBooks.map((item, index) => (
            <BookItem key={index} item={item} />
          ))}
        </div>
      ) : (
        <div style={{ 
          textAlign: 'center', 
          padding: '60px 20px',
          background: 'white',
          borderRadius: '15px',
          boxShadow: '0 8px 25px rgba(0, 0, 0, 0.1)'
        }}>
          <div style={{ fontSize: '4rem', marginBottom: '20px' }}>
            {activeTab === 'want_to_read' ? '📖' : 
             activeTab === 'reading' ? '📘' : 
             activeTab === 'read' ? '✅' : '📚'}
          </div>
          <h3 style={{ color: '#2c3e50', marginBottom: '10px' }}>
            {activeTab === 'all' ? 'Your reading list is empty' :
             activeTab === 'want_to_read' ? 'No books in your want to read list' :
             activeTab === 'reading' ? 'No books currently being read' :
             'No books marked as read yet'}
          </h3>
          <p style={{ color: '#666', marginBottom: '20px' }}>
            {activeTab === 'all' ? 'Start building your reading list by adding books from the catalog!' :
             activeTab === 'want_to_read' ? 'Add books you want to read from the catalog' :
             activeTab === 'reading' ? 'Mark books as currently reading to track your progress' :
             'Mark books as read when you finish them'}
          </p>
          <button 
            className="btn btn-primary"
            onClick={() => window.location.hash = '#catalog'}
          >
            Browse Book Catalog
          </button>
        </div>
      )}

      {/* Reading Goal Progress */}
      {counts.read > 0 && (
        <div style={{
          background: 'white',
          padding: '25px',
          borderRadius: '15px',
          boxShadow: '0 8px 25px rgba(0, 0, 0, 0.1)',
          marginTop: '30px'
        }}>
          <h3 style={{ color: '#2c3e50', marginBottom: '15px' }}>
            🎯 Reading Goal Progress
          </h3>
          
          <div style={{ marginBottom: '15px' }}>
            <div style={{ 
              display: 'flex', 
              justifyContent: 'space-between', 
              marginBottom: '8px' 
            }}>
              <span style={{ color: '#666' }}>
                {counts.read} of {user.reading_goal} books
              </span>
              <span style={{ color: '#666' }}>
                {Math.round((counts.read / user.reading_goal) * 100)}%
              </span>
            </div>
            
            <div style={{ 
              background: '#ecf0f1', 
              height: '12px', 
              borderRadius: '6px',
              overflow: 'hidden'
            }}>
              <div style={{ 
                background: 'linear-gradient(90deg, #27ae60, #2ecc71)',
                height: '100%',
                width: `${Math.min((counts.read / user.reading_goal) * 100, 100)}%`,
                transition: 'width 0.3s ease'
              }}></div>
            </div>
          </div>
          
          <p style={{ color: '#666', fontSize: '0.9rem' }}>
            {counts.read >= user.reading_goal 
              ? '🎉 Congratulations! You\'ve reached your reading goal!' 
              : `Keep going! You need ${user.reading_goal - counts.read} more books to reach your goal.`
            }
          </p>
        </div>
      )}
    </div>
  );
};

export default ReadingList;