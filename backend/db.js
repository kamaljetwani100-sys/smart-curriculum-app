// db.js — simple sqlite wrapper using better-sqlite3
const Database = require('better-sqlite3');
const db = new Database('./data/smartcurr.db');

function init() {
  // Create tables if not exist
  db.prepare(`CREATE TABLE IF NOT EXISTS students (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT,
    email TEXT,
    roll TEXT
  )`).run();

  db.prepare(`CREATE TABLE IF NOT EXISTS classes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT,
    time TEXT
  )`).run();

  db.prepare(`CREATE TABLE IF NOT EXISTS attendance (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    student_id INTEGER,
    class_id INTEGER,
    timestamp TEXT,
    method TEXT
  )`).run();

  db.prepare(`CREATE TABLE IF NOT EXISTS syllabus (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    subject TEXT,
    total_units INTEGER,
    completed_units INTEGER
  )`).run();

  // seed sample data if empty
  const c = db.prepare('SELECT COUNT(*) as cnt FROM students').get().cnt;
  if (c === 0) {
    const addStudent = db.prepare('INSERT INTO students (name,email,roll) VALUES (?,?,?)');
    addStudent.run('Kamal Jetwani','kamal@example.com','KJ001');
    addStudent.run('Aman Sharma','aman@example.com','AM002');
    addStudent.run('Ritu Verma','ritu@example.com','RV003');
  }
  const cc = db.prepare('SELECT COUNT(*) as cnt FROM classes').get().cnt;
  if (cc === 0) {
    const addClass = db.prepare('INSERT INTO classes (title,time) VALUES (?,?)');
    addClass.run('Maths','09:00');
    addClass.run('Physics','10:00');
    addClass.run('Computer Science','11:00');
    addClass.run('English','13:00');
  }
  const sc = db.prepare('SELECT COUNT(*) as cnt FROM syllabus').get().cnt;
  if (sc === 0) {
    const addS = db.prepare('INSERT INTO syllabus (subject,total_units,completed_units) VALUES (?,?,?)');
    addS.run('Physics',40,26);
    addS.run('Maths',50,35);
    addS.run('Computer Science',30,18);
  }
}

module.exports = { db, init };
