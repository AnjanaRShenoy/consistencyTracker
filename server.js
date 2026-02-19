const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const cors = require('cors');
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static(__dirname));

// Initialize database
const dbPath = path.join(__dirname, 'habit_tracker.db');
const db = new sqlite3.Database(dbPath, (err) => {
    if (err) {
        console.error('Error opening database:', err);
    } else {
        console.log('Connected to SQLite database');
        initializeDatabase();
    }
});

// Initialize database tables
function initializeDatabase() {
    db.serialize(() => {
        // Users table
        db.run(`CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id TEXT UNIQUE NOT NULL,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )`);

        // Habits table
        db.run(`CREATE TABLE IF NOT EXISTS habits (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id TEXT NOT NULL,
            habit_name TEXT NOT NULL,
            completion_date TEXT NOT NULL,
            completed INTEGER DEFAULT 0,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            UNIQUE(user_id, habit_name, completion_date),
            FOREIGN KEY (user_id) REFERENCES users(user_id)
        )`);

        // Custom habits list
        db.run(`CREATE TABLE IF NOT EXISTS custom_habits (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id TEXT NOT NULL,
            habit_name TEXT NOT NULL,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            UNIQUE(user_id, habit_name),
            FOREIGN KEY (user_id) REFERENCES users(user_id)
        )`);

        // Notes
        db.run(`CREATE TABLE IF NOT EXISTS notes (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id TEXT NOT NULL,
            notes TEXT,
            updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            UNIQUE(user_id),
            FOREIGN KEY (user_id) REFERENCES users(user_id)
        )`);

        // Active days
        db.run(`CREATE TABLE IF NOT EXISTS active_days (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id TEXT NOT NULL,
            day_index INTEGER NOT NULL,
            is_active INTEGER DEFAULT 1,
            UNIQUE(user_id, day_index),
            FOREIGN KEY (user_id) REFERENCES users(user_id)
        )`);

        // Goals
        db.run(`CREATE TABLE IF NOT EXISTS goals (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id TEXT NOT NULL,
            goal_type TEXT NOT NULL,
            goal_text TEXT NOT NULL,
            is_completed INTEGER DEFAULT 0,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (user_id) REFERENCES users(user_id)
        )`);

        // Events
        db.run(`CREATE TABLE IF NOT EXISTS events (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id TEXT NOT NULL,
            event_date TEXT NOT NULL,
            event_name TEXT NOT NULL,
            is_done INTEGER DEFAULT 0,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (user_id) REFERENCES users(user_id)
        )`);

        // Bills
        db.run(`CREATE TABLE IF NOT EXISTS bills (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id TEXT NOT NULL,
            bill_name TEXT NOT NULL,
            due_date TEXT,
            amount REAL,
            is_paid INTEGER DEFAULT 0,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (user_id) REFERENCES users(user_id)
        )`);

        // Tracker settings
        db.run(`CREATE TABLE IF NOT EXISTS tracker_settings (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id TEXT NOT NULL,
            tracker_month INTEGER,
            tracker_year INTEGER,
            tracker_start_date INTEGER,
            updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            UNIQUE(user_id),
            FOREIGN KEY (user_id) REFERENCES users(user_id)
        )`);

        console.log('Database tables initialized');
    });
}

// Helper function to get or create user
function getOrCreateUser(userId, callback) {
    db.get('SELECT * FROM users WHERE user_id = ?', [userId], (err, row) => {
        if (err) {
            callback(err, null);
        } else if (row) {
            callback(null, row);
        } else {
            db.run('INSERT INTO users (user_id) VALUES (?)', [userId], function(err) {
                if (err) {
                    callback(err, null);
                } else {
                    callback(null, { id: this.lastID, user_id: userId });
                }
            });
        }
    });
}

// API Routes

// Get or create user
app.post('/api/user', (req, res) => {
    const { userId } = req.body;
    if (!userId) {
        return res.status(400).json({ error: 'User ID is required' });
    }
    
    getOrCreateUser(userId, (err, user) => {
        if (err) {
            res.status(500).json({ error: err.message });
        } else {
            res.json({ user });
        }
    });
});

// Save habit completion
app.post('/api/habits/complete', (req, res) => {
    const { userId, habitName, date, completed } = req.body;
    
    db.run(
        `INSERT OR REPLACE INTO habits (user_id, habit_name, completion_date, completed)
         VALUES (?, ?, ?, ?)`,
        [userId, habitName, date, completed ? 1 : 0],
        function(err) {
            if (err) {
                res.status(500).json({ error: err.message });
            } else {
                res.json({ success: true, id: this.lastID });
            }
        }
    );
});

// Get all habit completions
app.get('/api/habits/:userId', (req, res) => {
    const { userId } = req.params;
    
    db.all(
        'SELECT * FROM habits WHERE user_id = ?',
        [userId],
        (err, rows) => {
            if (err) {
                res.status(500).json({ error: err.message });
            } else {
                res.json({ habits: rows });
            }
        }
    );
});

// Save custom habit
app.post('/api/habits/custom', (req, res) => {
    const { userId, habitName } = req.body;
    
    db.run(
        'INSERT OR IGNORE INTO custom_habits (user_id, habit_name) VALUES (?, ?)',
        [userId, habitName],
        function(err) {
            if (err) {
                res.status(500).json({ error: err.message });
            } else {
                res.json({ success: true, id: this.lastID });
            }
        }
    );
});

// Delete custom habit
app.delete('/api/habits/custom/:userId/:habitName', (req, res) => {
    const { userId, habitName } = req.params;
    
    db.run(
        'DELETE FROM custom_habits WHERE user_id = ? AND habit_name = ?',
        [userId, habitName],
        function(err) {
            if (err) {
                res.status(500).json({ error: err.message });
            } else {
                res.json({ success: true, changes: this.changes });
            }
        }
    );
});

// Get custom habits
app.get('/api/habits/custom/:userId', (req, res) => {
    const { userId } = req.params;
    
    db.all(
        'SELECT habit_name FROM custom_habits WHERE user_id = ?',
        [userId],
        (err, rows) => {
            if (err) {
                res.status(500).json({ error: err.message });
            } else {
                res.json({ habits: rows.map(r => r.habit_name) });
            }
        }
    );
});

// Save notes
app.post('/api/notes', (req, res) => {
    const { userId, notes } = req.body;
    
    db.run(
        `INSERT OR REPLACE INTO notes (user_id, notes, updated_at)
         VALUES (?, ?, CURRENT_TIMESTAMP)`,
        [userId, notes],
        function(err) {
            if (err) {
                res.status(500).json({ error: err.message });
            } else {
                res.json({ success: true });
            }
        }
    );
});

// Get notes
app.get('/api/notes/:userId', (req, res) => {
    const { userId } = req.params;
    
    db.get(
        'SELECT notes FROM notes WHERE user_id = ?',
        [userId],
        (err, row) => {
            if (err) {
                res.status(500).json({ error: err.message });
            } else {
                res.json({ notes: row ? row.notes : '' });
            }
        }
    );
});

// Save active days
app.post('/api/active-days', (req, res) => {
    const { userId, activeDays } = req.body;
    
    db.serialize(() => {
        db.run('BEGIN TRANSACTION');
        
        activeDays.forEach((isActive, index) => {
            db.run(
                `INSERT OR REPLACE INTO active_days (user_id, day_index, is_active)
                 VALUES (?, ?, ?)`,
                [userId, index, isActive ? 1 : 0]
            );
        });
        
        db.run('COMMIT', (err) => {
            if (err) {
                res.status(500).json({ error: err.message });
            } else {
                res.json({ success: true });
            }
        });
    });
});

// Get active days
app.get('/api/active-days/:userId', (req, res) => {
    const { userId } = req.params;
    
    db.all(
        'SELECT day_index, is_active FROM active_days WHERE user_id = ? ORDER BY day_index',
        [userId],
        (err, rows) => {
            if (err) {
                res.status(500).json({ error: err.message });
            } else {
                const activeDays = new Array(7).fill(true);
                rows.forEach(row => {
                    activeDays[row.day_index] = row.is_active === 1;
                });
                res.json({ activeDays });
            }
        }
    );
});

// Save goals
app.post('/api/goals', (req, res) => {
    const { userId, goalType, goals } = req.body;
    
    db.serialize(() => {
        db.run('BEGIN TRANSACTION');
        
        // Delete existing goals of this type
        db.run('DELETE FROM goals WHERE user_id = ? AND goal_type = ?', [userId, goalType]);
        
        // Insert new goals
        goals.forEach(goal => {
            db.run(
                'INSERT INTO goals (user_id, goal_type, goal_text, is_completed) VALUES (?, ?, ?, ?)',
                [userId, goalType, goal.text || goal, goal.checked ? 1 : 0]
            );
        });
        
        db.run('COMMIT', (err) => {
            if (err) {
                res.status(500).json({ error: err.message });
            } else {
                res.json({ success: true });
            }
        });
    });
});

// Get goals
app.get('/api/goals/:userId/:goalType', (req, res) => {
    const { userId, goalType } = req.params;
    
    db.all(
        'SELECT goal_text, is_completed FROM goals WHERE user_id = ? AND goal_type = ?',
        [userId, goalType],
        (err, rows) => {
            if (err) {
                res.status(500).json({ error: err.message });
            } else {
                const goals = rows.map(row => ({
                    text: row.goal_text,
                    checked: row.is_completed === 1
                }));
                res.json({ goals });
            }
        }
    );
});

// Save events
app.post('/api/events', (req, res) => {
    const { userId, events } = req.body;
    
    db.serialize(() => {
        db.run('BEGIN TRANSACTION');
        
        // Delete existing events
        db.run('DELETE FROM events WHERE user_id = ?', [userId]);
        
        // Insert new events
        events.forEach(event => {
            if (event.date && event.name) {
                db.run(
                    'INSERT INTO events (user_id, event_date, event_name, is_done) VALUES (?, ?, ?, ?)',
                    [userId, event.date, event.name, event.done ? 1 : 0]
                );
            }
        });
        
        db.run('COMMIT', (err) => {
            if (err) {
                res.status(500).json({ error: err.message });
            } else {
                res.json({ success: true });
            }
        });
    });
});

// Get events
app.get('/api/events/:userId', (req, res) => {
    const { userId } = req.params;
    
    db.all(
        'SELECT event_date, event_name, is_done FROM events WHERE user_id = ?',
        [userId],
        (err, rows) => {
            if (err) {
                res.status(500).json({ error: err.message });
            } else {
                const events = rows.map(row => ({
                    date: row.event_date,
                    name: row.event_name,
                    done: row.is_done === 1
                }));
                res.json({ events });
            }
        }
    );
});

// Save bills
app.post('/api/bills', (req, res) => {
    const { userId, bills } = req.body;
    
    db.serialize(() => {
        db.run('BEGIN TRANSACTION');
        
        // Delete existing bills
        db.run('DELETE FROM bills WHERE user_id = ?', [userId]);
        
        // Insert new bills
        bills.forEach(bill => {
            if (bill.name) {
                db.run(
                    'INSERT INTO bills (user_id, bill_name, due_date, amount, is_paid) VALUES (?, ?, ?, ?, ?)',
                    [userId, bill.name, bill.date || '', bill.amount || 0, bill.paid ? 1 : 0]
                );
            }
        });
        
        db.run('COMMIT', (err) => {
            if (err) {
                res.status(500).json({ error: err.message });
            } else {
                res.json({ success: true });
            }
        });
    });
});

// Get bills
app.get('/api/bills/:userId', (req, res) => {
    const { userId } = req.params;
    
    db.all(
        'SELECT bill_name, due_date, amount, is_paid FROM bills WHERE user_id = ?',
        [userId],
        (err, rows) => {
            if (err) {
                res.status(500).json({ error: err.message });
            } else {
                const bills = rows.map(row => ({
                    name: row.bill_name,
                    date: row.due_date,
                    amount: row.amount,
                    paid: row.is_paid === 1
                }));
                res.json({ bills });
            }
        }
    );
});

// Save tracker settings
app.post('/api/settings', (req, res) => {
    const { userId, trackerMonth, trackerYear, trackerStartDate } = req.body;
    
    db.run(
        `INSERT OR REPLACE INTO tracker_settings 
         (user_id, tracker_month, tracker_year, tracker_start_date, updated_at)
         VALUES (?, ?, ?, ?, CURRENT_TIMESTAMP)`,
        [userId, trackerMonth, trackerYear, trackerStartDate],
        function(err) {
            if (err) {
                res.status(500).json({ error: err.message });
            } else {
                res.json({ success: true });
            }
        }
    );
});

// Get tracker settings
app.get('/api/settings/:userId', (req, res) => {
    const { userId } = req.params;
    
    db.get(
        'SELECT tracker_month, tracker_year, tracker_start_date FROM tracker_settings WHERE user_id = ?',
        [userId],
        (err, row) => {
            if (err) {
                res.status(500).json({ error: err.message });
            } else {
                res.json({
                    trackerMonth: row ? row.tracker_month : null,
                    trackerYear: row ? row.tracker_year : null,
                    trackerStartDate: row ? row.tracker_start_date : null
                });
            }
        }
    );
});

// Get all user data (for export)
app.get('/api/export/:userId', async (req, res) => {
    const { userId } = req.params;
    
    try {
        const [habits, customHabits, notes, activeDays, monthlyGoals, weeklyGoals, dailyGoals, events, bills, settings] = await Promise.all([
            getHabits(userId),
            getCustomHabits(userId),
            getNotes(userId),
            getActiveDays(userId),
            getGoals(userId, 'monthly'),
            getGoals(userId, 'weekly'),
            getGoals(userId, 'daily'),
            getEvents(userId),
            getBills(userId),
            getSettings(userId)
        ]);
        
        res.json({
            habits,
            customHabits,
            notes,
            activeDays,
            monthlyGoals,
            weeklyGoals,
            dailyGoals,
            events,
            bills,
            settings,
            exportDate: new Date().toISOString()
        });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Helper functions for export
function getHabits(userId) {
    return new Promise((resolve, reject) => {
        db.all('SELECT * FROM habits WHERE user_id = ?', [userId], (err, rows) => {
            if (err) reject(err);
            else resolve(rows);
        });
    });
}

function getCustomHabits(userId) {
    return new Promise((resolve, reject) => {
        db.all('SELECT habit_name FROM custom_habits WHERE user_id = ?', [userId], (err, rows) => {
            if (err) reject(err);
            else resolve(rows.map(r => r.habit_name));
        });
    });
}

function getNotes(userId) {
    return new Promise((resolve, reject) => {
        db.get('SELECT notes FROM notes WHERE user_id = ?', [userId], (err, row) => {
            if (err) reject(err);
            else resolve(row ? row.notes : '');
        });
    });
}

function getActiveDays(userId) {
    return new Promise((resolve, reject) => {
        db.all('SELECT day_index, is_active FROM active_days WHERE user_id = ? ORDER BY day_index', [userId], (err, rows) => {
            if (err) reject(err);
            else {
                const activeDays = new Array(7).fill(true);
                rows.forEach(row => {
                    activeDays[row.day_index] = row.is_active === 1;
                });
                resolve(activeDays);
            }
        });
    });
}

function getGoals(userId, type) {
    return new Promise((resolve, reject) => {
        db.all('SELECT goal_text, is_completed FROM goals WHERE user_id = ? AND goal_type = ?', [userId, type], (err, rows) => {
            if (err) reject(err);
            else resolve(rows.map(r => ({ text: r.goal_text, checked: r.is_completed === 1 })));
        });
    });
}

function getEvents(userId) {
    return new Promise((resolve, reject) => {
        db.all('SELECT event_date, event_name, is_done FROM events WHERE user_id = ?', [userId], (err, rows) => {
            if (err) reject(err);
            else resolve(rows.map(r => ({ date: r.event_date, name: r.event_name, done: r.is_done === 1 })));
        });
    });
}

function getBills(userId) {
    return new Promise((resolve, reject) => {
        db.all('SELECT bill_name, due_date, amount, is_paid FROM bills WHERE user_id = ?', [userId], (err, rows) => {
            if (err) reject(err);
            else resolve(rows.map(r => ({ name: r.bill_name, date: r.due_date, amount: r.amount, paid: r.is_paid === 1 })));
        });
    });
}

function getSettings(userId) {
    return new Promise((resolve, reject) => {
        db.get('SELECT tracker_month, tracker_year, tracker_start_date FROM tracker_settings WHERE user_id = ?', [userId], (err, row) => {
            if (err) reject(err);
            else resolve(row ? { trackerMonth: row.tracker_month, trackerYear: row.tracker_year, trackerStartDate: row.tracker_start_date } : null);
        });
    });
}

// Start server
app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
    console.log(`Open http://localhost:${PORT}/habit-tracker.html in your browser`);
});
