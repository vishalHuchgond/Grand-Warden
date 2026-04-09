import React, { useState, useEffect } from 'react';
import { AlertTriangle, WifiOff, MapPin, Shield, Activity, Clock } from 'lucide-react';
import axios from 'axios';

const CriticalAlertsHistory = () => {
  const [alerts, setAlerts] = useState([]);
  const token = localStorage.getItem('token');

  useEffect(() => {
    fetchAlerts();
  }, []);

  const fetchAlerts = async () => {
    try {
      const res = await axios.get('/api/alerts', {
        headers: { Authorization: `Bearer ${token}` }
      });
      setAlerts(res.data);
    } catch (err) {
      console.error("Failed to fetch alerts");
    }
  };

  const getAlertIcon = (type) => {
    switch (type) {
      case 'sos': return AlertTriangle;
      case 'zone': return Shield;
      case 'connectivity': return WifiOff;
      default: return Activity;
    }
  };

  const getAlertColor = (status) => {
    switch (status) {
      case 'critical': return '239, 68, 68';
      case 'warning': return '245, 158, 11';
      default: return '16, 185, 129';
    }
  };

  return (
    <div style={{ padding: '20px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '25px' }}>
        <h2 style={{ fontSize: '1.2rem', fontWeight: '800' }}>Critical Alerts Log</h2>
        <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
          Showing historical alerts
        </div>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
        {alerts.length === 0 ? (
          <p style={{ textAlign: 'center', color: 'var(--text-muted)' }}>No critical alerts recorded.</p>
        ) : (
          alerts.map(alert => {
            const Icon = getAlertIcon(alert.type);
            const colorRgb = getAlertColor(alert.status);
            return (
              <div key={alert._id} className="glass" style={{ padding: '16px', borderRadius: '16px', border: '1px solid var(--border)', display: 'flex', gap: '15px', alignItems: 'center' }}>
                <div style={{ background: `rgba(${colorRgb}, 0.1)`, padding: '12px', borderRadius: '12px' }}>
                  <Icon size={24} color={`rgb(${colorRgb})`} />
                </div>
                
                <div style={{ flex: 1 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                    <span style={{ fontWeight: '700', fontSize: '1rem' }}>{alert.studentName}</span>
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '4px' }}>
                      <Clock size={12} /> {new Date(alert.timestamp).toLocaleString()}
                    </span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span style={{ fontSize: '0.7rem', fontWeight: '800', color: `rgb(${colorRgb})` }}>{alert.type.toUpperCase()}</span>
                    <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>• {alert.message}</span>
                  </div>
                </div>

                <div className="btn" style={{ padding: '6px 12px', fontSize: '0.75rem', background: 'var(--surface)', border: '1px solid var(--border)', opacity: 0.5 }}>
                  Logged
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};

export default CriticalAlertsHistory;
