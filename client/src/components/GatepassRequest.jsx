import React, { useState } from 'react';
import { Calendar, Clock, MapPin, Send, CheckCircle2, Clock3, XCircle } from 'lucide-react';
import axios from 'axios';

const GatepassRequest = () => {
  const [requests, setRequests] = useState([]);
  const [form, setForm] = useState({ destination: '', reason: '', date: '', time: '' });

  const token = localStorage.getItem('token');

  React.useEffect(() => {
    fetchHistory();
  }, []);

  const fetchHistory = async () => {
    try {
      const res = await axios.get('/api/gatepasses', {
        headers: { Authorization: `Bearer ${token}` }
      });
      setRequests(res.data);
    } catch (err) {
      console.error("Failed to fetch history");
    }
  };

  const handleRequest = async (e) => {
    e.preventDefault();
    try {
      const data = {
        reason: form.reason,
        fromDate: form.date,
        toDate: form.date, // Simplifying for demo
        destination: form.destination
      };
      await axios.post('/api/gatepasses', data, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setForm({ destination: '', reason: '', date: '', time: '' });
      fetchHistory();
      console.log("Leave Request sent via Database.");
    } catch (err) {
      console.error("Failed to submit request.");
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', padding: '0 8px' }}>
      
      {/* Request Form */}
      <div className="glass card" style={{ padding: '24px' }}>
        <h2 style={{ fontSize: '1.2rem', fontWeight: '800', marginBottom: '20px' }}>Request Gatepass</h2>
        <form onSubmit={handleRequest} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <label style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Destination</label>
            <div className="flex-center" style={{ background: 'var(--background)', padding: '12px', borderRadius: '12px', border: '1px solid var(--border)' }}>
              <MapPin size={18} style={{ marginRight: '10px', color: 'var(--primary)' }} />
              <input 
                type="text" 
                placeholder="Where are you going?"
                value={form.destination}
                onChange={(e) => setForm({...form, destination: e.target.value})}
                style={{ background: 'none', border: 'none', color: 'white', outline: 'none', width: '100%' }} 
                required
              />
            </div>
          </div>

          <div style={{ display: 'flex', gap: '16px' }}>
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <label style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Date</label>
              <div className="flex-center" style={{ background: 'var(--background)', padding: '12px', borderRadius: '12px', border: '1px solid var(--border)' }}>
                <Calendar size={18} style={{ marginRight: '10px', color: 'var(--primary)' }} />
                <input 
                  type="date" 
                  value={form.date}
                  onChange={(e) => setForm({...form, date: e.target.value})}
                  style={{ background: 'none', border: 'none', color: 'white', outline: 'none', width: '100%', colorScheme: 'dark' }} 
                  required
                />
              </div>
            </div>
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <label style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Time</label>
              <div className="flex-center" style={{ background: 'var(--background)', padding: '12px', borderRadius: '12px', border: '1px solid var(--border)' }}>
                <Clock size={18} style={{ marginRight: '10px', color: 'var(--primary)' }} />
                <input 
                  type="time" 
                  value={form.time}
                  onChange={(e) => setForm({...form, time: e.target.value})}
                  style={{ background: 'none', border: 'none', color: 'white', outline: 'none', width: '100%', colorScheme: 'dark' }} 
                  required
                />
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <label style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Reason for Leave</label>
            <textarea 
              rows="3"
              placeholder="Provide a brief reason..."
              value={form.reason}
              onChange={(e) => setForm({...form, reason: e.target.value})}
              style={{ background: 'var(--background)', border: '1px solid var(--border)', borderRadius: '12px', padding: '12px', color: 'white', outline: 'none', resize: 'none' }}
              required
            ></textarea>
          </div>

          <button type="submit" className="btn btn-primary" style={{ width: '100%', padding: '14px', gap: '10px' }}>
            <Send size={18} /> Send Approval Request
          </button>
        </form>
      </div>

      {/* History List */}
      <div className="glass card" style={{ padding: '24px' }}>
        <h2 style={{ fontSize: '1.2rem', fontWeight: '800', marginBottom: '20px' }}>Pass History</h2>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {requests.map(req => (
            <div key={req._id} style={{ background: 'var(--background)', padding: '16px', borderRadius: '16px', border: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <div style={{ fontWeight: '700', marginBottom: '4px' }}>{req.destination || 'Unspecified'}</div>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{req.fromDate} • {req.reason}</div>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                {req.status === 'approved' && <><CheckCircle2 size={16} color="var(--success)" /><span style={{ color: 'var(--success)', fontWeight: '700', fontSize: '0.8rem' }}>APPROVED</span></>}
                {req.status === 'pending' && <><Clock3 size={16} color="var(--warning)" /><span style={{ color: 'var(--warning)', fontWeight: '700', fontSize: '0.8rem' }}>PENDING</span></>}
                {req.status === 'rejected' && <><XCircle size={16} color="var(--danger)" /><span style={{ color: 'var(--danger)', fontWeight: '700', fontSize: '0.8rem' }}>REJECTED</span></>}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default GatepassRequest;
