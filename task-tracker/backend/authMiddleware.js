// backend/authMiddleware.js

const jwt = require('jsonwebtoken');
const JWT_SECRET = 'your-super-secret-key-12345'; // Must be the same secret

function authMiddleware(req, res, next) {
  // 1. Get the token from the header
  const authHeader = req.headers.authorization;
  const token = authHeader && authHeader.split(' ')[1]; // Format: "Bearer <token>"

  // 2. Check if token exists
  if (!token) {
    return res.status(401).json({ error: 'Access denied. No token provided.' });
  }

  try {
    // 3. Verify the token
    const decoded = jwt.verify(token, JWT_SECRET);
    
    // 4. Attach user info (the userId) to the request object
    // Now all protected routes can access 'req.userId'
    req.userId = decoded.userId; 
    
    next(); // Move on to the next function (the route handler)
  } catch (error) {
    res.status(403).json({ error: 'Invalid token.' });
  }
}

module.exports = authMiddleware;