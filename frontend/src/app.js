import React, { useEffect, useState } from 'react';
import axios from 'axios';
import QRCode from 'qrcode.react';

const API = process.env.REACT_APP_API_URL || 'http://localhost:4000';

function App(){
  const [stats, setStats] = useState({ totalStudents:0, todaysPresent:0, avgAttendance:'0%' });
  const [classes, setClasses] = useState([]);
  const [selectedClass, setSelectedClass] = useState(null);
  const [qrData, setQrData] = useState(null);
  const [students, setStudents] = useState([]);
  const [syllabus, setSyllabus] = useState([]);

  useEffect(()=>{
    fetchStats();
    fetchClasses();
    fetchStudents();
    fetchSyllabus();
  },[]);

  async function fetchStats(){
    const r = await axios.get(`${API}/api/attendance/stats`);
    setStats(r.data);
  }
  async function fetchClasses(){
    const r = await axios.get(`${API}/api/classes`);
    setClasses(r.data);
    if(r.data.length) setSelectedClass(r.data[0].id);
  }
  async function fetchStudents(){
    const r = await axios.get(`${API}/api/students`);
    setStudents(r.data);
  }
  async function fetchSyllabus(){
    const r = await axios.get(`${API}/api/syllabus`);
    setSyllabus(r.data);
  }

  async function generateQr(){
    if(!selectedClass) return;
    const r = await axios.get(`${API}/api/class/${selectedClass}/qr`);
    setQrData(r.data);
  }

  async function simulateScan(studentId){
    if(!selectedClass) return alert('Select class first');
    // mark attendance with payload so backend validates expiry
    try {
      const resp = await axios.post(`${API}/api/attendance/mark`, {
        studentId,
        classId: selectedClass,
        method: 'qr',
        payload: qrData ? qrData.payload : null
      });
      alert('Attendance marked: ' + resp.data.timestamp);
      fetchStats();
    } catch(e){
      alert('Error: ' + (e.response?.data?.error || e.message));
    }
  }

  async function updateSyllabus(id, inc=1){
    const item = syllabus.find(s=>s.id===id);
    if(!item) return;
    const newCompleted = Math.min(item.total_units, item.completed_units + inc);
    await axios.post(`${API}/api/syllabus/${id}/update`, { completed_units: newCompleted });
    fetchSyllabus();
  }

  return (
    <div className="app">
      <aside className="sidebar">
        <div className="brand">SmartCurr</div>
        <nav className="menu">
          <div className="menu-item active">Dashboard</div>
          <div className="menu-item">Attendance</div>
          <div className="menu-item">Timetable</div>
          <div className="menu-item">Syllabus</div>
          <div className="menu-item">Students</div>
          <div className="menu-item">Settings</div>
        </nav>
      </aside>

      <main className="main">
        <header className="topbar">
          <h1>Dashboard — Smart Curriculum & Attendance</h1>
          <div className="profile">Admin</div>
        </header>

        <section className="cards">
          <div className="card"><div className="card-label">Total Students</div><div className="card-value">{stats.totalStudents}</div></div>
          <div className="card"><div className="card-label">Today's Present</div><div className="card-value">{stats.todaysPresent}</div></div>
          <div className="card"><div className="card-label">Avg Attendance</div><div className="card-value">{stats.avgAttendance}</div></div>
        </section>

        <section className="grid">
          <div className="panel attendance-panel">
            <h2>Mark Attendance (QR)</h2>
            <div style={{display:'flex',gap:12,alignItems:'center'}}>
              <select value={selectedClass || ''} onChange={e=>setSelectedClass(e.target.value)}>
                <option value="">Select class</option>
                {classes.map(c=> <option key={c.id} value={c.id}>{c.title} — {c.time}</option>)}
              </select>
              <button className="btn" onClick={generateQr}>Generate QR</button>
            </div>

            <div style={{marginTop:12,display:'flex',gap:20,alignItems:'center'}}>
              {qrData ? (
                <div>
                  <QRCode value={qrData.payload} size={160} />
                  <div style={{fontSize:12,marginTop:6}}>QR valid for 5 minutes</div>
                </div>
              ) : <div className="qr-placeholder">QR will appear here</div>}

              <div style={{flex:1}}>
                <h4>Students (click to simulate scan)</h4>
                <div style={{maxHeight:180,overflow:'auto'}}>
                  {students.map(s=>(
                    <div key={s.id} style={{padding:8,borderBottom:'1px solid #eee',display:'flex',justifyContent:'space-between'}}>
                      <div>{s.name} <small style={{color:'#888'}}>({s.roll})</small></div>
                      <button className="btn small" onClick={()=>simulateScan(s.id)}>Scan</button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <div className="panel timetable-panel">
            <h2>Today's Timetable</h2>
            <ul className="timetable-list">
              {classes.map(c=> <li key={c.id}><strong style={{width:70}}>{c.time}</strong><div>{c.title}</div></li>)}
            </ul>
          </div>
        </section>

        <section className="panel syllabus-panel">
          <h2>Syllabus Progress</h2>
          <div>
            {syllabus.map(s=> {
              const pct = Math.round((s.completed_units / s.total_units) * 100);
              return (
                <div key={s.id} style={{marginBottom:12}}>
                  <div style={{display:'flex',justifyContent:'space-between'}}>
                    <div><strong>{s.subject}</strong></div>
                    <div>{s.completed_units}/{s.total_units} ({pct}%)</div>
                  </div>
                  <div className="progress-wrap" style={{marginTop:8}}>
                    <div className="progress-bar" style={{width:pct + '%'}} />
                  </div>
                  <div style={{marginTop:6}}>
                    <button className="btn small" onClick={()=>updateSyllabus(s.id,1)}>+1 unit</button>
                    <button className="btn small" style={{marginLeft:8,background:'#999'}} onClick={()=>updateSyllabus(s.id,-1)}>-1 unit</button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <footer className="footer">Prototype UI — Smart Curriculum & Attendance</footer>
      </main>
    </div>
  );
}

export default App;
