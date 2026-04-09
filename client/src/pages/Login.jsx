import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Shield, User, Lock, Mail } from 'lucide-react';
import axios from 'axios';

const Login = () => {
  const [isLogin, setIsLogin] = useState(true);
  const [role, setRole] = useState('student'); // 'student' or 'warden'
  const navigate = useNavigate();

  const [formData, setFormData] = useState({ uid: '', password: '', name: '' });
  const [error, setError] = useState('');

  const handleAuth = async (e) => {
    e.preventDefault();
    setError('');
    try {
      if (isLogin) {
        const res = await axios.post('/api/auth/login', {
          uid: formData.uid,
          password: formData.password
        });
        localStorage.setItem('token', res.data.token);
        localStorage.setItem('user', JSON.stringify(res.data.user));
        navigate(res.data.role === 'warden' ? '/warden' : '/student');
      } else {
        const res = await axios.post('/api/auth/register', {
          uid: formData.uid,
          password: formData.password,
          name: formData.name,
          role: role
        });
        localStorage.setItem('token', res.data.token);
        localStorage.setItem('user', JSON.stringify(res.data.user));
        navigate(res.data.role === 'warden' ? '/warden' : '/student');
      }
    } catch (err) {
      setError(err.response?.data?.message || (isLogin ? 'Login failed' : 'Registration failed'));
    }
  };

  return (
    <div className="flex-center" style={{ minHeight: '100vh', padding: '20px' }}>
      <div className="glass card" style={{ width: '100%', maxWidth: '400px' }}>
        <div style={{ textAlign: 'center', marginBottom: '30px' }}>
          <Shield size={48} color="var(--primary)" style={{ marginBottom: '10px' }} />
          <h1 style={{ fontSize: '1.8rem', fontWeight: '800' }}>Grand Warden</h1>
          <p style={{ color: 'var(--text-muted)' }}>HOSTEL SAFETY SYSTEM</p>
        </div>

        <div className="flex-center" style={{ gap: '10px', marginBottom: '24px', background: 'var(--background)', padding: '5px', borderRadius: '12px' }}>
          <button 
            className={`btn ${role === 'student' ? 'btn-primary' : ''}`} 
            style={{ flex: 1, padding: '8px' }}
            onClick={() => setRole('student')}
          >
            Student
          </button>
          <button 
            className={`btn ${role === 'warden' ? 'btn-primary' : ''}`} 
            style={{ flex: 1, padding: '8px' }}
            onClick={() => setRole('warden')}
          >
            Warden
          </button>
        </div>

        {error && <p style={{ color: 'var(--danger)', textAlign: 'center', marginBottom: '15px', fontSize: '0.85rem' }}>{error}</p>}

        <form onSubmit={handleAuth}>
          {!isLogin && (
            <>
              <div style={{ marginBottom: '16px' }}>
                <label style={{ display: 'block', marginBottom: '8px', fontSize: '0.9rem' }}>Full Name</label>
                <div style={{ display: 'flex', alignItems: 'center', background: 'var(--background)', padding: '12px', borderRadius: '12px' }}>
                  <User size={18} style={{ marginRight: '10px', color: 'var(--text-muted)' }} />
                  <input 
                    type="text" 
                    placeholder="Enter your name" 
                    value={formData.name}
                    onChange={(e) => setFormData({...formData, name: e.target.value})}
                    style={{ background: 'none', border: 'none', color: 'white', outline: 'none', width: '100%' }} 
                    required
                  />
                </div>
              </div>
            </>
          )}

          <div style={{ marginBottom: '16px' }}>
            <label style={{ display: 'block', marginBottom: '8px', fontSize: '0.9rem' }}>{role === 'student' ? 'Student ID' : 'Warden ID'}</label>
            <div style={{ display: 'flex', alignItems: 'center', background: 'var(--background)', padding: '12px', borderRadius: '12px' }}>
              <Mail size={18} style={{ marginRight: '10px', color: 'var(--text-muted)' }} />
              <input 
                type="text" 
                placeholder="Enter your ID" 
                value={formData.uid}
                onChange={(e) => setFormData({...formData, uid: e.target.value})}
                style={{ background: 'none', border: 'none', color: 'white', outline: 'none', width: '100%' }} 
                required 
              />
            </div>
          </div>

          <div style={{ marginBottom: '24px' }}>
            <label style={{ display: 'block', marginBottom: '8px', fontSize: '0.9rem' }}>Password</label>
            <div style={{ display: 'flex', alignItems: 'center', background: 'var(--background)', padding: '12px', borderRadius: '12px' }}>
              <Lock size={18} style={{ marginRight: '10px', color: 'var(--text-muted)' }} />
              <input 
                type="password" 
                placeholder="••••••••" 
                value={formData.password}
                onChange={(e) => setFormData({...formData, password: e.target.value})}
                style={{ background: 'none', border: 'none', color: 'white', outline: 'none', width: '100%' }} 
                required 
              />
            </div>
          </div>

          <button type="submit" className="btn btn-primary" style={{ width: '100%', padding: '14px' }}>
            {isLogin ? 'Login' : 'Create Account'}
          </button>
        </form>

        <p style={{ textAlign: 'center', marginTop: '20px', fontSize: '0.9rem', color: 'var(--text-muted)' }}>
          {isLogin ? "Don't have an account?" : "Already have an account?"}
          <span 
            onClick={() => setIsLogin(!isLogin)} 
            style={{ color: 'var(--primary)', cursor: 'pointer', marginLeft: '5px', fontWeight: '600' }}
          >
            {isLogin ? 'Create it' : 'Login here'}
          </span>
        </p>
      </div>
    </div>
  );
};

export default Login;
