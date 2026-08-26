import React, { useState, useEffect } from 'react';
import { useRestaurant } from '../context/RestaurantContext';
import { useAuth } from '../context/AuthContext';
import { formatCurrency, formatDateTime } from '../utils/formatters';
import { triggerPrintReceipt } from '../utils/printReceipt';
import Modal from '../components/Modal';
import {
  Receipt,
  QrCode,
  CreditCard,
  Banknote,
  Send,
  Printer,
  Search,
  CheckCircle2,
  Clock,
  ArrowRight,
  ExternalLink,
  MessageCircle,
  Sparkles,
  RefreshCw,
  Crown,
  Smartphone,
  Check,
  Zap
} from 'lucide-react';

export default function BillingView() {
  const { settings, toast, triggerRefresh, refreshCounter, activeBillModal, setActiveBillModal } = useRestaurant();
  const { currentUser } = useAuth();

  const [bills, setBills] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [paymentFilter, setPaymentFilter] = useState('all');
  const [dateFilter, setDateFilter] = useState('');

  // Settlement & Modal State
  const [selectedBill, setSelectedBill] = useState(null);
  const [paymentMethod, setPaymentMethod] = useState('CASH'); // 'CASH' | 'UPI' | 'CARD' | 'SPLIT'
  const [cashTendered, setCashTendered] = useState('');
  const [transactionRef, setTransactionRef] = useState('');

  // 2-Step e-Bill Sender State
  const [ebillModalOpen, setEbillModalOpen] = useState(false);
  const [customerMobile, setCustomerMobile] = useState('');
  const [isDispatching, setIsDispatching] = useState(false);
  const [dispatchSuccessData, setDispatchSuccessData] = useState(null);

  const fetchBills = () => {
    let url = '/api/bills?';
    if (paymentFilter !== 'all') url += `payment_method=${paymentFilter}&`;
    if (dateFilter) url += `date=${dateFilter}&`;
    if (searchQuery) url += `search=${encodeURIComponent(searchQuery)}&`;

    fetch(url)
      .then(res => res.json())
      .then(data => {
        if (data.success) {
          setBills(data.bills || []);
        }
        setLoading(false);
      })
      .catch(err => {
        console.error(err);
        setLoading(false);
      });
  };

  useEffect(() => {
    fetchBills();
  }, [refreshCounter, paymentFilter, dateFilter, searchQuery]);

  // If redirected with activeBillModal from TableMap or POS
  useEffect(() => {
    if (activeBillModal) {
      loadBillDetails(activeBillModal.bill_number);
    }
  }, [activeBillModal]);

  const loadBillDetails = async (billNumber) => {
    try {
      const res = await fetch(`/api/bills/${billNumber}`);
      const data = await res.json();
      if (data.success) {
        setSelectedBill(data.bill);
        setCashTendered(data.bill.grand_total);
        if (data.bill.order?.customer_phone) {
          setCustomerMobile(data.bill.order.customer_phone);
        } else if (data.bill.ebill_phone) {
          setCustomerMobile(data.bill.ebill_phone.replace(/^91/, ''));
        }
      }
    } catch (err) {
      toast.error('Failed to load bill details');
    }
  };

  // Settle Payment
  const handleSettlePayment = async () => {
    if (!selectedBill) return;

    const payload = {
      bill_number: selectedBill.bill_number,
      payment_method: paymentMethod,
      cash_tendered: paymentMethod === 'CASH' ? Number(cashTendered) : Number(selectedBill.grand_total),
      transaction_ref: transactionRef,
      cashier_name: currentUser?.name || 'Admin'
    };

    try {
      const res = await fetch('/api/bills/settle', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await res.json();

      if (data.success) {
        toast.success(`🎉 Bill ${selectedBill.bill_number} Settled via ${paymentMethod}! Table is now AVAILABLE.`);
        setSelectedBill(data.bill);
        fetchBills();
        triggerRefresh();

        // If customer phone is known, open quick e-Bill sender automatically
        if (customerMobile) {
          setEbillModalOpen(true);
        }
      } else {
        toast.error(data.message || 'Settlement failed');
      }
    } catch (err) {
      toast.error(err.message);
    }
  };

  // Open e-Bill Modal
  const handleOpenEbillModal = () => {
    if (!selectedBill) return;
    setDispatchSuccessData(null);
    if (!customerMobile && selectedBill.order?.customer_phone) {
      setCustomerMobile(selectedBill.order.customer_phone);
    }
    setEbillModalOpen(true);
  };

  // 1-Click e-Bill Send via WhatsApp & Text SMS
  const handleSendEbillDirect = async (e) => {
    if (e) e.preventDefault();
    if (!selectedBill) return;

    if (!customerMobile || customerMobile.trim().length < 10) {
      toast.warning('Please enter a valid 10-digit customer mobile number');
      return;
    }

    setIsDispatching(true);
    try {
      const res = await fetch(`/api/bills/${selectedBill.bill_number}/send-ebill`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          phone: customerMobile.trim(),
          channel: 'BOTH'
        })
      });
      const data = await res.json();

      if (data.success) {
        setDispatchSuccessData(data);
        toast.success(`✅ e-Bill sent to ${data.phone} via WhatsApp & SMS!`);
        fetchBills();
        triggerRefresh();
      } else {
        toast.error(data.message || 'Failed to dispatch e-Bill');
      }
    } catch (err) {
      toast.error(err.message || 'Network error sending e-Bill');
    } finally {
      setIsDispatching(false);
    }
  };

  const grandTotal = selectedBill ? Number(selectedBill.grand_total || 0) : 0;
  const tenderedNum = Number(cashTendered || 0);
  const changeToReturn = Math.max(0, tenderedNum - grandTotal);

  return (
    <div className="animate-fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* Top Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '16px' }}>
        <div>
          <h2 style={{ fontSize: '24px', color: '#f8fafc', fontWeight: 800 }}>
            Billing & Invoicing Desk
          </h2>
          <p style={{ fontSize: '13px', color: '#94a3b8', margin: '4px 0 0' }}>
            Instant UPI QR generation, Cash change calculations, Thermal POS receipt printing, and 1-click WhatsApp & SMS e-bills.
          </p>
        </div>

        <div style={{ display: 'flex', gap: '10px' }}>
          <button className="btn btn-secondary" onClick={fetchBills}>
            <RefreshCw size={15} />
            <span>Refresh Bills</span>
          </button>
        </div>
      </div>

      {/* Main 2-Column Layout: Left (Bills Register), Right (Active Bill Invoice & Checkout) */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: '1fr 520px',
        gap: '20px',
        alignItems: 'start'
      }}>
        {/* Left: Bill Register */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          {/* Filters Bar */}
          <div className="glass-card" style={{ padding: '14px 18px', display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
            <div style={{ flex: 1, minWidth: '180px', position: 'relative' }}>
              <Search size={15} color="#94a3b8" style={{ position: 'absolute', left: '12px', top: '11px' }} />
              <input
                type="text"
                className="form-input"
                placeholder="Search Bill # or Table..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                style={{ paddingLeft: '34px', height: '36px', fontSize: '13px' }}
              />
            </div>

            <select
              className="form-input"
              value={paymentFilter}
              onChange={(e) => setPaymentFilter(e.target.value)}
              style={{ width: '130px', height: '36px', fontSize: '12.5px' }}
            >
              <option value="all">All Modes</option>
              <option value="CASH">Cash</option>
              <option value="UPI">UPI</option>
              <option value="CARD">Card</option>
            </select>

            <input
              type="date"
              className="form-input"
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              style={{ width: '150px', height: '36px', fontSize: '12.5px' }}
            />
          </div>

          {/* Bills Table */}
          <div className="glass-card" style={{ padding: '0', overflow: 'hidden' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '13px' }}>
              <thead>
                <tr style={{ background: 'var(--bg-elevated)', borderBottom: '1px solid rgba(255,255,255,0.08)', color: '#94a3b8', fontSize: '11.5px', textTransform: 'uppercase' }}>
                  <th style={{ padding: '12px 16px' }}>Bill Number</th>
                  <th style={{ padding: '12px 14px' }}>Table / Guest</th>
                  <th style={{ padding: '12px 14px' }}>Total Amount</th>
                  <th style={{ padding: '12px 14px' }}>Payment</th>
                  <th style={{ padding: '12px 14px' }}>Status</th>
                  <th style={{ padding: '12px 16px', textAlign: 'right' }}>View</th>
                </tr>
              </thead>
              <tbody>
                {bills.map(b => {
                  const isSelected = selectedBill?.bill_number === b.bill_number;
                  const isPaid = b.payment_status === 'PAID';

                  return (
                    <tr
                      key={b.id}
                      onClick={() => loadBillDetails(b.bill_number)}
                      style={{
                        borderBottom: '1px solid rgba(255,255,255,0.05)',
                        background: isSelected ? 'rgba(245, 158, 11, 0.12)' : 'transparent',
                        cursor: 'pointer',
                        transition: 'background 0.1s ease'
                      }}
                    >
                      <td style={{ padding: '12px 16px', fontWeight: 700, color: '#fbbf24', fontFamily: 'var(--font-mono)' }}>
                        {b.bill_number}
                        {b.ebill_sent && (
                          <span style={{ fontSize: '10px', marginLeft: '6px', color: '#34d399', background: 'rgba(16,185,129,0.15)', padding: '1px 4px', borderRadius: '3px' }}>
                            ✓ e-Bill Sent
                          </span>
                        )}
                      </td>
                      <td style={{ padding: '12px 14px', color: '#f1f5f9' }}>
                        <div>{b.table_number}</div>
                        {b.customer_name && <div style={{ fontSize: '11px', color: '#94a3b8' }}>{b.customer_name}</div>}
                      </td>
                      <td style={{ padding: '12px 14px', fontWeight: 800, color: '#f8fafc', fontFamily: 'var(--font-mono)' }}>
                        {formatCurrency(b.grand_total)}
                      </td>
                      <td style={{ padding: '12px 14px' }}>
                        <span style={{
                          fontSize: '10.5px',
                          fontWeight: 700,
                          padding: '2px 6px',
                          borderRadius: '4px',
                          background: b.payment_method === 'UPI' ? 'rgba(168,85,247,0.15)' : 'rgba(16,185,129,0.15)',
                          color: b.payment_method === 'UPI' ? '#c084fc' : '#34d399'
                        }}>
                          {b.payment_method}
                        </span>
                      </td>
                      <td style={{ padding: '12px 14px' }}>
                        <span className={`status-pill ${isPaid ? 'available' : 'bill-pending'}`} style={{ fontSize: '10px', padding: '2px 6px' }}>
                          {isPaid ? 'PAID' : 'DUE'}
                        </span>
                      </td>
                      <td style={{ padding: '12px 16px', textAlign: 'right' }}>
                        <button
                          className="btn btn-secondary"
                          style={{ padding: '4px 8px', fontSize: '11px' }}
                          onClick={(e) => {
                            e.stopPropagation();
                            loadBillDetails(b.bill_number);
                          }}
                        >
                          Invoice & Pay
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>

            {bills.length === 0 && (
              <div style={{ textAlign: 'center', padding: '40px', color: '#64748b' }}>
                No bills found.
              </div>
            )}
          </div>
        </div>

        {/* Right: Active Bill / Checkout & Printable Thermal Receipt */}
        {selectedBill ? (
          <div className="glass-card" style={{
            padding: '24px',
            border: '1px solid rgba(245, 158, 11, 0.4)',
            boxShadow: '0 20px 40px rgba(0, 0, 0, 0.6), 0 0 25px rgba(245, 158, 11, 0.15)',
            display: 'flex',
            flexDirection: 'column',
            gap: '18px'
          }}>
            {/* Top Invoice Header Action Bar */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid rgba(255, 255, 255, 0.1)', paddingBottom: '14px' }}>
              <div>
                <div style={{ fontSize: '11px', color: '#f59e0b', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                  TAX INVOICE
                </div>
                <div style={{ fontSize: '19px', fontWeight: 900, color: '#f8fafc', fontFamily: 'var(--font-mono)' }}>
                  {selectedBill.bill_number}
                </div>
              </div>

              <div style={{ display: 'flex', gap: '8px' }}>
                {/* 1-Click e-Bill Button */}
                <button
                  className="btn btn-whatsapp"
                  onClick={handleOpenEbillModal}
                  style={{ padding: '8px 14px', fontSize: '12.5px' }}
                  title="Send e-Bill directly via WhatsApp & SMS"
                >
                  <Zap size={15} />
                  <span>Send e-Bill</span>
                </button>

                <button
                  className="btn btn-secondary"
                  onClick={triggerPrintReceipt}
                  style={{ padding: '8px 12px', fontSize: '12px' }}
                  title="Print Thermal 80mm Receipt"
                >
                  <Printer size={15} />
                  <span>Print</span>
                </button>
              </div>
            </div>

            {/* If e-Bill already sent banner */}
            {selectedBill.ebill_sent && (
              <div style={{
                background: 'rgba(16, 185, 129, 0.1)',
                border: '1px solid rgba(16, 185, 129, 0.35)',
                borderRadius: '8px',
                padding: '8px 12px',
                fontSize: '11.5px',
                color: '#34d399',
                display: 'flex',
                alignItems: 'center',
                gap: '6px'
              }}>
                <Check size={14} />
                <span>e-Bill sent to <strong>+{selectedBill.ebill_phone}</strong> via WhatsApp & SMS</span>
              </div>
            )}

            {/* Payment Settlement Section (If Bill is Pending/Due) */}
            {selectedBill.payment_status !== 'PAID' ? (
              <div style={{
                background: 'var(--bg-elevated)',
                border: '1px solid rgba(245, 158, 11, 0.3)',
                borderRadius: '14px',
                padding: '16px',
                display: 'flex',
                flexDirection: 'column',
                gap: '14px'
              }}>
                <div style={{ fontSize: '13px', fontWeight: 700, color: '#fbbf24', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <Sparkles size={15} />
                  <span>Settle Payment & Release Table</span>
                </div>

                {/* Payment Method Selector */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px' }}>
                  <button
                    className="btn"
                    onClick={() => setPaymentMethod('CASH')}
                    style={{
                      background: paymentMethod === 'CASH' ? 'linear-gradient(135deg, #10b981, #059669)' : 'var(--bg-card)',
                      color: '#ffffff',
                      border: paymentMethod === 'CASH' ? '1px solid #10b981' : '1px solid rgba(255,255,255,0.08)',
                      fontSize: '12.5px',
                      padding: '10px 6px'
                    }}
                  >
                    <Banknote size={16} />
                    <span>Cash</span>
                  </button>

                  <button
                    className="btn"
                    onClick={() => setPaymentMethod('UPI')}
                    style={{
                      background: paymentMethod === 'UPI' ? 'linear-gradient(135deg, #a855f7, #7e22ce)' : 'var(--bg-card)',
                      color: '#ffffff',
                      border: paymentMethod === 'UPI' ? '1px solid #a855f7' : '1px solid rgba(255,255,255,0.08)',
                      fontSize: '12.5px',
                      padding: '10px 6px'
                    }}
                  >
                    <QrCode size={16} />
                    <span>UPI QR</span>
                  </button>

                  <button
                    className="btn"
                    onClick={() => setPaymentMethod('CARD')}
                    style={{
                      background: paymentMethod === 'CARD' ? 'linear-gradient(135deg, #3b82f6, #1d4ed8)' : 'var(--bg-card)',
                      color: '#ffffff',
                      border: paymentMethod === 'CARD' ? '1px solid #3b82f6' : '1px solid rgba(255,255,255,0.08)',
                      fontSize: '12.5px',
                      padding: '10px 6px'
                    }}
                  >
                    <CreditCard size={16} />
                    <span>Card</span>
                  </button>
                </div>

                {/* Cash Tendered & Change Return Mode */}
                {paymentMethod === 'CASH' && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', background: 'rgba(0,0,0,0.2)', padding: '12px', borderRadius: '10px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <label style={{ fontSize: '12.5px', fontWeight: 600, color: '#cbd5e1' }}>
                        Cash Received from Guest (₹):
                      </label>
                      <span style={{ fontSize: '11px', color: '#94a3b8' }}>
                        Total Due: <strong style={{ color: '#fbbf24' }}>{formatCurrency(grandTotal)}</strong>
                      </span>
                    </div>

                    <input
                      type="number"
                      className="form-input"
                      value={cashTendered}
                      onChange={(e) => setCashTendered(e.target.value)}
                      placeholder="Enter amount given by customer"
                      style={{ fontSize: '16px', fontWeight: 800, fontFamily: 'var(--font-mono)', color: '#fbbf24' }}
                    />

                    {/* Quick Cash Buttons */}
                    <div style={{ display: 'flex', gap: '6px' }}>
                      {[
                        { label: 'Exact', val: grandTotal },
                        { label: '₹500', val: 500 },
                        { label: '₹1,000', val: 1000 },
                        { label: '₹2,000', val: 2000 }
                      ].map(btn => (
                        <button
                          key={btn.label}
                          type="button"
                          onClick={() => setCashTendered(btn.val)}
                          style={{
                            flex: 1,
                            padding: '4px 6px',
                            background: 'var(--bg-elevated)',
                            border: '1px solid rgba(255,255,255,0.1)',
                            borderRadius: '6px',
                            fontSize: '11.5px',
                            color: '#cbd5e1',
                            cursor: 'pointer'
                          }}
                        >
                          {btn.label}
                        </button>
                      ))}
                    </div>

                    {/* Change Return Banner */}
                    <div style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      background: changeToReturn > 0 ? 'rgba(16, 185, 129, 0.15)' : 'rgba(255,255,255,0.03)',
                      border: changeToReturn > 0 ? '1px solid rgba(16, 185, 129, 0.4)' : '1px solid rgba(255,255,255,0.05)',
                      padding: '8px 12px',
                      borderRadius: '8px'
                    }}>
                      <span style={{ fontSize: '12.5px', fontWeight: 600, color: changeToReturn > 0 ? '#34d399' : '#94a3b8' }}>
                        Change to Return:
                      </span>
                      <span style={{ fontSize: '16px', fontWeight: 800, color: changeToReturn > 0 ? '#34d399' : '#94a3b8', fontFamily: 'var(--font-mono)' }}>
                        {formatCurrency(changeToReturn)}
                      </span>
                    </div>
                  </div>
                )}

                {/* Dynamic UPI QR Code Mode */}
                {paymentMethod === 'UPI' && (
                  <div style={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    background: 'rgba(255,255,255,0.02)',
                    border: '1px solid rgba(168, 85, 247, 0.3)',
                    borderRadius: '12px',
                    padding: '16px',
                    textAlign: 'center',
                    gap: '10px'
                  }}>
                    <div style={{ fontSize: '13px', fontWeight: 700, color: '#c084fc' }}>
                      Scan & Pay via GPay / PhonePe / Paytm
                    </div>

                    {selectedBill.upi_qr?.qrDataUrl ? (
                      <div style={{ background: '#ffffff', padding: '10px', borderRadius: '12px', boxShadow: '0 4px 15px rgba(0,0,0,0.5)' }}>
                        <img
                          src={selectedBill.upi_qr.qrDataUrl}
                          alt="Dynamic UPI QR Code"
                          style={{ width: '180px', height: '180px', display: 'block' }}
                        />
                      </div>
                    ) : (
                      <div style={{ width: '180px', height: '180px', background: '#1e293b', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <QrCode size={48} color="#a855f7" />
                      </div>
                    )}

                    <div style={{ fontSize: '11px', color: '#94a3b8' }}>
                      UPI ID: <strong style={{ color: '#fbbf24' }}>{selectedBill.restaurant?.upi_id || settings.upi_id}</strong>
                    </div>
                    <div style={{ fontSize: '14px', fontWeight: 800, color: '#f8fafc', fontFamily: 'var(--font-mono)' }}>
                      Amount: {formatCurrency(grandTotal)}
                    </div>
                  </div>
                )}

                {/* Card Terminal Reference Mode */}
                {paymentMethod === 'CARD' && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    <label style={{ fontSize: '12.5px', color: '#cbd5e1', fontWeight: 600 }}>
                      Card Swipe / Machine Auth Code:
                    </label>
                    <input
                      type="text"
                      className="form-input"
                      placeholder="e.g. AUTH-982341 (Last 4 Digits)"
                      value={transactionRef}
                      onChange={(e) => setTransactionRef(e.target.value)}
                    />
                  </div>
                )}

                {/* Settle Button */}
                <button
                  className="btn btn-gold"
                  onClick={handleSettlePayment}
                  style={{ width: '100%', padding: '12px', fontSize: '14px' }}
                >
                  <CheckCircle2 size={17} />
                  <span>Confirm Payment ({formatCurrency(grandTotal)})</span>
                </button>
              </div>
            ) : (
              <div style={{
                background: 'rgba(16, 185, 129, 0.12)',
                border: '1px solid rgba(16, 185, 129, 0.4)',
                borderRadius: '12px',
                padding: '14px 18px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <CheckCircle2 size={22} color="#34d399" />
                  <div>
                    <div style={{ fontSize: '14px', fontWeight: 800, color: '#34d399' }}>
                      BILL FULLY PAID & SETTLED
                    </div>
                    <div style={{ fontSize: '11px', color: '#94a3b8' }}>
                      Method: {selectedBill.payment_method} • Cashier: {selectedBill.cashier_name || 'Admin'}
                    </div>
                  </div>
                </div>

                <div style={{ fontSize: '18px', fontWeight: 900, color: '#f8fafc', fontFamily: 'var(--font-mono)' }}>
                  {formatCurrency(selectedBill.grand_total)}
                </div>
              </div>
            )}

            {/* Printable Receipt Preview Container */}
            <div
              id="printable-receipt"
              style={{
                background: '#ffffff',
                color: '#0f172a',
                borderRadius: '14px',
                padding: '24px',
                boxShadow: '0 10px 25px rgba(0,0,0,0.3)',
                fontFamily: "'Courier New', Courier, monospace",
                fontSize: '12.5px',
                lineHeight: 1.4
              }}
            >
              {/* Receipt Top Header */}
              <div style={{ textAlign: 'center', borderBottom: '1px dashed #64748b', paddingBottom: '12px', marginBottom: '12px' }}>
                <h2 style={{ fontSize: '20px', fontWeight: 900, color: '#0f172a', margin: 0 }}>
                  👑 {settings.name || 'SARKAR HOTEL'} 👑
                </h2>
                <div style={{ fontSize: '11px', fontWeight: 600, color: '#475569', fontStyle: 'italic', margin: '2px 0' }}>
                  {settings.tagline || 'Royal Taste, Regal Hospitality'}
                </div>
                <div style={{ fontSize: '11px', color: '#334155' }}>
                  {settings.address || 'Station Road, Near Royal Heritage Square, Nagpur'}
                </div>
                <div style={{ fontSize: '11px', color: '#334155' }}>
                  📱 WhatsApp: +91 74996 01615 | 📞 Phone: {settings.phone || '+91 74996 01615'}
                </div>
                <div style={{ fontSize: '11px', color: '#334155' }}>
                  GSTIN: {settings.gstin} | FSSAI Lic No: {settings.fssai}
                </div>
              </div>

              {/* Bill Meta */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '4px', fontSize: '11.5px', borderBottom: '1px dashed #64748b', paddingBottom: '8px', marginBottom: '8px' }}>
                <div><strong>Bill No:</strong> {selectedBill.bill_number}</div>
                <div><strong>Table:</strong> {selectedBill.table ? selectedBill.table.table_number : 'Direct'}</div>
                <div><strong>Date:</strong> {formatDateTime(selectedBill.created_at)}</div>
                <div><strong>Cashier:</strong> {selectedBill.cashier_name || 'Admin'}</div>
                {selectedBill.order?.customer_name && (
                  <div style={{ gridColumn: 'span 2' }}>
                    <strong>Customer:</strong> {selectedBill.order.customer_name} {selectedBill.order.customer_phone ? `(${selectedBill.order.customer_phone})` : ''}
                  </div>
                )}
              </div>

              {/* Itemized Table */}
              <table style={{ width: '100%', borderCollapse: 'collapse', marginBottom: '10px', fontSize: '11.5px' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid #0f172a', textAlign: 'left' }}>
                    <th style={{ padding: '4px 0' }}>Item</th>
                    <th style={{ textAlign: 'center', padding: '4px 0' }}>Qty</th>
                    <th style={{ textAlign: 'right', padding: '4px 0' }}>Rate</th>
                    <th style={{ textAlign: 'right', padding: '4px 0' }}>Amt</th>
                  </tr>
                </thead>
                <tbody>
                  {(selectedBill.items || []).map((item, idx) => (
                    <tr key={idx} style={{ borderBottom: '1px dotted #cbd5e1' }}>
                      <td style={{ padding: '4px 0', fontWeight: 600 }}>{item.dish_name}</td>
                      <td style={{ textAlign: 'center', padding: '4px 0' }}>{item.quantity}</td>
                      <td style={{ textAlign: 'right', padding: '4px 0' }}>{Number(item.unit_price).toFixed(2)}</td>
                      <td style={{ textAlign: 'right', padding: '4px 0', fontWeight: 700 }}>{Number(item.total_price).toFixed(2)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>

              {/* Totals & Tax Breakup */}
              <div style={{ borderTop: '1px solid #0f172a', paddingTop: '8px', display: 'flex', flexDirection: 'column', gap: '3px', fontSize: '12px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>Subtotal:</span>
                  <span>₹ {Number(selectedBill.subtotal).toFixed(2)}</span>
                </div>

                {Number(selectedBill.discount) > 0 && (
                  <div style={{ display: 'flex', justifyContent: 'space-between', color: '#16a34a' }}>
                    <span>Discount:</span>
                    <span>-₹ {Number(selectedBill.discount).toFixed(2)}</span>
                  </div>
                )}

                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', color: '#475569' }}>
                  <span>CGST (2.5%):</span>
                  <span>₹ {Number(selectedBill.cgst).toFixed(2)}</span>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', color: '#475569' }}>
                  <span>SGST (2.5%):</span>
                  <span>₹ {Number(selectedBill.sgst).toFixed(2)}</span>
                </div>

                <div style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  fontSize: '15px',
                  fontWeight: 900,
                  borderTop: '2px solid #0f172a',
                  borderBottom: '2px solid #0f172a',
                  padding: '6px 0',
                  marginTop: '4px'
                }}>
                  <span>GRAND TOTAL:</span>
                  <span>₹ {Number(selectedBill.grand_total).toFixed(2)}</span>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', marginTop: '4px' }}>
                  <span>Payment Mode:</span>
                  <span><strong>{selectedBill.payment_method}</strong> ({selectedBill.payment_status} ✅)</span>
                </div>

                {selectedBill.change_returned > 0 && (
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11.5px', color: '#16a34a' }}>
                    <span>Change Returned:</span>
                    <span>₹ {Number(selectedBill.change_returned).toFixed(2)}</span>
                  </div>
                )}
              </div>

              {/* Receipt Footer */}
              <div style={{ textAlign: 'center', marginTop: '16px', borderTop: '1px dashed #64748b', paddingTop: '10px', fontSize: '11px', color: '#475569' }}>
                <div style={{ fontWeight: 700 }}>🙏 Thank You for Dining at SARKAR HOTEL! 🙏</div>
                <div>Royal Taste, Regal Hospitality • Visit Again!</div>
              </div>
            </div>
          </div>
        ) : (
          <div className="glass-card" style={{ padding: '60px 20px', textAlign: 'center', color: '#64748b' }}>
            <Receipt size={48} color="#334155" style={{ margin: '0 auto 16px' }} />
            <h3 style={{ fontSize: '16px', color: '#cbd5e1', marginBottom: '6px' }}>No Bill Selected</h3>
            <p style={{ fontSize: '13px', margin: 0 }}>
              Select a bill from the left list or generate a bill from Table Map to preview and settle.
            </p>
          </div>
        )}
      </div>

      {/* 2-Step 1-Click e-Bill Dispatch Modal */}
      <Modal
        isOpen={ebillModalOpen}
        onClose={() => setEbillModalOpen(false)}
        title="Send e-Bill in 1-Click (WhatsApp & SMS)"
        subtitle={`Invoice #${selectedBill?.bill_number} • Total: ${formatCurrency(selectedBill?.grand_total)}`}
        maxWidth="520px"
      >
        <form onSubmit={handleSendEbillDirect} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {/* Official Sender Info Banner */}
          <div style={{
            background: 'rgba(37, 211, 102, 0.08)',
            border: '1px solid rgba(37, 211, 102, 0.3)',
            borderRadius: '10px',
            padding: '10px 14px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            fontSize: '12px'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#34d399', fontWeight: 700 }}>
              <MessageCircle size={16} />
              <span>Official Sender: SARKAR HOTEL WhatsApp</span>
            </div>
            <span style={{ fontFamily: 'var(--font-mono)', fontWeight: 800, background: '#25D366', color: '#0b0f17', padding: '2px 8px', borderRadius: '4px' }}>
              +91 7499601615
            </span>
          </div>

          {/* Step 1: Customer Mobile Number */}
          <div style={{
            background: 'var(--bg-elevated)',
            border: '1px solid rgba(245, 158, 11, 0.3)',
            borderRadius: '12px',
            padding: '16px',
            display: 'flex',
            flexDirection: 'column',
            gap: '8px'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <div style={{
                width: '24px',
                height: '24px',
                borderRadius: '50%',
                background: '#f59e0b',
                color: '#0b0f17',
                fontWeight: 900,
                fontSize: '12px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}>
                1
              </div>
              <label style={{ fontSize: '13.5px', fontWeight: 700, color: '#f8fafc' }}>
                Customer Recipient Mobile Number:
              </label>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <div style={{
                background: 'rgba(255,255,255,0.06)',
                padding: '9px 12px',
                borderRadius: '8px',
                fontSize: '13px',
                color: '#94a3b8',
                fontWeight: 700,
                border: '1px solid rgba(255,255,255,0.08)'
              }}>
                +91
              </div>
              <input
                type="tel"
                maxLength={10}
                required
                className="form-input"
                placeholder="Enter 10 digit customer phone"
                value={customerMobile}
                onChange={(e) => setCustomerMobile(e.target.value.replace(/\D/g, ''))}
                style={{ fontSize: '15px', fontWeight: 700, letterSpacing: '0.04em' }}
                autoFocus
              />
            </div>
          </div>

          {/* Step 2: 1-Click Send via WhatsApp & Text SMS */}
          <div style={{
            background: 'var(--bg-elevated)',
            border: '1px solid rgba(37, 211, 102, 0.3)',
            borderRadius: '12px',
            padding: '16px',
            display: 'flex',
            flexDirection: 'column',
            gap: '12px'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <div style={{
                width: '24px',
                height: '24px',
                borderRadius: '50%',
                background: '#25D366',
                color: '#ffffff',
                fontWeight: 900,
                fontSize: '12px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}>
                2
              </div>
              <div style={{ fontSize: '13.5px', fontWeight: 700, color: '#f8fafc' }}>
                1-Click e-Bill Dispatch:
              </div>
            </div>

            <p style={{ fontSize: '12px', color: '#94a3b8', margin: 0 }}>
              Instantly delivers digital tax invoice from <strong>+91 7499601615</strong> directly to the customer's phone on <strong>WhatsApp</strong> and <strong>Text SMS</strong>.
            </p>

            <button
              type="submit"
              disabled={isDispatching || customerMobile.length < 10}
              className="btn btn-whatsapp"
              style={{
                width: '100%',
                padding: '14px',
                fontSize: '14.5px',
                fontWeight: 800,
                letterSpacing: '0.02em',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px'
              }}
            >
              <Zap size={18} />
              <span>{isDispatching ? 'Sending e-Bill...' : '⚡ Send from +91 7499601615 (1-Click)'}</span>
            </button>
          </div>

          {/* Delivery Confirmation Card (Appears after 1-click send) */}
          {dispatchSuccessData && (
            <div className="animate-slide-up" style={{
              background: 'linear-gradient(135deg, rgba(6, 78, 59, 0.9) 0%, rgba(18, 25, 38, 0.95) 100%)',
              border: '1.5px solid #10b981',
              borderRadius: '12px',
              padding: '14px 16px',
              display: 'flex',
              flexDirection: 'column',
              gap: '8px'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#34d399', fontWeight: 800, fontSize: '14px' }}>
                <CheckCircle2 size={18} />
                <span>e-Bill Dispatched Successfully!</span>
              </div>
              <div style={{ fontSize: '12px', color: '#cbd5e1' }}>
                • <strong>Sender:</strong> SARKAR HOTEL (+91 7499601615)<br />
                • <strong>Customer:</strong> +{dispatchSuccessData.phone}<br />
                • <strong>Channels:</strong> WhatsApp Invoice & Text SMS Sent ✅
              </div>

              {/* Optional link if cashier also wants to open chat */}
              <div style={{ display: 'flex', gap: '8px', marginTop: '4px' }}>
                <a
                  href={dispatchSuccessData.whatsapp_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-secondary"
                  style={{ flex: 1, padding: '6px 10px', fontSize: '11px' }}
                >
                  <ExternalLink size={12} />
                  <span>Open WhatsApp Web Chat (Optional)</span>
                </a>
              </div>
            </div>
          )}

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '6px' }}>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setEbillModalOpen(false)}
            >
              {dispatchSuccessData ? 'Done' : 'Close'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
