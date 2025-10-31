// backend/tasks.routes.js

const express = require('express');
const router = express.Router();
const db = require('./db.js');
const authMiddleware = require('./authMiddleware.js'); // <-- Import middleware

// --- Apply Auth Middleware ---
// This line applies the middleware to ALL routes defined in this file.
// Every task-related request must now have a valid token.
router.use(authMiddleware);

/**
 * ======================================
 * POST /tasks - Create a new task (PROTECTED)
 * ======================================
 */
router.post('/', (req, res) => {
  try {
    const { title, description, priority, due_date } = req.body;
    const userId = req.userId; // <-- Get userId from middleware

    if (!title || !priority || !due_date) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    const sql = `
      INSERT INTO tasks (title, description, priority, due_date, userId)
      VALUES (?, ?, ?, ?, ?)
    `;
    const stmt = db.prepare(sql);
    const info = stmt.run(title, description, priority, due_date, userId); // <-- Add userId

    const newTask = db.prepare('SELECT * FROM tasks WHERE id = ?').get(info.lastInsertRowid);
    res.status(201).json(newTask);
  } catch (error) {
    res.status(500).json({ error: 'Failed to create task' });
  }
});

/**
 * ======================================
 * GET /tasks - Get all tasks (PROTECTED + PAGINATED)
 * ======================================
 */
router.get('/', (req, res) => {
  try {
    // --- Get query params ---
    const { status, priority, sort, page = 1, limit = 10 } = req.query;
    const userId = req.userId; // <-- Get userId from middleware

    // --- Pagination ---
    const offset = (page - 1) * limit;

    // --- Build Query ---
    let sql = 'SELECT * FROM tasks';
    const whereClauses = ['userId = ?']; // <-- ALWAYS filter by user
    const params = [userId];

    if (status) {
      whereClauses.push('status = ?');
      params.push(status);
    }
    if (priority) {
      whereClauses.push('priority = ?');
      params.push(priority);
    }
    
    sql += ' WHERE ' + whereClauses.join(' AND ');

    if (sort === 'due_date') {
      sql += ' ORDER BY due_date ASC';
    } else {
      sql += ' ORDER BY created_at DESC';
    }
    
    // --- Add Pagination to Query ---
    sql += ' LIMIT ? OFFSET ?';
    params.push(limit, offset);

    // --- Execute Main Query ---
    const tasks = db.prepare(sql).all(params);

    // --- Get Total Count for Pagination ---
    // We need to run a second, simpler query to count all matching tasks
    // (without the LIMIT/OFFSET) to calculate total pages.
    let countSql = 'SELECT COUNT(*) as total FROM tasks';
    const countParams = [userId];
    
    if (status || priority) {
      countSql += ' WHERE ' + whereClauses.join(' AND ');
      // We only need the filter params for the count, not limit/offset
      countParams.push(...params.slice(1, params.length - 2)); 
    } else {
      countSql += ' WHERE userId = ?';
    }
    
    const { total } = db.prepare(countSql).get(countParams);
    const totalPages = Math.ceil(total / limit);

    // --- Send Response ---
    res.status(200).json({
      tasks: tasks,
      totalPages: totalPages,
      currentPage: parseInt(page),
    });

  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch tasks' });
  }
});

/**
 * ======================================
 * PATCH /tasks/:id - Update a task (PROTECTED)
 * ======================================
 */
router.patch('/:id', (req, res) => {
  try {
    const { id } = req.params;
    const { status, priority } = req.body;
    const userId = req.userId; // <-- Get userId from middleware

    if (!status && !priority) {
      return res.status(400).json({ error: 'No fields to update' });
    }

    const updateClauses = [];
    const params = [];
    
    if (status) {
      updateClauses.push('status = ?');
      params.push(status);
    }
    if (priority) {
      updateClauses.push('priority = ?');
      params.push(priority);
    }
    
    params.push(id, userId); // <-- Add userId to params

    // Only update WHERE id matches AND userId matches
    const sql = `
      UPDATE tasks
      SET ${updateClauses.join(', ')}
      WHERE id = ? AND userId = ?
    `;

    const stmt = db.prepare(sql);
    const info = stmt.run(params);

    if (info.changes === 0) {
      return res.status(404).json({ error: 'Task not found or user not authorized' });
    }

    const updatedTask = db.prepare('SELECT * FROM tasks WHERE id = ?').get(id);
    res.status(200).json(updatedTask);

  } catch (error) {
    res.status(500).json({ error: 'Failed to update task' });
  }
});

/**
 * ======================================
 * GET /insights/summary - Get smart insights (PROTECTED)
 * ======================================
 */
router.get('/insights/summary', (req, res) => {
  try {
    const userId = req.userId; // <-- Get userId from middleware
    const today = new Date().toISOString().split('T')[0];
    
    const futureDate = new Date();
    futureDate.setDate(futureDate.getDate() + 7);
    const sevenDaysFromNow = futureDate.toISOString().split('T')[0];
    
    // ALL queries must now be filtered by userId
    const openTasksResult = db.prepare(
      "SELECT COUNT(*) as count FROM tasks WHERE status = 'Open' AND userId = ?"
    ).get(userId);
    const totalOpen = openTasksResult.count;

    const priorityResult = db.prepare(`
      SELECT priority, COUNT(*) as count
      FROM tasks
      WHERE status = 'Open' AND userId = ?
      GROUP BY priority
    `).all(userId);

    const priorityDistribution = {};
    for (const row of priorityResult) {
      priorityDistribution[row.priority] = row.count;
    }

    const dueSoonResult = db.prepare(`
      SELECT COUNT(*) as count
      FROM tasks
      WHERE status = 'Open' AND due_date >= ? AND due_date <= ? AND userId = ?
    `).get(today, sevenDaysFromNow, userId);
    const dueSoonCount = dueSoonResult.count;

    // --- Build Summary String (same as before) ---
    let insight = `You have **${totalOpen}** open task(s).`;
    if (dueSoonCount > 0) {
      insight += ` **${dueSoonCount}** of them are due in the next 7 days.`;
    }
    // ... (rest of insight logic is unchanged) ...
    let dominantPriority = null;
    let maxCount = 0;
    if (totalOpen > 5) { 
      for (const priority in priorityDistribution) {
        if (priorityDistribution[priority] > maxCount) {
          maxCount = priorityDistribution[priority];
          dominantPriority = priority;
        }
      }
    }
    if (dominantPriority && maxCount > totalOpen / 2) { 
      insight += ` Most of your open tasks are **${dominantPriority}** priority.`;
    }

    res.status(200).json({
      metrics: {
        totalOpen: totalOpen,
        priorityDistribution: priorityDistribution,
        dueSoonCount: dueSoonCount,
      },
      summary: insight,
    });

  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch insights' });
  }
});

module.exports = router;