import React, { useState, useEffect } from 'react';
import { Radio, Send, Clock, X as XIcon } from 'lucide-react';
import axios from 'axios';
import io from 'socket.io-client';

const socket = io('');

const BroadcastCenter = () => {
  const [broadcasts, setBroadcasts] = React.useState([]);
  const [newBroadcast, setNewBroadcast] = React.useState('');
  const token = localStorage.getItem('token');

  React.useEffect(() => {
    fetchHistory();
    socket.on('new-notification', (notif) => {
      setBroadcasts(prev => [notif, ...prev]);
    });
    return () => socket.off('new-notification');
  }, []);

  const fetchHistory = async () => {
    try {
      const res = await axios.get('/api/notifications', {
        headers: { Authorization: `Bearer ${token}` }
      });
      setBroadcasts(res.data);
    } catch (err) {
      console.error("Failed to fetch broadcast history");
    }
  };

  const handleBroadcast = async () => {
    if (!newBroadcast.trim()) return;
    const now = new Date();
    const days = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
    
    const data = {
      message: newBroadcast,
      day: days[now.getDay()],
      time: now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    try {
      await axios.post('/api/notifications', data, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setNewBroadcast('');
      console.log("Broadcast sent via API!");
    } catch (err) {
      console.error("Failed to send broadcast.");
    }
  };

  const handleDeleteNotification = async (id) => {
    try {
      await axios.delete(`/api/notifications/${id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setBroadcasts(prev => prev.filter(b => b._id !== id));
    } catch (err) {
      console.error("Failed to delete notification");
    }
  };

  return (
    <div style={{ padding: '20px', height: '100%', overflowY: 'auto' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '20px' }}>
        <Radio size={24} color="var(--primary)" />
        <h2 style={{ fontSize: '1.2rem', fontWeight: '800' }}>Notification Broadcast</h2>
      </div>

      <div className="glass" style={{ padding: '25px', borderRadius: '24px', background: 'rgba(99, 102, 241, 0.05)', border: '1px solid rgba(99, 102, 241, 0.2)' }}>
        <div style={{ display: 'flex', gap: '15px' }}>
          <textarea 
            placeholder="Type a message to broadcast to all students..."
            value={newBroadcast}
            onChange={(e) => setNewBroadcast(e.target.value)}
            style={{ 
              flex: 1, 
              background: 'var(--background)', 
              border: '1px solid var(--border)', 
              color: 'white', 
              padding: '15px', 
              borderRadius: '16px', 
              resize: 'none', 
              height: '100px',
              fontSize: '0.9rem',
              outline: 'none'
            }}
          />
          <button 
            onClick={handleBroadcast}
            className="btn btn-primary" 
            style={{ width: '150px', display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: '8px' }}
          >
            <Send size={24} />
            <span>SEND ALL</span>
          </button>
        </div>

        <div style={{ marginTop: '30px' }}>
          <h4 style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '15px', textTransform: 'uppercase', letterSpacing: '1px' }}>Broadcast History</h4>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {broadcasts.map(b => (
              <div key={b._id || b.id} className="card" style={{ background: 'var(--surface)', borderRadius: '15px', padding: '15px', border: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div style={{ flex: 1, marginRight: '20px' }}>
                  <p style={{ fontSize: '0.9rem', fontWeight: '500' }}>{b.message}</p>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
                  <div style={{ textAlign: 'right', minWidth: '100px' }}>
                    <div style={{ fontSize: '0.75rem', fontWeight: '700', color: 'var(--primary)' }}>{b.day.toUpperCase()}</div>
                    <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: '4px' }}>
                      <Clock size={10} /> {b.time}
                    </div>
                  </div>
                  <button 
                    onClick={() => handleDeleteNotification(b._id)}
                    className="btn" style={{ padding: '6px', background: 'rgba(239, 68, 68, 0.1)', color: 'var(--danger)', borderRadius: '8px', border: 'none' }}>
                    <XIcon size={16} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default BroadcastCenter;
