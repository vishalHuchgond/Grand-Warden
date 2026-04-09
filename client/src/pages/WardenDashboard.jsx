import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { MapContainer, TileLayer, Marker, Popup, Circle, ZoomControl, useMap, useMapEvents } from 'react-leaflet';

import { Shield, Map as MapIcon, Users, Bell, AlertTriangle, Clock, Battery, MapPin, Search, Plus, Save, LogOut, Radio, X as XIcon } from 'lucide-react';
import StudentProfilesList from '../components/StudentProfilesList';
import BroadcastCenter from '../components/BroadcastCenter';
import GatepassAlerts from '../components/GatepassAlerts';
import axios from 'axios';
import io from 'socket.io-client';

const socket = io();
import CriticalAlertsHistory from '../components/CriticalAlertsHistory';

// Map Controller for smooth sync (Fixes "Map Sleep" issue)
const MapController = ({ center, zoom }) => {
  const map = useMap();
  useEffect(() => {
    if (center && !isNaN(center[0]) && !isNaN(center[1])) {
      map.flyTo(center, zoom || map.getZoom(), { duration: 1.5 });
    }
  }, [center, zoom, map]);
  return null;
};

// Component to handle map clicks
const MapEvents = ({ onClick }) => {
  useMapEvents({
    click: onClick
  });
  return null;
};




const WardenDashboard = () => {
  const [user, setUser] = useState(null);
  const [activeTab, setActiveTab] = useState('map');
  const [time, setTime] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    const userStr = localStorage.getItem('user');
    if (!userStr) {
      navigate('/');
      return;
    }
    const userData = JSON.parse(userStr);
    if (userData.role !== 'warden') {
      console.warn("Security: Redirecting to login due to role mismatch.");
      navigate('/'); 
    }
    setUser(userData);
  }, [navigate]);

  
  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      const months = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
      const datePart = `${months[now.getMonth()]} ${now.getDate().toString().padStart(2, '0')},${now.getFullYear()}`;
      const timePart = now.toLocaleTimeString('en-GB', { hour12: false });
      setTime(`${datePart} |${timePart} UTC +5:30`);
    };
    
    updateTime();
    const timer = setInterval(updateTime, 1000);
    return () => clearInterval(timer);
  }, []);
  const [activeStudents, setActiveStudents] = useState([]);

  useEffect(() => {
    // Listen for live student position updates
    socket.on('student-position-sync', (data) => {
      // Coordinate Guard: Don't process invalid data
      if (typeof data.lat !== 'number' || typeof data.lng !== 'number' || isNaN(data.lat) || isNaN(data.lng)) {
        console.warn("Received invalid coordinates from student:", data.studentId);
        return;
      }

      setActiveStudents(prev => {
        const studentIndex = prev.findIndex(s => s.id === data.studentId || s.uid === data.studentId);
        if (studentIndex > -1) {
          const updated = [...prev];
          updated[studentIndex] = {
            ...updated[studentIndex],
            lat: data.lat,
            lng: data.lng,
            battery: data.battery,
            zone: data.zone,
            status: 'active',
            time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
          };
          return updated;
        } else {
          return [...prev, {
            id: data.studentId,
            name: data.studentName,
            lat: data.lat,
            lng: data.lng,
            battery: data.battery,
            zone: data.zone,
            status: "active",
            time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
          }];
        }
      });
    });

    socket.on('new-sos', (data) => {
      setAlerts(prev => [{
        _id: data._id,
        studentName: data.studentName,
        type: data.type || 'sos',
        message: data.message || 'SOS Triggered!',
        status: data.status || (data.type === 'sos' ? 'critical' : 'info'),
        timestamp: new Date()
      }, ...prev].slice(0, 10)); // Limit sidebar alerts
    });


    return () => {
      socket.off('student-position-sync');
      socket.off('new-sos');
    };
  }, []);

  const [alerts, setAlerts] = useState([]);

  // Circular Fence State
  const [fence, setFence] = useState({
    center: [28.6139, 77.2090],
    radius: 500 // in meters
  });

  const [isEditingFence, setIsEditingFence] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [mapCenter, setMapCenter] = useState([28.6139, 77.2090]);
  const [tempLat, setTempLat] = useState('28.6139');
  const [tempLng, setTempLng] = useState('77.2090');
  const token = localStorage.getItem('token');

  // Initial Fetching
  useEffect(() => {
    fetchAlerts();
    fetchInitialStudents();
    fetchSettings();
  }, []);

  const fetchSettings = async () => {
    try {
      const res = await axios.get('/api/settings');
      if (res.data) {
        setFence({
          center: res.data.fenceCenter,
          radius: res.data.fenceRadius
        });
        setMapCenter(res.data.fenceCenter);
      }
    } catch (err) {
      console.error("Failed to fetch settings");
    }
  };

  const saveFence = async () => {
    try {
      await axios.patch('/api/settings', {
        fenceCenter: fence.center,
        fenceRadius: fence.radius
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setMapCenter(fence.center); // Update map center to the new fence location
      setIsEditingFence(false);
      alert("Fence updated successfully!");

    } catch (err) {
      console.error("Failed to save fence settings");
      alert("Error updating fence.");
    }
  };


  const fetchAlerts = async () => {
    try {
      const res = await axios.get('/api/alerts', {
        headers: { Authorization: `Bearer ${token}` }
      });
      setAlerts(res.data);
    } catch (err) {
      console.error("Failed to fetch sidebar alerts");
    }
  };

  const fetchInitialStudents = async () => {
    try {
      const res = await axios.get('/api/users?role=student', {
        headers: { Authorization: `Bearer ${token}` }
      });
      // Merge with offline status
      setActiveStudents(res.data.map(s => ({ ...s, id: s._id, status: 'offline' })));
    } catch (err) {
      console.error("Failed to fetch sidebar students");
    }
  };

  const focusOnStudent = (student) => {
    const lat = student.lat || student.lastLat;
    const lng = student.lng || student.lastLng;
    if (lat && lng) {
      setMapCenter([lat, lng]);
      setSearchQuery(student.name); // Optional: help visual search
    } else {
      alert("No location data available for this student.");
    }
  };

  const handleDeleteSidebarStudent = async (id) => {

    if (window.confirm("Remove student?")) {
      try {
        await axios.delete(`/api/users/${id}`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        setActiveStudents(prev => prev.filter(s => s._id !== id && s.id !== id));
      } catch (err) {
        console.error("Failed to delete student");
      }
    }
  };

  // Keep numerical fence in sync with valid string inputs
  useEffect(() => {
    const l = parseFloat(tempLat);
    const n = parseFloat(tempLng);
    if (!isNaN(l) && !isNaN(n)) {
      setFence(prev => ({ ...prev, center: [l, n] }));
    }
  }, [tempLat, tempLng]);

  // Sync temp inputs when fence is opened or updated externally
  useEffect(() => {
    if (isEditingFence) {
      setTempLat(fence.center[0].toString());
      setTempLng(fence.center[1].toString());
    }
  }, [isEditingFence]);

  const handleMapSearch = async (e) => {
    if (e.key === 'Enter' && searchQuery.trim()) {
      try {
        const response = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(searchQuery)}`);
        const data = await response.json();
        if (data && data.length > 0) {
          const { lat, lon } = data[0];
          const newCenter = [parseFloat(lat), parseFloat(lon)];
          setMapCenter(newCenter);
          if (isEditingFence) {
            setFence(prev => ({ ...prev, center: newCenter }));
            setTempLat(lat);
            setTempLng(lon);
          }

        }
      } catch (err) {
        console.error("Search failed:", err);
      }
    }
  };


  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100vh', background: 'var(--background)' }}>
      {/* Navbar */}
      <nav className="glass" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '15px 30px', margin: '10px', borderRadius: '15px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <Shield color="var(--primary)" size={32} />
          <h1 style={{ fontSize: '1.5rem', fontWeight: '800', letterSpacing: '1px' }}>GRAND WARDEN</h1>
        </div>
        <div style={{ fontWeight: '600', fontSize: '1.1rem', color: 'var(--text-muted)' }}>
          {user ? user.name : 'Chief Warden'} (Warden)
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', color: 'var(--primary)' }}>
          <Clock size={20} />
          <span style={{ fontWeight: '700', fontSize: '0.9rem', letterSpacing: '0.5px' }}>{time}</span>
        </div>
      </nav>

      {/* Main Content */}
      <div style={{ display: 'flex', flex: 1, padding: '10px', gap: '10px', overflow: 'hidden' }}>
        
        {/* Left Toolbar / Sidebar */}
        <div className="glass" style={{ width: '80px', display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '20px 0', gap: '30px' }}>
          <div onClick={() => setActiveTab('map')} style={{ cursor: 'pointer', color: activeTab === 'map' ? 'var(--primary)' : 'var(--text-muted)' }}>
            <MapIcon size={28} />
          </div>
          <div onClick={() => setActiveTab('profiles')} style={{ cursor: 'pointer', color: activeTab === 'profiles' ? 'var(--primary)' : 'var(--text-muted)' }}>
            <Users size={28} />
          </div>
          <div onClick={() => setActiveTab('broadcast')} style={{ cursor: 'pointer', color: activeTab === 'broadcast' ? 'var(--primary)' : 'var(--text-muted)' }}>
            <Radio size={28} />
          </div>
          <div onClick={() => setActiveTab('gatepass')} style={{ cursor: 'pointer', color: activeTab === 'gatepass' ? 'var(--primary)' : 'var(--text-muted)' }}>
            <Bell size={28} />
          </div>
          <div onClick={() => setActiveTab('alerts')} style={{ cursor: 'pointer', color: activeTab === 'alerts' ? 'var(--primary)' : 'var(--text-muted)' }}>
            <AlertTriangle size={28} />
          </div>

          {/* Logout Button at bottom */}
          <div style={{ marginTop: 'auto', marginBottom: '20px', cursor: 'pointer', color: 'var(--danger)', opacity: 0.8 }} onClick={() => window.location.href='/login'}>
            <LogOut size={28} />
          </div>
        </div>

        {/* Center Main View (Dynamic) */}
        <div className="glass" style={{ flex: 1, overflowY: 'auto', position: 'relative' }}>
          {activeTab === 'map' && (
            <>
              {/* Map Search Bar - Centered and Professional */}
              <div 
                className="glass" 
                style={{ 
                  position: 'absolute', 
                  top: '25px', 
                  left: '50%', 
                  transform: 'translateX(-50%)', 
                  zIndex: 1000, 
                  width: '450px', 
                  display: 'flex', 
                  alignItems: 'center', 
                  padding: '12px 20px', 
                  background: 'rgba(15, 23, 42, 0.85)',
                  border: '1px solid rgba(99, 102, 241, 0.3)',
                  boxShadow: '0 8px 32px rgba(0, 0, 0, 0.4), inset 0 0 10px rgba(99, 102, 241, 0.1)',
                  backdropFilter: 'blur(20px)',
                  transition: 'all 0.3s ease'
                }}
              >
                  <input 
                    type="text" 
                    placeholder="Search specific location or student..." 
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    onKeyDown={handleMapSearch}
                    style={{ 
                      background: 'none', 
                      border: 'none', 
                      color: 'white', 
                      outline: 'none', 
                      width: '100%', 
                      fontSize: '0.95rem',
                      fontWeight: '500',
                      letterSpacing: '0.5px'
                    }} 
                  />
                <Search size={20} style={{ color: 'var(--primary)', marginLeft: '10px', opacity: 0.8, cursor: 'pointer' }} />
              </div>

              {/* Fence Editor Panel - Moved to bottom-left */}
              {isEditingFence && (
                <div className="glass" style={{ position: 'absolute', bottom: '80px', left: '20px', zIndex: 1000, width: '280px', padding: '20px', backdropFilter: 'blur(30px)' }}>
                  <h4 style={{ fontSize: '0.9rem', marginBottom: '15px', color: 'var(--primary)' }}>Circular Fence Config</h4>
                  
                  <div style={{ marginBottom: '15px' }}>
                    <label style={{ fontSize: '0.7rem', color: 'var(--text-muted)', display: 'block', marginBottom: '5px' }}>Center Latitude</label>
                    <input 
                      type="text" 
                      value={tempLat} 
                      onChange={(e) => setTempLat(e.target.value)}
                      style={{ width: '100%', background: 'var(--background)', border: '1px solid var(--border)', color: 'white', padding: '8px', borderRadius: '8px' }}
                    />
                  </div>

                  <div style={{ marginBottom: '15px' }}>
                    <label style={{ fontSize: '0.7rem', color: 'var(--text-muted)', display: 'block', marginBottom: '5px' }}>Center Longitude</label>
                    <input 
                      type="text" 
                      value={tempLng} 
                      onChange={(e) => setTempLng(e.target.value)}
                      style={{ width: '100%', background: 'var(--background)', border: '1px solid var(--border)', color: 'white', padding: '8px', borderRadius: '8px' }}
                    />
                  </div>

                  <div style={{ marginBottom: '15px' }}>
                    <label style={{ fontSize: '0.7rem', color: 'var(--text-muted)', display: 'block', marginBottom: '5px' }}>Radius (Meters)</label>
                    <input 
                      type="number" 
                      value={fence.radius} 
                      onChange={(e) => setFence({...fence, radius: parseInt(e.target.value)})}
                      style={{ width: '100%', background: 'var(--background)', border: '1px solid var(--border)', color: 'white', padding: '8px', borderRadius: '8px' }}
                    />
                  </div>

                  <button onClick={saveFence} className="btn btn-primary" style={{ width: '100%', fontSize: '0.8rem' }}>
                    <Save size={14} /> Update Fence
                  </button>

                </div>
              )}

              {/* Add Fence Button - Moved to bottom-left */}
              <button 
                onClick={() => setIsEditingFence(!isEditingFence)}
                className="btn btn-primary" 
                style={{ position: 'absolute', bottom: '20px', left: '20px', zIndex: 1000, borderRadius: '12px', padding: '10px 20px', gap: '10px' }}
              >
                <Plus size={20} /> CIRCULAR FENCE
              </button>

              <MapContainer center={mapCenter} zoom={15} style={{ height: '100%', width: '100%' }} zoomControl={false}>
                <TileLayer 
                  url="https://{s}.google.com/vt/lyrs=y&x={x}&y={y}&z={z}"
                  subdomains={['mt0', 'mt1', 'mt2', 'mt3']}
                  attribution='&copy; Google Maps'
                />


                <MapController 
                  center={(isEditingFence && !isNaN(fence.center[0]) && !isNaN(fence.center[1])) ? fence.center : mapCenter} 
                  zoom={isEditingFence ? 17 : 15} 
                />

                <ZoomControl position="bottomright" />
                {isEditingFence && <MapEvents onClick={() => setIsEditingFence(false)} />}

                {!isNaN(fence.center[0]) && !isNaN(fence.center[1]) && (
                  <Circle center={fence.center} radius={fence.radius} pathOptions={{ color: 'var(--primary)', fillColor: 'var(--primary)', fillOpacity: 0.1 }} />
                )}
                 {activeStudents.filter(s => 
                   s.status === 'active' && 
                   s.name.toLowerCase().includes(searchQuery.toLowerCase()) &&
                   !isNaN(s.lat) && !isNaN(s.lng)
                 ).map(s => (
                   <Marker 
                     key={s.id || s._id} 
                     position={[s.lat, s.lng]}
                   >
                     <Popup>
                       <div style={{ padding: '5px' }}>
                         <div style={{ fontWeight: '800', color: 'var(--primary)', marginBottom: '4px' }}>{s.name}</div>
                         <div style={{ fontSize: '0.75rem', marginBottom: '4px' }}>Status: <span style={{ color: 'var(--success)', fontWeight: '700' }}>ACTIVE</span></div>
                         <div style={{ fontSize: '0.75rem', marginTop: '4px' }}><MapPin size={10} /> {s.zone || 'Unknown'}</div>
                       </div>
                     </Popup>
                   </Marker>
                 ))}


              </MapContainer>
            </>
          )}
          {activeTab === 'profiles' && <StudentProfilesList />}
          {activeTab === 'broadcast' && <BroadcastCenter />}
          {activeTab === 'gatepass' && <GatepassAlerts />}
          {activeTab === 'alerts' && <CriticalAlertsHistory />}
        </div>

        {/* Right Sidebar (Status & Alerts) - Conditional */}
        {activeTab === 'map' && (
          <div style={{ width: '350px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
            
            {/* Active Students List */}
            <div className="glass" style={{ flex: 1, padding: '20px', overflowY: 'auto' }}>
              <h3 style={{ marginBottom: '20px', fontSize: '1rem', color: 'var(--text-muted)' }}>STUDENT MONITORING</h3>
              
              <div style={{ marginBottom: '20px', maxHeight: '300px', overflowY: 'auto' }}>
                <h4 style={{ color: 'var(--success)', fontSize: '0.8rem', marginBottom: '10px' }}>ACTIVE ({activeStudents.filter(s => s.status === 'active').length})</h4>
                {activeStudents.filter(s => s.status === 'active').map(student => (
                  <div 
                    key={student._id || student.id} 
                    className="card" 
                    onClick={() => focusOnStudent(student)}
                    style={{ background: 'var(--background)', borderRadius: '12px', padding: '12px', border: '1px solid var(--border)', position: 'relative', cursor: 'pointer', transition: 'transform 0.2s' }}
                    onMouseOver={(e) => e.currentTarget.style.transform = 'scale(1.02)'}
                    onMouseOut={(e) => e.currentTarget.style.transform = 'scale(1)'}
                  >

                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                      <span style={{ fontWeight: '600' }}>{student.name}</span>
                      <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                        <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>{student.time}</span>
                        <XIcon 
                          size={14} 
                          style={{ cursor: 'pointer', color: 'var(--danger)' }} 
                          onClick={() => handleDeleteSidebarStudent(student._id || student.id)} 
                        />
                      </div>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                        <MapPin size={12} /> {student.zone}
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                        <Battery size={12} color="var(--success)" /> {student.battery}%
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              <div style={{ marginBottom: '20px' }}>
                <h4 style={{ color: 'var(--text-muted)', fontSize: '0.8rem', marginBottom: '10px' }}>OFFLINE ({activeStudents.filter(s => s.status === 'offline').length})</h4>
                {activeStudents.filter(s => s.status === 'offline').map(student => (
                  <div 
                    key={student._id || student.id} 
                    className="card" 
                    onClick={() => focusOnStudent(student)}
                    style={{ background: 'var(--background)', borderRadius: '12px', padding: '12px', border: '1px solid var(--border)', opacity: 0.6, position: 'relative', cursor: 'pointer' }}
                  >

                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span style={{ fontWeight: '600' }}>{student.name}</span>
                      <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                        <span style={{ fontSize: '0.7rem', color: 'var(--danger)' }}>Offline</span>
                        <XIcon 
                          size={14} 
                          style={{ cursor: 'pointer', color: 'var(--danger)' }} 
                          onClick={() => handleDeleteSidebarStudent(student._id || student.id)} 
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Alerts Section below students */}
              <div style={{ borderTop: '1px solid var(--border)', paddingTop: '20px' }}>
                <h3 style={{ marginBottom: '15px', fontSize: '1rem', color: 'var(--text-muted)' }}>RECENT ALERTS</h3>
                {alerts.map(alert => (
                  <div key={alert._id || alert.id} style={{ display: 'flex', gap: '10px', marginBottom: '12px', padding: '10px', borderRadius: '10px', background: alert.status === 'critical' ? 'rgba(239, 68, 68, 0.1)' : 'rgba(99, 102, 241, 0.1)' }}>
                    <div style={{ background: alert.status === 'critical' ? 'var(--danger)' : 'var(--primary)', width: '4px', borderRadius: '2px' }}></div>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontWeight: '700', fontSize: '0.8rem', color: alert.status === 'critical' ? 'var(--danger)' : 'var(--primary)' }}>{alert.type.toUpperCase()}</div>
                      <div style={{ fontSize: '0.8rem' }}>{alert.studentName || alert.student} {alert.message}</div>
                      <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>{new Date(alert.timestamp || alert.time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Right Footer Stats */}
            <div style={{ display: 'flex', gap: '10px' }}>
              <div className="glass flex-center" style={{ flex: 1, padding: '15px', flexDirection: 'column', background: 'rgba(16, 185, 129, 0.1)' }}>
                <span style={{ fontSize: '1.5rem', fontWeight: '800', color: 'var(--success)' }}>{activeStudents.filter(s => s.status === 'active').length}</span>
                <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>ACTIVE</span>
              </div>
              <div className="glass flex-center" style={{ flex: 1, padding: '15px', flexDirection: 'column', background: 'rgba(239, 68, 68, 0.1)' }}>
                <span style={{ fontSize: '1.5rem', fontWeight: '800', color: 'var(--danger)' }}>{activeStudents.filter(s => s.status === 'offline').length}</span>
                <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>OFFLINE</span>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default WardenDashboard;
