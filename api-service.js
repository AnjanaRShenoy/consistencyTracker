// API Service for Habit Tracker
const API_BASE_URL = 'http://localhost:3000/api';

// Get or create user ID (stored in localStorage for session)
function getUserId() {
    let userId = localStorage.getItem('userId');
    if (!userId) {
        // Generate a unique user ID
        userId = 'user_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
        localStorage.setItem('userId', userId);
    }
    return userId;
}

// Initialize user in database
async function initUser() {
    const userId = getUserId();
    try {
        const response = await fetch(`${API_BASE_URL}/user`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ userId })
        });
        const data = await response.json();
        return userId;
    } catch (error) {
        console.error('Error initializing user:', error);
        return userId; // Return userId even if API fails
    }
}

// Save habit completion
async function saveHabitCompletion(habitName, date, completed) {
    const userId = getUserId();
    try {
        await fetch(`${API_BASE_URL}/habits/complete`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ userId, habitName, date, completed })
        });
    } catch (error) {
        console.error('Error saving habit completion:', error);
    }
}

// Load all habit completions
async function loadHabitCompletions() {
    const userId = getUserId();
    try {
        const response = await fetch(`${API_BASE_URL}/habits/${userId}`);
        const data = await response.json();
        return data.habits || [];
    } catch (error) {
        console.error('Error loading habit completions:', error);
        return [];
    }
}

// Convert database habits to app format
function convertDbHabitsToAppFormat(dbHabits) {
    const habitsMap = {};
    dbHabits.forEach(h => {
        if (!habitsMap[h.habit_name]) {
            habitsMap[h.habit_name] = { completions: {} };
        }
        if (h.completed === 1) {
            habitsMap[h.habit_name].completions[h.completion_date] = true;
        }
    });
    return habitsMap;
}

// Save custom habit
async function saveCustomHabit(habitName) {
    const userId = getUserId();
    try {
        await fetch(`${API_BASE_URL}/habits/custom`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ userId, habitName })
        });
    } catch (error) {
        console.error('Error saving custom habit:', error);
    }
}

// Delete custom habit
async function deleteCustomHabit(habitName) {
    const userId = getUserId();
    try {
        await fetch(`${API_BASE_URL}/habits/custom/${userId}/${encodeURIComponent(habitName)}`, {
            method: 'DELETE'
        });
    } catch (error) {
        console.error('Error deleting custom habit:', error);
    }
}

// Load custom habits
async function loadCustomHabits() {
    const userId = getUserId();
    try {
        const response = await fetch(`${API_BASE_URL}/habits/custom/${userId}`);
        const data = await response.json();
        return data.habits || [];
    } catch (error) {
        console.error('Error loading custom habits:', error);
        return [];
    }
}

// Save notes
async function saveNotes(notes) {
    const userId = getUserId();
    try {
        await fetch(`${API_BASE_URL}/notes`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ userId, notes })
        });
    } catch (error) {
        console.error('Error saving notes:', error);
    }
}

// Load notes
async function loadNotes() {
    const userId = getUserId();
    try {
        const response = await fetch(`${API_BASE_URL}/notes/${userId}`);
        const data = await response.json();
        return data.notes || '';
    } catch (error) {
        console.error('Error loading notes:', error);
        return '';
    }
}

// Save active days
async function saveActiveDays(activeDays) {
    const userId = getUserId();
    try {
        await fetch(`${API_BASE_URL}/active-days`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ userId, activeDays })
        });
    } catch (error) {
        console.error('Error saving active days:', error);
    }
}

// Load active days
async function loadActiveDays() {
    const userId = getUserId();
    try {
        const response = await fetch(`${API_BASE_URL}/active-days/${userId}`);
        const data = await response.json();
        return data.activeDays || [true, true, true, true, true, true, true];
    } catch (error) {
        console.error('Error loading active days:', error);
        return [true, true, true, true, true, true, true];
    }
}

// Save goals
async function saveGoals(goalType, goals) {
    const userId = getUserId();
    try {
        await fetch(`${API_BASE_URL}/goals`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ userId, goalType, goals })
        });
    } catch (error) {
        console.error('Error saving goals:', error);
    }
}

// Load goals
async function loadGoals(goalType) {
    const userId = getUserId();
    try {
        const response = await fetch(`${API_BASE_URL}/goals/${userId}/${goalType}`);
        const data = await response.json();
        return data.goals || [];
    } catch (error) {
        console.error('Error loading goals:', error);
        return [];
    }
}

// Save events
async function saveEvents(events) {
    const userId = getUserId();
    try {
        await fetch(`${API_BASE_URL}/events`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ userId, events })
        });
    } catch (error) {
        console.error('Error saving events:', error);
    }
}

// Load events
async function loadEvents() {
    const userId = getUserId();
    try {
        const response = await fetch(`${API_BASE_URL}/events/${userId}`);
        const data = await response.json();
        return data.events || [];
    } catch (error) {
        console.error('Error loading events:', error);
        return [];
    }
}

// Save bills
async function saveBills(bills) {
    const userId = getUserId();
    try {
        await fetch(`${API_BASE_URL}/bills`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ userId, bills })
        });
    } catch (error) {
        console.error('Error saving bills:', error);
    }
}

// Load bills
async function loadBills() {
    const userId = getUserId();
    try {
        const response = await fetch(`${API_BASE_URL}/bills/${userId}`);
        const data = await response.json();
        return data.bills || [];
    } catch (error) {
        console.error('Error loading bills:', error);
        return [];
    }
}

// Save tracker settings
async function saveTrackerSettings(trackerMonth, trackerYear, trackerStartDate) {
    const userId = getUserId();
    try {
        await fetch(`${API_BASE_URL}/settings`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ userId, trackerMonth, trackerYear, trackerStartDate })
        });
    } catch (error) {
        console.error('Error saving tracker settings:', error);
    }
}

// Load tracker settings
async function loadTrackerSettings() {
    const userId = getUserId();
    try {
        const response = await fetch(`${API_BASE_URL}/settings/${userId}`);
        const data = await response.json();
        return data;
    } catch (error) {
        console.error('Error loading tracker settings:', error);
        return { trackerMonth: null, trackerYear: null, trackerStartDate: null };
    }
}

// Export all data
async function exportAllData() {
    const userId = getUserId();
    try {
        const response = await fetch(`${API_BASE_URL}/export/${userId}`);
        const data = await response.json();
        return data;
    } catch (error) {
        console.error('Error exporting data:', error);
        return null;
    }
}
