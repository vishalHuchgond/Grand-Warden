import React, { useState, useEffect } from 'react';
import { User, Phone, MapPin, Droplets, Lock, Unlock, CheckCircle } from 'lucide-react';
import axios from 'axios';

const StudentProfile = ({ user }) => {
  const [isLocked, setIsLocked] = useState(user.isProfileLocked || false);
  const [formData, setFormData] = useState({
    fullName: user.name || '',
    roomNo: user.room || '',
    parentContact: user.contact || '',
    secondaryContact: '',
    bloodGroup: user.blood || '',
    hostelName: 'Grand Warden Hostel'
  });

  const token = localStorage.getItem('token');

  const handleUpdate = async (e) => {
    e.preventDefault();
    try {
      await axios.patch(`/api/users/${user._id}`, {
        room: formData.roomNo,
        blood: formData.bloodGroup,
        contact: formData.parentContact,
        isProfileLocked: true
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setIsLocked(true);
      console.log("Profile Updated and Locked.");
    } catch (err) {
      console.error("Failed to update profile");
    }
  };

  return (
    <div className="glass card" style={{ padding: '24px', margin: '0 8px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
        <h2 style={{ fontSize: '1.2rem', fontWeight: '800' }}>My Profile</h2>
        {isLocked ? (
          <div style={{ display: 'flex', alignItems: 'center', gap: '5px', color: 'var(--primary)', fontSize: '0.8rem', fontWeight: '700' }}>
            <Lock size={14} /> LOCKED BY SYSTEM
          </div>
        ) : (
          <div style={{ display: 'flex', alignItems: 'center', gap: '5px', color: 'var(--success)', fontSize: '0.8rem', fontWeight: '700' }}>
            <Unlock size={14} /> EDITABLE
          </div>
        )}
      </div>

      <form onSubmit={handleUpdate}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <label style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Full Name</label>
            <div className="flex-center" style={{ background: 'var(--background)', padding: '12px', borderRadius: '12px', border: '1px solid var(--border)' }}>
              <User size={18} style={{ marginRight: '10px', color: 'var(--primary)' }} />
              <input 
                type="text" 
                value={formData.fullName}
                onChange={(e) => setFormData({...formData, fullName: e.target.value})}
                disabled={isLocked}
                style={{ background: 'none', border: 'none', color: 'white', outline: 'none', width: '100%', cursor: isLocked ? 'not-allowed' : 'text' }} 
              />
            </div>
          </div>

          <div style={{ display: 'flex', gap: '16px' }}>
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <label style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Room No</label>
              <div className="flex-center" style={{ background: 'var(--background)', padding: '12px', borderRadius: '12px', border: '1px solid var(--border)' }}>
                <MapPin size={18} style={{ marginRight: '10px', color: 'var(--primary)' }} />
                <input 
                  type="text" 
                  value={formData.roomNo}
                  onChange={(e) => setFormData({...formData, roomNo: e.target.value})}
                  disabled={isLocked}
                  style={{ background: 'none', border: 'none', color: 'white', outline: 'none', width: '100%', cursor: isLocked ? 'not-allowed' : 'text' }} 
                />
              </div>
            </div>
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <label style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Blood Group</label>
              <div className="flex-center" style={{ background: 'var(--background)', padding: '12px', borderRadius: '12px', border: '1px solid var(--border)' }}>
                <Droplets size={18} style={{ marginRight: '10px', color: 'var(--danger)' }} />
                <input 
                  type="text" 
                  value={formData.bloodGroup}
                  onChange={(e) => setFormData({...formData, bloodGroup: e.target.value})}
                  disabled={isLocked}
                  style={{ background: 'none', border: 'none', color: 'white', outline: 'none', width: '100%', cursor: isLocked ? 'not-allowed' : 'text' }} 
                />
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <label style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Parent's Contact</label>
            <div className="flex-center" style={{ background: 'var(--background)', padding: '12px', borderRadius: '12px', border: '1px solid var(--border)' }}>
              <Phone size={18} style={{ marginRight: '10px', color: 'var(--success)' }} />
              <input 
                type="text" 
                value={formData.parentContact}
                onChange={(e) => setFormData({...formData, parentContact: e.target.value})}
                disabled={isLocked}
                style={{ background: 'none', border: 'none', color: 'white', outline: 'none', width: '100%', cursor: isLocked ? 'not-allowed' : 'text' }} 
              />
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <label style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Security Contact (Back-up)</label>
            <div className="flex-center" style={{ background: 'var(--background)', padding: '12px', borderRadius: '12px', border: '1px solid var(--border)' }}>
              <Phone size={18} style={{ marginRight: '10px', color: 'var(--warning)' }} />
              <input 
                type="text" 
                value={formData.secondaryContact}
                onChange={(e) => setFormData({...formData, secondaryContact: e.target.value})}
                disabled={isLocked}
                style={{ background: 'none', border: 'none', color: 'white', outline: 'none', width: '100%', cursor: isLocked ? 'not-allowed' : 'text' }} 
              />
            </div>
          </div>

          {!isLocked && (
            <button type="submit" className="btn btn-primary" style={{ width: '100%', marginTop: '10px', padding: '14px' }}>
              Confirm & Lock Profile
            </button>
          )}

          {isLocked && (
            <div className="flex-center" style={{ marginTop: '10px', padding: '14px', background: 'rgba(99, 102, 241, 0.1)', borderRadius: '12px', gap: '10px', color: 'var(--primary)' }}>
              <CheckCircle size={20} />
              <span style={{ fontWeight: '600' }}>Profile Verified & Locked</span>
            </div>
          )}

        </div>
      </form>

      <p style={{ marginTop: '20px', fontSize: '0.75rem', color: 'var(--text-muted)', textAlign: 'center' }}>
        * Only the Warden can modify these details after locking. Contact the administration for corrections.
      </p>
    </div>
  );
};

export default StudentProfile;
