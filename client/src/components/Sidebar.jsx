import React from 'react';
import { useRestaurant } from '../context/RestaurantContext';
import { useAuth } from '../context/AuthContext';
import {
  LayoutDashboard,
  Grid3X3,
  UtensilsCrossed,
  BookOpen,
  Receipt,
  BarChart3,
  Settings,
  Sparkles
} from 'lucide-react';

export default function Sidebar() {
  const { currentView, setCurrentView } = useRestaurant();
  const { isAdmin } = useAuth();

  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, badge: null },
    { id: 'tables', label: 'Table Floor Map', icon: Grid3X3, badge: 'Live' },
    { id: 'pos', label: 'POS & Ordering', icon: UtensilsCrossed, badge: 'KOT' },
    { id: 'menu', label: 'Menu Admin', icon: BookOpen, badge: isAdmin ? null : 'View' },
    { id: 'billing', label: 'Billing & UPI', icon: Receipt, badge: 'Pay' },
    { id: 'reports', label: 'Sales Reports', icon: BarChart3, badge: null },
    { id: 'settings', label: 'Settings', icon: Settings, badge: null }
  ];

  return (
    <aside style={{
      width: '240px',
      background: 'var(--bg-sidebar)',
      borderRight: '1px solid rgba(255, 255, 255, 0.06)',
      display: 'flex',
      flexDirection: 'column',
      justifyContent: 'space-between',
      padding: '16px 12px',
      flexShrink: 0
    }}>
      {/* Nav List */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
        <div style={{
          padding: '8px 12px 12px',
          fontSize: '11px',
          fontWeight: 700,
          color: '#64748b',
          textTransform: 'uppercase',
          letterSpacing: '0.06em'
        }}>
          Navigation Menu
        </div>

        {navItems.map(item => {
          const Icon = item.icon;
          const isActive = currentView === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setCurrentView(item.id)}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '11px 14px',
                borderRadius: '12px',
                border: isActive ? '1px solid rgba(245, 158, 11, 0.35)' : '1px solid transparent',
                background: isActive ? 'linear-gradient(90deg, rgba(245, 158, 11, 0.15) 0%, rgba(245, 158, 11, 0.05) 100%)' : 'transparent',
                color: isActive ? '#fbbf24' : '#94a3b8',
                cursor: 'pointer',
                transition: 'all 0.15s ease',
                textAlign: 'left'
              }}
              onMouseEnter={(e) => {
                if (!isActive) {
                  e.currentTarget.style.background = 'rgba(255, 255, 255, 0.04)';
                  e.currentTarget.style.color = '#f8fafc';
                }
              }}
              onMouseLeave={(e) => {
                if (!isActive) {
                  e.currentTarget.style.background = 'transparent';
                  e.currentTarget.style.color = '#94a3b8';
                }
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <Icon size={19} color={isActive ? '#fbbf24' : 'currentColor'} strokeWidth={isActive ? 2.3 : 1.8} />
                <span style={{ fontSize: '13.5px', fontWeight: isActive ? 700 : 500 }}>
                  {item.label}
                </span>
              </div>
              {item.badge && (
                <span style={{
                  fontSize: '10px',
                  fontWeight: 700,
                  padding: '2px 6px',
                  borderRadius: '4px',
                  background: isActive ? 'rgba(245, 158, 11, 0.25)' : 'rgba(255, 255, 255, 0.06)',
                  color: isActive ? '#fde68a' : '#94a3b8'
                }}>
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Quick Sarkar Hotel Info Card */}
      <div style={{
        background: 'linear-gradient(145deg, rgba(245, 158, 11, 0.1) 0%, rgba(18, 25, 38, 0.6) 100%)',
        border: '1px solid rgba(245, 158, 11, 0.25)',
        borderRadius: '14px',
        padding: '14px',
        textAlign: 'center'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px', color: '#fbbf24', fontSize: '12px', fontWeight: 700, marginBottom: '4px' }}>
          <Sparkles size={14} />
          <span>SARKAR POS v1.0</span>
        </div>
        <p style={{ fontSize: '11px', color: '#94a3b8', margin: 0, lineHeight: 1.4 }}>
          GST Compliant Billing & Real-time KOT Engine
        </p>
      </div>
    </aside>
  );
}
