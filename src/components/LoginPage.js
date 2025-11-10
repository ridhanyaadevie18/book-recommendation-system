import React, { useState } from 'react';
import axios from 'axios';

const LoginPage = ({ onLogin }) => {
  const [isLogin, setIsLogin] = useState(true);
  const [formData, setFormData] = useState({
    username: '',
    email: '',
    password: '',
    confirmPassword: '',
    reading_goal: 12
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      if (!isLogin) {
        // Registration validation
        if (formData.password !== formData.confirmPassword) {
          setError('Passwords do not match');
          setLoading(false);
          return;
        }
        if (formData.password.length < 6) {
          setError('Password must be at least 6 characters');
          setLoading(false);
          return;
        }
      }

      const endpoint = isLogin ? '/api/auth/login' : '/api/auth/register';
      const payload = isLogin 
        ? { username: formData.username, password: formData.password }
        : {
            username: formData.username,
            email: formData.email,
            password: formData.password,
            reading_goal: parseInt(formData.reading_goal)
          };

      const response = await axios.post(endpoint, payload);
      
      if (response.data.token) {
        onLogin(response.data.user, response.data.token);
      }
    } catch (error) {
      setError(error.response?.data?.error || 'An error occurred');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-container">
      <div className="login-card">
        <h2>📚 Welcome to BookWise</h2>
        <p style={{ color: '#666', marginBottom: '30px' }}>
          {isLogin ? 'Sign in to discover your next favorite book' : 'Join our community of book lovers'}
        </p>

        {error && (
          <div style={{ 
            background: '#fee', 
            color: '#c33', 
            padding: '10px', 
            borderRadius: '8px', 
            marginBottom: '20px',
            border: '1px solid #fcc'
          }}>
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Username</label>
            <input
              type="text"
              name="username"
              value={formData.username}
              onChange={handleChange}
              required
              placeholder="Enter your username"
            />
          </div>

          {!isLogin && (
            <div className="form-group">
              <label>Email</label>
              <input
                type="email"
                name="email"
                value={formData.email}
                onChange={handleChange}
                required
                placeholder="Enter your email"
              />
            </div>
          )}

          <div className="form-group">
            <label>Password</label>
            <input
              type="password"
              name="password"
              value={formData.password}
              onChange={handleChange}
              required
              placeholder="Enter your password"
            />
          </div>

          {!isLogin && (
            <>
              <div className="form-group">
                <label>Confirm Password</label>
                <input
                  type="password"
                  name="confirmPassword"
                  value={formData.confirmPassword}
                  onChange={handleChange}
                  required
                  placeholder="Confirm your password"
                />
              </div>

              <div className="form-group">
                <label>Reading Goal (books per year)</label>
                <input
                  type="number"
                  name="reading_goal"
                  value={formData.reading_goal}
                  onChange={handleChange}
                  min="1"
                  max="365"
                  placeholder="How many books do you want to read this year?"
                />
              </div>
            </>
          )}

          <button 
            type="submit" 
            className="login-btn"
            disabled={loading}
          >
            {loading ? 'Please wait...' : (isLogin ? 'Sign In' : 'Create Account')}
          </button>
        </form>

        <button 
          type="button"
          className="toggle-form"
          onClick={() => {
            setIsLogin(!isLogin);
            setError('');
            setFormData({
              username: '',
              email: '',
              password: '',
              confirmPassword: '',
              reading_goal: 12
            });
          }}
        >
          {isLogin ? "Don't have an account? Sign up" : "Already have an account? Sign in"}
        </button>

        <div style={{ marginTop: '30px', padding: '20px', background: '#f8f9fa', borderRadius: '10px' }}>
          <h4 style={{ color: '#2c3e50', marginBottom: '10px' }}>✨ What you'll get:</h4>
          <ul style={{ color: '#666', fontSize: '0.9rem', listStyle: 'none', padding: 0 }}>
            <li>🎯 Personalized book recommendations</li>
            <li>📚 Track your reading progress</li>
            <li>⭐ Rate and review books</li>
            <li>📋 Create custom reading lists</li>
            <li>🔍 Advanced book discovery</li>
          </ul>
        </div>
      </div>
    </div>
  );
};

export default LoginPage;