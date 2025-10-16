// app.js — Dashboard: attendance table, calendar with highlights, monthly Chart.js summary

const datePicker = document.getElementById('datePicker');
const tbody = document.getElementById('tbody');
const selectAll = document.getElementById('selectAll');
const statusSummary = document.getElementById('statusSummary');
const markPresent = document.getElementById('markPresent');
const markAbsent = document.getElementById('markAbsent');
const markCompanyLeave = document.getElementById('markCompanyLeave');
const prevDay = document.getElementById('prevDay');
const nextDay = document.getElementById('nextDay');
const usernameLabel = document.getElementById('usernameLabel');
const btnLogin = document.getElementById('btnLogin');
const btnLogout = document.getElementById('btnLogout');
const adminLink = document.getElementById('adminLink');

const calendarWrap = document.getElementById('calendarWrap');
const chartCanvas = document.getElementById('attendanceChart');

function isoDate(d){return d.toISOString().slice(0,10);}
function escapeHtml(s){return s?String(s).replace(/[&<>]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[c])):'';}

let chartInstance = null;
let currentYear, currentMonth;
const now = new Date();
currentMonth = now.getMonth();
currentYear = now.getFullYear();

function initAuthUI(){
  const token = localStorage.getItem('token');
  const role = localStorage.getItem('role');
  const username = localStorage.getItem('username');
  if (token) {
    usernameLabel.textContent = username ? `Hi, ${username}` : '';
    btnLogout.style.display = 'inline-block';
    btnLogin.style.display = 'none';
    if (role === 'ROLE_ADMIN') adminLink.style.display = 'inline-block';
    else adminLink.style.display = 'none';
  } else {
    usernameLabel.textContent = '';
    btnLogout.style.display = 'none';
    btnLogin.style.display = 'inline-block';
    adminLink.style.display = 'none';
  }
}

btnLogout.addEventListener('click', () => {
  localStorage.removeItem('token');
  localStorage.removeItem('role');
  localStorage.removeItem('username');
  initAuthUI();
  window.location = '/login.html';
});
btnLogin.addEventListener('click', () => window.location = '/login.html');

// table load for the selected date
async function loadForDate(date){
  tbody.innerHTML = '<tr><td colspan="5">Loading…</td></tr>';
  try {
    const rows = await window.authFetch(`/attendance?date=${date}`);
    renderRows(rows);
    updateSummary(rows);
  } catch (err) {
    tbody.innerHTML = `<tr><td colspan="5" style="color:red">Error: ${escapeHtml(err.message)}</td></tr>`;
  }
}

function renderRows(rows){
  tbody.innerHTML = '';
  rows.forEach(r=>{
    const emp = r.employee;
    const att = r;
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td><input type="checkbox" class="rowSelect" data-id="${emp.id}"></td>
      <td>${escapeHtml(emp.firstName||'')} ${escapeHtml(emp.lastName||'')}</td>
      <td>${escapeHtml(emp.team||'')}</td>
      <td>
        <button class="status-btn" data-id="${emp.id}" data-status="present">Present</button>
        <button class="status-btn" data-id="${emp.id}" data-status="absent">Absent</button>
        <button class="status-btn" data-id="${emp.id}" data-status="company_leave">Company Leave</button>
      </td>
      <td>${escapeHtml(att.notes||'')}</td>`;
    // highlight currently active status button
    const buttons = tr.querySelectorAll('.status-btn');
    buttons.forEach(b => {
      if (att.status && b.dataset.status === att.status) b.style.fontWeight = '700';
      b.addEventListener('click', ()=> singleSet(emp.id, b.dataset.status, tr, b));
    });
    tbody.appendChild(tr);
  });
}

async function singleSet(employeeId, status, tr, clickedBtn){
  const date = datePicker.value;
  try {
    await window.authFetch('/attendance', {
      method:'POST',
      headers:{'Content-Type':'application/json'},
      body: JSON.stringify({ date, recordedBy:'dashboard-ui', updates:[{ employeeId, status }] })
    });
    // reload table and calendar chart
    await loadForDate(date);
    await loadMonthAndBuild(currentYear, currentMonth);
  } catch(e){
    alert('Save failed: '+e.message);
  }
}

async function bulkSet(status){
  const checked = Array.from(document.querySelectorAll('.rowSelect:checked')).map(cb=>cb.dataset.id);
  if (!checked.length) return alert('Select at least one employee');
  const updates = checked.map(id => ({ employeeId: id, status }));
  try {
    await window.authFetch('/attendance', {
      method:'POST',
      headers:{'Content-Type':'application/json'},
      body: JSON.stringify({ date: datePicker.value, recordedBy:'dashboard-ui', updates })
    });
    await loadForDate(datePicker.value);
    await loadMonthAndBuild(currentYear, currentMonth);
  } catch(e){ alert('Bulk update failed: ' + e.message); }
}

function updateSummary(rows){
  const counts = { present:0, absent:0, company_leave:0, unset:0 };
  (rows||[]).forEach(r => {
    if (!r.status) counts.unset++; else counts[r.status] = (counts[r.status]||0)+1;
  });
  statusSummary.textContent = `Present: ${counts.present} · Absent: ${counts.absent} · Company Leave: ${counts.company_leave} · Unset: ${counts.unset}`;
}

selectAll.addEventListener('change', e => document.querySelectorAll('.rowSelect').forEach(cb => cb.checked = e.target.checked));
markPresent.addEventListener('click', ()=> bulkSet('present'));
markAbsent.addEventListener('click', ()=> bulkSet('absent'));
markCompanyLeave.addEventListener('click', ()=> bulkSet('company_leave'));

prevDay.addEventListener('click', ()=> { const d=new Date(datePicker.value); d.setDate(d.getDate()-1); datePicker.value = isoDate(d); loadForDate(datePicker.value); });
nextDay.addEventListener('click', ()=> { const d=new Date(datePicker.value); d.setDate(d.getDate()+1); datePicker.value = isoDate(d); loadForDate(datePicker.value); });
datePicker.addEventListener('change', ()=> loadForDate(datePicker.value));

// ---------------- calendar & chart (month API) ----------------
async function loadMonthAndBuild(year, month){
  calendarWrap.innerHTML = '';
  try {
    const monthData = await window.authFetch(`/attendance/month?year=${year}&month=${month}`);
    buildCalendarFromMonthData(year, month, monthData || {});
    buildChartFromMonthData(year, month, monthData || {});
  } catch(e){
    calendarWrap.innerHTML = `<div style="color:red">Calendar load failed: ${escapeHtml(e.message)}</div>`;
  }
}

function buildCalendarFromMonthData(year, month, monthData){
  calendarWrap.innerHTML = '';
  const head = document.createElement('div'); head.className='cal-header';
  head.innerHTML = `<div><button id="prevM">◀</button> <strong>${new Date(year,month,1).toLocaleString('default',{month:'long'})} ${year}</strong> <button id="nextM">▶</button></div>`;
  calendarWrap.appendChild(head);

  const grid = document.createElement('div'); grid.className='calendar';
  ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].forEach(d=>{ const h=document.createElement('div'); h.className='cal-day'; h.style.fontWeight='700'; h.textContent=d; grid.appendChild(h); });

  const first = new Date(year,month,1);
  const startDay = first.getDay();
  const days = new Date(year, month+1, 0).getDate();
  for (let i=0;i<startDay;i++) grid.appendChild(document.createElement('div'));

  for (let d=1; d<=days; d++){
    const dateStr = `${year}-${String(month+1).padStart(2,'0')}-${String(d).padStart(2,'0')}`;
    const cell = document.createElement('div'); cell.className='cal-day'; cell.dataset.date = dateStr;
    const dateEl = document.createElement('div'); dateEl.className='date'; dateEl.textContent = d;
    cell.appendChild(dateEl);

    const rows = monthData[dateStr] || [];
    const present = rows.filter(r => r.status === 'present');
    const absent = rows.filter(r => r.status === 'absent');
    const leave = rows.filter(r => r.status === 'company_leave');

    if (present.length) {
      const b = document.createElement('span'); b.className='badge-small'; b.textContent = `${present.length} present`; b.style.background='#e6f7e9';
      cell.appendChild(b); cell.classList.add('present');
      b.addEventListener('click', (ev)=>{ ev.stopPropagation(); openStatusModal(dateStr, 'present', present); });
    }
    if (absent.length) {
      const b = document.createElement('span'); b.className='badge-small'; b.textContent = `${absent.length} absent`; b.style.background='#ffecec';
      cell.appendChild(b); cell.classList.add('absent');
      b.addEventListener('click', (ev)=>{ ev.stopPropagation(); openStatusModal(dateStr, 'absent', absent); });
    }
    if (leave.length) {
      const b = document.createElement('span'); b.className='badge-small'; b.textContent = `${leave.length} leave`; b.style.background='#eef2ff';
      cell.appendChild(b); cell.classList.add('leave');
      b.addEventListener('click', (ev)=>{ ev.stopPropagation(); openStatusModal(dateStr, 'company_leave', leave); });
    }

    cell.addEventListener('click', ()=> openStatusModal(dateStr, null, rows));
    grid.appendChild(cell);
  }
  calendarWrap.appendChild(grid);

  document.getElementById('prevM').addEventListener('click', ()=> { let m = month-1, y = year; if (m<0){ m=11; y--; } loadMonthAndBuild(y,m); });
  document.getElementById('nextM').addEventListener('click', ()=> { let m = month+1, y = year; if (m>11){ m=0; y++; } loadMonthAndBuild(y,m); });
}

function openStatusModal(dateStr, status, rows){
  // modal using simple window.prompt for brevity; you can implement fancier modal
  let list;
  if (status) list = rows.filter(r=> r.status === status);
  else list = rows;
  const names = list.map(r=> (r.employee ? (r.employee.firstName + ' ' + (r.employee.lastName||'') + ' (' + (r.employee.employeeNumber||'') + ')') : r.employeeNumber)).join('\n');
  alert(`${dateStr}\n\n${status ? status.toUpperCase() : 'All'}:\n\n${names || 'No employees'}`);
}

function buildChartFromMonthData(year, month, monthData){
  // prepare day labels and counts per day
  const days = new Date(year, month+1, 0).getDate();
  const labels = [], presentData = [], absentData = [], leaveData = [];
  for (let d=1; d<=days; d++){
    const dateStr = `${year}-${String(month+1).padStart(2,'0')}-${String(d).padStart(2,'0')}`;
    labels.push(String(d));
    const rows = monthData[dateStr] || [];
    presentData.push(rows.filter(r => r.status === 'present').length);
    absentData.push(rows.filter(r => r.status === 'absent').length);
    leaveData.push(rows.filter(r => r.status === 'company_leave').length);
  }

  if (chartInstance) chartInstance.destroy();
  chartInstance = new Chart(chartCanvas.getContext('2d'), {
    type: 'bar',
    data: {
      labels,
      datasets: [
        { label: 'Present', data: presentData, backgroundColor: 'rgba(46,204,113,0.8)' },
        { label: 'Absent', data: absentData, backgroundColor: 'rgba(231,76,60,0.8)' },
        { label: 'Leave', data: leaveData, backgroundColor: 'rgba(52,152,219,0.8)' }
      ]
    },
    options: {
      responsive: true,
      scales: { x: { stacked: true }, y: { stacked: true, beginAtZero:true } }
    }
  });
}


// init
window.addEventListener('DOMContentLoaded', async () => {
  initAuthUI();
  const today = new Date();
  datePicker.value = isoDate(today);
  await loadForDate(datePicker.value);
  await loadMonthAndBuild(currentYear, currentMonth);
});