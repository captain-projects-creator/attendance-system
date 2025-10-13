// admin.js - admin UI with JWT Authorization support
// Assumes your login flow stores the JWT in localStorage key "token"
// and optionally the role in localStorage key "role".

const API_BASE = 'http://localhost:8083/api';

document.addEventListener('DOMContentLoaded', () => {
  // small helpers
  const $ = id => document.getElementById(id);
  const escapeHtml = s => (s == null ? '' : String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;'));

  // get token helper
  function getToken() {
    return localStorage.getItem('token') || null;
  }

  // central fetch helper that injects Authorization header if token exists
  async function fetchJsonSafe(url, opts = {}) {
    opts.headers = opts.headers || {};
    // prefer existing Content-Type if provided
    if (!opts.headers['Content-Type'] && !(opts.body instanceof FormData)) {
      // don't add content-type if body omitted
      if (opts.body) opts.headers['Content-Type'] = 'application/json';
    }
    const token = getToken();
    if (token) opts.headers['Authorization'] = `Bearer ${token}`;

    const res = await fetch(url, opts);

    // unauthorized/forbidden -> redirect to login so user can re-authenticate
    if (res.status === 401 || res.status === 403) {
      // optional: clear token if 401/403 to force login
      // localStorage.removeItem('token');
      // localStorage.removeItem('role');
      showAuthErrorAndRedirect(res);
      // throw to stop processing
      const txt = await res.text().catch(()=>res.statusText);
      throw new Error(`${res.status} ${res.statusText} - ${txt}`);
    }

    if (!res.ok) {
      const txt = await res.text().catch(()=>res.statusText);
      // try parse JSON error
      try {
        const j = JSON.parse(txt);
        throw new Error(JSON.stringify(j));
      } catch(_) {
        throw new Error(`${res.status} ${res.statusText} - ${txt}`);
      }
    }

    if (res.status === 204) return null;
    return res.json().catch(()=>null);
  }

  function showAuthErrorAndRedirect(res) {
    console.warn('Auth failed', res.status);
    alert('Authentication required — please login.');
    // redirect to login page; change path if your login page is different
    window.location.href = '/login.html';
  }

  // --- DOM nodes (guard) ---
  const tbody = $('employeesTable') ? $('employeesTable').querySelector('tbody') : null;
  const form = $('employeeForm');
  const empId = $('empId');
  const empNumber = $('empNumber');
  const empFirst = $('empFirst');
  const empLast = $('empLast');
  const empTeam = $('empTeam');
  const empActive = $('empActive');
  const saveBtn = $('saveBtn');
  const cancelEdit = $('cancelEdit');
  const btnRefresh = $('btnRefresh');
  const calendarWrap = $('calendarWrap');
  const modal = $('modal');
  const closeModal = $('closeModal');
  const modalTitle = $('modalTitle');
  const presentList = $('presentList');

  if (!tbody || !form || !calendarWrap || !modal || !presentList) {
    console.error('admin.js: missing DOM elements (employeesTable, employeeForm, calendarWrap, modal, presentList).');
    return;
  }

  // state
  let employees = [];
  let monthData = {};
  const now = new Date();
  let currentMonth = now.getMonth();
  let currentYear = now.getFullYear();

  // utility to verify current user has admin role (optional UI gating)
  function isAdmin() {
    const role = localStorage.getItem('role') || '';
    // your backend uses ROLE_ADMIN or ROLE_USER; check accordingly
    return role === 'ROLE_ADMIN' || role === 'admin' || role === 'ROLE_ADMIN';
  }

  // Optionally hide admin page if not admin
  if (!isAdmin()) {
    // You can choose to redirect or show an alert
    // Here we redirect to index if not admin
    // (If you want to show a message instead, remove redirect)
    alert('Admin access only. Redirecting.');
    window.location.href = '/index.html';
    return;
  }

  /* ---------------- Employees ---------------- */
  async function loadEmployees(){
    try {
      employees = await fetchJsonSafe(`${API_BASE}/employees`);
      renderEmployees();
    } catch (err) {
      console.error('Failed to load employees', err);
      tbody.innerHTML = `<tr><td colspan="5" style="color:crimson">Failed to load employees: ${escapeHtml(err.message)}</td></tr>`;
    }
  }

  function renderEmployees(){
    tbody.innerHTML = '';
    (employees || []).forEach(e=>{
      const tr = document.createElement('tr');
      tr.dataset.employeeId = e.id;
      tr.innerHTML = `
        <td></td>
        <td>${escapeHtml((e.firstName||'') + ' ' + (e.lastName||''))}</td>
        <td>${escapeHtml(e.team||'')}</td>
        <td>${e.active ? 'Yes' : 'No'}</td>
        <td>
          <button class="actionBtn" data-id="${e.id}" data-action="edit">Edit</button>
          <button class="actionBtn" data-id="${e.id}" data-action="delete">Delete</button>
        </td>`;
      tbody.appendChild(tr);
    });
  }

  tbody.addEventListener('click', async (ev) => {
    const btn = ev.target.closest('button');
    if (!btn) return;
    const id = btn.dataset.id;
    if (btn.dataset.action === 'edit') {
      const e = employees.find(x => String(x.id) === String(id));
      if (!e) return;
      if (empId) empId.value = e.id;
      if (empNumber) empNumber.value = e.employeeNumber || '';
      if (empFirst) empFirst.value = e.firstName || '';
      if (empLast) empLast.value = e.lastName || '';
      if (empTeam) empTeam.value = e.team || '';
      if (empActive) empActive.checked = !!e.active;
      if (saveBtn) saveBtn.textContent = 'Save Changes';
    } else if (btn.dataset.action === 'delete') {
      if (!confirm('Delete this employee?')) return;
      try {
        await fetchJsonSafe(`${API_BASE}/employees/${id}`, { method:'DELETE' });
        await loadEmployees();
        await loadMonthAndBuild(currentYear, currentMonth);
      } catch (err) {
        alert('Delete failed: ' + err.message);
      }
    }
  });

  form.addEventListener('submit', async (e)=> {
    e.preventDefault();
    const payload = {
      employeeNumber: empNumber ? empNumber.value.trim() : '',
      firstName: empFirst ? empFirst.value.trim() : '',
      lastName: empLast ? empLast.value.trim() : '',
      team: empTeam ? empTeam.value.trim() : '',
      active: empActive ? empActive.checked : true
    };
    try {
      if (empId && empId.value) {
        await fetchJsonSafe(`${API_BASE}/employees/${empId.value}`, {
          method:'PUT', body: JSON.stringify(payload)
        });
      } else {
        await fetchJsonSafe(`${API_BASE}/employees`, {
          method:'POST', body: JSON.stringify(payload)
        });
      }
      resetForm();
      await loadEmployees();
      await loadMonthAndBuild(currentYear, currentMonth);
    } catch (err) {
      alert('Save failed: ' + err.message);
    }
  });

  if (cancelEdit) cancelEdit.addEventListener('click', resetForm);
  function resetForm(){
    if (empId) empId.value = '';
    if (empNumber) empNumber.value = '';
    if (empFirst) empFirst.value = '';
    if (empLast) empLast.value = '';
    if (empTeam) empTeam.value = '';
    if (empActive) empActive.checked = true;
    if (saveBtn) saveBtn.textContent = 'Add Employee';
  }

  if (btnRefresh) btnRefresh.addEventListener('click', async ()=> { await loadEmployees(); await loadMonthAndBuild(currentYear, currentMonth); });

  /* ---------------- calendar ---------------- */
  function monthName(m,y){ return new Date(y, m, 1).toLocaleString('default', { month: 'long' }); }
  function toISODate(y,m,d){ const mm = (m+1).toString().padStart(2,'0'); const dd = d.toString().padStart(2,'0'); return `${y}-${mm}-${dd}`; }

  async function loadMonthAndBuild(year, month) {
    calendarWrap.innerHTML = '<div class="loading">Loading calendar…</div>';
    currentYear = year; currentMonth = month;
    try {
      const data = await fetchJsonSafe(`${API_BASE}/attendance/month?year=${year}&month=${month}`);
      monthData = data || {};
      buildCalendarFromMonthData(year, month);
    } catch (err) {
      console.error('Failed loading month data', err);
      calendarWrap.innerHTML = `<div style="color:crimson">Failed to load calendar data: ${escapeHtml(err.message)}</div>`;
    }
  }

  function buildCalendarFromMonthData(year, month) {
    calendarWrap.innerHTML = '';
    const head = document.createElement('div'); head.className='cal-header';
    head.innerHTML = `<div><button id="prevM">◀</button> <strong>${monthName(month, year)} ${year}</strong> <button id="nextM">▶</button></div>`;
    calendarWrap.appendChild(head);

    const grid = document.createElement('div'); grid.className='calendar';
    const dow = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
    dow.forEach(d=>{
      const h = document.createElement('div'); h.className='cal-day'; h.style.fontWeight='700'; h.textContent = d; grid.appendChild(h);
    });

    const first = new Date(year, month, 1);
    const startDay = first.getDay();
    const days = new Date(year, month+1, 0).getDate();

    for (let i=0;i<startDay;i++){ const empty = document.createElement('div'); empty.className='cal-day'; grid.appendChild(empty); }

    for (let d=1; d<=days; d++){
      const dateStr = toISODate(year, month, d);
      const cell = document.createElement('div'); cell.className='cal-day'; cell.dataset.date = dateStr;
      const dateEl = document.createElement('div'); dateEl.className='date'; dateEl.textContent = d;
      cell.appendChild(dateEl);

      const rows = monthData[dateStr] || [];
      let presentCount = 0, absentCount = 0, leaveCount = 0;
      rows.forEach(r => {
        const st = r.status;
        if (st === 'present') presentCount++;
        else if (st === 'absent') absentCount++;
        else if (st === 'company_leave') leaveCount++;
      });

      if (presentCount) {
        const b = document.createElement('span'); b.className = 'badge present-badge'; b.textContent = `${presentCount} present`; cell.appendChild(b);
      }
      if (absentCount) {
        const b = document.createElement('span'); b.className = 'badge absent-badge'; b.textContent = `${absentCount} absent`; cell.appendChild(b);
      }
      if (leaveCount) {
        const b = document.createElement('span'); b.className = 'badge leave-badge'; b.textContent = `${leaveCount} leave`; cell.appendChild(b);
      }

      cell.addEventListener('click', ()=> openDateModalWithActions(dateStr));
      grid.appendChild(cell);
    }

    calendarWrap.appendChild(grid);

    const prevM = $('prevM'), nextM = $('nextM');
    if (prevM) prevM.addEventListener('click', ()=> { let m = currentMonth-1, y = currentYear; if (m<0){ m=11; y--; } loadMonthAndBuild(y,m); });
    if (nextM) nextM.addEventListener('click', ()=> { let m = currentMonth+1, y = currentYear; if (m>11){ m=0; y++; } loadMonthAndBuild(y,m); });
  }

  /* ----- modal ----- */
  async function openDateModalWithActions(dateStr) {
    if (!modal || !presentList || !modalTitle) return;
    modal.classList.remove('hidden');
    modalTitle.textContent = dateStr;
    presentList.innerHTML = '';

    const container = document.createElement('div');
    container.innerHTML = `
      <div style="display:flex;gap:8px;margin-bottom:8px">
        <button id="tabPresent">Present</button>
        <button id="tabAbsent">Absent</button>
        <button id="tabLeave">Company Leave</button>
      </div>
      <div id="tabContent"><em>Select a tab to see employees</em></div>
      <div style="margin-top:10px">
        <button id="markBtn">Mark Selected</button>
        <button id="closeBtn">Close</button>
      </div>
    `;
    presentList.appendChild(container);

    const tabContent = container.querySelector('#tabContent');
    const markBtn = container.querySelector('#markBtn');
    const closeBtn = container.querySelector('#closeBtn');
    let activeList = null;

    function renderEmployeeList(list) {
      tabContent.innerHTML = '';
      if (!list || !list.length) {
        tabContent.innerHTML = '<em>No employees for this status on this date.</em>';
        return;
      }
      const wrapper = document.createElement('div');
      wrapper.style.maxHeight = '260px';
      wrapper.style.overflow = 'auto';
      list.forEach(empObj => {
        const id = (empObj && empObj.employee) ? empObj.employee.id : (empObj.id || '');
        const first = empObj.employee ? empObj.employee.firstName : empObj.firstName;
        const last = empObj.employee ? empObj.employee.lastName : empObj.lastName;
        const empNo = empObj.employee ? empObj.employee.employeeNumber : empObj.employeeNumber;
        const div = document.createElement('div');
        div.innerHTML = `<label style="display:flex;gap:8px;align-items:center"><input type="checkbox" class="modalEmp" data-id="${escapeHtml(id)}" /> <span>${escapeHtml(first||'')} ${escapeHtml(last||'')} (${escapeHtml(empNo||'')})</span></label>`;
        wrapper.appendChild(div);
      });
      tabContent.appendChild(wrapper);
    }

    const rows = monthData[dateStr] || [];
    const present = rows.filter(r => r.status === 'present');
    const absent = rows.filter(r => r.status === 'absent');
    const leave = rows.filter(r => r.status === 'company_leave');

    container.querySelector('#tabPresent').addEventListener('click', () => { activeList = 'present'; renderEmployeeList(present); });
    container.querySelector('#tabAbsent').addEventListener('click', () => { activeList = 'absent'; renderEmployeeList(absent); });
    container.querySelector('#tabLeave').addEventListener('click', () => { activeList = 'company_leave'; renderEmployeeList(leave); });

    markBtn.addEventListener('click', async () => {
      const checked = Array.from(tabContent.querySelectorAll('.modalEmp'))
        .filter(cb => cb.checked)
        .map(cb => cb.dataset.id)
        .filter(Boolean);

      if (!checked.length) { alert('Select at least one employee from the displayed list'); return; }
      let status = activeList || prompt('Enter status to mark for selected (present / absent / company_leave):', 'present');
      if (!status || !['present','absent','company_leave'].includes(status)) { alert('Invalid status'); return; }

      const updates = checked.map(id => ({ employeeId: id, status }));
      try {
        await fetchJsonSafe(`${API_BASE}/attendance`, {
          method: 'POST',
          body: JSON.stringify({ date: dateStr, recordedBy: 'admin-ui', updates })
        });
        await loadMonthAndBuild(currentYear, currentMonth);
        openDateModalWithActions(dateStr);
      } catch (err) {
        alert('Mark failed: ' + err.message);
      }
    });

    closeBtn.addEventListener('click', ()=> modal.classList.add('hidden'));
    if (closeModal) closeModal.onclick = ()=> modal.classList.add('hidden');
  }

  document.addEventListener('keydown', (e)=> {
    if (e.key === 'Escape' && modal) modal.classList.add('hidden');
  });

  // Initial load
  loadEmployees().then(()=> loadMonthAndBuild(currentYear, currentMonth)).catch(err => console.error('Init error', err));

  /* ---------------- Optional: small login helper (call from login page or console)
     Example usage (post-login): when you get back the JWT from /api/auth/login
     you should store it and role like this:

     localStorage.setItem('token', '<jwt>');
     localStorage.setItem('role', 'ROLE_ADMIN'); // or ROLE_USER

     After storing token+role reload the admin page.
  ------------------ */
  window._adminHelpers = {
    setToken: (t, role) => { localStorage.setItem('token', t); if (role) localStorage.setItem('role', role); },
    clearToken: () => { localStorage.removeItem('token'); localStorage.removeItem('role'); }
  };
});