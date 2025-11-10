import React, { useState } from 'react';

const UserProfile = ({ user, setUser }) => {
  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState({
    username: user.username,
    email: user.email,
    reading_goal: user.reading_goal
  });

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const handleSave = () => {
    // In a real app, you'd make an API call to update the user
    setUser({ ...user, ...formData });
    setIsEditing(false);
    alert('Profile updated successfully!');
  };

  const handleCancel = () => {
    setFormData({
      username: user.username,
      email: user.email,
      reading_goal: user.reading_goal
    });
    setIsEditing(false);
  };

  return (
    <div>
      <div style={{ marginBottom: '30px' }}>
        <h1 style={{ color: '#2c3e50', marginBottom: '10px' }}>
          👤 My Profile
        </h1>
        <p style={{ color: '#666', fontSize: '1.1rem' }}>
          Manage your account settings and reading preferences
        </p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(400px, 1fr))', gap: '30px' }}>
        
        {/* Profile Information */}
        <div style={{
          background: 'white',
          padding: '30px',
          borderRadius: '15px',
          boxShadow: '0 8px 25px rgba(0, 0, 0, 0.1)'
        }}>
          <h3 style={{ color: '#2c3e50', marginBottom: '20px' }}>
            📝 Profile Information
          </h3>

          {!isEditing ? (
            <div>
              <div style={{ marginBottom: '20px' }}>
                <label style={{ display: 'block', color: '#666', marginBottom: '5px', fontSize: '0.9rem' }}>
                  Username
                </label>
                <div style={{ 
                  padding: '12px 15px', 
                  background: '#f8f9fa', 
                  borderRadius: '8px',
                  fontSize: '1rem',
                  color: '#2c3e50'
                }}>
                  {user.username}
                </div>
              </div>

              <div style={{ marginBottom: '20px' }}>
                <label style={{ display: 'block', color: '#666', marginBottom: '5px', fontSize: '0.9rem' }}>
                  Email
                </label>
                <div style={{ 
                  padding: '12px 15px', 
                  background: '#f8f9fa', 
                  borderRadius: '8px',
                  fontSize: '1rem',
                  color: '#2c3e50'
                }}>
                  {user.email}
                </div>
              </div>

              <div style={{ marginBottom: '25px' }}>
                <label style={{ display: 'block', color: '#666', marginBottom: '5px', fontSize: '0.9rem' }}>
                  Annual Reading Goal
                </label>
                <div style={{ 
                  padding: '12px 15px', 
                  background: '#f8f9fa', 
                  borderRadius: '8px',
                  fontSize: '1rem',
                  color: '#2c3e50'
                }}>
                  {user.reading_goal} books per year
                </div>
              </div>

              <button 
                className="btn btn-primary"
                onClick={() => setIsEditing(true)}
                style={{ width: '100%' }}
              >
                ✏️ Edit Profile
              </button>
            </div>
          ) : (
            <div>
              <div style={{ marginBottom: '20px' }}>
                <label style={{ display: 'block', color: '#666', marginBottom: '8px', fontSize: '0.9rem' }}>
                  Username
                </label>
                <input
                  type="text"
                  name="username"
                  value={formData.username}
                  onChange={handleChange}
                  style={{
                    width: '100%',
                    padding: '12px 15px',
                    border: '2px solid #ddd',
                    borderRadius: '8px',
                    fontSize: '1rem'
                  }}
                />
              </div>

              <div style={{ marginBottom: '20px' }}>
                <label style={{ display: 'block', color: '#666', marginBottom: '8px', fontSize: '0.9rem' }}>
                  Email
                </label>
                <input
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  style={{
                    width: '100%',
                    padding: '12px 15px',
                    border: '2px solid #ddd',
                    borderRadius: '8px',
                    fontSize: '1rem'
                  }}
                />
              </div>

              <div style={{ marginBottom: '25px' }}>
                <label style={{ display: 'block', color: '#666', marginBottom: '8px', fontSize: '0.9rem' }}>
                  Annual Reading Goal
                </label>
                <input
                  type="number"
                  name="reading_goal"
                  value={formData.reading_goal}
                  onChange={handleChange}
                  min="1"
                  max="365"
                  style={{
                    width: '100%',
                    padding: '12px 15px',
                    border: '2px solid #ddd',
                    borderRadius: '8px',
                    fontSize: '1rem'
                  }}
                />
              </div>

              <div style={{ display: 'flex', gap: '10px' }}>
                <button 
                  className="btn btn-success"
                  onClick={handleSave}
                  style={{ flex: 1 }}
                >
                  💾 Save Changes
                </button>
                <button 
                  className="btn btn-secondary"
                  onClick={handleCancel}
                  style={{ flex: 1 }}
                >
                  ❌ Cancel
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Reading Statistics */}
        <div style={{
          background: 'white',
          padding: '30px',
          borderRadius: '15px',
          boxShadow: '0 8px 25px rgba(0, 0, 0, 0.1)'
        }}>
          <h3 style={{ color: '#2c3e50', marginBottom: '20px' }}>
            📊 Reading Statistics
          </h3>

          <div style={{ marginBottom: '25px' }}>
            <div style={{ 
              display: 'flex', 
              justifyContent: 'space-between', 
              alignItems: 'center',
              marginBottom: '15px'
            }}>
              <span style={{ color: '#666' }}>Member Since</span>
              <span style={{ fontWeight: '500', color: '#2c3e50' }}>
                {new Date().toLocaleDateString()}
              </span>
            </div>

            <div style={{ 
              display: 'flex', 
              justifyContent: 'space-between', 
              alignItems: 'center',
              marginBottom: '15px'
            }}>
              <span style={{ color: '#666' }}>Books Rated</span>
              <span style={{ fontWeight: '500', color: '#2c3e50' }}>
                0
              </span>
            </div>

            <div style={{ 
              display: 'flex', 
              justifyContent: 'space-between', 
              alignItems: 'center',
              marginBottom: '15px'
            }}>
              <span style={{ color: '#666' }}>Average Rating</span>
              <span style={{ fontWeight: '500', color: '#2c3e50' }}>
                N/A
              </span>
            </div>

            <div style={{ 
              display: 'flex', 
              justifyContent: 'space-between', 
              alignItems: 'center'
            }}>
              <span style={{ color: '#666' }}>Favorite Genre</span>
              <span style={{ fontWeight: '500', color: '#2c3e50' }}>
                Not determined yet
              </span>
            </div>
          </div>

          <div style={{
            background: 'linear-gradient(135deg, #3498db, #2980b9)',
            color: 'white',
            padding: '20px',
            borderRadius: '10px',
            textAlign: 'center'
          }}>
            <h4 style={{ marginBottom: '10px' }}>🎯 This Year's Goal</h4>
            <div style={{ fontSize: '2rem', fontWeight: 'bold', marginBottom: '5px' }}>
              {user.reading_goal}
            </div>
            <div style={{ fontSize: '0.9rem', opacity: 0.9 }}>
              books to read
            </div>
          </div>
        </div>

        {/* Account Settings */}
        <div style={{
          background: 'white',
          padding: '30px',
          borderRadius: '15px',
          boxShadow: '0 8px 25px rgba(0, 0, 0, 0.1)'
        }}>
          <h3 style={{ color: '#2c3e50', marginBottom: '20px' }}>
            ⚙️ Account Settings
          </h3>

          <div style={{ marginBottom: '20px' }}>
            <h4 style={{ color: '#2c3e50', marginBottom: '10px', fontSize: '1rem' }}>
              Privacy Settings
            </h4>
            <label style={{ 
              display: 'flex', 
              alignItems: 'center', 
              gap: '10px',
              cursor: 'pointer',
              marginBottom: '10px'
            }}>
              <input type="checkbox" defaultChecked />
              <span style={{ fontSize: '0.9rem', color: '#666' }}>
                Allow others to see my reading list
              </span>
            </label>
            <label style={{ 
              display: 'flex', 
              alignItems: 'center', 
              gap: '10px',
              cursor: 'pointer'
            }}>
              <input type="checkbox" defaultChecked />
              <span style={{ fontSize: '0.9rem', color: '#666' }}>
                Send me recommendation emails
              </span>
            </label>
          </div>

          <div style={{ marginBottom: '25px' }}>
            <h4 style={{ color: '#2c3e50', marginBottom: '10px', fontSize: '1rem' }}>
              Notification Preferences
            </h4>
            <label style={{ 
              display: 'flex', 
              alignItems: 'center', 
              gap: '10px',
              cursor: 'pointer',
              marginBottom: '10px'
            }}>
              <input type="checkbox" defaultChecked />
              <span style={{ fontSize: '0.9rem', color: '#666' }}>
                New book recommendations
              </span>
            </label>
            <label style={{ 
              display: 'flex', 
              alignItems: 'center', 
              gap: '10px',
              cursor: 'pointer'
            }}>
              <input type="checkbox" />
              <span style={{ fontSize: '0.9rem', color: '#666' }}>
                Reading goal reminders
              </span>
            </label>
          </div>

          <button 
            className="btn btn-secondary"
            style={{ width: '100%', marginBottom: '15px' }}
          >
            🔒 Change Password
          </button>

          <button 
            className="btn"
            style={{ 
              width: '100%', 
              background: '#e74c3c', 
              color: 'white',
              border: 'none'
            }}
          >
            🗑️ Delete Account
          </button>
        </div>

        {/* Reading Insights */}
        <div style={{
          background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
          color: 'white',
          padding: '30px',
          borderRadius: '15px'
        }}>
          <h3 style={{ marginBottom: '20px' }}>
            💡 Reading Insights
          </h3>

          <div style={{ marginBottom: '20px' }}>
            <h4 style={{ marginBottom: '10px', fontSize: '1rem' }}>
              📈 Your Reading Journey
            </h4>
            <p style={{ fontSize: '0.9rem', opacity: 0.9, lineHeight: 1.5 }}>
              You're just getting started! Rate more books to unlock personalized insights about your reading preferences and discover patterns in your literary taste.
            </p>
          </div>

          <div style={{ marginBottom: '20px' }}>
            <h4 style={{ marginBottom: '10px', fontSize: '1rem' }}>
              🎯 Recommendations for You
            </h4>
            <p style={{ fontSize: '0.9rem', opacity: 0.9, lineHeight: 1.5 }}>
              The more you interact with books (rating, adding to lists), the better our AI becomes at understanding your preferences and suggesting perfect matches.
            </p>
          </div>

          <button 
            className="btn"
            style={{ 
              background: 'rgba(255, 255, 255, 0.2)', 
              color: 'white',
              border: '2px solid rgba(255, 255, 255, 0.3)',
              width: '100%'
            }}
          >
            🔍 Explore Recommendations
          </button>
        </div>
      </div>
    </div>
  );
};

export default UserProfile;