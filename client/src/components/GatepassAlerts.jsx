import React, { useState, useEffect } from 'react';
import { Check, X as XIcon, Clock, User, MapPin, Calendar, FileText } from 'lucide-react';
import axios from 'axios';

const GatepassAlerts = () => {
  const [pendingRequests, setPendingRequests] = useState([]);
  const token = localStorage.getItem('token');

  React.useEffect(() => {
    fetchPending();
  }, []);

  const fetchPending = async () => {
    try {
      const res = await axios.get('/api/gatepasses', {
        headers: { Authorization: `Bearer ${token}` }
      });
      setPendingRequests(res.data.filter(r => r.status === 'pending'));
    } catch (err) {
      console.error("Failed to fetch pending requests");
    }
  };

  const handleAction = async (id, status) => {
    try {
      await axios.patch(`/api/gatepasses/${id}`, { status: status.toLowerCase() }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      fetchPending();
      console.log(`Request ${status} successfully.`);
    } catch (err) {
      console.error("Failed to update status.");
    }
  };

  return (
    <div style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
      <h2 style={{ fontSize: '1.2rem', fontWeight: '800', borderBottom: '1px solid var(--border)', paddingBottom: '15px' }}>
        Pending Gatepass Approvals
      </h2>

      {pendingRequests.length === 0 ? (
        <div className="flex-center" style={{ height: '200px', flexDirection: 'column', color: 'var(--text-muted)' }}>
          <Clock size={48} style={{ marginBottom: '10px', opacity: 0.3 }} />
          <p>No pending requests at the moment</p>
        </div>
      ) : (
        pendingRequests.map(req => (
          <div key={req._id} className="glass" style={{ padding: '20px', borderRadius: '16px', border: '1px solid var(--border)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '15px' }}>
              <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
                <div style={{ width: '40px', height: '40px', borderRadius: '50%', background: 'var(--primary)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <User color="white" size={20} />
                </div>
                <div>
                  <h3 style={{ fontSize: '1rem', fontWeight: '700' }}>{req.student?.name}</h3>
                  <span style={{ fontSize: '0.75rem', padding: '2px 8px', borderRadius: '10px', background: 'rgba(99, 102, 241, 0.2)', color: 'var(--primary)', fontWeight: '700' }}>
                    LEAVE
                  </span>
                </div>
              </div>
              <div style={{ display: 'flex', gap: '10px' }}>
                <button
                  onClick={() => handleAction(req._id, 'Approved')}
                  className="btn" style={{ background: 'var(--success)', padding: '8px 16px', borderRadius: '10px', color: 'white' }}
                >
                  <Check size={18} /> Approve
                </button>
                <button
                  onClick={() => handleAction(req._id, 'Rejected')}
                  className="btn" style={{ background: 'rgba(239, 68, 68, 0.1)', border: '1px solid var(--danger)', color: 'var(--danger)', padding: '8px 16px', borderRadius: '10px' }}
                >
                  <XIcon size={18} /> Reject
                </button>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <MapPin size={16} color="var(--primary)" />
                <span>To: {req.destination}</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Calendar size={16} color="var(--primary)" />
                <span>On: {req.fromDate}</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', gridColumn: 'span 2' }}>
                <FileText size={16} color="var(--primary)" />
                <span>Reason: {req.reason}</span>
              </div>
            </div>
          </div>
        ))
      )}
    </div>
  );
};

export default GatepassAlerts;
