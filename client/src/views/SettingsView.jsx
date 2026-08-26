import React, { useState, useEffect } from 'react';
import { useRestaurant } from '../context/RestaurantContext';
import { useAuth } from '../context/AuthContext';
import {
  Settings,
  Building,
  FileText,
  CreditCard,
  Percent,
  ShieldCheck,
  Save,
  CheckCircle2,
  Lock,
  Phone,
  Mail,
  MapPin,
  QrCode,
  MessageCircle,
  Zap
} from 'lucide-react';

export default function SettingsView() {
  const { settings, setSettings, toast, triggerRefresh } = useRestaurant();
  const { isAdmin, availableUsers } = useAuth();

  const [formData, setFormData] = useState({
    name: settings.name || 'SARKAR HOTEL',
    tagline: settings.tagline || 'Royal Taste, Regal Hospitality',
    address: settings.address || '',
    phone: settings.phone || '+91 74996 01615',
    whatsapp_number: settings.whatsapp_number || '7499601615',
    email: settings.email || '',
    gstin: settings.gstin || '',
    fssai: settings.fssai || '',
    default_tax_rate: settings.default_tax_rate || 5.0,
    upi_id: settings.upi_id || 'sarkarhotel@upi'
  });

  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setFormData({
      name: settings.name || 'SARKAR HOTEL',
      tagline: settings.tagline || 'Royal Taste, Regal Hospitality',
      address: settings.address || '',
      phone: settings.phone || '+91 74996 01615',
      whatsapp_number: settings.whatsapp_number || '7499601615',
      email: settings.email || '',
      gstin: settings.gstin || '',
      fssai: settings.fssai || '',
      default_tax_rate: settings.default_tax_rate || 5.0,
      upi_id: settings.upi_id || 'sarkarhotel@upi'
    });
  }, [settings]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!isAdmin) {
      toast.error('Only administrators can update hotel settings');
      return;
    }

    setSaving(true);
    try {
      const res = await fetch('/api/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      });
      const data = await res.json();

      if (data.success) {
        toast.success(`Settings saved! Official WhatsApp sender set to +91 ${formData.whatsapp_number}`);
        setSettings(data.settings);
        triggerRefresh();
      } else {
        toast.error(data.message);
      }
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="animate-fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '24px', maxWidth: '1000px' }}>
      {/* Top Header */}
      <div>
        <h2 style={{ fontSize: '24px', color: '#f8fafc', fontWeight: 800 }}>
          Hotel Configuration & WhatsApp Settings
        </h2>
        <p style={{ fontSize: '13px', color: '#94a3b8', margin: '4px 0 0' }}>
          Configure Sarkar Hotel branding, official WhatsApp sender number, tax identification numbers, and merchant accounts.
        </p>
      </div>

      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
        {/* Hotel Identity Card */}
        <div className="glass-card" style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <h3 style={{ fontSize: '16px', color: '#fbbf24', display: 'flex', alignItems: 'center', gap: '8px', margin: 0 }}>
            <Building size={18} />
            <span>Restaurant Profile & Contact</span>
          </h3>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
            <div>
              <label style={{ fontSize: '12.5px', fontWeight: 600, color: '#cbd5e1', display: 'block', marginBottom: '4px' }}>
                Restaurant Name
              </label>
              <input
                type="text"
                className="form-input"
                required
                disabled={!isAdmin}
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              />
            </div>

            <div>
              <label style={{ fontSize: '12.5px', fontWeight: 600, color: '#cbd5e1', display: 'block', marginBottom: '4px' }}>
                Tagline / Motto
              </label>
              <input
                type="text"
                className="form-input"
                disabled={!isAdmin}
                value={formData.tagline}
                onChange={(e) => setFormData({ ...formData, tagline: e.target.value })}
              />
            </div>
          </div>

          <div>
            <label style={{ fontSize: '12.5px', fontWeight: 600, color: '#cbd5e1', display: 'block', marginBottom: '4px' }}>
              Full Address (Appears on Bills & WhatsApp)
            </label>
            <input
              type="text"
              className="form-input"
              required
              disabled={!isAdmin}
              value={formData.address}
              onChange={(e) => setFormData({ ...formData, address: e.target.value })}
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '14px' }}>
            {/* Official WhatsApp Sender Number */}
            <div style={{
              background: 'rgba(37, 211, 102, 0.08)',
              border: '1px solid rgba(37, 211, 102, 0.3)',
              borderRadius: '10px',
              padding: '12px'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '4px' }}>
                <label style={{ fontSize: '12.5px', fontWeight: 700, color: '#34d399', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <MessageCircle size={15} />
                  <span>Official WhatsApp Sender No.</span>
                </label>
                <span style={{ fontSize: '10px', background: '#25D366', color: '#0b0f17', fontWeight: 800, padding: '1px 5px', borderRadius: '3px' }}>
                  ACTIVE
                </span>
              </div>
              <input
                type="text"
                className="form-input"
                required
                disabled={!isAdmin}
                value={formData.whatsapp_number}
                onChange={(e) => setFormData({ ...formData, whatsapp_number: e.target.value.replace(/\D/g, '') })}
                style={{ fontWeight: 800, color: '#25D366', fontFamily: 'var(--font-mono)' }}
                placeholder="7499601615"
              />
              <span style={{ fontSize: '11px', color: '#94a3b8', marginTop: '4px', display: 'block' }}>
                All automated e-bills & WhatsApp receipts are sent from this number.
              </span>
            </div>

            <div>
              <label style={{ fontSize: '12.5px', fontWeight: 600, color: '#cbd5e1', display: 'block', marginBottom: '4px' }}>
                General Phone
              </label>
              <input
                type="text"
                className="form-input"
                required
                disabled={!isAdmin}
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
              />
            </div>

            <div>
              <label style={{ fontSize: '12.5px', fontWeight: 600, color: '#cbd5e1', display: 'block', marginBottom: '4px' }}>
                Email
              </label>
              <input
                type="email"
                className="form-input"
                disabled={!isAdmin}
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              />
            </div>
          </div>
        </div>

        {/* GST & Regulatory Registration Card */}
        <div className="glass-card" style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <h3 style={{ fontSize: '16px', color: '#fbbf24', display: 'flex', alignItems: 'center', gap: '8px', margin: 0 }}>
            <FileText size={18} />
            <span>Taxation & Statutory Identifiers (GST & FSSAI)</span>
          </h3>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
            <div>
              <label style={{ fontSize: '12.5px', fontWeight: 600, color: '#cbd5e1', display: 'block', marginBottom: '4px' }}>
                GSTIN (Goods & Services Tax Number)
              </label>
              <input
                type="text"
                className="form-input"
                required
                disabled={!isAdmin}
                value={formData.gstin}
                onChange={(e) => setFormData({ ...formData, gstin: e.target.value })}
              />
            </div>

            <div>
              <label style={{ fontSize: '12.5px', fontWeight: 600, color: '#cbd5e1', display: 'block', marginBottom: '4px' }}>
                FSSAI Food License Number
              </label>
              <input
                type="text"
                className="form-input"
                required
                disabled={!isAdmin}
                value={formData.fssai}
                onChange={(e) => setFormData({ ...formData, fssai: e.target.value })}
              />
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
            <div>
              <label style={{ fontSize: '12.5px', fontWeight: 600, color: '#cbd5e1', display: 'block', marginBottom: '4px' }}>
                Merchant UPI ID (for Dynamic QR Code)
              </label>
              <input
                type="text"
                className="form-input"
                required
                disabled={!isAdmin}
                value={formData.upi_id}
                onChange={(e) => setFormData({ ...formData, upi_id: e.target.value })}
                placeholder="sarkarhotel@upi"
              />
              <span style={{ fontSize: '11px', color: '#94a3b8', marginTop: '2px', display: 'block' }}>
                Dynamic UPI QRs encode this VPA along with exact bill amount.
              </span>
            </div>

            <div>
              <label style={{ fontSize: '12.5px', fontWeight: 600, color: '#cbd5e1', display: 'block', marginBottom: '4px' }}>
                Default GST Tax Rate (%)
              </label>
              <input
                type="number"
                step="0.01"
                className="form-input"
                required
                disabled={!isAdmin}
                value={formData.default_tax_rate}
                onChange={(e) => setFormData({ ...formData, default_tax_rate: e.target.value })}
              />
              <span style={{ fontSize: '11px', color: '#94a3b8', marginTop: '2px', display: 'block' }}>
                Standard restaurant rate is 5.00% (2.5% CGST + 2.5% SGST).
              </span>
            </div>
          </div>
        </div>

        {/* Security & Access Notice */}
        <div className="glass-card" style={{ padding: '20px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div style={{ width: '40px', height: '40px', borderRadius: '10px', background: 'rgba(245, 158, 11, 0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <ShieldCheck size={20} color="#f59e0b" />
            </div>
            <div>
              <div style={{ fontSize: '14px', fontWeight: 700, color: '#f8fafc' }}>
                Role-Based Security & PIN Access
              </div>
              <div style={{ fontSize: '12px', color: '#94a3b8' }}>
                Admin PIN: <strong>1234</strong> • Cashier PIN: <strong>2222</strong> • Waiter PIN: <strong>3333</strong>
              </div>
            </div>
          </div>

          {isAdmin && (
            <button
              type="submit"
              className="btn btn-gold"
              disabled={saving}
              style={{ padding: '10px 24px', fontSize: '13.5px' }}
            >
              <Save size={16} />
              <span>{saving ? 'Saving...' : 'Save Settings'}</span>
            </button>
          )}
        </div>
      </form>
    </div>
  );
}
