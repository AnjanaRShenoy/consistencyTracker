# Habit Tracker with Database

A habit tracking application with SQLite database backend. **Your data is now stored in a database, so it persists even if you clear browser cookies!**

## 🚀 Quick Start

1. **Install Node.js** (if not already installed)
   - Download from https://nodejs.org/
   - Install the LTS version

2. **Install Dependencies**
   ```bash
   npm install
   ```

3. **Start the Server**
   ```bash
   npm start
   ```
   You should see: `Server running on http://localhost:3000`

4. **Open the Application**
   - Open your browser and go to: `http://localhost:3000/habit-tracker.html`
   - The database will be created automatically on first run

## 💾 Database

- **Database file**: `habit_tracker.db` (created automatically in project directory)
- **All data is stored in SQLite database** - no more localStorage!
- **Data persists** even if you:
  - Clear browser cookies/cache
  - Close the browser
  - Restart your computer
  - Clear browser data manually

## ✨ Features

- ✅ Habit tracking with database storage
- ✅ Custom habits
- ✅ Goals (Monthly, Weekly, Daily)
- ✅ Events and Bills tracking
- ✅ Notes
- ✅ Export/Import functionality
- ✅ User-based data isolation
- ✅ Mobile responsive
- ✅ Automatic data saving

## 🔧 For Developers

### API Endpoints

All endpoints are prefixed with `/api/`

- `POST /api/user` - Create or get user
- `POST /api/habits/complete` - Save habit completion
- `GET /api/habits/:userId` - Get all habit completions
- `POST /api/habits/custom` - Add custom habit
- `DELETE /api/habits/custom/:userId/:habitName` - Delete custom habit
- `POST /api/notes` - Save notes
- `GET /api/notes/:userId` - Get notes
- `POST /api/active-days` - Save active days
- `GET /api/active-days/:userId` - Get active days
- `POST /api/goals` - Save goals
- `GET /api/goals/:userId/:goalType` - Get goals
- `POST /api/events` - Save events
- `GET /api/events/:userId` - Get events
- `POST /api/bills` - Save bills
- `GET /api/bills/:userId` - Get bills
- `POST /api/settings` - Save tracker settings
- `GET /api/settings/:userId` - Get tracker settings
- `GET /api/export/:userId` - Export all user data

### Database Schema

The database includes tables for:
- `users` - User accounts
- `habits` - Habit completions
- `custom_habits` - User-created habits
- `notes` - General notes
- `active_days` - Active days configuration
- `goals` - Goals (monthly/weekly/daily)
- `events` - Important events
- `bills` - Monthly bills
- `tracker_settings` - Tracker configuration

## 📝 Important Notes

- The database file (`habit_tracker.db`) will be created in the project directory
- **Data persists across browser sessions and computer restarts**
- Each user gets a unique `user_id` (stored in browser localStorage for session management)
- **You can clear browser cookies without losing data** - it's all in the database!
- The server must be running for the app to work
- Default port: `3000` (change in `server.js` if needed)

## 🛠️ Troubleshooting

- **Can't connect to server**: Make sure `npm start` is running
- **Database errors**: Delete `habit_tracker.db` and restart server (will recreate)
- **Port already in use**: Change PORT in `server.js` or kill the process using port 3000
