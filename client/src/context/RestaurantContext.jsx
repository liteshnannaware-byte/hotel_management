import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';

const RestaurantContext = createContext();

export function RestaurantProvider({ children }) {
  const [settings, setSettings] = useState({
    name: 'SARKAR HOTEL',
    tagline: 'Royal Taste, Regal Hospitality',
    address: 'Station Road, Near Royal Heritage Square, Nagpur, Maharashtra 440001',
    phone: '+91 98234 56789',
    email: 'billing@sarkarhotel.com',
    gstin: '27AAACH1234F1Z5',
    fssai: '11521055000123',
    default_tax_rate: 5.00,
    upi_id: 'sarkarhotel@upi',
    currency_symbol: '₹'
  });

  const [currentView, setCurrentView] = useState('dashboard');
  const [selectedTableForOrder, setSelectedTableForOrder] = useState(null);
  const [activeBillModal, setActiveBillModal] = useState(null); // Bill object or null
  const [toasts, setToasts] = useState([]);
  const [refreshCounter, setRefreshCounter] = useState(0);

  // Trigger global data refresh
  const triggerRefresh = useCallback(() => {
    setRefreshCounter(prev => prev + 1);
  }, []);

  // Fetch Settings
  useEffect(() => {
    fetch('/api/settings')
      .then(res => res.json())
      .then(data => {
        if (data.success && data.settings) {
          setSettings(data.settings);
        }
      })
      .catch(err => console.error('Settings load error:', err));
  }, [refreshCounter]);

  // Toast System
  const showToast = useCallback((message, type = 'info', duration = 3500) => {
    const id = Date.now() + Math.random().toString(36).substr(2, 4);
    setToasts(prev => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id));
    }, duration);
  }, []);

  const toast = {
    success: (msg) => showToast(msg, 'success'),
    error: (msg) => showToast(msg, 'error', 4500),
    info: (msg) => showToast(msg, 'info'),
    warning: (msg) => showToast(msg, 'warning', 4000)
  };

  const navigateTo = (view, table = null) => {
    if (table) setSelectedTableForOrder(table);
    setCurrentView(view);
  };

  return (
    <RestaurantContext.Provider value={{
      settings,
      setSettings,
      currentView,
      setCurrentView,
      navigateTo,
      selectedTableForOrder,
      setSelectedTableForOrder,
      activeBillModal,
      setActiveBillModal,
      toasts,
      toast,
      refreshCounter,
      triggerRefresh
    }}>
      {children}
    </RestaurantContext.Provider>
  );
}

export function useRestaurant() {
  return useContext(RestaurantContext);
}
