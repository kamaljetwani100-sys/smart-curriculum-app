// server.js
const express = require('express');
const { db, init } = require('./db');
const QRCode = require('qrcode');
const cors = require('cors');
const bodyParser = require('body-parser');
const morgan = require('morgan');
const path = require('path');

init();

const app = express();
app.use(cors());
app.use(bodyParser.json());
app.use(morgan('dev'));

// Static (for production build of frontend if placed here)
app.use('/static', express.static(path.join(__dirname, 'public')));

// --- API: Students ---
app.get('/api/students', (req, res) => {
  const rows = db.prepare('SELECT * FROM students').all();
  res.json(rows);
});
app.post('/api/students', (req, res) => {
  const { name, email, roll } = req.body;
  const info = db.prepare('INSERT INTO students (name,email,roll) VALUES (?,?,?)').run(name,email,roll);
  res.json({ id: info.lastInsertRowid });
});

// --- API: Classes / Timetable ---
app.get('/api/classes', (req,res)=>{
  const rows = db.prepare('SELECT * FROM classes').all();
  res.json(rows);
});

// --- API: Generate QR for class (simple data with expiry timestamp) ---
app.get('/api/class/:id/qr', async (req,res)=>{
  const classId = req.params.id;
  // payload: classId + expiry timestamp (5 minutes)
  const payload = JSON.stringify({ classId, exp: Date.now() + 5*60*1000 });
  try {
    const dataUrl = await QRCode.toDataURL(payload);
    res.json({ qr: dataUrl, payload });
  } catch(err){
    res.status(500).json({ error: err.message });
  }
});

// --- API: Mark attendance (simulate scanning QR or direct mark) ---
app.post('/api/attendance/mark', (req,res)=>{
  // expected: { studentId, classId, method, payload(optional) }
  const { studentId, classId, method='manual', payload } = req.body;
  // if payload included validate expiry
  if (payload) {
    try {
      const obj = typeof payload === 'string' ? JSON.parse(payload) : payload;
      if (obj.classId != classId) return res.status(400).json({ error: 'QR-class mismatch' });
      if (obj.exp < Date.now()) return res.status(400).json({ error: 'QR expired' });
    } catch(e){
      return res.status(400).json({ error: 'Invalid payload' });
    }
  }
  const ts = new Date().toISOString();
  db.prepare('INSERT INTO attendance (student_id,class_id,timestamp,method) VALUES (?,?,?,?)').run(studentId,classId,ts,method);
  res.json({ ok:true, timestamp: ts });
});

// --- API: Attendance stats ---
app.get('/api/attendance/stats', (req,res)=>{
  // simple stats: total students, todays present (based on date), avg attendance %
  const total = db.prepare('SELECT COUNT(*) as c FROM students').get().c;
  const todayStart = new Date(); todayStart.setHours(0,0,0,0);
  const attToday = db.prepare('SELECT COUNT(DISTINCT student_id) as c FROM attendance WHERE timestamp >= ?').get(todayStart.toISOString()).c;
  // compute simple avg: total marks / possible (for demo assume one class per day)
  const avg = Math.round((attToday/total)*100 || 0);
  res.json({ totalStudents: total, todaysPresent: attToday, avgAttendance: avg + '%' });
});

// --- API: Syllabus ---
app.get('/api/syllabus', (req,res)=>{
  const rows = db.prepare('SELECT * FROM syllabus').all();
  res.json(rows);
});
app.post('/api/syllabus/:id/update', (req,res)=>{
  const id = req.params.id;
  const { completed_units } = req.body;
  db.prepare('UPDATE syllabus SET completed_units = ? WHERE id = ?').run(completed_units,id);
  res.json({ ok:true });
});

// --- API: attendance list for class ---
app.get('/api/attendance/class/:id', (req,res)=>{
  const cls = req.params.id;
  const rows = db.prepare(`SELECT a.*, s.name FROM attendance a LEFT JOIN students s ON a.student_id = s.id WHERE a.class_id = ? ORDER BY a.timestamp DESC`).all(cls);
  res.json(rows);
});

const PORT = process.env.PORT || 4000;
app.listen(PORT, ()=> console.log(`SmartCurr backend running on http://localhost:${PORT}`));
