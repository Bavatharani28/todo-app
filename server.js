import express from 'express';
import cors from 'cors';
import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3000;
const DB_FILE = path.join(__dirname, 'database.json');

// Middleware
app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.static(__dirname));

// Default Seed Tasks
const SEED_TASKS = [
  {
    id: 'demo-1',
    title: '🚀 Complete TaskFlow Pro UI System',
    description: 'Finalize glassmorphism styling, responsive grid, dynamic HSL dark/light tokens, and sound effects.',
    category: 'Work',
    priority: 'urgent',
    dueDate: new Date().toISOString().split('T')[0],
    dueTime: '17:00',
    tags: ['design', 'ui', 'frontend'],
    completed: false,
    createdAt: Date.now() - 3600000 * 24,
    subtasks: [
      { id: 'st-1', title: 'Design color variables & tokens', completed: true },
      { id: 'st-2', title: 'Implement HTML5 Dialog top-layer animations', completed: true },
      { id: 'st-3', title: 'Add HTML5 Drag and Drop reordering', completed: false }
    ]
  },
  {
    id: 'demo-2',
    title: '🏃 30-Minute High Intensity Workout',
    description: 'Maintain health streak with afternoon cardio and stretching session.',
    category: 'Health',
    priority: 'high',
    dueDate: new Date().toISOString().split('T')[0],
    dueTime: '18:30',
    tags: ['fitness', 'routine'],
    completed: true,
    createdAt: Date.now() - 3600000 * 48,
    subtasks: [
      { id: 'st-4', title: 'Warm-up 5 mins', completed: true },
      { id: 'st-5', title: 'Cardio intervals', completed: true }
    ]
  },
  {
    id: 'demo-3',
    title: '🛒 Weekly Organic Grocery Shopping',
    description: 'Pick up fresh produce, oat milk, and high-protein snacks.',
    category: 'Shopping',
    priority: 'medium',
    dueDate: new Date(Date.now() + 86400000).toISOString().split('T')[0],
    dueTime: '',
    tags: ['supplies', 'home'],
    completed: false,
    createdAt: Date.now() - 3600000 * 12,
    subtasks: [
      { id: 'st-6', title: 'Oat milk & Greek yogurt', completed: true },
      { id: 'st-7', title: 'Fresh berries & bananas', completed: false },
      { id: 'st-8', title: 'Avocados & spinach', completed: false }
    ]
  },
  {
    id: 'demo-4',
    title: '💡 Brainstorm Q3 App Feature Ideas',
    description: 'Explore AI assistant integration, multi-device sync, and custom themes.',
    category: 'Ideas',
    priority: 'low',
    dueDate: '',
    dueTime: '',
    tags: ['roadmap', 'planning'],
    completed: false,
    createdAt: Date.now() - 3600000 * 2,
    subtasks: []
  }
];

// Database Helper Functions
async function readDB() {
  try {
    const data = await fs.readFile(DB_FILE, 'utf-8');
    return JSON.parse(data);
  } catch (err) {
    // If file doesn't exist or is invalid, seed database
    const initialDB = { tasks: SEED_TASKS, streak: 3 };
    await writeDB(initialDB);
    return initialDB;
  }
}

async function writeDB(data) {
  const tempPath = `${DB_FILE}.tmp`;
  await fs.writeFile(tempPath, JSON.stringify(data, null, 2), 'utf-8');
  await fs.rename(tempPath, DB_FILE);
}

// REST API Endpoints

// Health Check
app.get('/api/health', async (req, res) => {
  try {
    const db = await readDB();
    res.json({
      status: 'ok',
      uptime: process.uptime(),
      taskCount: db.tasks.length,
      timestamp: new Date().toISOString()
    });
  } catch (err) {
    res.status(500).json({ status: 'error', message: err.message });
  }
});

// GET /api/tasks — Retrieve all tasks
app.get('/api/tasks', async (req, res) => {
  try {
    const db = await readDB();
    res.json(db.tasks);
  } catch (err) {
    res.status(500).json({ error: 'Failed to read tasks' });
  }
});

// POST /api/tasks — Create a new task
app.post('/api/tasks', async (req, res) => {
  try {
    const db = await readDB();
    const task = {
      id: req.body.id || 'task-' + Date.now(),
      title: req.body.title || 'Untitled Task',
      description: req.body.description || '',
      category: req.body.category || 'Personal',
      priority: req.body.priority || 'medium',
      dueDate: req.body.dueDate || '',
      dueTime: req.body.dueTime || '',
      tags: Array.isArray(req.body.tags) ? req.body.tags : [],
      completed: req.body.completed || false,
      createdAt: req.body.createdAt || Date.now(),
      subtasks: Array.isArray(req.body.subtasks) ? req.body.subtasks : []
    };

    db.tasks.unshift(task);
    await writeDB(db);
    res.status(201).json(task);
  } catch (err) {
    res.status(500).json({ error: 'Failed to save task' });
  }
});

// PUT /api/tasks/:id — Update existing task
app.put('/api/tasks/:id', async (req, res) => {
  try {
    const db = await readDB();
    const index = db.tasks.findIndex(t => t.id === req.params.id);

    if (index === -1) {
      return res.status(404).json({ error: 'Task not found' });
    }

    const updatedTask = { ...db.tasks[index], ...req.body };
    db.tasks[index] = updatedTask;
    await writeDB(db);
    res.json(updatedTask);
  } catch (err) {
    res.status(500).json({ error: 'Failed to update task' });
  }
});

// DELETE /api/tasks/completed — Clear completed tasks
app.delete('/api/tasks/completed', async (req, res) => {
  try {
    const db = await readDB();
    const initialLen = db.tasks.length;
    db.tasks = db.tasks.filter(t => !t.completed);
    const removedCount = initialLen - db.tasks.length;
    await writeDB(db);
    res.json({ message: `Cleared ${removedCount} completed task(s)`, count: removedCount });
  } catch (err) {
    res.status(500).json({ error: 'Failed to clear completed tasks' });
  }
});

// DELETE /api/tasks/:id — Delete task by ID
app.delete('/api/tasks/:id', async (req, res) => {
  try {
    const db = await readDB();
    const index = db.tasks.findIndex(t => t.id === req.params.id);

    if (index === -1) {
      return res.status(404).json({ error: 'Task not found' });
    }

    const deleted = db.tasks.splice(index, 1);
    await writeDB(db);
    res.json(deleted[0]);
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete task' });
  }
});

// POST /api/tasks/import — Bulk import tasks
app.post('/api/tasks/import', async (req, res) => {
  try {
    const db = await readDB();
    if (!Array.isArray(req.body.tasks)) {
      return res.status(400).json({ error: 'Tasks must be an array' });
    }
    db.tasks = req.body.tasks;
    await writeDB(db);
    res.json({ message: `Imported ${db.tasks.length} tasks`, tasks: db.tasks });
  } catch (err) {
    res.status(500).json({ error: 'Failed to import tasks' });
  }
});

// PUT /api/tasks/reorder — Reorder tasks list
app.put('/api/tasks/reorder/all', async (req, res) => {
  try {
    const db = await readDB();
    if (Array.isArray(req.body.tasks)) {
      db.tasks = req.body.tasks;
      await writeDB(db);
      return res.json({ message: 'Reordered successfully' });
    }
    res.status(400).json({ error: 'Invalid tasks payload' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to reorder tasks' });
  }
});

// Start Server
app.listen(PORT, () => {
  console.log(`🚀 TaskFlow Pro Express API Server listening at http://localhost:${PORT}`);
});
