// ---------- Helpers ----------
const $ = (s) => document.querySelector(s);

async function api(url, options = {}) {
  const res = await fetch(url, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
    body: options.body ? JSON.stringify(options.body) : undefined
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Something went wrong.');
  return data;
}

function toast(msg) {
  const t = $('#toast');
  t.textContent = msg; t.hidden = false;
  setTimeout(() => (t.hidden = true), 3000);
}

// Safe element builder (uses textContent, so user input can't inject HTML)
function el(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  Object.entries(props).forEach(([k, v]) => {
    if (k === 'class') node.className = v;
    else if (k.startsWith('on')) node.addEventListener(k.slice(2), v);
    else node.setAttribute(k, v);
  });
  children.forEach((c) => node.append(c));
  return node;
}

function fill(listId, items, render, emptyText) {
  const ul = $(listId);
  ul.replaceChildren();
  if (!items.length) { ul.append(el('li', { class: 'empty' }, emptyText)); return; }
  items.forEach((i) => ul.append(render(i)));
}

const info = (title, sub) => el('div', {}, el('strong', {}, title), el('small', {}, sub));
const delBtn = (fn) => el('button', { class: 'del', title: 'Delete', onclick: fn }, '🗑');

// ---------- Tabs ----------
$('#nav').addEventListener('click', (e) => {
  const tab = e.target.dataset.tab;
  if (!tab) return;
  document.querySelectorAll('.tab').forEach((s) => s.classList.toggle('active', s.id === tab));
  document.querySelectorAll('#nav button').forEach((b) => b.classList.toggle('active', b === e.target));
});

// ---------- Loaders ----------
async function loadDashboard() {
  const [s, assignments, notices] = await Promise.all([
    api('/api/stats'), api('/api/assignments'), api('/api/notices')
  ]);
  $('#statStudents').textContent = s.totalStudents;
  $('#statAttendance').textContent = s.attendanceRate + '%';
  $('#statAssignments').textContent = s.totalAssignments;
  $('#statNotices').textContent = s.totalNotices;
  fill('#dashAssignments', assignments.slice(0, 4), (a) => el('li', {}, info(a.title, `${a.subject} • Due ${a.dueDate}`)), 'No assignments yet.');
  fill('#dashNotices', notices.slice(0, 4), (n) => el('li', {}, info(n.title, n.date)), 'No notices yet.');
}

async function loadStudents() {
  const students = await api('/api/students');
  const sel = $('#studentSelect');
  sel.replaceChildren(el('option', { value: '' }, 'Select student'));
  students.forEach((s) => sel.append(el('option', { value: s.id }, `${s.name} (${s.rollNo})`)));
}

async function loadAttendance() {
  const rows = await api('/api/attendance');
  fill('#attendanceList', rows, (a) => el('li', {},
    info(a.studentName, `${a.subject} • ${a.date}`),
    el('span', {}, el('span', { class: 'badge ' + a.status.toLowerCase() }, a.status), ' ',
      delBtn(() => remove('attendance', a.id)))
  ), 'No attendance records yet.');
}

async function loadAssignments() {
  const rows = await api('/api/assignments');
  fill('#assignmentList', rows, (a) => el('li', {},
    info(a.title, `${a.subject} • Due ${a.dueDate}${a.description ? ' • ' + a.description : ''}`),
    delBtn(() => remove('assignments', a.id))
  ), 'No assignments yet.');
}

async function loadNotices() {
  const rows = await api('/api/notices');
  fill('#noticeList', rows, (n) => el('li', {},
    info(n.title, `${n.content} • ${n.date}`),
    delBtn(() => remove('notices', n.id))
  ), 'No notices yet.');
}

async function loadReminders() {
  const rows = await api('/api/reminders');
  fill('#reminderList', rows, (r) => {
    const li = el('li', { class: r.completed ? 'completed' : '' },
      el('div', { class: 't' }, el('strong', {}, r.task), el('small', {}, r.date || 'No date')),
      el('span', {},
        el('button', { class: 'done', title: 'Mark complete', onclick: async () => { await api(`/api/reminders/${r.id}/toggle`, { method: 'PATCH' }); refresh(); } }, r.completed ? '↩' : '✔'),
        delBtn(() => remove('reminders', r.id)))
    );
    return li;
  }, 'No reminders yet.');
}

async function refresh() {
  try {
    await Promise.all([loadDashboard(), loadAttendance(), loadAssignments(), loadNotices(), loadReminders()]);
  } catch (e) { toast(e.message); }
}

async function remove(collection, id) {
  try { await api(`/api/${collection}/${id}`, { method: 'DELETE' }); refresh(); }
  catch (e) { toast(e.message); }
}

// ---------- Forms ----------
function bindForm(formId, url) {
  $(formId).addEventListener('submit', async (e) => {
    e.preventDefault();
    const form = e.target;
    try {
      await api(url, { method: 'POST', body: Object.fromEntries(new FormData(form)) });
      form.reset();
      refresh();
    } catch (err) { toast(err.message); }
  });
}
bindForm('#attendanceForm', '/api/attendance');
bindForm('#assignmentForm', '/api/assignments');
bindForm('#noticeForm', '/api/notices');
bindForm('#reminderForm', '/api/reminders');

// ---------- Init ----------
loadStudents();
refresh();
