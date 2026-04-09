import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { MapContainer, TileLayer, Marker, Popup, Circle, useMap } from 'react-leaflet';

import axios from 'axios';
import { MapPin, Bell, User, Ticket, Navigation, Battery, Shield, ShieldCheck, ShieldAlert } from 'lucide-react';
import StudentProfile from '../components/StudentProfile';
import GatepassRequest from '../components/GatepassRequest';
import 'leaflet/dist/leaflet.css';
import io from 'socket.io-client';

const socket = io();

// Map Controller for smooth navigation
const MapController = ({ center, zoom }) => {
  const map = useMap();
  useEffect(() => {
    if (center && center[0] && center[1]) {
      map.flyTo(center, zoom, { animate: true, duration: 1.5 });
    }
  }, [center, zoom, map]);
  return null;
};

// Haversine Distance Formula (Meters)

const getDistance = (lat1, lon1, lat2, lon2) => {
  const R = 6371e3; // Earth radius in meters
  const φ1 = lat1 * Math.PI / 180;
  const φ2 = lat2 * Math.PI / 180;
  const Δφ = (lat2 - lat1) * Math.PI / 180;
  const Δλ = (lon2 - lon1) * Math.PI / 180;

  const a = Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
            Math.cos(φ1) * Math.cos(φ2) *
            Math.sin(Δλ / 2) * Math.sin(Δλ / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return R * c;
};

const StudentDashboard = () => {

  const [activeTab, setActiveTab] = useState('home'); // home, gatepass, profile, alerts
  const [status, setStatus] = useState('Secure'); // Secure, Warning, Danger
  const [zone, setZone] = useState('Hostel'); // Hostel, Inside Zone, Outside Zone
  const [location, setLocation] = useState({ lat: 28.6139, lng: 77.2090, address: 'Initializing GPS...' });
  const [battery, setBattery] = useState(100);
  const [lastSosTap, setLastSosTap] = useState(0);
  const [sosActive, setSosActive] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [fence, setFence] = useState({ center: [28.6139, 77.2090], radius: 500 });
  const navigate = useNavigate();


  // Student Data from localStorage
  const userStr = localStorage.getItem('user');
  const user = userStr ? JSON.parse(userStr) : null;
  const token = localStorage.getItem('token');

  useEffect(() => {
    if (!user) {
      navigate('/');
      return;
    }
    if (user.role !== 'student') {
      console.warn("Security: Redirecting to login due to role mismatch.");
      navigate('/'); 
    }
    // Register socket
    socket.emit('register', { studentId: user._id, studentName: user.name });
  }, [user, navigate]);


  useEffect(() => {
    // 1. Watch Location
    const watchId = navigator.geolocation.watchPosition(
      (position) => {
        const newLoc = { 
          lat: position.coords.latitude, 
          lng: position.coords.longitude,
          address: 'Tracking Live Position' 
        };
        setLocation(newLoc);
      },
      (err) => console.error("Geolocation Error:", err),
      { enableHighAccuracy: true }
    );

    // 2. Battery Monitoring
    if (navigator.getBattery) {
      navigator.getBattery().then(bat => {
        setBattery(Math.round(bat.level * 100));
        bat.addEventListener('levelchange', () => {
          setBattery(Math.round(bat.level * 100));
        });
      });
    }

    // 3. Periodic Socket Broadcast (Every 10 seconds)
    const broadcastInterval = setInterval(() => {
      if (location.lat && user._id) {
        socket.emit('location-update', {
          studentId: user._id,
          studentName: user.name,
          lat: location.lat,
          lng: location.lng,
          battery: battery,
          zone: zone,
          status: status
        });
      }
    }, 10000);

    // 4. Fetch Notifications
    const fetchNotifications = async () => {
      try {
        const res = await axios.get('/api/notifications', {
          headers: { Authorization: `Bearer ${token}` }
        });
        setNotifications(res.data);
      } catch (err) {
        console.error("Failed to fetch notifications");
      }
    };
    fetchNotifications();
    
    // 5. Fetch Fence Settings
    const fetchSettings = async () => {
      try {
        const res = await axios.get('/api/settings');
        if (res.data) {
          setFence({
            center: res.data.fenceCenter,
            radius: res.data.fenceRadius
          });
        }
      } catch (err) {
        console.error("Failed to fetch settings");
      }
    };
    fetchSettings();


    socket.on('new-notification', (notif) => {
      setNotifications(prev => [notif, ...prev]);
    });

    return () => {
      navigator.geolocation.clearWatch(watchId);
      clearInterval(broadcastInterval);
      socket.off('new-notification');
    };
  }, [location, battery, zone, status, user._id, user.name]);

  // Geofencing Logic
  useEffect(() => {
    if (location.lat && fence.center) {
      const distance = getDistance(location.lat, location.lng, fence.center[0], fence.center[1]);
      
      if (distance > fence.radius) {
        setZone('Outside Zone');
        setStatus('Danger');
      } else if (distance < 50) {
        setZone('Hostel');
        setStatus('Secure');
      } else {
        setZone('Inside Zone');
        setStatus('Secure');
      }
    }
  }, [location, fence]);


  const handleSosClick = () => {
    const now = Date.now();
    if (now - lastSosTap < 300) {
      // Double tap detected
      triggerSos();
    } else {
      setLastSosTap(now);
    }
  };

  const triggerSos = () => {
    setSosActive(true);
    setStatus('Danger');
    console.log("SOS Sent to Warden!");
    // Emit real socket event
    socket.emit('sos-triggered', {
      studentId: user._id,
      studentName: user.name,
      lat: location.lat,
      lng: location.lng
    });
    setTimeout(() => {
      socket.emit('sos-terminated', {
        studentId: user._id,
        studentName: user.name
      });
      setSosActive(false);
      setStatus('Secure');
    }, 5000);
  };


  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100vh', padding: '16px', gap: '16px', margin: '0 250px' }}>
      {/* Header Info */}
      <div className="glass flex-center" style={{ padding: '15px', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          {status === 'Secure' ? <ShieldCheck color="var(--primary)" /> : <ShieldAlert color="var(--danger)" />}
          <div>
            <h2 style={{ fontSize: '1.2rem', fontWeight: '800', color: 'var(--primary)' }}>Student Dashboard</h2>
            <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>GRAND WARDEN SECURE</p>
          </div>
        </div>
        <div style={{ textAlign: 'right' }}>
          <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Battery</p>
          <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
            <Battery size={16} color={battery > 20 ? "var(--success)" : "var(--danger)"} />
            <span style={{ fontWeight: '600' }}>{battery}%</span>
          </div>
        </div>
      </div>

      {/* Main Content Area */}
      <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '16px' }}>
        {activeTab === 'home' && (
          <>
            {/* Map Container */}
            <div className="glass" style={{ flex: 1, minHeight: '300px', overflow: 'hidden', position: 'relative' }}>
              <MapContainer 
                center={(!isNaN(location.lat) && !isNaN(location.lng)) ? [location.lat, location.lng] : [28.6139, 77.2090]} 
                zoom={15} 
                style={{ height: '100%', width: '100%' }}
              >
                 <TileLayer 
                   url="https://{s}.google.com/vt/lyrs=y&x={x}&y={y}&z={z}"

                   subdomains={['mt0', 'mt1', 'mt2', 'mt3']}
                   attribution='&copy; Google Maps'
                 />

                <MapController 
                  center={zone === 'Outside Zone' ? [location.lat, location.lng] : fence.center} 
                  zoom={zone === 'Outside Zone' ? 17 : 15} 
                />



                 {!isNaN(location.lat) && !isNaN(location.lng) && (
                   <Marker position={[location.lat, location.lng]}>
                     <Popup>You are here</Popup>
                   </Marker>
                 )}
                 <Circle 
                    center={fence.center} 
                    radius={fence.radius} 
                    pathOptions={{ color: '#2563eb', fillColor: '#2563eb', fillOpacity: 0.15, weight: 2 }} 
                  />


              </MapContainer>
              <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, height: '100px', background: 'linear-gradient(to top, var(--background), transparent)', pointerEvents: 'none', zIndex: 1000 }}></div>
            </div>

            {/* Status Indicators */}
            <div className="flex-center" style={{ gap: '10px' }}>
              <div className="glass flex-center" style={{ flex: 1, padding: '12px', gap: '8px', border: zone === 'Hostel' ? '1px solid var(--primary)' : '1px solid var(--border)' }}>
                <Shield size={16} color={zone === 'Hostel' ? 'var(--primary)' : 'var(--text-muted)'} />
                <span style={{ fontSize: '0.9rem' }}>Hostel</span>
              </div>
               <div className="glass flex-center" style={{ flex: 1, padding: '12px', gap: '8px', border: zone === 'Outside Zone' ? '1px solid var(--danger)' : '1px solid var(--border)' }}>
                 <ShieldAlert size={16} color={zone === 'Outside Zone' ? 'var(--danger)' : 'var(--text-muted)'} />
                 <span style={{ fontSize: '0.9rem' }}>Outside Zone</span>
               </div>

            </div>

            {/* Location Bar */}
            <div className="glass" style={{ padding: '12px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '8px' }}>
                <MapPin size={18} color="var(--primary)" />
                <span style={{ fontSize: '0.9rem', fontWeight: '500' }}>{location.address}</span>
              </div>
              <div style={{ display: 'flex', gap: '20px', fontSize: '0.8rem', color: 'var(--text-muted)', marginLeft: '28px' }}>
                <span>Lat: {location.lat.toFixed(4)}</span>
                <span>Lng: {location.lng.toFixed(4)}</span>
              </div>
            </div>

            {/* SOS Button */}
            <div className="flex-center" style={{ padding: '20px 0' }}>
              <button 
                className="btn btn-sos" 
                onClick={handleSosClick}
                style={{ 
                  transform: sosActive ? 'scale(1.2)' : 'scale(1)',
                  filter: sosActive ? 'brightness(1.5)' : 'none'
                }}
              >
                SOS
              </button>
            </div>
          </>
        )}

        {activeTab === 'profile' && <StudentProfile user={user} />}
        {activeTab === 'gatepass' && <GatepassRequest />}
        {activeTab === 'alerts' && (
          <div className="glass card" style={{ padding: '24px' }}>
            <h2 style={{ fontSize: '1.2rem', fontWeight: '800', marginBottom: '20px' }}>Broadcast History</h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {notifications.length === 0 ? (
                <p style={{ textAlign: 'center', color: 'var(--text-muted)' }}>No broadcasts yet.</p>
              ) : (
                notifications.map(n => (
                  <div key={n._id} style={{ background: 'var(--background)', padding: '16px', borderRadius: '16px', border: '1px solid var(--border)' }}>
                    <p style={{ fontSize: '0.9rem', marginBottom: '8px' }}>{n.message}</p>
                    <div style={{ fontSize: '0.75rem', color: 'var(--primary)', fontWeight: '700' }}>{n.day} • {n.time}</div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </div>

      {/* Bottom Nav Footer */}
      <div className="glass flex-center" style={{ padding: '12px', justifyContent: 'space-around', borderRadius: '24px' }}>
        <div 
          onClick={() => setActiveTab('home')}
          className="flex-center" 
          style={{ flexDirection: 'column', gap: '4px', cursor: 'pointer', color: activeTab === 'home' ? 'var(--primary)' : 'var(--text-muted)' }}
        >
          <Navigation size={24} />
          <span style={{ fontSize: '0.7rem' }}>Home</span>
        </div>
        <div 
          onClick={() => setActiveTab('gatepass')}
          className="flex-center" 
          style={{ flexDirection: 'column', gap: '4px', cursor: 'pointer', color: activeTab === 'gatepass' ? 'var(--primary)' : 'var(--text-muted)' }}
        >
          <Ticket size={24} />
          <span style={{ fontSize: '0.7rem' }}>Gatepass</span>
        </div>
        <div 
          onClick={() => setActiveTab('alerts')}
          className="flex-center" 
          style={{ flexDirection: 'column', gap: '4px', cursor: 'pointer', color: activeTab === 'alerts' ? 'var(--primary)' : 'var(--text-muted)' }}
        >
          <Bell size={24} />
          <span style={{ fontSize: '0.7rem' }}>Notifications</span>
        </div>
        <div 
          onClick={() => setActiveTab('profile')}
          className="flex-center" 
          style={{ flexDirection: 'column', gap: '4px', cursor: 'pointer', color: activeTab === 'profile' ? 'var(--primary)' : 'var(--text-muted)' }}
        >
          <User size={24} />
          <span style={{ fontSize: '0.7rem' }}>Profile</span>
        </div>
      </div>
    </div>
  );
};

export default StudentDashboard;
