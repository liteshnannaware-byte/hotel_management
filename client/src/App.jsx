import React, { useState, useEffect } from 'react';
import { useRestaurant } from './context/RestaurantContext';
import Navbar from './components/Navbar';
import Sidebar from './components/Sidebar';
import ToastContainer from './components/Toast';

import DashboardView from './views/DashboardView';
import TableMapView from './views/TableMapView';
import PosOrderView from './views/PosOrderView';
import MenuManagementView from './views/MenuManagementView';
import BillingView from './views/BillingView';
import ReportsView from './views/ReportsView';
import SettingsView from './views/SettingsView';

export default function App() {
  const { currentView, refreshCounter } = useRestaurant();
  const [tableStats, setTableStats] = useState({ available: 0, occupied: 0, bill_pending: 0 });

  useEffect(() => {
    fetch('/api/tables')
      .then(res => res.json())
      .then(data => {
        if (data.success && data.tables) {
          const avail = data.tables.filter(t => t.status === 'AVAILABLE').length;
          const occ = data.tables.filter(t => t.status === 'OCCUPIED').length;
          const pend = data.tables.filter(t => t.status === 'BILL_PENDING').length;
          setTableStats({ available: avail, occupied: occ, bill_pending: pend });
        }
      })
      .catch(err => console.error(err));
  }, [refreshCounter]);

  return (
    <div className="app-container">
      {/* Sidebar */}
      <Sidebar />

      {/* Main Content Area */}
      <div className="main-content">
        {/* Top Sticky Navbar */}
        <Navbar tableStats={tableStats} />

        {/* Page Body View Router */}
        <main className="page-body">
          {currentView === 'dashboard' && <DashboardView />}
          {currentView === 'tables' && <TableMapView />}
          {currentView === 'pos' && <PosOrderView />}
          {currentView === 'menu' && <MenuManagementView />}
          {currentView === 'billing' && <BillingView />}
          {currentView === 'reports' && <ReportsView />}
          {currentView === 'settings' && <SettingsView />}
        </main>
      </div>

      {/* Toast Notification Container */}
      <ToastContainer />
    </div>
  );
}
