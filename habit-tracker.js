// Default habits list
const defaultHabits = [
    'Workout',
    'Read book',
    'Drink water',
    'Meditate',
    'Wake up early',
    'No social media',
    'Learn new skill',
    'Budget',
    'Clean house',
    'Cook at home',
    'Journal',
    'Call family/friends',
    'Go to bed early',
    'Plan next day',
    'Practice gratitude'
];

// Default goals
const defaultMonthlyGoals = [
    'Read 1 book',
    'Meditate 10 days',
    'Workout 15 days',
    'Finish 1 project'
];

const defaultWeeklyGoals = [
    'Do back Monday at the gym',
    'Do chest Tuesday at the gym'
];

const defaultDailyGoals = [
    'Do first Monday at the gym',
    'Do 40 min of cardio'
];

// Initialize the tracker - fully dynamic
let habits = [];
let currentDate = new Date();
let currentYear = currentDate.getFullYear();
let currentMonth = currentDate.getMonth(); // Current month (0-indexed)
let today = currentDate.getDate(); // Today's date

// Initialize start day - will be updated from database in loadData()
let startDay = today;

let daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();

// Load data from database
async function loadData() {
    try {
        // Initialize user
        await initUser();
        
        // Load tracker settings
        const settings = await loadTrackerSettings();
        if (settings.trackerMonth !== null && settings.trackerYear !== null) {
            const savedMonth = parseInt(settings.trackerMonth);
            const savedYear = parseInt(settings.trackerYear);
            
            if (savedMonth == currentMonth && savedYear == currentYear) {
                // Same month - use saved start date
                startDay = parseInt(settings.trackerStartDate) || today;
            } else {
                // New month - start from day 1
                startDay = 1;
                await saveTrackerSettings(currentMonth, currentYear, 1);
            }
        } else {
            // First time - start from today
            startDay = today;
            await saveTrackerSettings(currentMonth, currentYear, today);
        }
        
        daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
        
        // Load habit completions from database
        const dbHabits = await loadHabitCompletions();
        const habitsMap = convertDbHabitsToAppFormat(dbHabits);
        
        // Load custom habits
        const customHabits = await loadCustomHabits();
        
        // Combine default and custom habits
        const allHabitNames = [...defaultHabits, ...customHabits];
        habits = allHabitNames.map(name => ({
            name: name,
            completions: habitsMap[name] ? habitsMap[name].completions : {}
        }));
        
        // Load notes
        const savedNotes = await loadNotes();
        if (savedNotes) {
            document.getElementById('general-notes').value = savedNotes;
        }
        
        // Load active days
        const activeDays = await loadActiveDays();
        document.querySelectorAll('.active-day').forEach((checkbox, index) => {
            checkbox.checked = activeDays[index] !== false;
        });
        
        // Load events
        await loadEventsFromDB();
        
        // Load bills
        await loadBillsFromDB();
        
    } catch (error) {
        console.error('Error loading data:', error);
        // Fallback to default habits if API fails
        habits = defaultHabits.map(name => ({
            name: name,
            completions: {}
        }));
        daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
    }
}

// Load events from database
async function loadEventsFromDB() {
    try {
        const savedEvents = await loadEvents();
        const tbody = document.getElementById('events-body');
        tbody.innerHTML = ''; // Clear default row
        
        if (savedEvents.length > 0) {
            savedEvents.forEach(event => {
                const row = document.createElement('tr');
                row.innerHTML = `
                    <td><input type="date" class="event-date" value="${event.date || ''}"></td>
                    <td><input type="text" class="event-name" placeholder="Event name" value="${event.name || ''}"></td>
                    <td><input type="checkbox" class="event-done" ${event.done ? 'checked' : ''}></td>
                `;
                // Add change listeners
                row.querySelector('.event-date').addEventListener('change', saveData);
                row.querySelector('.event-name').addEventListener('input', saveData);
                row.querySelector('.event-done').addEventListener('change', saveData);
                tbody.appendChild(row);
            });
        } else {
            // Add default row if no events
            const row = document.createElement('tr');
            row.innerHTML = `
                <td><input type="date" class="event-date"></td>
                <td><input type="text" class="event-name" placeholder="Event name"></td>
                <td><input type="checkbox" class="event-done"></td>
            `;
            row.querySelector('.event-date').addEventListener('change', saveData);
            row.querySelector('.event-name').addEventListener('input', saveData);
            row.querySelector('.event-done').addEventListener('change', saveData);
            tbody.appendChild(row);
        }
    } catch (error) {
        console.error('Error loading events:', error);
    }
}

// Load bills from database
async function loadBillsFromDB() {
    try {
        const savedBills = await loadBills();
        const tbody = document.getElementById('bills-body');
        tbody.innerHTML = ''; // Clear default row
        
        if (savedBills.length > 0) {
            savedBills.forEach(bill => {
                const row = document.createElement('tr');
                row.innerHTML = `
                    <td><input type="text" class="bill-name" placeholder="Bill name" value="${bill.name || ''}"></td>
                    <td><input type="date" class="bill-date" value="${bill.date || ''}"></td>
                    <td><input type="number" class="bill-amount" placeholder="0.00" value="${bill.amount || ''}"></td>
                    <td><input type="checkbox" class="bill-paid" ${bill.paid ? 'checked' : ''}></td>
                `;
                // Add change listeners
                row.querySelector('.bill-name').addEventListener('input', saveData);
                row.querySelector('.bill-date').addEventListener('change', saveData);
                row.querySelector('.bill-amount').addEventListener('input', saveData);
                row.querySelector('.bill-paid').addEventListener('change', saveData);
                tbody.appendChild(row);
            });
        } else {
            // Add default row if no bills
            const row = document.createElement('tr');
            row.innerHTML = `
                <td><input type="text" class="bill-name" placeholder="Bill name"></td>
                <td><input type="date" class="bill-date"></td>
                <td><input type="number" class="bill-amount" placeholder="0.00"></td>
                <td><input type="checkbox" class="bill-paid"></td>
            `;
            row.querySelector('.bill-name').addEventListener('input', saveData);
            row.querySelector('.bill-date').addEventListener('change', saveData);
            row.querySelector('.bill-amount').addEventListener('input', saveData);
            row.querySelector('.bill-paid').addEventListener('change', saveData);
            tbody.appendChild(row);
        }
    } catch (error) {
        console.error('Error loading bills:', error);
    }
}

// Save data to database
async function saveData() {
    try {
        const notes = document.getElementById('general-notes').value;
        await saveNotes(notes);
        
        const activeDays = Array.from(document.querySelectorAll('.active-day')).map(cb => cb.checked);
        await saveActiveDays(activeDays);
        
        // Save tracker settings
        await saveTrackerSettings(currentMonth, currentYear, startDay);
        
        // Save events
        await saveEventsToDB();
        
        // Save bills
        await saveBillsToDB();
        
        // Show save indicator
        showSaveIndicator();
    } catch (e) {
        console.error('Error saving data:', e);
        showSaveIndicator('⚠ Error saving - check server connection');
    }
}

// Save events to database
async function saveEventsToDB() {
    const events = [];
    document.querySelectorAll('#events-body tr').forEach(row => {
        const dateInput = row.querySelector('.event-date');
        const nameInput = row.querySelector('.event-name');
        const doneCheckbox = row.querySelector('.event-done');
        
        if (dateInput && nameInput && (dateInput.value || nameInput.value)) {
            events.push({
                date: dateInput.value,
                name: nameInput.value,
                done: doneCheckbox ? doneCheckbox.checked : false
            });
        }
    });
    await saveEvents(events);
}

// Save bills to database
async function saveBillsToDB() {
    const bills = [];
    document.querySelectorAll('#bills-body tr').forEach(row => {
        const nameInput = row.querySelector('.bill-name');
        const dateInput = row.querySelector('.bill-date');
        const amountInput = row.querySelector('.bill-amount');
        const paidCheckbox = row.querySelector('.bill-paid');
        
        if (nameInput && nameInput.value) {
            bills.push({
                name: nameInput.value,
                date: dateInput ? dateInput.value : '',
                amount: amountInput ? amountInput.value : '',
                paid: paidCheckbox ? paidCheckbox.checked : false
            });
        }
    });
    await saveBills(bills);
}


// Initialize the dashboard
async function initDashboard() {
    await loadData();
    updateMonthDisplay();
    renderHabits();
    await renderGoals();
    updateProgress();
    renderCharts();
    
    // Add event listeners
    document.getElementById('general-notes').addEventListener('input', saveData);
    document.querySelectorAll('.active-day').forEach(cb => {
        cb.addEventListener('change', () => {
            saveData();
            updateProgress();
        });
    });
    
    // Allow Enter key to add habit
    const habitInput = document.getElementById('new-habit-input');
    if (habitInput) {
        habitInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                addHabit();
            }
        });
    }
}

// Update month display
function updateMonthDisplay() {
    const monthNames = ['January', 'February', 'March', 'April', 'May', 'June',
        'July', 'August', 'September', 'October', 'November', 'December'];
    document.getElementById('current-month').textContent = `${monthNames[currentMonth]} ${currentYear}`;
    daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
    
    // Update startDay for the selected month
    let savedMonth = parseInt(localStorage.getItem('trackerMonth'));
    let savedYear = parseInt(localStorage.getItem('trackerYear'));
    
    if (savedMonth == currentMonth && savedYear == currentYear) {
        // Use saved start day for this month
        let savedStartDate = localStorage.getItem('trackerStartDate');
        if (savedStartDate) {
            startDay = parseInt(savedStartDate);
        } else {
            startDay = 1;
        }
    } else {
        // New month - start from day 1
        startDay = 1;
    }
    
    // Update CSS grid to match number of days (starting from startDay)
    const totalDays = daysInMonth - startDay + 1;
    document.documentElement.style.setProperty('--total-days', totalDays);
}

// Change month (navigate to previous or next month)
function changeMonth(direction) {
    currentMonth += direction;
    
    // Handle year rollover
    if (currentMonth < 0) {
        currentMonth = 11;
        currentYear--;
    } else if (currentMonth > 11) {
        currentMonth = 0;
        currentYear++;
    }
    
    // Update startDay for the new month
    let savedMonth = parseInt(localStorage.getItem('trackerMonth'));
    let savedYear = parseInt(localStorage.getItem('trackerYear'));
    
    if (savedMonth == currentMonth && savedYear == currentYear) {
        let savedStartDate = localStorage.getItem('trackerStartDate');
        if (savedStartDate) {
            startDay = parseInt(savedStartDate);
        } else {
            startDay = 1;
        }
    } else {
        startDay = 1;
    }
    
    daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
    
    // Re-render everything
    updateMonthDisplay();
    renderHabits();
    updateProgress();
    renderCharts();
}

// Go to today's month
function goToToday() {
    let today = new Date();
    currentYear = today.getFullYear();
    currentMonth = today.getMonth();
    
    // Check if we have a saved start date for current month
    let savedMonth = parseInt(localStorage.getItem('trackerMonth'));
    let savedYear = parseInt(localStorage.getItem('trackerYear'));
    
    if (savedMonth == currentMonth && savedYear == currentYear) {
        let savedStartDate = localStorage.getItem('trackerStartDate');
        if (savedStartDate) {
            startDay = parseInt(savedStartDate);
        } else {
            startDay = today.getDate();
        }
    } else {
        // First time this month - start from today
        startDay = today.getDate();
        localStorage.setItem('trackerStartDate', startDay.toString());
        localStorage.setItem('trackerMonth', currentMonth.toString());
        localStorage.setItem('trackerYear', currentYear.toString());
    }
    
    daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
    
    // Re-render everything
    updateMonthDisplay();
    renderHabits();
    updateProgress();
    renderCharts();
}

// Render habits grid
function renderHabits() {
    const habitsList = document.getElementById('habits-list');
    const daysHeader = document.getElementById('days-header');
    const dailyPercentages = document.getElementById('daily-percentages');
    const habitsGrid = document.getElementById('habits-grid');
    
    // Clear existing content
    habitsList.innerHTML = '';
    daysHeader.innerHTML = '';
    dailyPercentages.innerHTML = '';
    habitsGrid.innerHTML = '';
    
    // Render days header (starting from startDay)
    for (let day = startDay; day <= daysInMonth; day++) {
        const dayHeader = document.createElement('div');
        dayHeader.className = 'day-header';
        dayHeader.textContent = day;
        daysHeader.appendChild(dayHeader);
    }
    
    // Render daily percentages placeholder
    for (let day = startDay; day <= daysInMonth; day++) {
        const percentage = document.createElement('div');
        percentage.className = 'daily-percentage';
        percentage.id = `daily-perc-${day}`;
        percentage.textContent = '0%';
        dailyPercentages.appendChild(percentage);
    }
    
    // Render habits list and grid
    habits.forEach((habit, habitIndex) => {
        // Habit name and total
        const habitItem = document.createElement('div');
        habitItem.className = 'habit-item';
        
        const habitName = document.createElement('span');
        habitName.className = 'habit-name';
        habitName.textContent = habit.name;
        
        const habitTotal = document.createElement('span');
        habitTotal.className = 'habit-total';
        habitTotal.id = `habit-total-${habitIndex}`;
        habitTotal.textContent = '0';
        
        const removeButton = document.createElement('button');
        removeButton.textContent = '×';
        removeButton.className = 'remove-habit-btn';
        removeButton.style.cssText = 'background: #f44336; padding: 2px 8px; font-size: 16px; margin-left: 5px;';
        removeButton.onclick = async () => {
            if (confirm(`Remove habit "${habit.name}"?`)) {
                habits.splice(habitIndex, 1);
                // Delete from database if it's a custom habit
                if (!defaultHabits.includes(habit.name)) {
                    await deleteCustomHabit(habit.name);
                }
                saveData();
                renderHabits();
                renderCharts();
            }
        };
        
        habitItem.appendChild(habitName);
        habitItem.appendChild(habitTotal);
        habitItem.appendChild(removeButton);
        habitsList.appendChild(habitItem);
        
        // Habit row in grid (starting from startDay)
        const habitRow = document.createElement('div');
        habitRow.className = 'habit-row';
        habitRow.dataset.habitName = habit.name; // Store habit name for mobile display
        
        // Add habit name label for mobile (hidden on desktop)
        const habitNameLabel = document.createElement('span');
        habitNameLabel.className = 'habit-name-mobile';
        habitNameLabel.textContent = habit.name;
        habitRow.appendChild(habitNameLabel);
        
        for (let day = startDay; day <= daysInMonth; day++) {
            const checkbox = document.createElement('input');
            checkbox.type = 'checkbox';
            checkbox.className = 'habit-checkbox';
            checkbox.dataset.habitIndex = habitIndex;
            checkbox.dataset.day = day;
            
            const dateKey = `${currentYear}-${String(currentMonth + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
            checkbox.checked = habit.completions[dateKey] === true;
            
            checkbox.addEventListener('change', async () => {
                habit.completions[dateKey] = checkbox.checked;
                // Save to database immediately
                await saveHabitCompletion(habit.name, dateKey, checkbox.checked);
                saveData(); // Save other settings
                updateProgress();
                renderCharts();
            });
            
            habitRow.appendChild(checkbox);
        }
        
        habitsGrid.appendChild(habitRow);
    });
    
    updateProgress();
}

// Update progress calculations
function updateProgress() {
    // Update habit totals (starting from startDay)
    habits.forEach((habit, habitIndex) => {
        let total = 0;
        for (let day = startDay; day <= daysInMonth; day++) {
            const dateKey = `${currentYear}-${String(currentMonth + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
            if (habit.completions[dateKey]) {
                total++;
            }
        }
        document.getElementById(`habit-total-${habitIndex}`).textContent = total;
    });
    
    // Update daily percentages (starting from startDay)
    for (let day = startDay; day <= daysInMonth; day++) {
        const dateKey = `${currentYear}-${String(currentMonth + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
        const date = new Date(currentYear, currentMonth, day);
        const dayOfWeek = date.getDay();
        
        // Check if this day is active
        const activeDayCheckbox = document.querySelector(`.active-day[value="${dayOfWeek}"]`);
        if (activeDayCheckbox && !activeDayCheckbox.checked) {
            document.getElementById(`daily-perc-${day}`).textContent = 'N/A';
            continue;
        }
        
        let completed = 0;
        let total = habits.length;
        
        habits.forEach(habit => {
            if (habit.completions[dateKey]) {
                completed++;
            }
        });
        
        const percentage = total > 0 ? Math.round((completed / total) * 100) : 0;
        document.getElementById(`daily-perc-${day}`).textContent = `${percentage}%`;
    }
    
    // Update overall progress (starting from startDay)
    let totalCompletions = 0;
    let totalPossible = 0;
    
    for (let day = startDay; day <= daysInMonth; day++) {
        const dateKey = `${currentYear}-${String(currentMonth + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
        const date = new Date(currentYear, currentMonth, day);
        const dayOfWeek = date.getDay();
        
        const activeDayCheckbox = document.querySelector(`.active-day[value="${dayOfWeek}"]`);
        if (activeDayCheckbox && !activeDayCheckbox.checked) {
            continue;
        }
        
        totalPossible += habits.length;
        habits.forEach(habit => {
            if (habit.completions[dateKey]) {
                totalCompletions++;
            }
        });
    }
    
    const overallPercentage = totalPossible > 0 ? ((totalCompletions / totalPossible) * 100).toFixed(1) : 0;
    const progressFill = document.getElementById('overall-progress');
    progressFill.textContent = `${overallPercentage}%`;
    progressFill.style.width = `${overallPercentage}%`;
}

// Render progress charts
function renderCharts() {
    renderWeeklyCharts();
    renderMonthChart();
}

// Render weekly donut charts
function renderWeeklyCharts() {
    const weeklyCharts = document.getElementById('weekly-charts');
    weeklyCharts.innerHTML = '';
    
    const weeks = getWeeksInMonth();
    
    weeks.forEach((week, weekIndex) => {
        let completed = 0;
        let total = 0;
        
        week.forEach(day => {
            if (day > daysInMonth) return;
            
            const dateKey = `${currentYear}-${String(currentMonth + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
            const date = new Date(currentYear, currentMonth, day);
            const dayOfWeek = date.getDay();
            
            const activeDayCheckbox = document.querySelector(`.active-day[value="${dayOfWeek}"]`);
            if (activeDayCheckbox && !activeDayCheckbox.checked) {
                return;
            }
            
            total += habits.length;
            habits.forEach(habit => {
                if (habit.completions[dateKey]) {
                    completed++;
                }
            });
        });
        
        const percentage = total > 0 ? Math.round((completed / total) * 100) : 0;
        const colors = ['#2196F3', '#9C27B0', '#E91E63', '#FF9800', '#4CAF50'];
        
        const chartContainer = document.createElement('div');
        chartContainer.className = 'donut-chart';
        
        const canvas = document.createElement('canvas');
        canvas.width = 100;
        canvas.height = 100;
        
        const ctx = canvas.getContext('2d');
        const centerX = 50;
        const centerY = 50;
        const radius = 40;
        
        // Draw donut chart
        ctx.beginPath();
        ctx.arc(centerX, centerY, radius, 0, 2 * Math.PI);
        ctx.strokeStyle = '#e0e0e0';
        ctx.lineWidth = 15;
        ctx.stroke();
        
        if (percentage > 0) {
            ctx.beginPath();
            ctx.arc(centerX, centerY, radius, -Math.PI / 2, (-Math.PI / 2) + (2 * Math.PI * percentage / 100));
            ctx.strokeStyle = colors[weekIndex % colors.length];
            ctx.lineWidth = 15;
            ctx.stroke();
        }
        
        const label = document.createElement('div');
        label.className = 'donut-label';
        label.textContent = `${percentage}%`;
        
        chartContainer.appendChild(canvas);
        chartContainer.appendChild(label);
        weeklyCharts.appendChild(chartContainer);
    });
}

// Render month summary line chart
function renderMonthChart() {
    const canvas = document.getElementById('month-chart');
    const ctx = canvas.getContext('2d');
    
    canvas.width = canvas.offsetWidth;
    canvas.height = canvas.offsetHeight;
    
    const width = canvas.width;
    const height = canvas.height;
    const padding = 40;
    const chartWidth = width - 2 * padding;
    const chartHeight = height - 2 * padding;
    
    // Clear canvas
    ctx.clearRect(0, 0, width, height);
    
    // Draw axes
    ctx.strokeStyle = '#ddd';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(padding, padding);
    ctx.lineTo(padding, height - padding);
    ctx.lineTo(width - padding, height - padding);
    ctx.stroke();
    
    // Draw grid lines and labels
    ctx.font = '12px Arial';
    ctx.fillStyle = '#666';
    
    // Y-axis labels (0-120%)
    for (let i = 0; i <= 6; i++) {
        const value = i * 20;
        const y = height - padding - (chartHeight * value / 120);
        ctx.fillText(`${value}%`, 5, y + 5);
        
        if (i > 0 && i < 6) {
            ctx.strokeStyle = '#eee';
            ctx.beginPath();
            ctx.moveTo(padding, y);
            ctx.lineTo(width - padding, y);
            ctx.stroke();
        }
    }
    
    // X-axis labels (days) - starting from startDay
    const totalDays = daysInMonth - startDay + 1;
    const dayStep = Math.max(1, Math.floor(totalDays / 10));
    for (let day = startDay; day <= daysInMonth; day += dayStep) {
        const x = padding + (chartWidth * (day - startDay) / Math.max(1, totalDays - 1));
        ctx.fillText(day.toString(), x - 5, height - padding + 20);
    }
    
    // Calculate daily percentages (starting from startDay)
    const dailyData = [];
    for (let day = startDay; day <= daysInMonth; day++) {
        const dateKey = `${currentYear}-${String(currentMonth + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
        const date = new Date(currentYear, currentMonth, day);
        const dayOfWeek = date.getDay();
        
        const activeDayCheckbox = document.querySelector(`.active-day[value="${dayOfWeek}"]`);
        if (activeDayCheckbox && !activeDayCheckbox.checked) {
            dailyData.push(null);
            continue;
        }
        
        let completed = 0;
        habits.forEach(habit => {
            if (habit.completions[dateKey]) {
                completed++;
            }
        });
        
        const percentage = habits.length > 0 ? (completed / habits.length) * 100 : 0;
        dailyData.push(percentage);
    }
    
    // Draw line chart
    ctx.strokeStyle = '#2d8659';
    ctx.lineWidth = 2;
    ctx.beginPath();
    
    let firstPoint = true;
    dailyData.forEach((percentage, index) => {
        if (percentage === null) return;
        
        const day = startDay + index;
        const x = padding + (chartWidth * (day - startDay) / Math.max(1, totalDays - 1));
        const y = height - padding - (chartHeight * percentage / 120);
        
        if (firstPoint) {
            ctx.moveTo(x, y);
            firstPoint = false;
        } else {
            ctx.lineTo(x, y);
        }
    });
    
    ctx.stroke();
    
    // Draw points
    ctx.fillStyle = '#2d8659';
    dailyData.forEach((percentage, index) => {
        if (percentage === null) return;
        
        const day = startDay + index;
        const x = padding + (chartWidth * (day - startDay) / Math.max(1, totalDays - 1));
        const y = height - padding - (chartHeight * percentage / 120);
        
        ctx.beginPath();
        ctx.arc(x, y, 3, 0, 2 * Math.PI);
        ctx.fill();
    });
}

// Get weeks in month (starting from startDay)
function getWeeksInMonth() {
    const startDate = new Date(currentYear, currentMonth, startDay);
    const firstDay = startDate.getDay();
    const weeks = [];
    let currentWeek = [];
    
    // Add empty days for first week
    for (let i = 0; i < firstDay; i++) {
        currentWeek.push(0);
    }
    
    // Add all days from startDay
    for (let day = startDay; day <= daysInMonth; day++) {
        currentWeek.push(day);
        if (currentWeek.length === 7) {
            weeks.push(currentWeek);
            currentWeek = [];
        }
    }
    
    // Add remaining days
    if (currentWeek.length > 0) {
        while (currentWeek.length < 7) {
            currentWeek.push(0);
        }
        weeks.push(currentWeek);
    }
    
    return weeks.map(week => week.filter(day => day > 0 && day >= startDay));
}

// Render goals
async function renderGoals() {
    await renderGoalList('monthly-goals-list', defaultMonthlyGoals, 'monthly');
    await renderGoalList('weekly-goals-list', defaultWeeklyGoals, 'weekly');
    await renderGoalList('daily-goals-list', defaultDailyGoals, 'daily');
}

async function renderGoalList(containerId, defaultGoals, type) {
    const container = document.getElementById(containerId);
    container.innerHTML = '';
    
    // Load goals from database
    const savedGoals = await loadGoals(type);
    const goals = savedGoals.length > 0 ? savedGoals : defaultGoals.map(g => typeof g === 'string' ? { text: g, checked: false } : g);
    
    goals.forEach((goal, index) => {
        const goalItem = document.createElement('div');
        goalItem.className = 'goal-item';
        
        const checkbox = document.createElement('input');
        checkbox.type = 'checkbox';
        checkbox.checked = goal.checked || false;
        checkbox.addEventListener('change', async () => {
            goals[index].checked = checkbox.checked;
            await saveGoals(type, goals);
        });
        
        const input = document.createElement('input');
        input.type = 'text';
        input.value = typeof goal === 'string' ? goal : goal.text;
        input.addEventListener('input', async () => {
            goals[index] = { text: input.value, checked: checkbox.checked };
            await saveGoals(type, goals);
        });
        
        goalItem.appendChild(checkbox);
        goalItem.appendChild(input);
        container.appendChild(goalItem);
    });
    
    // Add button to add new goal
    const addButton = document.createElement('button');
    addButton.textContent = '+ Add Goal';
    addButton.onclick = async () => {
        goals.push({ text: '', checked: false });
        await saveGoals(type, goals);
        renderGoalList(containerId, goals, type);
    };
    container.appendChild(addButton);
}

// Add event row
async function addEventRow() {
    const tbody = document.getElementById('events-body');
    const row = document.createElement('tr');
    row.innerHTML = `
        <td><input type="date" class="event-date"></td>
        <td><input type="text" class="event-name" placeholder="Event name"></td>
        <td><input type="checkbox" class="event-done"></td>
    `;
    // Add change listeners
    row.querySelector('.event-date').addEventListener('change', saveData);
    row.querySelector('.event-name').addEventListener('input', saveData);
    row.querySelector('.event-done').addEventListener('change', saveData);
    tbody.appendChild(row);
    await saveData();
}

// Add bill row
async function addBillRow() {
    const tbody = document.getElementById('bills-body');
    const row = document.createElement('tr');
    row.innerHTML = `
        <td><input type="text" class="bill-name" placeholder="Bill name"></td>
        <td><input type="date" class="bill-date"></td>
        <td><input type="number" class="bill-amount" placeholder="0.00"></td>
        <td><input type="checkbox" class="bill-paid"></td>
    `;
    // Add change listeners
    row.querySelector('.bill-name').addEventListener('input', saveData);
    row.querySelector('.bill-date').addEventListener('change', saveData);
    row.querySelector('.bill-amount').addEventListener('input', saveData);
    row.querySelector('.bill-paid').addEventListener('change', saveData);
    tbody.appendChild(row);
    await saveData();
}

// Add new habit
async function addHabit() {
    const input = document.getElementById('new-habit-input');
    const habitName = input.value.trim();
    
    if (habitName === '') {
        alert('Please enter a habit name');
        return;
    }
    
    // Check if habit already exists
    if (habits.some(h => h.name.toLowerCase() === habitName.toLowerCase())) {
        alert('This habit already exists');
        return;
    }
    
    habits.push({
        name: habitName,
        completions: {}
    });
    
    // Save to database
    await saveCustomHabit(habitName);
    
    input.value = '';
    saveData();
    renderHabits();
    renderCharts();
}

// Export data to JSON file
async function exportData() {
    try {
        const allData = await exportAllData();
        
        if (!allData) {
            alert('Error exporting data. Please check server connection.');
            return;
        }
        
        const dataStr = JSON.stringify(allData, null, 2);
        const dataBlob = new Blob([dataStr], { type: 'application/json' });
        const url = URL.createObjectURL(dataBlob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `habit-tracker-backup-${new Date().toISOString().split('T')[0]}.json`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
        
        showSaveIndicator('✓ Data exported successfully!');
    } catch (e) {
        console.error('Error exporting data:', e);
        alert('Error exporting data. Please try again.');
    }
}

// Import data from JSON file
function importData(event) {
    const file = event.target.files[0];
    if (!file) return;
    
    if (!confirm('Importing data will replace all current data. Are you sure you want to continue?')) {
        event.target.value = ''; // Reset file input
        return;
    }
    
    const reader = new FileReader();
    reader.onload = function(e) {
        try {
            const importedData = JSON.parse(e.target.result);
            
            // Import all data
            if (importedData.habits) {
                habits = importedData.habits;
                localStorage.setItem('habits', JSON.stringify(habits));
            }
            
            if (importedData.generalNotes !== undefined) {
                localStorage.setItem('generalNotes', importedData.generalNotes);
            }
            
            if (importedData.activeDays) {
                localStorage.setItem('activeDays', JSON.stringify(importedData.activeDays));
            }
            
            if (importedData.events) {
                localStorage.setItem('events', JSON.stringify(importedData.events));
            }
            
            if (importedData.bills) {
                localStorage.setItem('bills', JSON.stringify(importedData.bills));
            }
            
            if (importedData.monthlyGoals) {
                localStorage.setItem('monthlyGoals', JSON.stringify(importedData.monthlyGoals));
            }
            
            if (importedData.weeklyGoals) {
                localStorage.setItem('weeklyGoals', JSON.stringify(importedData.weeklyGoals));
            }
            
            if (importedData.dailyGoals) {
                localStorage.setItem('dailyGoals', JSON.stringify(importedData.dailyGoals));
            }
            
            if (importedData.trackerMonth) {
                localStorage.setItem('trackerMonth', importedData.trackerMonth);
            }
            
            if (importedData.trackerYear) {
                localStorage.setItem('trackerYear', importedData.trackerYear);
            }
            
            if (importedData.trackerStartDate) {
                localStorage.setItem('trackerStartDate', importedData.trackerStartDate);
            }
            
            // Reload the dashboard
            location.reload();
            
        } catch (e) {
            console.error('Error importing data:', e);
            alert('Error importing data. Please make sure the file is a valid JSON backup file.');
        }
    };
    
    reader.readAsText(file);
    event.target.value = ''; // Reset file input
}

// Enhanced save indicator with custom message
function showSaveIndicator(message) {
    // Remove existing indicator if any
    const existing = document.getElementById('save-indicator');
    if (existing) {
        existing.remove();
    }
    
    // Create save indicator
    const indicator = document.createElement('div');
    indicator.id = 'save-indicator';
    indicator.textContent = message || '✓ Saved';
    indicator.style.cssText = 'position: fixed; bottom: 20px; right: 20px; background: #2d8659; color: white; padding: 10px 15px; border-radius: 5px; z-index: 1000; font-size: 14px; box-shadow: 0 2px 10px rgba(0,0,0,0.2); transition: opacity 0.3s; font-weight: bold;';
    document.body.appendChild(indicator);
    
    // Fade out after 3 seconds (longer for export message)
    setTimeout(() => {
        indicator.style.opacity = '0';
        setTimeout(() => indicator.remove(), 300);
    }, message ? 3000 : 2000);
}

// Initialize on page load
document.addEventListener('DOMContentLoaded', initDashboard);