// frontend/src/LoginPage.jsx

import React, { useState } from 'react';
import './App.css'; // Re-use the same CSS file

const API_BASE_URL = 'http://localhost:3000';

// This component receives a function 'onLoginSuccess' from App.jsx
function LoginPage({ onLoginSuccess }) {
  const [isRegistering, setIsRegistering] = useState(false);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(''); // Clear previous errors

    if (password.length < 4) {
      setError('Password must be at least 4 characters long.');
      return;
    }

    const url = `${API_BASE_URL}/auth/${isRegistering ? 'register' : 'login'}`;

    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Something went wrong');
      }

      if (isRegistering) {
        // After registering, switch to login view
        setIsRegistering(false);
        setError('Registration successful! Please log in.');
        setUsername(''); // Clear fields
        setPassword('');
      } else {
        // After login, call the function from App.jsx
        // to save the token
        onLoginSuccess(data.token);
      }
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="login-container panel"> {/* Re-using 'panel' style */}
      <h2>{isRegistering ? 'Register' : 'Login'}</h2>
      <form onSubmit={handleSubmit}>
        <div>
          <label htmlFor="username">Username</label>
          <input
            type="text"
            id="username"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            required
          />
        </div>
        <div>
          <label htmlFor="password">Password</label>
          <input
            type="password"
            id="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        </div>
        {error && <p className="error-message">{error}</p>}
        <button type="submit">
          {isRegistering ? 'Register' : 'Login'}
        </button>
      </form>
      <button 
        onClick={() => {
          setIsRegistering(!isRegistering);
          setError(''); // Clear errors on toggle
        }} 
        className="toggle-button"
      >
        {isRegistering ? 'Already have an account? Login' : "Don't have an account? Register"}
      </button>
    </div>
  );
}

export default LoginPage;