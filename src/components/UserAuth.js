import React, { useState } from 'react';
import axios from 'axios';

const UserAuth = ({ user, setUser }) => {
  const [username, setUsername] = useState('');
  const [isLogin, setIsLogin] = useState(true);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!username.trim()) return;

    try {
      if (isLogin) {
        // Try to get existing user
        const response = await axios.get(`/api/users/${username}`);
        setUser(response.data);
      } else {
        // Create new user
        const response = await axios.post('/api/users', { username });
        setUser(response.data);
      }
      setUsername('');
    } catch (error) {
      if (isLogin && error.response?.status === 404) {
        alert('User not found. Try creating a new account.');
      } else {
        console.error('Auth error:', error);
        alert('Authentication failed. Please try again.');
      }
    }
  };

  const handleLogout = () => {
    setUser(null);
  };

  if (user) {
    return (
      <div className="user-auth">
        <span>Welcome, {user.username}!</span>
        <button onClick={handleLogout}>Logout</button>
      </div>
    );
  }

  return (
    <div className="user-auth">
      <form onSubmit={handleSubmit}>
        <input
          type="text"
          placeholder="Username"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          required
        />
        <button type="submit">
          {isLogin ? 'Login' : 'Sign Up'}
        </button>
      </form>
      <button 
        type="button" 
        onClick={() => setIsLogin(!isLogin)}
        style={{ background: 'transparent', color: '#007bff', border: 'none' }}
      >
        {isLogin ? 'Need an account?' : 'Have an account?'}
      </button>
    </div>
  );
};

export default UserAuth;