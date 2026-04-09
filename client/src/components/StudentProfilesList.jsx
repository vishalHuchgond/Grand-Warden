import React, { useState, useEffect } from 'react';
import { User, Edit3, Save, X as XIcon, Phone, Shield, Search } from 'lucide-react';
import axios from 'axios';

const StudentProfilesList = () => {
  const [students, setStudents] = React.useState([]);
  const [editingStudent, setEditingStudent] = React.useState(null);
  const token = localStorage.getItem('token');

  React.useEffect(() => {
    fetchStudents();
  }, []);

  const fetchStudents = async () => {
    try {
      const res = await axios.get('/api/users?role=student', {
        headers: { Authorization: `Bearer ${token}` }
      });
      setStudents(res.data);
    } catch (err) {
      console.error("Failed to fetch students");
    }
  };

  const startEdit = (student) => {
    setEditingStudent({ ...student });
  };

  const saveEdit = async () => {
    try {
      const res = await axios.patch(`/api/users/${editingStudent._id}`, editingStudent, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setStudents(prev => prev.map(s => s._id === res.data._id ? res.data : s));
      setEditingStudent(null);
      console.log("Student Profile Updated.");
    } catch (err) {
      console.error("Failed to update profile");
    }
  };

  const handleDelete = async (id) => {
    if (window.confirm("Are you sure you want to remove this student permanently?")) {
      try {
        await axios.delete(`/api/users/${id}`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        setStudents(prev => prev.map(s => s._id === id ? { ...s, deletedStatus: true } : s).filter(s => !s.deletedStatus));
        // Simple client-side filter
        setStudents(prev => prev.filter(s => s._id !== id));
      } catch (err) {
        console.error("Failed to delete student");
      }
    }
  };

  return (
    <div style={{ padding: '20px', position: 'relative', height: '100%' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
        <h2 style={{ fontSize: '1.2rem', fontWeight: '800' }}>Student Directory</h2>
        <div style={{ display: 'flex', background: 'var(--background)', padding: '8px 12px', borderRadius: '10px', border: '1px solid var(--border)' }}>
          <Search size={18} style={{ marginRight: '8px', color: 'var(--text-muted)' }} />
          <input type="text" placeholder="Search students..." style={{ background: 'none', border: 'none', color: 'white', outline: 'none', fontSize: '0.85rem' }} />
        </div>
      </div>

      <div className="glass" style={{ overflow: 'hidden', borderRadius: '16px', border: '1px solid var(--border)' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
          <thead style={{ background: 'rgba(99, 102, 241, 0.1)', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
            <tr>
               <th style={{ padding: '15px' }}>NAME</th>
               <th style={{ padding: '15px' }}>STUDENT ID</th>
               <th style={{ padding: '15px' }}>ROOM</th>
               <th style={{ padding: '15px' }}>CONTACT</th>
               <th style={{ padding: '15px' }}>STATUS</th>
               <th style={{ padding: '15px' }}>ACTIONS</th>

            </tr>
          </thead>
          <tbody style={{ fontSize: '0.9rem' }}>
            {students.map(s => (
              <tr key={s._id} style={{ borderBottom: '1px solid var(--border)' }}>
                <td style={{ padding: '15px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <div style={{ width: '32px', height: '32px', borderRadius: '50%', background: 'var(--surface)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <User size={16} color="var(--primary)" />
                    </div>
                    <span style={{ fontWeight: '600' }}>{s.name}</span>
                  </div>
                </td>
                 <td style={{ padding: '15px' }}>
                   <span style={{ color: 'var(--primary)', fontWeight: '700', fontSize: '0.8rem' }}>{s.uid}</span>
                 </td>
                 <td style={{ padding: '15px' }}>{s.room}</td>

                <td style={{ padding: '15px', color: 'var(--text-muted)' }}>{s.contact}</td>
                <td style={{ padding: '15px' }}>
                  <span style={{ 
                    padding: '4px 10px', 
                    borderRadius: '20px', 
                    fontSize: '0.7rem', 
                    fontWeight: '700',
                    background: s.status === 'Active' ? 'rgba(16, 185, 129, 0.1)' : 'rgba(239, 68, 68, 0.1)',
                    color: s.status === 'Active' ? 'var(--success)' : 'var(--danger)'
                  }}>
                    {(s.status || 'Active').toUpperCase()}

                  </span>
                </td>
                <td style={{ padding: '15px' }}>
                  <div style={{ display: 'flex', gap: '8px' }}>
                    <button 
                      onClick={() => startEdit(s)}
                      className="btn" style={{ padding: '6px 12px', background: 'rgba(99, 102, 241, 0.1)', border: '1px solid var(--primary)', color: 'var(--primary)', fontSize: '0.75rem', borderRadius: '8px' }}>
                      <Edit3 size={14} style={{ marginRight: '5px' }} /> EDIT
                    </button>
                    <button 
                      onClick={() => handleDelete(s._id)}
                      className="btn" style={{ padding: '6px', background: 'rgba(239, 68, 68, 0.1)', border: '1px solid var(--danger)', color: 'var(--danger)', borderRadius: '8px' }}>
                      <XIcon size={16} />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Advanced Edit Modal */}
      {editingStudent && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.8)', backdropFilter: 'blur(5px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 2000 }}>
          <div className="glass" style={{ width: '100%', maxWidth: '450px', padding: '30px', borderRadius: '24px', border: '1px solid var(--primary)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '25px' }}>
              <h3 style={{ fontSize: '1.2rem', fontWeight: '800' }}>Edit Student Profile</h3>
              <XIcon size={24} style={{ cursor: 'pointer' }} onClick={() => setEditingStudent(null)} />
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
              <div>
                <label style={{ fontSize: '0.8rem', color: 'var(--text-muted)', display: 'block', marginBottom: '5px' }}>Full Name</label>
                <input 
                  type="text" 
                  value={editingStudent.name} 
                  onChange={(e) => setEditingStudent({...editingStudent, name: e.target.value})}
                  style={{ width: '100%', background: 'var(--background)', border: '1px solid var(--border)', color: 'white', padding: '12px', borderRadius: '10px' }}
                />
              </div>

              <div style={{ display: 'flex', gap: '10px' }}>
                <div style={{ flex: 1 }}>
                  <label style={{ fontSize: '0.8rem', color: 'var(--text-muted)', display: 'block', marginBottom: '5px' }}>Room No</label>
                  <input 
                    type="text" 
                    value={editingStudent.room} 
                    onChange={(e) => setEditingStudent({...editingStudent, room: e.target.value})}
                    style={{ width: '100%', background: 'var(--background)', border: '1px solid var(--border)', color: 'white', padding: '12px', borderRadius: '10px' }}
                  />
                </div>
                <div style={{ flex: 1 }}>
                  <label style={{ fontSize: '0.8rem', color: 'var(--text-muted)', display: 'block', marginBottom: '5px' }}>Blood Group</label>
                  <input 
                    type="text" 
                    value={editingStudent.blood} 
                    onChange={(e) => setEditingStudent({...editingStudent, blood: e.target.value})}
                    style={{ width: '100%', background: 'var(--background)', border: '1px solid var(--border)', color: 'white', padding: '12px', borderRadius: '10px' }}
                  />
                </div>
              </div>

              <div>
                <label style={{ fontSize: '0.8rem', color: 'var(--text-muted)', display: 'block', marginBottom: '5px' }}>Contact Number</label>
                <input 
                  type="text" 
                  value={editingStudent.contact} 
                  onChange={(e) => setEditingStudent({...editingStudent, contact: e.target.value})}
                  style={{ width: '100%', background: 'var(--background)', border: '1px solid var(--border)', color: 'white', padding: '12px', borderRadius: '10px' }}
                />
              </div>

              <div style={{ display: 'flex', gap: '10px', marginTop: '10px' }}>
                <button onClick={() => setEditingStudent(null)} className="btn" style={{ flex: 1, background: 'rgba(239, 68, 68, 0.1)', color: 'var(--danger)', border: '1px solid var(--danger)' }}>Cancel</button>
                <button onClick={saveEdit} className="btn btn-primary" style={{ flex: 2 }}>Save Changes</button>
              </div>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};

export default StudentProfilesList;
