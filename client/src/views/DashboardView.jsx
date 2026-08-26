import React, { useState, useEffect } from 'react';
import { useRestaurant } from '../context/RestaurantContext';
import { formatCurrency, formatTime, formatDateTime } from '../utils/formatters';
import {
  IndianRupee,
  ShoppingBag,
  Users,
  AlertTriangle,
  TrendingUp,
  ArrowRight,
  Sparkles,
  Receipt,
  Grid3X3,
  Flame,
  CheckCircle2,
  Clock,
  Layers
} from 'lucide-react';

export default function DashboardView() {
  const { navigateTo, refreshCounter, setActiveBillModal } = useRestaurant();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/dashboard/stats')
      .then(res => res.json())
      .then(data => {
        if (data.success) {
          setStats(data.stats);
        }
        setLoading(false);
      })
      .catch(err => {
        console.error('Error fetching dashboard stats:', err);
        setLoading(false);
      });
  }, [refreshCounter]);

  if (loading) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '60vh', color: '#f59e0b' }}>
        <div style={{ textAlign: 'center' }}>
          <div style={{ fontSize: '24px', fontWeight: 700, marginBottom: '8px' }}>Loading SARKAR HOTEL Dashboard...</div>
          <div style={{ fontSize: '13px', color: '#94a3b8' }}>Aggregating live tables (1-30), orders, and sales metrics...</div>
        </div>
      </div>
    );
  }

  const s = stats || {};
  const allTablesMini = s.all_tables_mini || [];

  return (
    <div className="animate-fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      {/* Top Banner & Quick Greeting */}
      <div style={{
        background: 'linear-gradient(135deg, rgba(245, 158, 11, 0.15) 0%, rgba(18, 25, 38, 0.8) 100%)',
        border: '1px solid rgba(245, 158, 11, 0.3)',
        borderRadius: '16px',
        padding: '22px 28px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: '16px'
      }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
            <span style={{
              background: '#f59e0b',
              color: '#0b0f17',
              fontSize: '11px',
              fontWeight: 800,
              padding: '2px 8px',
              borderRadius: '4px',
              textTransform: 'uppercase'
            }}>
              LIVE OPS
            </span>
            <h2 style={{ fontSize: '22px', color: '#f8fafc', fontWeight: 800 }}>
              SARKAR HOTEL Operations Command Center
            </h2>
          </div>
          <p style={{ fontSize: '13.5px', color: '#94a3b8', margin: 0 }}>
            Real-time table occupancy (Tables 1 - 30), kitchen order tracking, instant 1-click WhatsApp & SMS e-billing, and sales analytics.
          </p>
        </div>

        <div style={{ display: 'flex', gap: '10px' }}>
          <button className="btn btn-gold" onClick={() => navigateTo('pos')}>
            <Sparkles size={16} />
            <span>Take Order</span>
          </button>
          <button className="btn btn-secondary" onClick={() => navigateTo('tables')}>
            <Grid3X3 size={16} />
            <span>View 30 Tables</span>
          </button>
        </div>
      </div>

      {/* 4 Main Metrics Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '18px' }}>
        {/* Metric 1: Today's Revenue */}
        <div className="glass-card" style={{ padding: '20px', borderLeft: '4px solid #f59e0b' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
            <span style={{ fontSize: '13px', fontWeight: 600, color: '#94a3b8' }}>Today's Revenue</span>
            <div style={{ width: '36px', height: '36px', borderRadius: '10px', background: 'rgba(245, 158, 11, 0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <IndianRupee size={18} color="#f59e0b" />
            </div>
          </div>
          <div style={{ fontSize: '28px', fontWeight: 800, color: '#f8fafc', fontFamily: 'var(--font-mono)' }}>
            {formatCurrency(s.today_sales || 0)}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginTop: '8px', fontSize: '12px', color: '#10b981' }}>
            <TrendingUp size={14} />
            <span>{s.today_orders_count || 0} bills completed today</span>
          </div>
        </div>

        {/* Metric 2: Table Occupancy (30 Tables) */}
        <div className="glass-card" style={{ padding: '20px', borderLeft: '4px solid #3b82f6' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
            <span style={{ fontSize: '13px', fontWeight: 600, color: '#94a3b8' }}>Table Occupancy (30 Tables)</span>
            <div style={{ width: '36px', height: '36px', borderRadius: '10px', background: 'rgba(59, 130, 246, 0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Users size={18} color="#60a5fa" />
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: '8px' }}>
            <span style={{ fontSize: '28px', fontWeight: 800, color: '#f8fafc', fontFamily: 'var(--font-mono)' }}>
              {s.occupancy_rate || 0}%
            </span>
            <span style={{ fontSize: '13px', color: '#94a3b8' }}>
              ({(s.occupied_tables || 0) + (s.bill_pending_tables || 0)} / {s.total_tables || 30} tables)
            </span>
          </div>
          <div style={{ display: 'flex', gap: '6px', marginTop: '10px' }}>
            <span className="status-pill available" style={{ fontSize: '10px', padding: '2px 6px' }}>{s.available_tables} Avail</span>
            <span className="status-pill occupied" style={{ fontSize: '10px', padding: '2px 6px' }}>{s.occupied_tables} Occ</span>
            <span className="status-pill bill-pending" style={{ fontSize: '10px', padding: '2px 6px' }}>{s.bill_pending_tables} Pending</span>
          </div>
        </div>

        {/* Metric 3: Active Orders & KOTs */}
        <div className="glass-card" style={{ padding: '20px', borderLeft: '4px solid #a855f7' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
            <span style={{ fontSize: '13px', fontWeight: 600, color: '#94a3b8' }}>Active Dining Orders</span>
            <div style={{ width: '36px', height: '36px', borderRadius: '10px', background: 'rgba(168, 85, 247, 0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <ShoppingBag size={18} color="#c084fc" />
            </div>
          </div>
          <div style={{ fontSize: '28px', fontWeight: 800, color: '#f8fafc', fontFamily: 'var(--font-mono)' }}>
            {s.active_orders_count || 0}
          </div>
          <div style={{ fontSize: '12px', color: '#94a3b8', marginTop: '8px' }}>
            Avg Order Value: <strong style={{ color: '#f8fafc' }}>{formatCurrency(s.avg_order_value || 0)}</strong>
          </div>
        </div>

        {/* Metric 4: Out of Stock Warning */}
        <div
          className="glass-card"
          style={{
            padding: '20px',
            borderLeft: s.out_of_stock_count > 0 ? '4px solid #ef4444' : '4px solid #10b981',
            cursor: 'pointer'
          }}
          onClick={() => navigateTo('menu')}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
            <span style={{ fontSize: '13px', fontWeight: 600, color: '#94a3b8' }}>Out of Stock Items</span>
            <div style={{
              width: '36px',
              height: '36px',
              borderRadius: '10px',
              background: s.out_of_stock_count > 0 ? 'rgba(239, 68, 68, 0.15)' : 'rgba(16, 185, 129, 0.15)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}>
              <AlertTriangle size={18} color={s.out_of_stock_count > 0 ? '#f87171' : '#34d399'} />
            </div>
          </div>
          <div style={{ fontSize: '28px', fontWeight: 800, color: s.out_of_stock_count > 0 ? '#ef4444' : '#10b981', fontFamily: 'var(--font-mono)' }}>
            {s.out_of_stock_count || 0}
          </div>
          <div style={{ fontSize: '12px', color: '#94a3b8', marginTop: '8px', display: 'flex', alignItems: 'center', gap: '4px' }}>
            <span>{s.out_of_stock_count > 0 ? 'Blocked from ordering in POS' : 'All menu items available'}</span>
            <ArrowRight size={12} />
          </div>
        </div>
      </div>

      {/* Live Floor Map 30-Table Quick Grid + Category Revenue */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(400px, 1fr))', gap: '20px' }}>
        {/* 30 Tables Live Quick Grid */}
        <div className="glass-card" style={{ padding: '24px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
            <h3 style={{ fontSize: '16px', color: '#f8fafc', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Grid3X3 size={18} color="#f59e0b" />
              <span>30 Tables Live Status Overview</span>
            </h3>
            <button
              onClick={() => navigateTo('tables')}
              style={{ background: 'none', border: 'none', color: '#f59e0b', fontSize: '12px', fontWeight: 600, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '4px' }}
            >
              <span>Full Floor Plan</span>
              <ArrowRight size={14} />
            </button>
          </div>

          {/* 30 Quick Table Chips */}
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(6, 1fr)',
            gap: '8px',
            marginBottom: '16px'
          }}>
            {allTablesMini.map(t => {
              const isAvail = t.status === 'AVAILABLE';
              const isOcc = t.status === 'OCCUPIED';
              const isPending = t.status === 'BILL_PENDING';

              const num = parseInt(t.table_number.replace(/\D/g, '')) || t.id;

              let bg = 'rgba(16, 185, 129, 0.15)';
              let border = '1px solid rgba(16, 185, 129, 0.4)';
              let text = '#34d399';

              if (isOcc) {
                bg = 'rgba(245, 158, 11, 0.2)';
                border = '1px solid rgba(245, 158, 11, 0.5)';
                text = '#fbbf24';
              } else if (isPending) {
                bg = 'rgba(168, 85, 247, 0.25)';
                border = '1px solid rgba(168, 85, 247, 0.6)';
                text = '#c084fc';
              }

              return (
                <button
                  key={t.id}
                  onClick={() => navigateTo('tables')}
                  style={{
                    background: bg,
                    border,
                    borderRadius: '8px',
                    padding: '8px 4px',
                    textAlign: 'center',
                    cursor: 'pointer',
                    transition: 'transform 0.1s ease',
                    color: text
                  }}
                  title={`${t.name} (${t.status})`}
                >
                  <div style={{ fontSize: '12px', fontWeight: 800, fontFamily: 'var(--font-mono)' }}>
                    T-{num}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Range summary bars */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {(s.range_stats || []).map(rg => {
              const pct = rg.total > 0 ? Math.round((rg.occupied / rg.total) * 100) : 0;
              return (
                <div key={rg.label} style={{ background: 'var(--bg-elevated)', padding: '8px 12px', borderRadius: '8px', fontSize: '12px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                    <span style={{ fontWeight: 600, color: '#f1f5f9' }}>{rg.label}</span>
                    <span style={{ color: '#94a3b8' }}>
                      <strong style={{ color: pct > 0 ? '#f59e0b' : '#34d399' }}>{rg.occupied}</strong> / {rg.total} Occupied ({pct}%)
                    </span>
                  </div>
                  <div style={{ height: '4px', background: 'rgba(255,255,255,0.08)', borderRadius: '999px', overflow: 'hidden' }}>
                    <div style={{ height: '100%', width: `${pct}%`, background: '#f59e0b' }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Category Revenue Distribution */}
        <div className="glass-card" style={{ padding: '24px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '18px' }}>
            <h3 style={{ fontSize: '16px', color: '#f8fafc', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Flame size={18} color="#ef4444" />
              <span>Category Revenue Share</span>
            </h3>
            <button
              onClick={() => navigateTo('reports')}
              style={{ background: 'none', border: 'none', color: '#f59e0b', fontSize: '12px', fontWeight: 600, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '4px' }}
            >
              <span>Full Analytics</span>
              <ArrowRight size={14} />
            </button>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {(s.category_sales || []).map((cat, idx) => {
              const maxVal = Math.max(...(s.category_sales || []).map(c => c.value), 1);
              const barWidth = Math.round((cat.value / maxVal) * 100);

              return (
                <div key={cat.name} style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12.5px' }}>
                    <span style={{ color: '#e2e8f0', fontWeight: 500 }}>{cat.name}</span>
                    <span style={{ color: '#f59e0b', fontWeight: 700, fontFamily: 'var(--font-mono)' }}>
                      {formatCurrency(cat.value)}
                    </span>
                  </div>
                  <div style={{ height: '6px', background: 'rgba(255,255,255,0.06)', borderRadius: '999px', overflow: 'hidden' }}>
                    <div style={{
                      height: '100%',
                      width: `${barWidth}%`,
                      background: 'linear-gradient(90deg, #f59e0b, #d97706)',
                      borderRadius: '999px'
                    }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Recent Bills Stream */}
      <div className="glass-card" style={{ padding: '24px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '18px' }}>
          <h3 style={{ fontSize: '16px', color: '#f8fafc', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Receipt size={18} color="#10b981" />
            <span>Recent Completed Bills</span>
          </h3>
          <button
            onClick={() => navigateTo('billing')}
            style={{ background: 'none', border: 'none', color: '#f59e0b', fontSize: '12px', fontWeight: 600, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '4px' }}
          >
            <span>All Bills</span>
            <ArrowRight size={14} />
          </button>
        </div>

        {(!s.recent_bills || s.recent_bills.length === 0) ? (
          <div style={{ padding: '32px', textAlign: 'center', color: '#64748b', fontSize: '13px' }}>
            No bills settled yet today. Place an order and settle payment to see records here.
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '12px' }}>
            {s.recent_bills.map(b => (
              <div
                key={b.id}
                style={{
                  background: 'var(--bg-elevated)',
                  border: '1px solid rgba(255,255,255,0.06)',
                  borderRadius: '12px',
                  padding: '14px 16px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  cursor: 'pointer'
                }}
                onClick={() => {
                  fetch(`/api/bills/${b.bill_number}`)
                    .then(res => res.json())
                    .then(data => {
                      if (data.success) {
                        setActiveBillModal(data.bill);
                        navigateTo('billing');
                      }
                    });
                }}
              >
                <div>
                  <div style={{ fontSize: '13.5px', fontWeight: 700, color: '#fbbf24', fontFamily: 'var(--font-mono)' }}>
                    {b.bill_number}
                  </div>
                  <div style={{ fontSize: '12px', color: '#94a3b8', marginTop: '2px' }}>
                    {b.table_number} • {formatTime(b.created_at)}
                  </div>
                </div>

                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontSize: '15px', fontWeight: 800, color: '#f8fafc', fontFamily: 'var(--font-mono)' }}>
                    {formatCurrency(b.grand_total)}
                  </div>
                  <span style={{
                    fontSize: '10px',
                    fontWeight: 700,
                    padding: '2px 6px',
                    borderRadius: '4px',
                    background: b.payment_method === 'UPI' ? 'rgba(168, 85, 247, 0.2)' : 'rgba(16, 185, 129, 0.2)',
                    color: b.payment_method === 'UPI' ? '#c084fc' : '#34d399'
                  }}>
                    {b.payment_method} • {b.payment_status}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
