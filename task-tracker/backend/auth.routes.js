// backend/auth.routes.js

const express = require('express');
const router = express.Router();
const db = require('./db.js');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

// A secret key for your tokens.
// In a real app, put this in a .env file!
const JWT_SECRET = 'your-super-secret-key-12345';

/**
 * ======================================
 * POST /auth/register - Register a new user
 * ======================================
 */
router.post('/register', (req, res) => {
  const { username, password } = req.body;

  if (!username || !password) {
    return res.status(400).json({ error: 'Username and password are required' });
  }

  try {
    // Hash the password before storing it
    const hashedPassword = bcrypt.hashSync(password, 10);
    
    const sql = 'INSERT INTO users (username, password) VALUES (?, ?)';
    const stmt = db.prepare(sql);
    const info = stmt.run(username, hashedPassword);

    res.status(201).json({ message: 'User registered successfully', userId: info.lastInsertRowid });
  } catch (error) {
    if (error.code === 'SQLITE_CONSTRAINT_UNIQUE') {
      return res.status(400).json({ error: 'Username already exists' });
    }
    res.status(500).json({ error: 'Failed to register user' });
  }
});

/**
 * ======================================
 * POST /auth/login - Log in a user
 * ======================================
 */
router.post('/login', (req, res) => {
  const { username, password } = req.body;

  if (!username || !password) {
    return res.status(400).json({ error: 'Username and password are required' });
  }

  try {
    // Find the user
    const sql = 'SELECT * FROM users WHERE username = ?';
    const user = db.prepare(sql).get(username);

    if (!user) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    // Check the password
    const isPasswordValid = bcrypt.compareSync(password, user.password);
    if (!isPasswordValid) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    // Create a JWT token
    const token = jwt.sign(
      { userId: user.id, username: user.username },
      JWT_SECRET,
      { expiresIn: '1h' } // Token expires in 1 hour
    );

    res.status(200).json({
      message: 'Login successful',
      token: token
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to log in' });
  }
});

module.exports = router;