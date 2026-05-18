// Categories Configuration
const categories = {
  food: { label: 'Food', color: '#f59e0b', bg: '#fef3c7', icon: '🍔' },
  travel: { label: 'Travel', color: '#3b82f6', bg: '#dbeafe', icon: '✈️' },
  bills: { label: 'Bills', color: '#ef4444', bg: '#fee2e2', icon: '📄' },
  shopping: { label: 'Shopping', color: '#10b981', bg: '#d1fae5', icon: '🛒' },
  sports: { label: 'Sports', color: '#7c3aed', bg: '#ede9fe', icon: '⚽' }
};

let pieChart, barChart;
let currentTab = 'login';

// ==================== BUDGET FUNCTIONS ====================

function getBudget() {
  const user = JSON.parse(localStorage.getItem('currentUser'));
  if (!user) return { monthly: 0, categories: {} };
  return JSON.parse(localStorage.getItem('budget_' + user.email) || '{"monthly":0,"categories":{}}');
}

function saveBudget(budget) {
  const user = JSON.parse(localStorage.getItem('currentUser'));
  if (user) {
    localStorage.setItem('budget_' + user.email, JSON.stringify(budget));
  }
}

function openBudgetModal() {
  const budget = getBudget();
  document.getElementById('budgetMonthly').value = budget.monthly || '';
  document.getElementById('budgetFood').value = budget.categories.food || '';
  document.getElementById('budgetTravel').value = budget.categories.travel || '';
  document.getElementById('budgetBills').value = budget.categories.bills || '';
  document.getElementById('budgetShopping').value = budget.categories.shopping || '';
  document.getElementById('budgetSports').value = budget.categories.sports || '';
  document.getElementById('budgetModal').classList.add('active');
}

function closeBudgetModal() {
  document.getElementById('budgetModal').classList.remove('active');
}

function handleBudgetSubmit(e) {
  e.preventDefault();
  const budget = {
    monthly: parseFloat(document.getElementById('budgetMonthly').value) || 0,
    categories: {
      food: parseFloat(document.getElementById('budgetFood').value) || 0,
      travel: parseFloat(document.getElementById('budgetTravel').value) || 0,
      bills: parseFloat(document.getElementById('budgetBills').value) || 0,
      shopping: parseFloat(document.getElementById('budgetShopping').value) || 0,
      sports: parseFloat(document.getElementById('budgetSports').value) || 0
    }
  };
  saveBudget(budget);
  closeBudgetModal();
  renderBudget();
}

function renderBudget() {
  const budget = getBudget();
  const expenses = getExpenses();
  
  // Check if budget elements exist
  const monthlyBudgetDisplay = document.getElementById('monthlyBudgetDisplay');
  const monthlySpentDisplay = document.getElementById('monthlySpentDisplay');
  const monthlyRemainingDisplay = document.getElementById('monthlyRemainingDisplay');
  const progressBar = document.getElementById('monthlyProgressBar');
  const categoryBudgetsEl = document.getElementById('categoryBudgets');
  
  if (!monthlyBudgetDisplay || !progressBar || !categoryBudgetsEl) return;
  
  // Calculate monthly spending
  const now = new Date();
  const monthly = expenses.filter(e => {
    const d = new Date(e.date);
    return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
  });
  
  const totalSpent = monthly.reduce((sum, e) => sum + e.amt, 0);
  const monthlyBudget = budget.monthly || 0;
  const monthlyRemaining = monthlyBudget - totalSpent;
  const monthlyPercent = monthlyBudget > 0 ? Math.min((totalSpent / monthlyBudget) * 100, 100) : 0;
  
  // Update monthly budget display
  monthlyBudgetDisplay.textContent = '₹' + monthlyBudget.toLocaleString('en-IN');
  monthlySpentDisplay.textContent = 'Spent: ₹' + totalSpent.toLocaleString('en-IN');
  monthlyRemainingDisplay.textContent = 'Remaining: ₹' + Math.max(monthlyRemaining, 0).toLocaleString('en-IN');
  
  // Update progress bar
  progressBar.style.width = monthlyPercent + '%';
  
  // Color based on percentage
  if (monthlyPercent >= 100) {
    progressBar.className = 'h-full rounded-full bg-red-500 transition-all duration-500';
  } else if (monthlyPercent >= 80) {
    progressBar.className = 'h-full rounded-full bg-orange-500 transition-all duration-500';
  } else {
    progressBar.className = 'h-full rounded-full bg-purple-500 transition-all duration-500';
  }
  
  // Show warning if near or over budget
  const warningEl = document.getElementById('monthlyWarning');
  const warningText = document.getElementById('monthlyWarningText');
  
  if (monthlyBudget > 0 && monthlyPercent >= 80) {
    warningEl.classList.remove('hidden');
    if (monthlyPercent >= 100) {
      warningText.textContent = 'Budget exceeded by ₹' + Math.abs(monthlyRemaining).toLocaleString('en-IN') + '!';
    } else {
      warningText.textContent = 'Warning: ' + monthlyPercent.toFixed(0) + '% of budget used. Only ₹' + monthlyRemaining.toLocaleString('en-IN') + ' remaining!';
    }
  } else {
    warningEl.classList.add('hidden');
  }
  
  // Render category budgets
  const categoryTotals = { food: 0, travel: 0, bills: 0, shopping: 0, sports: 0 };
  monthly.forEach(e => {
    if (categoryTotals[e.cat] !== undefined) categoryTotals[e.cat] += e.amt;
  });
  
  categoryBudgetsEl.innerHTML = Object.keys(categories).map(cat => {
    const catBudget = budget.categories[cat] || 0;
    const catSpent = categoryTotals[cat];
    const catRemaining = catBudget - catSpent;
    const catPercent = catBudget > 0 ? Math.min((catSpent / catBudget) * 100, 100) : 0;
    const catInfo = categories[cat];
    
    let statusClass = 'bg-purple-500';
    let warningHtml = '';
    
    if (catBudget > 0) {
      if (catPercent >= 100) {
        statusClass = 'bg-red-500';
        warningHtml = `<span class="text-xs text-red-500 font-medium">Over by ₹${Math.abs(catRemaining).toLocaleString('en-IN')}</span>`;
      } else if (catPercent >= 80) {
        statusClass = 'bg-orange-500';
        warningHtml = `<span class="text-xs text-orange-500 font-medium">Near limit!</span>`;
      }
    }
    
    return `
      <div class="p-4 rounded-xl border border-gray-100 dark:border-gray-700 hover:shadow-md transition-all">
        <div class="flex items-center gap-3 mb-3">
          <div class="w-10 h-10 rounded-xl flex items-center justify-center" style="background:${catInfo.bg}">
            <span style="color:${catInfo.color};font-size:18px">${catInfo.icon}</span>
          </div>
          <div class="flex-1">
            <p class="font-medium text-gray-800">${catInfo.label}</p>
            <p class="text-xs text-gray-500">Budget: ₹${catBudget.toLocaleString('en-IN')}</p>
          </div>
        </div>
        <div class="w-full h-2 rounded-full bg-gray-200 dark:bg-gray-700 overflow-hidden mb-2">
          <div class="h-full rounded-full ${statusClass} transition-all duration-500" style="width: ${catPercent}%"></div>
        </div>
        <div class="flex items-center justify-between">
          <span class="text-xs text-gray-500">₹${catSpent.toLocaleString('en-IN')} / ₹${catBudget.toLocaleString('en-IN')}</span>
          <span class="text-xs text-gray-600 font-medium">${catPercent.toFixed(0)}%</span>
        </div>
        ${warningHtml ? `<div class="mt-2">${warningHtml}</div>` : ''}
      </div>
    `;
  }).join('');
}

// ==================== AUTH FUNCTIONS ====================

function showTab(tab) {
  currentTab = tab;
  const loginTab = document.getElementById('loginTab');
  const signupTab = document.getElementById('signupTab');
  const nameField = document.getElementById('nameField');
  const authSubmit = document.getElementById('authSubmit');

  loginTab.className = tab === 'login' 
    ? 'flex-1 py-2 rounded-lg font-medium text-purple-600 bg-white shadow-sm' 
    : 'flex-1 py-2 rounded-lg font-medium text-gray-500';
  signupTab.className = tab === 'signup' 
    ? 'flex-1 py-2 rounded-lg font-medium text-purple-600 bg-white shadow-sm' 
    : 'flex-1 py-2 rounded-lg font-medium text-gray-500';
  nameField.className = tab === 'signup' ? '' : 'hidden';
  authSubmit.textContent = tab === 'login' ? 'Login' : 'Sign Up';
}

function handleAuth(e) {
  e.preventDefault();
  const email = document.getElementById('authEmail').value;
  const password = document.getElementById('authPassword').value;
  const name = document.getElementById('authName').value;
  const users = JSON.parse(localStorage.getItem('users') || '{}');

  if (currentTab === 'signup') {
    if (users[email]) {
      alert('Email already exists!');
      return;
    }
    users[email] = { name: name || email.split('@')[0], password };
    localStorage.setItem('users', JSON.stringify(users));
    alert('Account created! Please login.');
    showTab('login');
  } else {
    if (!users[email] || users[email].password !== password) {
      alert('Invalid credentials!');
      return;
    }
    localStorage.setItem('currentUser', JSON.stringify({ email, name: users[email].name }));
    startApp();
  }
}

function googleSignIn() {
  const email = prompt('Enter your Gmail address:');
  if (!email || !email.includes('@')) {
    alert('Please enter a valid email');
    return;
  }
  const name = email.split('@')[0];
  const users = JSON.parse(localStorage.getItem('users') || '{}');
  if (!users[email]) {
    users[email] = { name, password: 'google-auth' };
  }
  localStorage.setItem('users', JSON.stringify(users));
  localStorage.setItem('currentUser', JSON.stringify({ email, name }));
  startApp();
}

function logout() {
  localStorage.removeItem('currentUser');
  document.getElementById('authScreen').classList.remove('hidden');
  document.getElementById('mainApp').classList.add('hidden');
}

function startApp() {
  const user = JSON.parse(localStorage.getItem('currentUser'));
  if (!user) return;
  
  document.getElementById('userDisplay').textContent = user.name;
  document.getElementById('authScreen').classList.add('hidden');
  document.getElementById('mainApp').classList.remove('hidden');
  initCharts();
  render();
  renderBudget();
}

// ==================== THEME ====================

function toggleTheme() {
  const isDark = document.documentElement.classList.toggle('dark');
  localStorage.setItem('theme', isDark ? 'dark' : 'light');
  document.getElementById('sunIcon').classList.toggle('hidden');
  document.getElementById('moonIcon').classList.toggle('hidden');
  updateCharts();
}

// ==================== EXPENSES CRUD ====================

function getExpenses() {
  const user = JSON.parse(localStorage.getItem('currentUser'));
  if (!user) return [];
  return JSON.parse(localStorage.getItem('expenses_' + user.email) || '[]');
}

function saveExpenses(expenses) {
  const user = JSON.parse(localStorage.getItem('currentUser'));
  if (user) {
    localStorage.setItem('expenses_' + user.email, JSON.stringify(expenses));
  }
}

function openModal(id = null) {
  document.getElementById('modalTitle').textContent = id ? 'Edit Expense' : 'Add Expense';
  document.getElementById('expForm').reset();
  document.getElementById('expDate').value = new Date().toISOString().split('T')[0];
  document.getElementById('expId').value = id || '';

  if (id) {
    const expense = getExpenses().find(e => e.id === id);
    if (expense) {
      document.getElementById('expDesc').value = expense.desc;
      document.getElementById('expAmt').value = expense.amt;
      document.getElementById('expCat').value = expense.cat;
      document.getElementById('expDate').value = expense.date;
    }
  }
  document.getElementById('expenseModal').classList.add('active');
}

function closeModal() {
  document.getElementById('expenseModal').classList.remove('active');
}

function handleExpenseSubmit(e) {
  e.preventDefault();
  const id = document.getElementById('expId').value;
  const expense = {
    id: id || Date.now().toString(),
    desc: document.getElementById('expDesc').value,
    amt: parseFloat(document.getElementById('expAmt').value),
    cat: document.getElementById('expCat').value,
    date: document.getElementById('expDate').value
  };

  let expenses = getExpenses();
  if (id) {
    const index = expenses.findIndex(e => e.id === id);
    if (index >= 0) expenses[index] = expense;
  } else {
    expenses.unshift(expense);
  }
  
  saveExpenses(expenses);
  closeModal();
  render();
  updateCharts();
  renderBudget();
}

function deleteExpense(id) {
  if (!confirm('Delete this expense?')) return;
  saveExpenses(getExpenses().filter(e => e.id !== id));
  render();
  updateCharts();
  renderBudget();
}

// ==================== RENDER ====================

function render() {
  const expenses = getExpenses();
  const search = document.getElementById('searchInput').value.toLowerCase();
  const filterCat = document.getElementById('filterCat').value;
  
  const filtered = expenses.filter(e => 
    e.desc.toLowerCase().includes(search) && (!filterCat || e.cat === filterCat)
  );

  // Calculate monthly stats
  const now = new Date();
  const monthly = expenses.filter(e => {
    const d = new Date(e.date);
    return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
  });
  
  const total = monthly.reduce((sum, e) => sum + e.amt, 0);
  const avg = monthly.length ? total / monthly.length : 0;

  document.getElementById('totalAmount').textContent = '₹' + total.toFixed(2);
  document.getElementById('totalCount').textContent = expenses.length;
  document.getElementById('avgAmount').textContent = '₹' + avg.toFixed(2);

  // Render list
  document.getElementById('empty').style.display = filtered.length ? 'none' : 'block';
  document.getElementById('list').innerHTML = filtered.map(e => {
    const cat = categories[e.cat];
    const dateStr = new Date(e.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
    return `
      <div class="flex items-center justify-between p-4 rounded-xl hover:bg-purple-50 group">
        <div class="flex items-center gap-4">
          <div class="w-10 h-10 rounded-xl flex items-center justify-center" style="background:${cat.bg}">
            <span style="color:${cat.color};font-size:18px">${cat.icon}</span>
          </div>
          <div>
            <p class="font-medium text-gray-800">${e.desc}</p>
            <p class="text-sm text-gray-400">${dateStr}</p>
          </div>
        </div>
        <div class="flex items-center gap-3">
          <span class="px-3 py-1 rounded-full text-xs font-medium category-${e.cat}">${cat.label}</span>
          <span class="font-semibold text-gray-800">₹${e.amt.toFixed(2)}</span>
          <button onclick="openModal('${e.id}')" class="p-2 rounded-lg hover:bg-purple-100 opacity-0 group-hover:opacity-100">✏️</button>
          <button onclick="deleteExpense('${e.id}')" class="p-2 rounded-lg hover:bg-red-100 opacity-0 group-hover:opacity-100">🗑️</button>
        </div>
      </div>
    `;
  }).join('');
}

// ==================== CHARTS ====================

function initCharts() {
  // Wait for Chart.js to be available
  if (typeof Chart === 'undefined') {
    waitForChart(initCharts);
    return;
  }
  
  const isDark = document.documentElement.classList.contains('dark');
  const textColor = isDark ? '#d8b4fe' : '#6b7280';

  // Pie Chart
  pieChart = new Chart(document.getElementById('pieChart'), {
    type: 'doughnut',
    data: {
      labels: Object.values(categories).map(c => c.label),
      datasets: [{
        data: [0, 0, 0, 0, 0],
        backgroundColor: Object.values(categories).map(c => c.color),
        borderWidth: 0
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      cutout: '65%',
      plugins: {
        legend: { 
          position: 'right', 
          labels: { color: textColor, padding: 15, usePointStyle: true } 
        },
        tooltip: {
          callbacks: {
            label: function(ctx) {
              const total = ctx.dataset.data.reduce((a, b) => a + b, 0);
              const value = ctx.raw;
              const percentage = total > 0 ? ((value / total) * 100).toFixed(1) : 0;
              return `${ctx.label}: ₹${value.toFixed(2)} (${percentage}%)`;
            }
          }
        }
      }
    }
  });

  // Bar Chart
  barChart = new Chart(document.getElementById('barChart'), {
    type: 'bar',
    data: {
      labels: getLast7Days(),
      datasets: [{
        data: [0, 0, 0, 0, 0, 0, 0],
        backgroundColor: 'rgba(168, 85, 247, 0.6)',
        borderRadius: 8,
        barThickness: 16
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { display: false } },
      scales: {
        x: { grid: { display: false }, ticks: { color: textColor } },
        y: { 
          grid: { color: isDark ? 'rgba(168,85,247,0.1)' : 'rgba(0,0,0,0.05)' }, 
          ticks: { color: textColor, callback: v => '₹' + v } 
        }
      }
    }
  });

  updateCharts();
}

function updateCharts() {
  const expenses = getExpenses();
  const isDark = document.documentElement.classList.contains('dark');
  const textColor = isDark ? '#d8b4fe' : '#6b7280';

  // Update pie chart
  const totals = { food: 0, travel: 0, bills: 0, shopping: 0, sports: 0 };
  expenses.forEach(e => {
    if (totals[e.cat] !== undefined) totals[e.cat] += e.amt;
  });
  pieChart.data.datasets[0].data = Object.values(totals);
  pieChart.options.plugins.legend.labels.color = textColor;
  pieChart.update();

  // Update bar chart
  const dates = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    dates.push(d.toISOString().split('T')[0]);
  }
  barChart.data.datasets[0].data = dates.map(dt => 
    expenses.filter(e => e.date === dt).reduce((sum, e) => sum + e.amt, 0)
  );
  barChart.options.scales.x.ticks.color = textColor;
  barChart.options.scales.y.ticks.color = textColor;
  barChart.options.scales.y.grid.color = isDark ? 'rgba(168,85,247,0.1)' : 'rgba(0,0,0,0.05)';
  barChart.update();
}

function getLast7Days() {
  const days = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    days.push(d.toLocaleDateString('en-US', { weekday: 'short' }));
  }
  return days;
}

// ==================== INIT ====================

function waitForChart(callback, maxAttempts = 50) {
  let attempts = 0;
  const check = () => {
    attempts++;
    if (typeof Chart !== 'undefined') {
      callback();
    } else if (attempts < maxAttempts) {
      setTimeout(check, 100);
    } else {
      console.error('Chart.js failed to load');
    }
  };
  check();
}

document.addEventListener('DOMContentLoaded', () => {
  // Apply saved theme
  if (localStorage.getItem('theme') === 'dark') {
    document.documentElement.classList.add('dark');
    const sunIcon = document.getElementById('sunIcon');
    const moonIcon = document.getElementById('moonIcon');
    if (sunIcon) sunIcon.classList.add('hidden');
    if (moonIcon) moonIcon.classList.remove('hidden');
  }

  // Check if user logged in
  if (localStorage.getItem('currentUser')) {
    startApp();
  }

  // Event listeners
  const authForm = document.getElementById('authForm');
  const expForm = document.getElementById('expForm');
  const expenseModal = document.getElementById('expenseModal');
  const budgetForm = document.getElementById('budgetForm');
  const budgetModal = document.getElementById('budgetModal');
  
  if (authForm) authForm.onsubmit = handleAuth;
  if (expForm) expForm.onsubmit = handleExpenseSubmit;
  if (budgetForm) budgetForm.onsubmit = handleBudgetSubmit;
  if (expenseModal) {
    expenseModal.onclick = (e) => {
      if (e.target.id === 'expenseModal') closeModal();
    };
  }
  if (budgetModal) {
    budgetModal.onclick = (e) => {
      if (e.target.id === 'budgetModal') closeBudgetModal();
    };
  }
});
