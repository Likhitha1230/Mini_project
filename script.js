// Chart instances
let lineChart = null;
let barChart = null;
let pieChart = null;
let histogramChart = null;

// DOM Elements
const loginPanel = document.getElementById('loginPanel');
const dashboard = document.getElementById('dashboard');
const loginBtn = document.getElementById('loginBtn');
const logoutBtn = document.getElementById('logoutBtn');
const loginMessage = document.getElementById('loginMessage');
const statsGrid = document.getElementById('statsGrid');
const resultList = document.getElementById('resultList');
const dataForm = document.getElementById('dataForm');
const formMessage = document.getElementById('formMessage');
const tableBody = document.getElementById('tableBody');
const loadSampleBtn = document.getElementById('loadSampleBtn');
const btnExport = document.getElementById('btnExport');
const btnClear = document.getElementById('btnClear');

// Chart colors
const chartColors = {
  primary: '#38bdf8',
  success: '#22c55e',
  warning: '#f59e0b',
  danger: '#f97316',
  purple: '#a78bfa',
};

// Helper function to show messages
function showMessage(element, message, type = 'success') {
  element.textContent = message;
  element.className = `message ${type}`;
}

// Render stats cards
function renderStats(analytics) {
  const cards = [
    ['Total Records', analytics.total_records || 0],
    ['Total Vehicles', analytics.total_vehicles || 0],
    ['Average Flow', analytics.average_flow || 0],
    ['Peak Hour', `${analytics.peak_hour || 'N/A'}`],
    ['Average Density', `${analytics.average_density || 0}%`],
    ['Busiest Location', analytics.busiest_location || 'N/A'],
  ];

  statsGrid.innerHTML = cards.map(([label, value]) => `
    <article class="stat-card">
      <span>${label}</span>
      <strong>${value}</strong>
    </article>
  `).join('');
}

// Render analysis summary
function renderAnalyticsSummary(analytics) {
  const summaryItems = [
    `Peak traffic occurs at <strong>${analytics.peak_hour}</strong> with <strong>${analytics.peak_hour_value}</strong> vehicles.`,
    `Low traffic occurs at <strong>${analytics.low_hour}</strong> with <strong>${analytics.low_hour_value}</strong> vehicles.`,
    `The busiest day is <strong>${analytics.busiest_day}</strong> with <strong>${analytics.busiest_day_value}</strong> vehicles.`,
    `The most congested location is <strong>${analytics.busiest_location}</strong> with <strong>${analytics.busiest_location_value}</strong> vehicles.`,
    `Average traffic density is <strong>${analytics.average_density}%</strong>.`,
  ];

  resultList.innerHTML = summaryItems.map(item => `<li>${item}</li>`).join('');
}

// Render data table
function renderDataTable(records) {
  if (records.length === 0) {
    tableBody.innerHTML = '<tr><td colspan="11" style="text-align: center; padding: 20px;">No traffic records found. Add data to get started.</td></tr>';
    return;
  }

  tableBody.innerHTML = records.map(record => `
    <tr>
      <td>${record.id}</td>
      <td>${record.location}</td>
      <td>${record.date}</td>
      <td>${record.time}</td>
      <td>${record.cars}</td>
      <td>${record.bikes}</td>
      <td>${record.buses}</td>
      <td>${record.trucks}</td>
      <td>${record.total_vehicles}</td>
      <td>${record.density.toFixed(1)}%</td>
      <td>
        <button class="btn-delete" onclick="deleteRecord(${record.id})">Delete</button>
      </td>
    </tr>
  `).join('');
}

// Delete record
async function deleteRecord(recordId) {
  if (!confirm('Are you sure you want to delete this record?')) return;

  try {
    const response = await fetch(`/api/traffic-records/${recordId}`, {
      method: 'DELETE',
    });

    if (!response.ok) {
      alert('Failed to delete record');
      return;
    }

    loadDashboardData();
  } catch (error) {
    console.error('Error deleting record:', error);
    alert('Error deleting record');
  }
}

// Render Line Chart (Hourly Traffic)
function renderLineChart(analytics) {
  const ctx = document.getElementById('lineChart');

  if (lineChart) {
    lineChart.destroy();
  }

  lineChart = new Chart(ctx, {
    type: 'line',
    data: {
      labels: analytics.hourly_labels || [],
      datasets: [{
        label: 'Vehicles per Hour',
        data: analytics.hourly_values || [],
        borderColor: chartColors.primary,
        backgroundColor: 'rgba(56, 189, 248, 0.18)',
        tension: 0.4,
        fill: true,
        borderWidth: 2,
        pointRadius: 5,
        pointBackgroundColor: chartColors.primary,
        pointBorderColor: '#0f172a',
        pointBorderWidth: 2,
      }],
    },
    options: {
      responsive: true,
      maintainAspectRatio: true,
      plugins: {
        legend: { labels: { color: '#e2e8f0', font: { size: 12 } } },
      },
      scales: {
        x: { ticks: { color: '#94a3b8' }, grid: { color: 'rgba(148, 163, 184, 0.12)' } },
        y: { ticks: { color: '#94a3b8' }, grid: { color: 'rgba(148, 163, 184, 0.12)' } },
      },
    },
  });
}

// Render Bar Chart (Daily Traffic)
function renderBarChart(analytics) {
  const ctx = document.getElementById('barChart');

  if (barChart) {
    barChart.destroy();
  }

  barChart = new Chart(ctx, {
    type: 'bar',
    data: {
      labels: analytics.daily_labels || [],
      datasets: [{
        label: 'Daily Vehicles',
        data: analytics.daily_values || [],
        backgroundColor: chartColors.success,
        borderColor: chartColors.success,
        borderWidth: 1,
      }],
    },
    options: {
      responsive: true,
      maintainAspectRatio: true,
      plugins: {
        legend: { labels: { color: '#e2e8f0', font: { size: 12 } } },
      },
      scales: {
        x: { ticks: { color: '#94a3b8' }, grid: { color: 'rgba(148, 163, 184, 0.12)' } },
        y: { ticks: { color: '#94a3b8' }, grid: { color: 'rgba(148, 163, 184, 0.12)' } },
      },
    },
  });
}

// Render Pie Chart (Vehicle Distribution)
function renderPieChart(analytics) {
  const ctx = document.getElementById('pieChart');

  if (pieChart) {
    pieChart.destroy();
  }

  pieChart = new Chart(ctx, {
    type: 'pie',
    data: {
      labels: analytics.vehicle_types || [],
      datasets: [{
        label: 'Vehicle Count',
        data: analytics.vehicle_values || [],
        backgroundColor: [chartColors.primary, chartColors.success, chartColors.warning, chartColors.danger],
        borderColor: '#0f172a',
        borderWidth: 2,
      }],
    },
    options: {
      responsive: true,
      maintainAspectRatio: true,
      plugins: {
        legend: { labels: { color: '#e2e8f0', font: { size: 12 } } },
      },
    },
  });
}

// Render Histogram (Density Distribution by Location)
function renderHistogramChart(analytics) {
  const ctx = document.getElementById('histogramChart');

  if (histogramChart) {
    histogramChart.destroy();
  }

  histogramChart = new Chart(ctx, {
    type: 'bar',
    data: {
      labels: (analytics.location_labels || []).slice(0, 10),
      datasets: [{
        label: 'Avg Density %',
        data: analytics.location_values || [],
        backgroundColor: chartColors.purple,
        borderColor: chartColors.purple,
        borderWidth: 1,
      }],
    },
    options: {
      responsive: true,
      maintainAspectRatio: true,
      plugins: {
        legend: { labels: { color: '#e2e8f0', font: { size: 12 } } },
      },
      scales: {
        x: { ticks: { color: '#94a3b8' }, grid: { color: 'rgba(148, 163, 184, 0.12)' } },
        y: { ticks: { color: '#94a3b8' }, grid: { color: 'rgba(148, 163, 184, 0.12)' } },
      },
    },
  });
}

function recordsToCsv(records) {
  const header = ['id', 'location', 'date', 'time', 'cars', 'bikes', 'buses', 'trucks', 'density', 'total_vehicles'];
  const rows = records.map(record => header.map(key => `"${String(record[key] ?? '')}"`).join(','));
  return [header.join(','), ...rows].join('\n');
}

async function loadSampleData() {
  const sampleRecords = [
    { location: 'Downtown Main St', date: '2026-05-19', time: '06:00', cars: 35, bikes: 18, buses: 5, trucks: 3, density: 45.2 },
    { location: 'Downtown Main St', date: '2026-05-19', time: '09:00', cars: 78, bikes: 42, buses: 12, trucks: 8, density: 82.5 },
    { location: 'Downtown Main St', date: '2026-05-19', time: '14:00', cars: 65, bikes: 35, buses: 8, trucks: 6, density: 68.3 },
    { location: 'Highway Route 5', date: '2026-05-19', time: '09:30', cars: 120, bikes: 28, buses: 8, trucks: 15, density: 85.0 },
    { location: 'Highway Route 5', date: '2026-05-19', time: '17:30', cars: 135, bikes: 32, buses: 10, trucks: 18, density: 92.1 },
    { location: 'Airport Road', date: '2026-05-19', time: '12:00', cars: 90, bikes: 25, buses: 6, trucks: 10, density: 71.5 },
  ];

  loadSampleBtn.disabled = true;
  showMessage(formMessage, 'Loading sample records...', 'info');

  try {
    for (const record of sampleRecords) {
      const response = await fetch('/api/traffic-records', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(record),
      });

      if (!response.ok) {
        throw new Error('Failed to load sample records');
      }
    }

    showMessage(formMessage, 'Sample records loaded successfully!', 'success');
    await loadDashboardData();
  } catch (error) {
    console.error('Error loading sample data:', error);
    showMessage(formMessage, 'Error loading sample data', 'error');
  } finally {
    loadSampleBtn.disabled = false;
  }
}

async function exportCsv() {
  try {
    const response = await fetch('/api/traffic-records');
    const records = await response.json();

    if (!Array.isArray(records) || records.length === 0) {
      alert('No records available to export');
      return;
    }

    const csv = recordsToCsv(records);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'traffic_records.csv';
    link.click();
    URL.revokeObjectURL(url);
  } catch (error) {
    console.error('Error exporting CSV:', error);
    alert('Error exporting CSV');
  }
}

async function clearAllRecords() {
  if (!confirm('Clear all traffic records?')) return;

  try {
    const response = await fetch('/api/traffic-records');
    const records = await response.json();

    for (const record of records) {
      await fetch(`/api/traffic-records/${record.id}`, { method: 'DELETE' });
    }

    await loadDashboardData();
  } catch (error) {
    console.error('Error clearing records:', error);
    alert('Error clearing records');
  }
}

// Load all dashboard data
async function loadDashboardData() {
  try {
    const [recordsResponse, analyticsResponse] = await Promise.all([
      fetch('/api/traffic-records'),
      fetch('/api/analytics'),
    ]);

    const records = await recordsResponse.json();
    const analytics = await analyticsResponse.json();

    renderDataTable(records);
    renderStats(analytics);
    renderAnalyticsSummary(analytics);
    renderLineChart(analytics);
    renderBarChart(analytics);
    renderPieChart(analytics);
    renderHistogramChart(analytics);
  } catch (error) {
    console.error('Error loading dashboard data:', error);
    alert('Error loading dashboard data');
  }
}

// Login
loginBtn.addEventListener('click', async () => {
  const username = document.getElementById('username').value.trim();
  const password = document.getElementById('password').value.trim();

  showMessage(loginMessage, 'Checking login details...', 'info');

  try {
    const response = await fetch('/api/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password }),
    });

    const result = await response.json();

    if (!response.ok) {
      showMessage(loginMessage, result.message, 'error');
      return;
    }

    showMessage(loginMessage, result.message, 'success');
    loginPanel.classList.add('hidden');
    dashboard.classList.remove('hidden');
    await loadDashboardData();
  } catch (error) {
    showMessage(loginMessage, 'Unable to connect to the server', 'error');
  }
});

loadSampleBtn.addEventListener('click', loadSampleData);
btnExport.addEventListener('click', exportCsv);
btnClear.addEventListener('click', clearAllRecords);

// Logout
logoutBtn.addEventListener('click', () => {
  dashboard.classList.add('hidden');
  loginPanel.classList.remove('hidden');
  document.getElementById('username').value = '';
  document.getElementById('password').value = '';
  loginMessage.textContent = '';
});

// Form submission
dataForm.addEventListener('submit', async (e) => {
  e.preventDefault();

  const formData = new FormData(dataForm);
  const data = {
    location: formData.get('location'),
    date: formData.get('date'),
    time: formData.get('time'),
    cars: formData.get('cars'),
    bikes: formData.get('bikes'),
    buses: formData.get('buses'),
    trucks: formData.get('trucks'),
    density: formData.get('density'),
  };

  showMessage(formMessage, 'Adding record...', 'info');

  try {
    const response = await fetch('/api/traffic-records', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });

    const result = await response.json();

    if (!response.ok) {
      showMessage(formMessage, result.error || 'Failed to add record', 'error');
      return;
    }

    showMessage(formMessage, 'Record added successfully!', 'success');
    dataForm.reset();
    await loadDashboardData();
  } catch (error) {
    console.error('Error adding record:', error);
    showMessage(formMessage, 'Error adding record', 'error');
  }
});
