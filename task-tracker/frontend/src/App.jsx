// frontend/src/App.jsx

import React, { useState, useEffect } from 'react';
import './App.css';

// Import new components
import LoginPage from './LoginPage';
import TimelineChart from './TimelineChart';

const API_BASE_URL = 'http://localhost:3000';

function App() {
  // --- New State Variables ---
  // Get token from localStorage (browser memory) on load
  const [token, setToken] = useState(localStorage.getItem('token'));
  
  // --- Pagination State ---
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  
  // --- Original State ---
  const [tasks, setTasks] = useState([]); 
  const [insight, setInsight] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [sortOrder, setSortOrder] = useState('due_date');
  
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    priority: 'Medium',
    due_date: '',
  });
  
  // --- Helper: Get Auth Headers ---
  // A small function to avoid repeating code
  const getAuthHeaders = () => {
    // Need to get the token from storage *every time*
    const currentToken = localStorage.getItem('token');
    return {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${currentToken}` // Send the token
    };
  };
  
  // Fetches tasks (now with pagination)
  const fetchTasks = async () => {
    if (!token) return; // Don't fetch if not logged in

    const url = new URL(`${API_BASE_URL}/tasks`);
    if (filterStatus) url.searchParams.append('status', filterStatus);
    if (sortOrder) url.searchParams.append('sort', sortOrder);
    
    // Add pagination params
    url.searchParams.append('page', currentPage);
    url.searchParams.append('limit', 10); // Or make this a state var

    try {
      const response = await fetch(url, { headers: getAuthHeaders() });
      if (!response.ok) throw new Error('Failed to fetch tasks');
      
      const data = await response.json();
      
      // Response is now an object: { tasks: [], totalPages: 1 }
      setTasks(data.tasks);
      setTotalPages(data.totalPages);
      
    } catch (error) {
      console.error('Error fetching tasks:', error);
      if (error.status === 401 || error.status === 403) handleLogout(); // Log out if token is bad
    }
  };

  // Fetches insights (now needs auth)
  const fetchInsights = async () => {
    if (!token) return;

    try {
      const response = await fetch(`${API_BASE_URL}/tasks/insights/summary`, {
        headers: getAuthHeaders()
      });
      if (!response.ok) throw new Error('Failed to fetch insights');
      
      const data = await response.json();
      setInsight(data.summary);
    } catch (error)
    {
      console.error('Error fetching insights:', error);
      if (error.status === 401 || error.status === 403) handleLogout(); // Log out if token is bad
    }
  };

  // 'useEffect' hook: Re-runs when filters or page changes
  useEffect(() => {
    if (token) {
      fetchTasks();
      fetchInsights();
    }
    // Add 'token' and 'currentPage' to the dependency array
  }, [filterStatus, sortOrder, token, currentPage]);

  // --- Event Handlers ---

  const handleFormChange = (e) => {
    const { name, value } = e.target;
    setFormData((prevData) => ({ ...prevData, [name]: value }));
  };

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    try {
      const response = await fetch(`${API_BASE_URL}/tasks`, {
        method: 'POST',
        headers: getAuthHeaders(), // <-- Use auth headers
        body: JSON.stringify(formData),
      });
      if (!response.ok) throw new Error('Failed to create task');

      setFormData({ title: '', description: '', priority: 'Medium', due_date: '' });
      fetchTasks();
      fetchInsights();
    } catch (error) {
      console.error('Error creating task:', error);
    }
  };

  const handleStatusChange = async (taskId, newStatus) => {
    try {
      const response = await fetch(`${API_BASE_URL}/tasks/${taskId}`, {
        method: 'PATCH',
        headers: getAuthHeaders(), // <-- Use auth headers
        body: JSON.stringify({ status: newStatus }),
      });
      if (!response.ok) throw new Error('Failed to update task');

      fetchTasks();
      fetchInsights();
    } catch (error) {
      console.error('Error updating task:', error);
    }
  };
  
  // --- New Auth Handlers ---
  
  const handleLoginSuccess = (receivedToken) => {
    localStorage.setItem('token', receivedToken); // Save to browser storage
    setToken(receivedToken); // Update state
    setCurrentPage(1); // Reset to page 1
  };
  
  const handleLogout = () => {
    localStorage.removeItem('token'); // Remove from storage
    setToken(null); // Update state
    setTasks([]); // Clear data
    setInsight('');
  };
  
  // --- Conditional Rendering ---
  // If no token, show the LoginPage
  if (!token) {
    return <LoginPage onLoginSuccess={handleLoginSuccess} />;
  }
  
  // If token exists, show the main app
  return (
    <div className="container">
      <h1>
        Task Tracker 
        <button onClick={handleLogout} className="logout-button">Logout</button>
      </h1>

      <main className="main-content">
        {/* === TASK LIST PANEL === */}
        <div className="panel">
          <h2>My Tasks</h2>
          
          {/* Filter and Sort Controls */}
          <div className="filters">
            <select value={filterStatus} onChange={(e) => { setFilterStatus(e.target.value); setCurrentPage(1); }}>
              <option value="">All Statuses</option>
              <option value="Open">Open</option>
              <option value="In Progress">In Progress</option>
              <option value="Done">Done</option>
            </select>
            
            <select value={sortOrder} onChange={(e) => { setSortOrder(e.target.value); setCurrentPage(1); }}>
              <option value="due_date">Sort by Due Date</option>
              <option value="created_at">Sort by Created Date</option>
            </select>
          </div>
          
          {/* The list of tasks */}
          <ul className="task-list">
            {tasks.length > 0 ? (
              tasks.map((task) => (
                <li key={task.id} className="task-item">
                  <h3>{task.title}</h3>
                  {task.description && <p>{task.description}</p>}
                  <div className="task-meta">
                    <div className="task-meta-details">
                      <span>Due: {task.due_date}</span>
                      <span className={`priority-${task.priority}`}>
                        {task.priority}
                      </span>
                    </div>
                    <div className="task-actions">
                      <select 
                        value={task.status} 
                        onChange={(e) => handleStatusChange(task.id, e.target.value)}
                      >
                        <option value="Open">Open</option>
                        <option value="In Progress">In Progress</option>
                        <option value="Done">Done</option>
                      </select>
                    </div>
                  </div>
                </li>
              ))
            ) : (
              <p>No tasks found for the current filter.</p>
            )}
          </ul>
          
          {/* === NEW PAGINATION CONTROLS === */}
          <div className="pagination">
            <button 
              onClick={() => setCurrentPage(p => p - 1)} 
              disabled={currentPage === 1}
            >
              Previous
            </button>
            <span>Page {currentPage} of {totalPages}</span>
            <button 
              onClick={() => setCurrentPage(p => p + 1)}
              disabled={currentPage >= totalPages}
            >
              Next
            </button>
          </div>
        </div>
      </main>

      <aside className="sidebar">
        {/* === INSIGHTS PANEL === */}
        <div className="panel insights-panel">
          <h2>Smart Insights</h2>
          <p dangerouslySetInnerHTML={{ __html: insight }} />
        </div>

        {/* === NEW TASK TIMELINE CHART === */}
        <div className="panel">
          <h2>Task Timeline (Open / In Progress)</h2>
          <TimelineChart tasks={tasks} />
        </div>

        {/* === NEW TASK FORM PANEL === */}
        <div className="panel">
          <h2>Add New Task</h2>
          <form onSubmit={handleFormSubmit}>
            <div>
              <label htmlFor="title">Title</label>
              <input
                type="text"
                id="title"
                name="title"
                value={formData.title}
                onChange={handleFormChange}
                required
              />
            </div>
            <div>
              <label htmlFor="description">Description (Optional)</label>
              <textarea
                id="description"
                name="description"
                value={formData.description}
                onChange={handleFormChange}
              />
            </div>
            <div>
              <label htmlFor="priority">Priority</label>
              <select
                id="priority"
                name="priority"
                value={formData.priority}
                onChange={handleFormChange}
                required
              >
                <option value="Low">Low</option>
                <option value="Medium">Medium</option>
                <option value="High">High</option>
              </select>
            </div>
            <div>
              <label htmlFor="due_date">Due Date</label>
              <input
                type="date"
                id="due_date"
                name="due_date"
                value={formData.due_date}
                onChange={handleFormChange}
                required
              />
            </div>
            <button type="submit">Add Task</button>
          </form>
        </div>
      </aside>
    </div>
  );
}

export default App;