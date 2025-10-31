// backend/server.js

const express = require('express');
const cors = require('cors');
const app = express();
const port = 3000;

// Import our routes
const tasksRouter = require('./tasks.routes.js');
const authRouter = require('./auth.routes.js');

// --- Middleware ---
app.use(cors());
app.use(express.json());

// --- Basic Route ---
app.get('/', (req, res) => {
  res.send('Backend server is running!');
});

// --- API Routes ---
app.use('/auth', authRouter); // For /auth/login, /auth/register
app.use('/tasks', tasksRouter); // For all /tasks routes

// --- Start the Server ---
app.listen(port, () => {
  console.log(`Server listening at http://localhost:${port}`);
});