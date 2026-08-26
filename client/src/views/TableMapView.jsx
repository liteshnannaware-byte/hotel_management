import React, { useState, useEffect } from 'react';
import { useRestaurant } from '../context/RestaurantContext';
import { formatCurrency, getDurationSince } from '../utils/formatters';
import Modal from '../components/Modal';
import {
  Users,
  Plus,
  Receipt,
  RotateCcw,
  ArrowRightLeft,
  Clock,
  Utensils,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  Filter,
  Grid3X3
} from 'lucide-react';

export default function TableMapView() {
  const { navigateTo, toast, refreshCounter, triggerRefresh, setActiveBillModal } = useRestaurant();
  const [tables, setTables] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedRange, setSelectedRange] = useState('ALL'); // 'ALL' | '1-10' | '11-20' | '21-30'
  const [statusFilter, setStatusFilter] = useState('ALL'); // 'ALL' | 'AVAILABLE' | 'OCCUPIED' | 'BILL_PENDING'
  const [transferModal, setTransferModal] = useState({ open: false, sourceTable: null, targetTableId: '' });

  const fetchTables = () => {
    fetch('/api/tables')
      .then(res => res.json())
      .then(data => {
        if (data.success) {
          setTables(data.tables || []);
        }
        setLoading(false);
      })
      .catch(err => {
        console.error('Error loading tables:', err);
        setLoading(false);
      });
  };

  useEffect(() => {
    fetchTables();
    const interval = setInterval(fetchTables, 8000);
    return () => clearInterval(interval);
  }, [refreshCounter]);

  // Request/Generate Bill for Table -> changes status to BILL_PENDING
  const handleGenerateBill = async (table) => {
    try {
      const res = await fetch('/api/bills/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ table_id: table.id })
      });
      const data = await res.json();
      if (data.success) {
        toast.success(`Bill generated for Table ${table.table_number}! Status: BILL PENDING`);
        triggerRefresh();
        setActiveBillModal(data.bill);
      } else {
        toast.error(data.message || 'Failed to generate bill');
      }
    } catch (err) {
      toast.error(err.message);
    }
  };

  // Clear table manually
  const handleClearTable = async (table) => {
    if (!window.confirm(`Are you sure you want to clear and reset Table ${table.table_number} to AVAILABLE?`)) return;
    try {
      const res = await fetch(`/api/tables/${table.id}/clear`, { method: 'POST' });
      const data = await res.json();
      if (data.success) {
        toast.info(`Table ${table.table_number} reset to AVAILABLE`);
        triggerRefresh();
      } else {
        toast.error(data.message);
      }
    } catch (err) {
      toast.error(err.message);
    }
  };

  // Transfer table order
  const handleTransferSubmit = async () => {
    if (!transferModal.sourceTable || !transferModal.targetTableId) {
      toast.warning('Please select an available destination table');
      return;
    }
    try {
      const res = await fetch(`/api/tables/${transferModal.sourceTable.id}/transfer`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ targetTableId: transferModal.targetTableId })
      });
      const data = await res.json();
      if (data.success) {
        toast.success(data.message);
        setTransferModal({ open: false, sourceTable: null, targetTableId: '' });
        triggerRefresh();
      } else {
        toast.error(data.message);
      }
    } catch (err) {
      toast.error(err.message);
    }
  };

  const rangeButtons = [
    { id: 'ALL', label: `All Tables (1-30)` },
    { id: '1-10', label: 'Tables 1 - 10' },
    { id: '11-20', label: 'Tables 11 - 20' },
    { id: '21-30', label: 'Tables 21 - 30' }
  ];

  const filteredTables = tables.filter(t => {
    const num = parseInt(t.table_number.replace(/\D/g, '')) || 0;
    
    // Range filter
    let matchRange = true;
    if (selectedRange === '1-10') matchRange = (num >= 1 && num <= 10);
    else if (selectedRange === '11-20') matchRange = (num >= 11 && num <= 20);
    else if (selectedRange === '21-30') matchRange = (num >= 21 && num <= 30);

    // Status filter
    let matchStatus = true;
    if (statusFilter !== 'ALL') matchStatus = (t.status === statusFilter);

    return matchRange && matchStatus;
  });

  const availableCount = tables.filter(t => t.status === 'AVAILABLE').length;
  const occupiedCount = tables.filter(t => t.status === 'OCCUPIED').length;
  const billPendingCount = tables.filter(t => t.status === 'BILL_PENDING').length;

  return (
    <div className="animate-fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* Header & Status Legend */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '16px' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <h2 style={{ fontSize: '24px', color: '#f8fafc', fontWeight: 800, letterSpacing: '-0.02em' }}>
              Table Floor Map (Tables 1 to 30)
            </h2>
            <span style={{ fontSize: '11px', background: 'rgba(245, 158, 11, 0.2)', color: '#fbbf24', padding: '3px 8px', borderRadius: '6px', fontWeight: 800 }}>
              30 Live Tables
            </span>
          </div>
          <p style={{ fontSize: '13.5px', color: '#94a3b8', margin: '4px 0 0' }}>
            Real-time table lifecycle: <strong style={{ color: 'var(--status-available)' }}>Available</strong> → <strong style={{ color: 'var(--status-occupied)' }}>Occupied</strong> → <strong style={{ color: 'var(--status-pending)' }}>Bill Pending</strong> → <strong style={{ color: 'var(--status-available)' }}>Available</strong>
          </p>
        </div>

        {/* Legend Summary / Quick Status Filter */}
        <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
          <button
            onClick={() => setStatusFilter(statusFilter === 'AVAILABLE' ? 'ALL' : 'AVAILABLE')}
            className="status-pill available"
            style={{
              padding: '6px 14px',
              fontSize: '12px',
              cursor: 'pointer',
              boxShadow: statusFilter === 'AVAILABLE' ? '0 0 10px rgba(16, 185, 129, 0.4)' : 'none'
            }}
          >
            <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: 'var(--status-available)' }} />
            <span>Available ({availableCount})</span>
          </button>

          <button
            onClick={() => setStatusFilter(statusFilter === 'OCCUPIED' ? 'ALL' : 'OCCUPIED')}
            className="status-pill occupied"
            style={{
              padding: '6px 14px',
              fontSize: '12px',
              cursor: 'pointer',
              boxShadow: statusFilter === 'OCCUPIED' ? '0 0 10px rgba(245, 158, 11, 0.4)' : 'none'
            }}
          >
            <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: 'var(--status-occupied)' }} />
            <span>Occupied ({occupiedCount})</span>
          </button>

          <button
            onClick={() => setStatusFilter(statusFilter === 'BILL_PENDING' ? 'ALL' : 'BILL_PENDING')}
            className="status-pill bill-pending"
            style={{
              padding: '6px 14px',
              fontSize: '12px',
              cursor: 'pointer',
              boxShadow: statusFilter === 'BILL_PENDING' ? '0 0 10px rgba(168, 85, 247, 0.4)' : 'none'
            }}
          >
            <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: 'var(--status-pending)' }} />
            <span>Bill Pending ({billPendingCount})</span>
          </button>

          {statusFilter !== 'ALL' && (
            <button
              onClick={() => setStatusFilter('ALL')}
              style={{ background: 'none', border: 'none', color: '#94a3b8', fontSize: '11.5px', cursor: 'pointer', textDecoration: 'underline' }}
            >
              Reset Filter
            </button>
          )}
        </div>
      </div>

      {/* Table Range Selector (1-10, 11-20, 21-30) */}
      <div style={{ display: 'flex', gap: '8px', overflowX: 'auto', paddingBottom: '4px' }}>
        {rangeButtons.map(rg => {
          const isSelected = selectedRange === rg.id;
          let count = 0;
          if (rg.id === 'ALL') count = tables.length;
          else if (rg.id === '1-10') count = tables.filter(t => (parseInt(t.table_number.replace(/\D/g, '')) || 0) <= 10).length;
          else if (rg.id === '11-20') count = tables.filter(t => { const n = parseInt(t.table_number.replace(/\D/g, '')) || 0; return n >= 11 && n <= 20; }).length;
          else if (rg.id === '21-30') count = tables.filter(t => (parseInt(t.table_number.replace(/\D/g, '')) || 0) >= 21).length;

          return (
            <button
              key={rg.id}
              onClick={() => setSelectedRange(rg.id)}
              style={{
                padding: '8px 18px',
                borderRadius: '999px',
                fontSize: '13px',
                fontWeight: 600,
                cursor: 'pointer',
                border: isSelected ? '1px solid #f59e0b' : '1px solid rgba(255,255,255,0.08)',
                background: isSelected ? 'linear-gradient(135deg, rgba(245, 158, 11, 0.25) 0%, rgba(245, 158, 11, 0.1) 100%)' : 'var(--bg-elevated)',
                color: isSelected ? '#fbbf24' : '#94a3b8',
                transition: 'all 0.15s ease',
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                whiteSpace: 'nowrap'
              }}
            >
              <span>{rg.label}</span>
              <span style={{
                fontSize: '11px',
                padding: '1px 6px',
                borderRadius: '999px',
                background: isSelected ? '#f59e0b' : 'rgba(255,255,255,0.1)',
                color: isSelected ? '#0b0f17' : '#94a3b8',
                fontWeight: 700
              }}>
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* 30 Table Floor Grid */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))',
        gap: '16px'
      }}>
        {filteredTables.map(table => {
          const isAvail = table.status === 'AVAILABLE';
          const isOcc = table.status === 'OCCUPIED';
          const isBillPending = table.status === 'BILL_PENDING';

          let borderColor = 'rgba(255,255,255,0.08)';
          let statusLabel = 'Available';
          let statusClass = 'available';

          if (isOcc) {
            borderColor = 'rgba(245, 158, 11, 0.4)';
            statusLabel = 'Occupied';
            statusClass = 'occupied';
          } else if (isBillPending) {
            borderColor = 'rgba(168, 85, 247, 0.5)';
            statusLabel = 'Bill Pending';
            statusClass = 'bill-pending';
          } else {
            borderColor = 'rgba(16, 185, 129, 0.3)';
          }

          return (
            <div
              key={table.id}
              className="glass-card"
              style={{
                borderRadius: '14px',
                border: `1.5px solid ${borderColor}`,
                padding: '16px',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                gap: '12px',
                background: isBillPending
                  ? 'linear-gradient(145deg, rgba(168, 85, 247, 0.08) 0%, rgba(18, 25, 38, 0.95) 100%)'
                  : isOcc
                  ? 'linear-gradient(145deg, rgba(245, 158, 11, 0.08) 0%, rgba(18, 25, 38, 0.95) 100%)'
                  : 'var(--bg-card)'
              }}
            >
              {/* Card Header: Table Number & Status Pill */}
              <div>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '6px' }}>
                  <div style={{ display: 'flex', alignItems: 'baseline', gap: '8px' }}>
                    <div style={{
                      fontSize: '20px',
                      fontWeight: 900,
                      color: isBillPending ? '#c084fc' : isOcc ? '#fbbf24' : '#34d399',
                      fontFamily: 'var(--font-mono)'
                    }}>
                      {table.name}
                    </div>
                    <span style={{ fontSize: '11px', color: '#64748b', fontFamily: 'var(--font-mono)' }}>
                      ({table.table_number})
                    </span>
                  </div>

                  <span className={`status-pill ${statusClass}`}>
                    {statusLabel}
                  </span>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '12px', color: '#64748b' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <Users size={13} />
                    <span>{table.capacity} Seats</span>
                  </div>
                </div>
              </div>

              {/* Order Details Body */}
              {isAvail ? (
                <div style={{
                  padding: '14px 10px',
                  background: 'rgba(16, 185, 129, 0.04)',
                  borderRadius: '10px',
                  textAlign: 'center',
                  border: '1px dashed rgba(16, 185, 129, 0.2)'
                }}>
                  <div style={{ fontSize: '12px', color: '#10b981', fontWeight: 600 }}>
                    ✨ Clean & Available
                  </div>
                  <div style={{ fontSize: '11px', color: '#64748b', marginTop: '2px' }}>
                    Click below to start new order
                  </div>
                </div>
              ) : (
                <div style={{
                  padding: '10px 12px',
                  background: 'var(--bg-elevated)',
                  borderRadius: '10px',
                  border: '1px solid rgba(255, 255, 255, 0.05)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '6px'
                }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '5px', fontSize: '11.5px', color: '#94a3b8' }}>
                      <Clock size={12} color="#f59e0b" />
                      <span>{getDurationSince(table.order_time)}</span>
                    </div>
                    <span style={{ fontSize: '11px', color: '#cbd5e1', fontWeight: 600 }}>
                      {table.items_count} items
                    </span>
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
                    <span style={{ fontSize: '11.5px', color: '#94a3b8' }}>Running Bill:</span>
                    <span style={{ fontSize: '17px', fontWeight: 800, color: '#f8fafc', fontFamily: 'var(--font-mono)' }}>
                      {formatCurrency(table.running_total)}
                    </span>
                  </div>

                  {table.customer_name && (
                    <div style={{ fontSize: '10.5px', color: '#cbd5e1', borderTop: '1px solid rgba(255,255,255,0.06)', paddingTop: '4px' }}>
                      👤 {table.customer_name} {table.customer_phone ? `(${table.customer_phone})` : ''}
                    </div>
                  )}
                </div>
              )}

              {/* Action Buttons */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                {isAvail && (
                  <button
                    className="btn btn-gold"
                    onClick={() => navigateTo('pos', table)}
                    style={{ width: '100%', padding: '9px', fontSize: '13px' }}
                  >
                    <Plus size={15} />
                    <span>Take Order</span>
                  </button>
                )}

                {isOcc && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px' }}>
                      <button
                        className="btn btn-gold"
                        onClick={() => navigateTo('pos', table)}
                        style={{ fontSize: '12px', padding: '8px 6px' }}
                      >
                        <Utensils size={13} />
                        <span>+ Add KOT</span>
                      </button>

                      <button
                        className="btn btn-purple"
                        onClick={() => handleGenerateBill(table)}
                        style={{ fontSize: '12px', padding: '8px 6px' }}
                      >
                        <Receipt size={13} />
                        <span>Gen Bill</span>
                      </button>
                    </div>

                    <div style={{ display: 'flex', gap: '6px' }}>
                      <button
                        className="btn btn-secondary"
                        onClick={() => setTransferModal({ open: true, sourceTable: table, targetTableId: '' })}
                        style={{ flex: 1, fontSize: '11px', padding: '5px' }}
                      >
                        <ArrowRightLeft size={11} />
                        <span>Shift Table</span>
                      </button>

                      <button
                        className="btn btn-secondary"
                        onClick={() => handleClearTable(table)}
                        style={{ flex: 1, fontSize: '11px', padding: '5px', color: '#f87171' }}
                      >
                        <RotateCcw size={11} />
                        <span>Clear</span>
                      </button>
                    </div>
                  </div>
                )}

                {isBillPending && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                    <button
                      className="btn btn-gold"
                      onClick={() => handleGenerateBill(table)}
                      style={{ width: '100%', fontSize: '13px', padding: '9px' }}
                    >
                      <Receipt size={15} />
                      <span>Settle & Pay Bill</span>
                    </button>

                    <div style={{ display: 'flex', gap: '6px' }}>
                      <button
                        className="btn btn-secondary"
                        onClick={() => navigateTo('pos', table)}
                        style={{ flex: 1, fontSize: '11px', padding: '5px' }}
                      >
                        <span>+ Add Item</span>
                      </button>
                      <button
                        className="btn btn-secondary"
                        onClick={() => handleClearTable(table)}
                        style={{ flex: 1, fontSize: '11px', padding: '5px', color: '#f87171' }}
                      >
                        <span>Reset</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Table Transfer Modal */}
      <Modal
        isOpen={transferModal.open}
        onClose={() => setTransferModal({ open: false, sourceTable: null, targetTableId: '' })}
        title={`Transfer Order from ${transferModal.sourceTable?.name}`}
        subtitle="Shift running order to another available table"
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <label style={{ fontSize: '13px', fontWeight: 600, color: '#cbd5e1' }}>
            Select Target Available Table:
          </label>

          <select
            className="form-input"
            value={transferModal.targetTableId}
            onChange={(e) => setTransferModal({ ...transferModal, targetTableId: e.target.value })}
          >
            <option value="">-- Choose Available Table (1 - 30) --</option>
            {tables
              .filter(t => t.status === 'AVAILABLE')
              .map(t => (
                <option key={t.id} value={t.id}>
                  {t.name} ({t.table_number} - {t.capacity} Seats)
                </option>
              ))}
          </select>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '10px' }}>
            <button
              className="btn btn-secondary"
              onClick={() => setTransferModal({ open: false, sourceTable: null, targetTableId: '' })}
            >
              Cancel
            </button>
            <button
              className="btn btn-gold"
              onClick={handleTransferSubmit}
              disabled={!transferModal.targetTableId}
            >
              Confirm Transfer
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
