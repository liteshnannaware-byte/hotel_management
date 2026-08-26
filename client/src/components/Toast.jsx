import React from 'react';
import { useRestaurant } from '../context/RestaurantContext';
import { CheckCircle2, AlertCircle, Info, AlertTriangle, X } from 'lucide-react';

export default function ToastContainer() {
  const { toasts } = useRestaurant();

  if (toasts.length === 0) return null;

  return (
    <div style={{
      position: 'fixed',
      bottom: '24px',
      right: '24px',
      zIndex: 9999,
      display: 'flex',
      flexDirection: 'column',
      gap: '10px',
      maxWidth: '420px',
      width: '100%',
      pointerEvents: 'none'
    }}>
      {toasts.map(t => {
        let bg = '#1e293b';
        let border = 'rgba(255, 255, 255, 0.1)';
        let text = '#f8fafc';
        let Icon = Info;
        let iconColor = '#38bdf8';

        if (t.type === 'success') {
          bg = 'rgba(6, 78, 59, 0.95)';
          border = 'rgba(16, 185, 129, 0.4)';
          Icon = CheckCircle2;
          iconColor = '#34d399';
        } else if (t.type === 'error') {
          bg = 'rgba(127, 29, 29, 0.95)';
          border = 'rgba(239, 68, 68, 0.4)';
          Icon = AlertCircle;
          iconColor = '#f87171';
        } else if (t.type === 'warning') {
          bg = 'rgba(120, 53, 15, 0.95)';
          border = 'rgba(245, 158, 11, 0.4)';
          Icon = AlertTriangle;
          iconColor = '#fbbf24';
        }

        return (
          <div
            key={t.id}
            className="animate-slide-up"
            style={{
              pointerEvents: 'auto',
              background: bg,
              border: `1px solid ${border}`,
              borderRadius: '12px',
              padding: '14px 18px',
              color: text,
              display: 'flex',
              alignItems: 'center',
              gap: '12px',
              boxShadow: '0 10px 25px rgba(0, 0, 0, 0.5)',
              backdropFilter: 'blur(10px)'
            }}
          >
            <Icon size={20} color={iconColor} style={{ flexShrink: 0 }} />
            <div style={{ flex: 1, fontSize: '13.5px', fontWeight: 500, lineHeight: 1.4 }}>
              {t.message}
            </div>
          </div>
        );
      })}
    </div>
  );
}
