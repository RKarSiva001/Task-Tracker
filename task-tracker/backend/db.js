// backend/db.js

const Database = require('better-sqlite3');

// Connect to the database
const db = new Database('task_tracker.db', { verbose: console.log });

// SQL to create the MODIFIED 'tasks' table
// It now includes a 'userId' column
const createTaskTableSql = `
  CREATE TABLE IF NOT EXISTS tasks (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    description TEXT,
    priority TEXT CHECK(priority IN ('Low', 'Medium', 'High')) NOT NULL DEFAULT 'Medium',
    due_date TEXT NOT NULL,
    status TEXT CHECK(status IN ('Open', 'In Progress', 'Done')) NOT NULL DEFAULT 'Open',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );
`;

// Run the SQL commands
// db.exec(createUserTableSql);
db.exec(createTaskTableSql);

// Export the database connection
module.exports = db;