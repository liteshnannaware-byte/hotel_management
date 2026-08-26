import React, { useState, useEffect } from 'react';
import { formatCurrency, formatDateTime } from '../utils/formatters';
import { exportTableToCSV, triggerPrintReceipt } from '../utils/printReceipt';
import { useRestaurant } from '../context/RestaurantContext';
import {
  BarChart3,
  Calendar,
  IndianRupee,
  ShoppingBag,
  Download,
  Printer,
  TrendingUp,
  Percent,
  Flame,
  CreditCard,
  Banknote,
  QrCode
} from 'lucide-react';

export default function ReportsView() {
  const { toast } = useRestaurant();
  const [range, setRange] = useState('today');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [reportData, setReportData] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchReports = () => {
    setLoading(true);
    let url = `/api/reports/sales?range=${range}`;
    if (range === 'custom' && startDate && endDate) {
      url += `&start_date=${startDate}&end_date=${endDate}`;
    }

    fetch(url)
      .then(res => res.json())
      .then(data => {
        if (data.success) {
          setReportData(data);
        }
        setLoading(false);
      })
      .catch(err => {
        console.error(err);
        setLoading(false);
      });
  };

  useEffect(() => {
    fetchReports();
  }, [range, startDate, endDate]);

  const handleExportCSV = () => {
    if (!reportData || !reportData.bills || reportData.bills.length === 0) {
      toast.warning('No bill records to export in this date range');
      return;
    }

    const rows = [
      ['Bill Number', 'Table', 'Date & Time', 'Subtotal (INR)', 'Discount (INR)', 'CGST 2.5% (INR)', 'SGST 2.5% (INR)', 'Grand Total (INR)', 'Payment Method', 'Cashier', 'Status']
    ];

    reportData.bills.forEach(b => {
      rows.push([
        b.bill_number,
        b.table_number,
        new Date(b.created_at).toLocaleString(),
        b.subtotal,
        b.discount,
        b.cgst,
        b.sgst,
        b.grand_total,
        b.payment_method,
        b.cashier_name || 'Admin',
        b.payment_status
      ]);
    });

    exportTableToCSV(`Sarkar_Hotel_Sales_Report_${range}_${new Date().toISOString().split('T')[0]}.csv`, rows);
    toast.success('Sales report exported to CSV successfully!');
  };

  const summary = reportData?.summary || {};
  const payments = reportData?.payment_breakdown || {};
  const topDishes = reportData?.top_dishes || [];
  const bills = reportData?.bills || [];

  const totalPaymentsAmount = (payments.CASH?.amount || 0) + (payments.UPI?.amount || 0) + (payments.CARD?.amount || 0);

  return (
    <div className="animate-fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '22px' }}>
      {/* Top Header & Range Controls */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '16px' }}>
        <div>
          <h2 style={{ fontSize: '24px', color: '#f8fafc', fontWeight: 800 }}>
            Sales & Revenue Analytics
          </h2>
          <p style={{ fontSize: '13px', color: '#94a3b8', margin: '4px 0 0' }}>
            GST collection reports, payment mode distribution, top dish turnover, and audit logs.
          </p>
        </div>

        <div style={{ display: 'flex', gap: '10px' }}>
          <button className="btn btn-secondary" onClick={handleExportCSV}>
            <Download size={15} />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {/* Date Range Selector Card */}
      <div className="glass-card" style={{ padding: '14px 20px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '14px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', overflowX: 'auto' }}>
          <Calendar size={18} color="#f59e0b" />
          {[
            { id: 'today', label: 'Today' },
            { id: 'yesterday', label: 'Yesterday' },
            { id: '7days', label: 'Last 7 Days' },
            { id: '30days', label: 'Last 30 Days' },
            { id: 'custom', label: 'Custom Range' }
          ].map(r => (
            <button
              key={r.id}
              onClick={() => setRange(r.id)}
              style={{
                padding: '7px 14px',
                borderRadius: '8px',
                fontSize: '12.5px',
                fontWeight: 600,
                cursor: 'pointer',
                border: range === r.id ? '1px solid #f59e0b' : '1px solid rgba(255,255,255,0.08)',
                background: range === r.id ? 'linear-gradient(135deg, #f59e0b, #d97706)' : 'var(--bg-elevated)',
                color: range === r.id ? '#0b0f17' : '#cbd5e1',
                whiteSpace: 'nowrap'
              }}
            >
              {r.label}
            </button>
          ))}
        </div>

        {range === 'custom' && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <input
              type="date"
              className="form-input"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              style={{ width: '140px', height: '34px', fontSize: '12px' }}
            />
            <span style={{ color: '#94a3b8' }}>to</span>
            <input
              type="date"
              className="form-input"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              style={{ width: '140px', height: '34px', fontSize: '12px' }}
            />
          </div>
        )}
      </div>

      {/* Summary KPI Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '16px' }}>
        {/* Gross Sales */}
        <div className="glass-card" style={{ padding: '18px', borderLeft: '4px solid #f59e0b' }}>
          <div style={{ fontSize: '12.5px', fontWeight: 600, color: '#94a3b8', marginBottom: '8px' }}>Gross Revenue (₹)</div>
          <div style={{ fontSize: '26px', fontWeight: 900, color: '#f8fafc', fontFamily: 'var(--font-mono)' }}>
            {formatCurrency(summary.total_gross_sales || 0)}
          </div>
          <div style={{ fontSize: '11.5px', color: '#10b981', marginTop: '6px' }}>
            {summary.total_orders_count || 0} Bills Settle Rate
          </div>
        </div>

        {/* GST Tax Collected */}
        <div className="glass-card" style={{ padding: '18px', borderLeft: '4px solid #3b82f6' }}>
          <div style={{ fontSize: '12.5px', fontWeight: 600, color: '#94a3b8', marginBottom: '8px' }}>Total GST Collected</div>
          <div style={{ fontSize: '26px', fontWeight: 900, color: '#60a5fa', fontFamily: 'var(--font-mono)' }}>
            {formatCurrency(summary.total_tax || 0)}
          </div>
          <div style={{ fontSize: '11px', color: '#94a3b8', marginTop: '6px' }}>
            CGST: {formatCurrency(summary.total_cgst || 0)} | SGST: {formatCurrency(summary.total_sgst || 0)}
          </div>
        </div>

        {/* Discounts Given */}
        <div className="glass-card" style={{ padding: '18px', borderLeft: '4px solid #ec4899' }}>
          <div style={{ fontSize: '12.5px', fontWeight: 600, color: '#94a3b8', marginBottom: '8px' }}>Discounts Provided</div>
          <div style={{ fontSize: '26px', fontWeight: 900, color: '#f472b6', fontFamily: 'var(--font-mono)' }}>
            {formatCurrency(summary.total_discount || 0)}
          </div>
          <div style={{ fontSize: '11.5px', color: '#94a3b8', marginTop: '6px' }}>
            Net Subtotal: {formatCurrency(summary.total_subtotal || 0)}
          </div>
        </div>

        {/* Average Bill Value */}
        <div className="glass-card" style={{ padding: '18px', borderLeft: '4px solid #10b981' }}>
          <div style={{ fontSize: '12.5px', fontWeight: 600, color: '#94a3b8', marginBottom: '8px' }}>Avg Bill Value (AOV)</div>
          <div style={{ fontSize: '26px', fontWeight: 900, color: '#34d399', fontFamily: 'var(--font-mono)' }}>
            {formatCurrency(summary.avg_bill_value || 0)}
          </div>
          <div style={{ fontSize: '11.5px', color: '#94a3b8', marginTop: '6px' }}>
            Per dining table turnover
          </div>
        </div>
      </div>

      {/* 2-Column: Payment Breakdown + Top Selling Dishes */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))', gap: '20px' }}>
        {/* Payment Modes */}
        <div className="glass-card" style={{ padding: '22px' }}>
          <h3 style={{ fontSize: '16px', color: '#f8fafc', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <CreditCard size={18} color="#f59e0b" />
            <span>Payment Mode Breakdown</span>
          </h3>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            {[
              { id: 'CASH', label: 'Cash Payments', icon: Banknote, color: '#10b981', data: payments.CASH },
              { id: 'UPI', label: 'UPI / QR Code', icon: QrCode, color: '#a855f7', data: payments.UPI },
              { id: 'CARD', label: 'Card Swipes', icon: CreditCard, color: '#3b82f6', data: payments.CARD }
            ].map(m => {
              const amount = m.data?.amount || 0;
              const count = m.data?.count || 0;
              const percent = totalPaymentsAmount > 0 ? Math.round((amount / totalPaymentsAmount) * 100) : 0;
              const Icon = m.icon;

              return (
                <div key={m.id} style={{ background: 'var(--bg-elevated)', padding: '14px 16px', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.05)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <Icon size={16} color={m.color} />
                      <span style={{ fontSize: '13.5px', fontWeight: 600, color: '#f1f5f9' }}>{m.label}</span>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <span style={{ fontSize: '14.5px', fontWeight: 800, color: '#f8fafc', fontFamily: 'var(--font-mono)' }}>
                        {formatCurrency(amount)}
                      </span>
                      <span style={{ fontSize: '11px', color: '#94a3b8', marginLeft: '6px' }}>
                        ({count} bills • {percent}%)
                      </span>
                    </div>
                  </div>

                  <div style={{ height: '6px', background: 'rgba(255,255,255,0.08)', borderRadius: '999px', overflow: 'hidden' }}>
                    <div style={{ height: '100%', width: `${percent}%`, background: m.color, borderRadius: '999px' }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Top 10 Best-Selling Dishes */}
        <div className="glass-card" style={{ padding: '22px' }}>
          <h3 style={{ fontSize: '16px', color: '#f8fafc', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Flame size={18} color="#ef4444" />
            <span>Top Revenue Generating Dishes</span>
          </h3>

          {topDishes.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '30px', color: '#64748b', fontSize: '13px' }}>
              No dishes sold in this date range yet.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {topDishes.slice(0, 6).map((dish, idx) => (
                <div
                  key={dish.name}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '10px 14px',
                    background: 'var(--bg-elevated)',
                    borderRadius: '10px',
                    border: '1px solid rgba(255,255,255,0.05)'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <span style={{
                      width: '22px',
                      height: '22px',
                      borderRadius: '50%',
                      background: idx === 0 ? '#f59e0b' : idx === 1 ? '#94a3b8' : idx === 2 ? '#b45309' : 'rgba(255,255,255,0.1)',
                      color: idx <= 2 ? '#0b0f17' : '#94a3b8',
                      fontSize: '11px',
                      fontWeight: 800,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center'
                    }}>
                      {idx + 1}
                    </span>
                    <div>
                      <div style={{ fontSize: '13px', fontWeight: 700, color: '#f1f5f9' }}>{dish.name}</div>
                      <div style={{ fontSize: '11px', color: '#94a3b8' }}>{dish.quantity} orders sold</div>
                    </div>
                  </div>

                  <div style={{ fontSize: '14px', fontWeight: 800, color: '#fbbf24', fontFamily: 'var(--font-mono)' }}>
                    {formatCurrency(dish.revenue)}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Detailed Bill History Table */}
      <div className="glass-card" style={{ padding: '0', overflow: 'hidden' }}>
        <div style={{ padding: '16px 20px', borderBottom: '1px solid rgba(255,255,255,0.08)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h3 style={{ fontSize: '16px', color: '#f8fafc', margin: 0 }}>
            Settled Bill Register ({bills.length} Records)
          </h3>
        </div>

        <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '13px' }}>
          <thead>
            <tr style={{ background: 'var(--bg-elevated)', borderBottom: '1px solid rgba(255,255,255,0.08)', color: '#94a3b8', fontSize: '11.5px', textTransform: 'uppercase' }}>
              <th style={{ padding: '12px 20px' }}>Bill #</th>
              <th style={{ padding: '12px 16px' }}>Table</th>
              <th style={{ padding: '12px 16px' }}>Date & Time</th>
              <th style={{ padding: '12px 16px' }}>Subtotal</th>
              <th style={{ padding: '12px 16px' }}>Tax (GST)</th>
              <th style={{ padding: '12px 16px' }}>Grand Total</th>
              <th style={{ padding: '12px 16px' }}>Payment Method</th>
            </tr>
          </thead>
          <tbody>
            {bills.map(b => (
              <tr key={b.id} style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                <td style={{ padding: '12px 20px', fontWeight: 700, color: '#fbbf24', fontFamily: 'var(--font-mono)' }}>
                  {b.bill_number}
                </td>
                <td style={{ padding: '12px 16px', color: '#f1f5f9' }}>{b.table_number}</td>
                <td style={{ padding: '12px 16px', color: '#94a3b8' }}>{formatDateTime(b.created_at)}</td>
                <td style={{ padding: '12px 16px', color: '#cbd5e1' }}>{formatCurrency(b.subtotal)}</td>
                <td style={{ padding: '12px 16px', color: '#60a5fa' }}>{formatCurrency((b.cgst || 0) + (b.sgst || 0))}</td>
                <td style={{ padding: '12px 16px', fontWeight: 800, color: '#f8fafc', fontFamily: 'var(--font-mono)' }}>
                  {formatCurrency(b.grand_total)}
                </td>
                <td style={{ padding: '12px 16px' }}>
                  <span style={{
                    fontSize: '11px',
                    fontWeight: 700,
                    padding: '2px 8px',
                    borderRadius: '4px',
                    background: b.payment_method === 'UPI' ? 'rgba(168,85,247,0.15)' : 'rgba(16,185,129,0.15)',
                    color: b.payment_method === 'UPI' ? '#c084fc' : '#34d399'
                  }}>
                    {b.payment_method}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {bills.length === 0 && (
          <div style={{ textAlign: 'center', padding: '40px', color: '#64748b' }}>
            No bills settled for this period.
          </div>
        )}
      </div>
    </div>
  );
}
