import React, { useState, useEffect } from 'react';
import { useAuth, DEFAULT_USERS } from '../context/AuthContext';
import { useRestaurant } from '../context/RestaurantContext';
import { Crown, Clock, PlusCircle, ShieldCheck, UserCheck, ChevronDown, Check } from 'lucide-react';

export default function Navbar({ tableStats = { available: 0, occupied: 0, bill_pending: 0 } }) {
  const { currentUser, switchUser } = useAuth();
  const { settings, navigateTo } = useRestaurant();
  const [timeStr, setTimeStr] = useState('');
  const [dateStr, setDateStr] = useState('');
  const [roleDropdownOpen, setRoleDropdownOpen] = useState(false);

  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setTimeStr(now.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true }));
      setDateStr(now.toLocaleDateString('en-IN', { weekday: 'short', day: '2-digit', month: 'short', year: 'numeric' }));
    };
    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  return (
    <header style={{
      height: '70px',
      background: 'linear-gradient(90deg, #0d131f 0%, #111827 50%, #0d131f 100%)',
      borderBottom: '1px solid rgba(245, 158, 11, 0.2)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      padding: '0 24px',
      position: 'sticky',
      top: 0,
      zIndex: 100,
      boxShadow: '0 4px 20px rgba(0, 0, 0, 0.4)'
    }}>
      {/* Brand & Emblem */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
        <div style={{
          width: '42px',
          height: '42px',
          borderRadius: '12px',
          background: 'linear-gradient(135deg, #f59e0b 0%, #b45309 100%)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          boxShadow: '0 0 15px rgba(245, 158, 11, 0.4)',
          border: '1px solid #fde68a'
        }}>
          <Crown size={22} color="#0b0f17" strokeWidth={2.5} />
        </div>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <h1 style={{
              fontSize: '20px',
              fontWeight: 900,
              letterSpacing: '0.04em',
              background: 'linear-gradient(90deg, #fbbf24 0%, #f59e0b 50%, #fef3c7 100%)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              textShadow: '0 2px 10px rgba(245, 158, 11, 0.2)'
            }}>
              {settings.name || 'SARKAR HOTEL'}
            </h1>
            <span style={{
              fontSize: '9.5px',
              fontWeight: 800,
              letterSpacing: '0.08em',
              background: 'rgba(245, 158, 11, 0.15)',
              color: '#fbbf24',
              padding: '2px 7px',
              borderRadius: '4px',
              border: '1px solid rgba(245, 158, 11, 0.3)',
              textTransform: 'uppercase'
            }}>
              POS & ERP
            </span>
          </div>
          <p style={{ fontSize: '11px', color: '#94a3b8', margin: 0, fontWeight: 500, letterSpacing: '0.02em' }}>
            {settings.tagline || 'Royal Taste, Regal Hospitality'}
          </p>
        </div>
      </div>

      {/* Middle: Live Table Counters & Clock */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
        {/* Table Counters summary pill */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '12px',
          background: 'rgba(15, 23, 42, 0.8)',
          border: '1px solid rgba(255, 255, 255, 0.08)',
          borderRadius: '999px',
          padding: '6px 14px',
          fontSize: '12px',
          fontWeight: 600
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '5px', color: 'var(--status-available)' }}>
            <span style={{ width: '7px', height: '7px', borderRadius: '50%', background: 'var(--status-available)' }} />
            <span>{tableStats.available} Avail</span>
          </div>
          <div style={{ width: '1px', height: '14px', background: 'rgba(255, 255, 255, 0.1)' }} />
          <div style={{ display: 'flex', alignItems: 'center', gap: '5px', color: 'var(--status-occupied)' }}>
            <span style={{ width: '7px', height: '7px', borderRadius: '50%', background: 'var(--status-occupied)' }} />
            <span>{tableStats.occupied} Occ</span>
          </div>
          <div style={{ width: '1px', height: '14px', background: 'rgba(255, 255, 255, 0.1)' }} />
          <div style={{ display: 'flex', alignItems: 'center', gap: '5px', color: 'var(--status-pending)' }}>
            <span style={{ width: '7px', height: '7px', borderRadius: '50%', background: 'var(--status-pending)' }} />
            <span>{tableStats.bill_pending} Bill Due</span>
          </div>
        </div>

        {/* Live Clock */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
          color: '#cbd5e1',
          background: 'rgba(30, 41, 59, 0.4)',
          border: '1px solid rgba(255, 255, 255, 0.05)',
          padding: '6px 14px',
          borderRadius: '10px',
          fontFamily: 'var(--font-mono)'
        }}>
          <Clock size={15} color="#f59e0b" />
          <span style={{ fontSize: '13px', fontWeight: 600, color: '#f8fafc' }}>{timeStr}</span>
          <span style={{ fontSize: '11px', color: '#64748b' }}>• {dateStr}</span>
        </div>
      </div>

      {/* Right: Quick Action & Role Switcher */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '14px', position: 'relative' }}>
        <button
          className="btn btn-gold"
          onClick={() => navigateTo('pos')}
          style={{ padding: '8px 16px', fontSize: '13px' }}
        >
          <PlusCircle size={17} />
          <span>New Order</span>
        </button>

        {/* Role Switcher Button */}
        <div style={{ position: 'relative' }}>
          <button
            onClick={() => setRoleDropdownOpen(!roleDropdownOpen)}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
              background: 'var(--bg-elevated)',
              border: '1px solid rgba(255, 255, 255, 0.1)',
              borderRadius: '12px',
              padding: '6px 12px 6px 8px',
              cursor: 'pointer',
              color: '#f8fafc',
              transition: 'all 0.15s ease'
            }}
          >
            <div style={{
              width: '32px',
              height: '32px',
              borderRadius: '8px',
              background: currentUser?.role === 'ADMIN' ? 'linear-gradient(135deg, #f59e0b, #ef4444)' : 'linear-gradient(135deg, #3b82f6, #1d4ed8)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#fff',
              fontWeight: 700,
              fontSize: '13px'
            }}>
              {currentUser?.name ? currentUser.name.charAt(0).toUpperCase() : 'U'}
            </div>
            <div style={{ textAlign: 'left', lineHeight: 1.2 }}>
              <div style={{ fontSize: '13px', fontWeight: 600 }}>{currentUser?.name}</div>
              <div style={{ fontSize: '10.5px', color: currentUser?.role === 'ADMIN' ? '#fbbf24' : '#60a5fa', fontWeight: 700 }}>
                {currentUser?.role}
              </div>
            </div>
            <ChevronDown size={14} color="#94a3b8" />
          </button>

          {/* Role Switcher Menu */}
          {roleDropdownOpen && (
            <div
              className="glass-card animate-slide-up"
              style={{
                position: 'absolute',
                top: '48px',
                right: 0,
                width: '260px',
                background: '#131a29',
                border: '1px solid rgba(245, 158, 11, 0.3)',
                boxShadow: '0 15px 35px rgba(0, 0, 0, 0.6)',
                zIndex: 200,
                padding: '8px',
                borderRadius: '14px'
              }}
            >
              <div style={{ padding: '8px 10px', fontSize: '11px', fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>
                Switch Staff Role (Quick Access)
              </div>
              {DEFAULT_USERS.map(u => {
                const isCurrent = currentUser?.username === u.username;
                return (
                  <button
                    key={u.id}
                    onClick={() => {
                      switchUser(u);
                      setRoleDropdownOpen(false);
                    }}
                    style={{
                      width: '100%',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '10px 12px',
                      background: isCurrent ? 'rgba(245, 158, 11, 0.15)' : 'transparent',
                      border: isCurrent ? '1px solid rgba(245, 158, 11, 0.3)' : '1px solid transparent',
                      borderRadius: '8px',
                      color: isCurrent ? '#fbbf24' : '#f1f5f9',
                      cursor: 'pointer',
                      textAlign: 'left',
                      marginBottom: '4px',
                      transition: 'all 0.1s ease'
                    }}
                  >
                    <div>
                      <div style={{ fontSize: '13px', fontWeight: 600 }}>{u.name}</div>
                      <div style={{ fontSize: '11px', color: '#94a3b8' }}>
                        {u.role} • PIN: <code style={{ color: '#cbd5e1' }}>{u.pin}</code>
                      </div>
                    </div>
                    {isCurrent && <Check size={16} color="#fbbf24" />}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
