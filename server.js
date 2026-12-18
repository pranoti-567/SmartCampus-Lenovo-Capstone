import express from 'express';
import { JSONFilePreset } from 'lowdb/node';
import { randomUUID } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = process.env.PORT || 3000;
const today = () => new Date().toISOString().slice(0, 10);

// ---------- Database (LowDB, JSON file) ----------
const defaults = {
  students: [
    { id: randomUUID(), name: 'Aarav Sharma', rollNo: 'CS101', course: 'B.Tech CSE' },
    { id: randomUUID(), name: 'Priya Singh', rollNo: 'CS102', course: 'B.Tech CSE' },
    { id: randomUUID(), name: 'Rohan Verma', rollNo: 'CS103', course: 'B.Tech CSE' },
    { id: randomUUID(), name: 'Ananya Gupta', rollNo: 'CS104', course: 'B.Tech CSE' }
  ],
  attendance: [],
  assignments: [
    { id: randomUUID(), title: 'REST API Design', subject: 'Web Technologies', dueDate: today(), description: 'Design a REST API for a library system.' }
  ],
  notices: [
    { id: randomUUID(), title: 'Welcome to SmartCampus', content: 'Check this board regularly for academic announcements.', date: today() }
  ],
  reminders: []
};
const db = await JSONFilePreset(path.join(__dirname, 'data', 'db.json'), defaults);

// Seed a few attendance rows on first run
if (db.data.attendance.length === 0) {
  db.data.attendance = db.data.students.map((s, i) => ({
    id: randomUUID(), studentId: s.id, studentName: s.name, subject: 'Web Technologies',
    date: today(), status: i === 2 ? 'Absent' : 'Present'
  }));
  await db.write();
}

// ---------- App ----------
const app = express();
app.use(express.json({ limit: '100kb' }));
app.use(express.static(path.join(__dirname, 'public')));

const clean = (v, max = 300) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const bad = (res, msg) => res.status(400).json({ error: msg });

// Dashboard summary
app.get('/api/stats', (req, res) => {
  const { students, attendance, assignments, notices, reminders } = db.data;
  const present = attendance.filter(a => a.status === 'Present').length;
  res.json({
    totalStudents: students.length,
    attendanceRate: attendance.length ? Math.round((present / attendance.length) * 100) : 0,
    totalAssignments: assignments.length,
    totalNotices: notices.length,
    pendingReminders: reminders.filter(r => !r.completed).length
  });
});

// Students
app.get('/api/students', (req, res) => res.json(db.data.students));
app.post('/api/students', async (req, res) => {
  const name = clean(req.body.name, 80), rollNo = clean(req.body.rollNo, 30), course = clean(req.body.course, 80);
  if (!name || !rollNo) return bad(res, 'Name and roll number are required.');
  const item = { id: randomUUID(), name, rollNo, course };
  db.data.students.push(item);
  await db.write();
  res.status(201).json(item);
});

// Attendance
app.get('/api/attendance', (req, res) => res.json([...db.data.attendance].reverse()));
app.post('/api/attendance', async (req, res) => {
  const student = db.data.students.find(s => s.id === req.body.studentId);
  const status = req.body.status === 'Absent' ? 'Absent' : 'Present';
  const subject = clean(req.body.subject, 80);
  const date = clean(req.body.date, 10) || today();
  if (!student) return bad(res, 'Please select a valid student.');
  if (!subject) return bad(res, 'Subject is required.');
  const item = { id: randomUUID(), studentId: student.id, studentName: student.name, subject, date, status };
  db.data.attendance.push(item);
  await db.write();
  res.status(201).json(item);
});
app.delete('/api/attendance/:id', async (req, res) => removeById('attendance', req, res));

// Assignments
app.get('/api/assignments', (req, res) =>
  res.json([...db.data.assignments].sort((a, b) => a.dueDate.localeCompare(b.dueDate))));
app.post('/api/assignments', async (req, res) => {
  const title = clean(req.body.title, 120), subject = clean(req.body.subject, 80);
  const dueDate = clean(req.body.dueDate, 10), description = clean(req.body.description, 500);
  if (!title || !subject || !dueDate) return bad(res, 'Title, subject and due date are required.');
  const item = { id: randomUUID(), title, subject, dueDate, description };
  db.data.assignments.push(item);
  await db.write();
  res.status(201).json(item);
});
app.delete('/api/assignments/:id', async (req, res) => removeById('assignments', req, res));

// Notices
app.get('/api/notices', (req, res) => res.json([...db.data.notices].reverse()));
app.post('/api/notices', async (req, res) => {
  const title = clean(req.body.title, 120), content = clean(req.body.content, 800);
  if (!title || !content) return bad(res, 'Title and content are required.');
  const item = { id: randomUUID(), title, content, date: today() };
  db.data.notices.push(item);
  await db.write();
  res.status(201).json(item);
});
app.delete('/api/notices/:id', async (req, res) => removeById('notices', req, res));

// Reminders
app.get('/api/reminders', (req, res) => res.json(db.data.reminders));
app.post('/api/reminders', async (req, res) => {
  const task = clean(req.body.task, 200), date = clean(req.body.date, 10);
  if (!task) return bad(res, 'Task is required.');
  const item = { id: randomUUID(), task, date, completed: false };
  db.data.reminders.push(item);
  await db.write();
  res.status(201).json(item);
});
app.patch('/api/reminders/:id/toggle', async (req, res) => {
  const item = db.data.reminders.find(r => r.id === req.params.id);
  if (!item) return res.status(404).json({ error: 'Not found.' });
  item.completed = !item.completed;
  await db.write();
  res.json(item);
});
app.delete('/api/reminders/:id', async (req, res) => removeById('reminders', req, res));

async function removeById(collection, req, res) {
  const before = db.data[collection].length;
  db.data[collection] = db.data[collection].filter(x => x.id !== req.params.id);
  if (db.data[collection].length === before) return res.status(404).json({ error: 'Not found.' });
  await db.write();
  res.json({ ok: true });
}

app.listen(PORT, () => console.log(`SmartCampus running at http://localhost:${PORT}`));
