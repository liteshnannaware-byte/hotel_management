import React, { useState, useEffect } from 'react';
import { useRestaurant } from '../context/RestaurantContext';
import { useAuth } from '../context/AuthContext';
import { formatCurrency } from '../utils/formatters';
import Modal from '../components/Modal';
import {
  Search,
  Plus,
  Minus,
  Trash2,
  Send,
  Receipt,
  Percent,
  MessageSquare,
  Sparkles,
  CheckCircle2,
  Ban,
  Clock,
  Utensils,
  ChevronRight,
  Flame,
  Printer,
  Layers,
  History,
  Check
} from 'lucide-react';

export default function PosOrderView() {
  const { selectedTableForOrder, setSelectedTableForOrder, toast, triggerRefresh, setActiveBillModal, navigateTo } = useRestaurant();
  const { currentUser } = useAuth();

  const [tables, setTables] = useState([]);
  const [categories, setCategories] = useState([]);
  const [dishes, setDishes] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState('ALL');
  const [foodTypeFilter, setFoodTypeFilter] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  // Selected Table, Active Order & Item Lists
  const [activeTableId, setActiveTableId] = useState(selectedTableForOrder?.id || '');
  const [activeOrder, setActiveOrder] = useState(null); // Existing order from DB if table occupied
  const [previousItems, setPreviousItems] = useState([]); // Already ordered / served items
  const [cartItems, setCartItems] = useState([]); // New items being added in current session

  // Customer & Discount Form
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [orderNotes, setOrderNotes] = useState('');
  const [discountModalOpen, setDiscountModalOpen] = useState(false);
  const [discountType, setDiscountType] = useState('PERCENT'); // 'PERCENT' | 'FLAT'
  const [discountVal, setDiscountVal] = useState(0);
  const [discountReason, setDiscountReason] = useState('');

  // Item Note Modal
  const [itemNoteModal, setItemNoteModal] = useState({ open: false, index: -1, note: '' });

  // Load Categories & Dishes & Tables
  useEffect(() => {
    Promise.all([
      fetch('/api/menu/categories').then(r => r.json()),
      fetch('/api/menu/dishes').then(r => r.json()),
      fetch('/api/tables').then(r => r.json())
    ]).then(([catData, dishData, tableData]) => {
      if (catData.success) setCategories(catData.categories || []);
      if (dishData.success) setDishes(dishData.dishes || []);
      if (tableData.success) {
        setTables(tableData.tables || []);
        if (selectedTableForOrder) {
          setActiveTableId(selectedTableForOrder.id);
        } else if (tableData.tables.length > 0 && !activeTableId) {
          setActiveTableId(tableData.tables[0].id);
        }
      }
    });
  }, [selectedTableForOrder]);

  // Load Table's current active order and previous items
  const reloadTableOrder = (tableId) => {
    if (!tableId) {
      setActiveOrder(null);
      setPreviousItems([]);
      return;
    }

    fetch(`/api/tables/${tableId}`)
      .then(r => r.json())
      .then(data => {
        if (data.success && data.table) {
          const tbl = data.table;
          const items = tbl.order_items || tbl.active_order?.items || [];

          if (tbl.active_order) {
            setActiveOrder(tbl.active_order);
            setPreviousItems(items);
            setCustomerName(tbl.active_order.customer_name || '');
            setCustomerPhone(tbl.active_order.customer_phone || '');
            setOrderNotes(tbl.active_order.notes || '');
            setDiscountVal(tbl.active_order.discount_percent || tbl.active_order.discount_amount || 0);
            setDiscountType(tbl.active_order.discount_percent > 0 ? 'PERCENT' : 'FLAT');
            setDiscountReason(tbl.active_order.discount_reason || '');
          } else {
            setActiveOrder(null);
            setPreviousItems([]);
            setCustomerName('');
            setCustomerPhone('');
            setOrderNotes('');
            setDiscountVal(0);
            setDiscountReason('');
          }
        }
      })
      .catch(err => console.error(err));
  };

  useEffect(() => {
    reloadTableOrder(activeTableId);
    setCartItems([]); // Reset draft cart on table change
  }, [activeTableId]);

  // Add Dish to Cart (with strict stock check)
  const addToCart = (dish) => {
    // 1. OUT OF STOCK VALIDATION
    if (dish.is_available === false) {
      toast.error(`"${dish.name}" is OUT OF STOCK and cannot be ordered!`);
      return;
    }

    setCartItems(prev => {
      const existing = prev.find(item => item.dish_id === dish.id);
      if (existing) {
        return prev.map(item =>
          item.dish_id === dish.id
            ? { ...item, quantity: item.quantity + 1, total_price: (item.quantity + 1) * item.unit_price }
            : item
        );
      } else {
        return [
          ...prev,
          {
            dish_id: dish.id,
            dish_name: dish.name,
            unit_price: Number(dish.price), // Snapshot frozen price
            quantity: 1,
            total_price: Number(dish.price),
            notes: '',
            food_type: dish.food_type
          }
        ];
      }
    });
  };

  // Update Cart Item Quantity
  const updateCartQty = (dishId, delta) => {
    setCartItems(prev => {
      return prev
        .map(item => {
          if (item.dish_id === dishId) {
            const newQty = item.quantity + delta;
            if (newQty <= 0) return null;
            return {
              ...item,
              quantity: newQty,
              total_price: newQty * item.unit_price
            };
          }
          return item;
        })
        .filter(Boolean);
    });
  };

  // Remove Item from existing saved order in DB
  const handleRemoveExistingItem = async (orderId, itemId, itemName) => {
    if (!window.confirm(`Remove "${itemName}" from Table ${currentTableObj?.name || ''}?`)) return;
    try {
      const res = await fetch(`/api/orders/${orderId}/items/${itemId}`, { method: 'DELETE' });
      const data = await res.json();
      if (data.success) {
        toast.info(`Removed ${itemName}`);
        reloadTableOrder(activeTableId);
        triggerRefresh();
      } else {
        toast.error(data.message);
      }
    } catch (err) {
      toast.error(err.message);
    }
  };

  // Combined Totals Calculation
  const savedSubtotal = previousItems.reduce((sum, i) => sum + Number(i.total_price || 0), 0);
  const cartSubtotal = cartItems.reduce((sum, i) => sum + Number(i.total_price || 0), 0);
  const combinedSubtotal = savedSubtotal + cartSubtotal;

  let calculatedDiscount = 0;
  if (discountType === 'PERCENT') {
    calculatedDiscount = Math.min(combinedSubtotal, (combinedSubtotal * Number(discountVal || 0)) / 100);
  } else {
    calculatedDiscount = Math.min(combinedSubtotal, Number(discountVal || 0));
  }

  const taxableAmount = Math.max(0, combinedSubtotal - calculatedDiscount);
  const cgst = Math.round(taxableAmount * 0.025 * 100) / 100;
  const sgst = Math.round(taxableAmount * 0.025 * 100) / 100;
  const totalTax = cgst + sgst;
  const grandTotal = Math.round(taxableAmount + totalTax);

  // Submit Order / Send to Kitchen KOT
  const handleSendToKitchen = async () => {
    if (!activeTableId) {
      toast.warning('Please select a dining table');
      return;
    }

    if (cartItems.length === 0) {
      toast.warning('No new items in cart to send to kitchen.');
      return;
    }

    try {
      if (!activeOrder) {
        // Create brand new order for table (Table -> OCCUPIED)
        const payload = {
          table_id: activeTableId,
          waiter_name: currentUser?.name || 'Staff',
          customer_name: customerName,
          customer_phone: customerPhone,
          notes: orderNotes,
          discount_percent: discountType === 'PERCENT' ? Number(discountVal) : 0,
          discount_amount: discountType === 'FLAT' ? Number(discountVal) : 0,
          discount_reason: discountReason,
          items: cartItems.map(item => ({
            dish_id: item.dish_id,
            quantity: item.quantity,
            notes: item.notes
          }))
        };

        const res = await fetch('/api/orders', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
        const data = await res.json();

        if (data.success) {
          toast.success(`🎉 Order Placed! KOT #1 sent to kitchen.`);
          setCartItems([]);
          reloadTableOrder(activeTableId);
          triggerRefresh();
        } else {
          toast.error(data.message || 'Failed to create order');
        }
      } else {
        // Add running items to active order (KOT 2, 3...)
        const payload = {
          items: cartItems.map(item => ({
            dish_id: item.dish_id,
            quantity: item.quantity,
            notes: item.notes
          })),
          waiter_name: currentUser?.name || 'Staff'
        };

        const res = await fetch(`/api/orders/${activeOrder.id}/items`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
        const data = await res.json();

        if (data.success) {
          toast.success(`🍽️ KOT #${data.kot_number} added with ${cartItems.length} new items!`);
          setCartItems([]);
          reloadTableOrder(activeTableId);
          triggerRefresh();
        } else {
          toast.error(data.message || 'Failed to append items');
        }
      }
    } catch (err) {
      toast.error(err.message);
    }
  };

  // Generate Bill
  const handleGenerateBillClick = async () => {
    if (!activeTableId) return;
    try {
      const res = await fetch('/api/bills/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ table_id: activeTableId })
      });
      const data = await res.json();
      if (data.success) {
        toast.success(`Bill generated! Table status changed to BILL PENDING.`);
        triggerRefresh();
        setActiveBillModal(data.bill);
        navigateTo('billing');
      } else {
        toast.error(data.message);
      }
    } catch (err) {
      toast.error(err.message);
    }
  };

  // Filter Dishes
  const filteredDishes = dishes.filter(d => {
    const matchCategory = selectedCategory === 'ALL' || String(d.category_id) === String(selectedCategory);
    const matchType = foodTypeFilter === 'ALL' || d.food_type === foodTypeFilter;
    const matchSearch = !searchQuery || d.name.toLowerCase().includes(searchQuery.toLowerCase()) || (d.description && d.description.toLowerCase().includes(searchQuery.toLowerCase()));
    return matchCategory && matchType && matchSearch;
  });

  const currentTableObj = tables.find(t => t.id === Number(activeTableId));
  const isTableOccupied = activeOrder !== null || currentTableObj?.status === 'OCCUPIED' || currentTableObj?.status === 'BILL_PENDING';

  return (
    <div style={{
      display: 'grid',
      gridTemplateColumns: '1fr 440px',
      gap: '20px',
      height: 'calc(100vh - 110px)',
      overflow: 'hidden'
    }}>
      {/* Left Pane: Category bar, Food type toggles, Search, Dish Grid */}
      <div style={{
        display: 'flex',
        flexDirection: 'column',
        gap: '12px',
        overflow: 'hidden'
      }}>
        {/* Top Controls Bar: Table Selector + Search + Veg/NonVeg Pills */}
        <div className="glass-card" style={{ padding: '12px 16px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
          <div style={{ display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap' }}>
            {/* Table Select Dropdown (1 to 30) */}
            <div style={{ minWidth: '220px' }}>
              <select
                className="form-input"
                value={activeTableId}
                onChange={(e) => {
                  setActiveTableId(e.target.value);
                  setCartItems([]);
                }}
                style={{ padding: '8px 12px', fontWeight: 800, borderColor: 'rgba(245, 158, 11, 0.4)', color: '#fbbf24' }}
              >
                {tables.map(t => {
                  const statusIndicator = t.status === 'AVAILABLE' ? '🟢' : t.status === 'OCCUPIED' ? '🟡' : '🟣';
                  return (
                    <option key={t.id} value={t.id}>
                      {statusIndicator} {t.name} ({t.table_number} - {t.capacity} Seats - {t.status})
                    </option>
                  );
                })}
              </select>
            </div>

            {/* Dish Search */}
            <div style={{ flex: 1, minWidth: '180px', position: 'relative' }}>
              <Search size={16} color="#94a3b8" style={{ position: 'absolute', left: '12px', top: '10px' }} />
              <input
                type="text"
                className="form-input"
                placeholder="Search dishes (biryani, tikka, curries, naan)..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                style={{ paddingLeft: '36px', height: '38px', fontSize: '13px' }}
              />
            </div>

            {/* Food Type filter pills */}
            <div style={{ display: 'flex', gap: '6px' }}>
              {[
                { id: 'ALL', label: 'All' },
                { id: 'VEG', label: '🟢 Veg' },
                { id: 'NON_VEG', label: '🔴 Non-Veg' },
                { id: 'DESSERT', label: '🍨 Dessert' }
              ].map(f => (
                <button
                  key={f.id}
                  onClick={() => setFoodTypeFilter(f.id)}
                  style={{
                    padding: '6px 12px',
                    borderRadius: '8px',
                    fontSize: '12px',
                    fontWeight: 600,
                    cursor: 'pointer',
                    background: foodTypeFilter === f.id ? 'var(--gold-primary)' : 'var(--bg-elevated)',
                    color: foodTypeFilter === f.id ? '#0b0f17' : '#94a3b8',
                    border: '1px solid rgba(255,255,255,0.08)'
                  }}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          {/* Category Horizontal Scroll Bar */}
          <div style={{ display: 'flex', gap: '8px', overflowX: 'auto', paddingBottom: '2px' }}>
            <button
              onClick={() => setSelectedCategory('ALL')}
              style={{
                padding: '6px 14px',
                borderRadius: '8px',
                fontSize: '12px',
                fontWeight: 700,
                cursor: 'pointer',
                whiteSpace: 'nowrap',
                border: selectedCategory === 'ALL' ? '1px solid #f59e0b' : '1px solid rgba(255,255,255,0.06)',
                background: selectedCategory === 'ALL' ? 'linear-gradient(135deg, rgba(245, 158, 11, 0.25) 0%, rgba(245, 158, 11, 0.1) 100%)' : 'var(--bg-elevated)',
                color: selectedCategory === 'ALL' ? '#fbbf24' : '#94a3b8'
              }}
            >
              All Items ({dishes.length})
            </button>

            {categories.map(cat => {
              const isSelected = String(selectedCategory) === String(cat.id);
              const catDishesCount = dishes.filter(d => d.category_id === cat.id).length;

              return (
                <button
                  key={cat.id}
                  onClick={() => setSelectedCategory(cat.id)}
                  style={{
                    padding: '6px 14px',
                    borderRadius: '8px',
                    fontSize: '12px',
                    fontWeight: 700,
                    cursor: 'pointer',
                    whiteSpace: 'nowrap',
                    border: isSelected ? '1px solid #f59e0b' : '1px solid rgba(255,255,255,0.06)',
                    background: isSelected ? 'linear-gradient(135deg, rgba(245, 158, 11, 0.25) 0%, rgba(245, 158, 11, 0.1) 100%)' : 'var(--bg-elevated)',
                    color: isSelected ? '#fbbf24' : '#94a3b8',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px'
                  }}
                >
                  <span>{cat.name}</span>
                  <span style={{
                    fontSize: '10px',
                    opacity: 0.85,
                    background: isSelected ? 'rgba(0,0,0,0.2)' : 'rgba(255,255,255,0.1)',
                    padding: '1px 5px',
                    borderRadius: '4px'
                  }}>
                    {catDishesCount}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Dish Grid */}
        <div style={{
          flex: 1,
          overflowY: 'auto',
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(210px, 1fr))',
          gap: '14px',
          paddingRight: '6px'
        }}>
          {filteredDishes.map(dish => {
            const isOutOfStock = dish.is_available === false;
            const inCart = cartItems.find(i => i.dish_id === dish.id);
            const inPrev = previousItems.find(i => i.dish_id === dish.id);

            return (
              <div
                key={dish.id}
                className="glass-card"
                style={{
                  padding: '14px',
                  borderRadius: '14px',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  gap: '10px',
                  opacity: isOutOfStock ? 0.55 : 1,
                  position: 'relative',
                  border: inCart
                    ? '1.5px solid #f59e0b'
                    : isOutOfStock
                    ? '1px solid rgba(239, 68, 68, 0.3)'
                    : '1px solid rgba(255, 255, 255, 0.08)'
                }}
              >
                {/* Out of Stock Ribbon Banner */}
                {isOutOfStock && (
                  <div style={{
                    position: 'absolute',
                    top: '10px',
                    right: '10px',
                    background: '#ef4444',
                    color: '#ffffff',
                    fontSize: '9.5px',
                    fontWeight: 900,
                    padding: '2px 8px',
                    borderRadius: '4px',
                    letterSpacing: '0.04em'
                  }}>
                    OUT OF STOCK
                  </div>
                )}

                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '4px' }}>
                    <span style={{
                      fontSize: '11px',
                      display: 'inline-block',
                      width: '12px',
                      height: '12px',
                      borderRadius: '3px',
                      background: dish.food_type === 'VEG' ? '#10b981' : dish.food_type === 'NON_VEG' ? '#ef4444' : '#eab308'
                    }} />
                    <span style={{ fontSize: '11px', color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                      {dish.food_type.replace('_', ' ')}
                    </span>
                    {dish.is_special && (
                      <span style={{ fontSize: '10px', color: '#fbbf24', background: 'rgba(245, 158, 11, 0.15)', padding: '1px 5px', borderRadius: '3px', fontWeight: 700 }}>
                        ★ Chef Special
                      </span>
                    )}
                  </div>

                  <h4 style={{ fontSize: '14.5px', color: '#f8fafc', fontWeight: 700, margin: '2px 0 4px', lineHeight: 1.3 }}>
                    {dish.name}
                  </h4>

                  <p style={{
                    fontSize: '11.5px',
                    color: '#94a3b8',
                    margin: 0,
                    display: '-webkit-box',
                    WebkitLineClamp: 2,
                    WebkitBoxOrient: 'vertical',
                    overflow: 'hidden'
                  }}>
                    {dish.description}
                  </p>
                </div>

                {/* Price & Action Button */}
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: '6px' }}>
                  <div style={{ display: 'flex', flexDirection: 'column' }}>
                    <span style={{ fontSize: '16px', fontWeight: 800, color: '#f59e0b', fontFamily: 'var(--font-mono)' }}>
                      {formatCurrency(dish.price)}
                    </span>
                    {inPrev && (
                      <span style={{ fontSize: '10px', color: '#34d399', fontWeight: 600 }}>
                        ✓ {inPrev.quantity} already on table
                      </span>
                    )}
                  </div>

                  {isOutOfStock ? (
                    <button
                      className="btn"
                      disabled
                      style={{
                        padding: '6px 10px',
                        fontSize: '11px',
                        background: 'rgba(239, 68, 68, 0.15)',
                        color: '#f87171',
                        border: '1px solid rgba(239, 68, 68, 0.3)',
                        cursor: 'not-allowed'
                      }}
                    >
                      <Ban size={13} />
                      <span>Unavailable</span>
                    </button>
                  ) : inCart ? (
                    <div style={{ display: 'flex', alignItems: 'center', gap: '4px', background: 'var(--bg-elevated)', borderRadius: '8px', padding: '2px 4px', border: '1px solid #f59e0b' }}>
                      <button
                        onClick={() => updateCartQty(dish.id, -1)}
                        style={{ background: 'none', border: 'none', color: '#f59e0b', cursor: 'pointer', padding: '4px' }}
                      >
                        <Minus size={13} />
                      </button>
                      <span style={{ fontSize: '13px', fontWeight: 800, minWidth: '18px', textAlign: 'center', color: '#fff' }}>
                        {inCart.quantity}
                      </span>
                      <button
                        onClick={() => updateCartQty(dish.id, 1)}
                        style={{ background: 'none', border: 'none', color: '#f59e0b', cursor: 'pointer', padding: '4px' }}
                      >
                        <Plus size={13} />
                      </button>
                    </div>
                  ) : (
                    <button
                      className="btn btn-gold"
                      onClick={() => addToCart(dish)}
                      style={{ padding: '6px 12px', fontSize: '12px' }}
                    >
                      <Plus size={14} />
                      <span>Add</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Right Pane: Table Order Cart (Both Previously Ordered Items & New Draft Items) */}
      <div className="glass-card" style={{
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        borderRadius: '16px',
        overflow: 'hidden',
        border: '1px solid rgba(245, 158, 11, 0.3)'
      }}>
        {/* Cart Top Header */}
        <div style={{
          padding: '16px 20px',
          background: 'linear-gradient(180deg, rgba(245, 158, 11, 0.12) 0%, rgba(18, 25, 38, 0) 100%)',
          borderBottom: '1px solid rgba(255, 255, 255, 0.08)'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Utensils size={18} color="#f59e0b" />
              <h3 style={{ fontSize: '17px', fontWeight: 800, color: '#f8fafc' }}>
                {currentTableObj ? currentTableObj.name : 'Select Table'} Order
              </h3>
            </div>

            {currentTableObj && (
              <span className={`status-pill ${currentTableObj.status.toLowerCase().replace('_', '-')}`}>
                {currentTableObj.status}
              </span>
            )}
          </div>

          <div style={{ fontSize: '12px', color: '#94a3b8', marginTop: '4px', display: 'flex', justifyContent: 'space-between' }}>
            <span>Captain: <strong>{currentUser?.name || 'Staff'}</strong></span>
            <span>{currentTableObj?.table_number} • {currentTableObj?.capacity} Seats</span>
          </div>
        </div>

        {/* Customer Info Mini Bar */}
        <div style={{ padding: '10px 16px', background: 'rgba(0,0,0,0.25)', borderBottom: '1px solid rgba(255,255,255,0.05)', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
          <input
            type="text"
            className="form-input"
            placeholder="Guest Name (optional)"
            value={customerName}
            onChange={(e) => setCustomerName(e.target.value)}
            style={{ fontSize: '12px', padding: '5px 8px', height: '30px' }}
          />
          <input
            type="text"
            className="form-input"
            placeholder="Phone (+91 WhatsApp)"
            value={customerPhone}
            onChange={(e) => setCustomerPhone(e.target.value)}
            style={{ fontSize: '12px', padding: '5px 8px', height: '30px' }}
          />
        </div>

        {/* Scrollable Order Items Body: Shows Section 1 (Previously Ordered) + Section 2 (New Draft Items) */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '14px 16px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
          {/* SECTION 1: PREVIOUSLY ORDERED ITEMS (ALREADY SENT TO KITCHEN) */}
          {previousItems.length > 0 && (
            <div style={{
              background: 'rgba(16, 185, 129, 0.04)',
              border: '1px solid rgba(16, 185, 129, 0.25)',
              borderRadius: '12px',
              padding: '12px',
              display: 'flex',
              flexDirection: 'column',
              gap: '8px'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div style={{ fontSize: '11px', fontWeight: 800, color: '#34d399', textTransform: 'uppercase', letterSpacing: '0.06em', display: 'flex', alignItems: 'center', gap: '5px' }}>
                  <CheckCircle2 size={13} />
                  <span>PREVIOUSLY ORDERED ITEMS (KOT Active)</span>
                </div>
                <span style={{ fontSize: '11px', color: '#94a3b8', fontFamily: 'var(--font-mono)' }}>
                  Subtotal: <strong style={{ color: '#34d399' }}>{formatCurrency(savedSubtotal)}</strong>
                </span>
              </div>

              {previousItems.map((item, idx) => (
                <div
                  key={item.id || idx}
                  style={{
                    background: 'var(--bg-elevated)',
                    border: '1px solid rgba(255, 255, 255, 0.05)',
                    borderRadius: '8px',
                    padding: '8px 10px',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center'
                  }}
                >
                  <div style={{ flex: 1, paddingRight: '8px' }}>
                    <div style={{ fontSize: '12.5px', fontWeight: 700, color: '#f1f5f9' }}>
                      <span style={{ color: '#34d399', marginRight: '6px' }}>{item.quantity}x</span>
                      {item.dish_name}
                    </div>
                    <div style={{ fontSize: '10.5px', color: '#94a3b8' }}>
                      ₹{Number(item.unit_price).toFixed(2)} each {item.kot_number ? `• KOT #${item.kot_number}` : ''}
                    </div>
                    {item.notes && (
                      <div style={{ fontSize: '10.5px', color: '#fbbf24', fontStyle: 'italic' }}>
                        Note: {item.notes}
                      </div>
                    )}
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span style={{ fontSize: '13px', fontWeight: 800, color: '#f8fafc', fontFamily: 'var(--font-mono)' }}>
                      {formatCurrency(item.total_price)}
                    </span>
                    {activeOrder && (
                      <button
                        onClick={() => handleRemoveExistingItem(activeOrder.id, item.id, item.dish_name)}
                        style={{ background: 'none', border: 'none', color: '#64748b', cursor: 'pointer', padding: '2px' }}
                        title="Remove dish from table"
                      >
                        <Trash2 size={13} />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* SECTION 2: NEW ITEMS TO ADD IN THIS KOT */}
          {cartItems.length > 0 ? (
            <div style={{
              background: 'rgba(245, 158, 11, 0.05)',
              border: '1.5px solid rgba(245, 158, 11, 0.35)',
              borderRadius: '12px',
              padding: '12px',
              display: 'flex',
              flexDirection: 'column',
              gap: '8px'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div style={{ fontSize: '11px', fontWeight: 800, color: '#fbbf24', textTransform: 'uppercase', letterSpacing: '0.06em', display: 'flex', alignItems: 'center', gap: '5px' }}>
                  <Sparkles size={13} />
                  <span>NEW ITEMS TO ADD (Running KOT)</span>
                </div>
                <span style={{ fontSize: '11px', color: '#94a3b8', fontFamily: 'var(--font-mono)' }}>
                  New Items: <strong style={{ color: '#fbbf24' }}>{formatCurrency(cartSubtotal)}</strong>
                </span>
              </div>

              {cartItems.map((item, idx) => (
                <div
                  key={item.dish_id}
                  style={{
                    background: 'var(--bg-elevated)',
                    border: '1px solid rgba(245, 158, 11, 0.25)',
                    borderRadius: '8px',
                    padding: '8px 10px',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center'
                  }}
                >
                  <div style={{ flex: 1, paddingRight: '6px' }}>
                    <div style={{ fontSize: '13px', fontWeight: 700, color: '#f8fafc' }}>
                      {item.dish_name}
                    </div>
                    <div style={{ fontSize: '11px', color: '#fbbf24' }}>
                      ₹{Number(item.unit_price).toFixed(2)} each
                    </div>
                    {item.notes ? (
                      <div
                        onClick={() => setItemNoteModal({ open: true, index: idx, note: item.notes })}
                        style={{ fontSize: '10.5px', color: '#f59e0b', cursor: 'pointer', marginTop: '2px' }}
                      >
                        💬 {item.notes}
                      </div>
                    ) : (
                      <button
                        onClick={() => setItemNoteModal({ open: true, index: idx, note: '' })}
                        style={{ background: 'none', border: 'none', color: '#64748b', fontSize: '10.5px', cursor: 'pointer', padding: 0, marginTop: '2px' }}
                      >
                        + Add cooking note
                      </button>
                    )}
                  </div>

                  {/* Quantity Stepper and Total */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '3px', background: 'var(--bg-app)', borderRadius: '6px', padding: '2px 4px', border: '1px solid rgba(255,255,255,0.1)' }}>
                      <button
                        onClick={() => updateCartQty(item.dish_id, -1)}
                        style={{ background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer', padding: '2px' }}
                      >
                        <Minus size={11} />
                      </button>
                      <span style={{ fontSize: '12.5px', fontWeight: 800, minWidth: '16px', textAlign: 'center', color: '#fff' }}>
                        {item.quantity}
                      </span>
                      <button
                        onClick={() => updateCartQty(item.dish_id, 1)}
                        style={{ background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer', padding: '2px' }}
                      >
                        <Plus size={11} />
                      </button>
                    </div>

                    <span style={{ fontSize: '13px', fontWeight: 800, color: '#fbbf24', minWidth: '55px', textAlign: 'right', fontFamily: 'var(--font-mono)' }}>
                      {formatCurrency(item.total_price)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          ) : isTableOccupied ? (
            <div style={{
              padding: '16px',
              background: 'rgba(255, 255, 255, 0.02)',
              borderRadius: '10px',
              border: '1px dashed rgba(255, 255, 255, 0.1)',
              textAlign: 'center',
              color: '#94a3b8',
              fontSize: '12px'
            }}>
              <Sparkles size={18} color="#f59e0b" style={{ margin: '0 auto 6px' }} />
              <div>Click dishes from the menu on the left to add more items to this table.</div>
            </div>
          ) : previousItems.length === 0 ? (
            <div style={{ padding: '30px 16px', textAlign: 'center', color: '#64748b' }}>
              <Utensils size={36} color="#334155" style={{ margin: '0 auto 10px' }} />
              <div style={{ fontSize: '13px', color: '#cbd5e1', fontWeight: 600 }}>Table is empty</div>
              <div style={{ fontSize: '11.5px', marginTop: '2px' }}>Click dishes to start order</div>
            </div>
          ) : null}
        </div>

        {/* Calculation Summary Footer */}
        <div style={{
          padding: '16px 20px',
          background: 'var(--bg-elevated)',
          borderTop: '1px solid rgba(255, 255, 255, 0.08)',
          display: 'flex',
          flexDirection: 'column',
          gap: '8px'
        }}>
          {/* Subtotals breakdown if both exist */}
          {previousItems.length > 0 && cartItems.length > 0 && (
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', color: '#94a3b8' }}>
              <span>Previous: {formatCurrency(savedSubtotal)} + New: {formatCurrency(cartSubtotal)}</span>
              <span>Subtotal: {formatCurrency(combinedSubtotal)}</span>
            </div>
          )}

          {/* Subtotal */}
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12.5px', color: '#cbd5e1' }}>
            <span>Order Subtotal:</span>
            <span style={{ fontFamily: 'var(--font-mono)', fontWeight: 700 }}>{formatCurrency(combinedSubtotal)}</span>
          </div>

          {/* Discount Bar */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '12px' }}>
            <button
              onClick={() => setDiscountModalOpen(true)}
              style={{ background: 'none', border: 'none', color: '#f59e0b', fontSize: '11.5px', cursor: 'pointer', padding: 0, textDecoration: 'underline' }}
            >
              {calculatedDiscount > 0 ? `Discount Applied (${discountType === 'PERCENT' ? `${discountVal}%` : formatCurrency(discountVal)})` : '+ Apply Discount'}
            </button>
            {calculatedDiscount > 0 && (
              <span style={{ color: '#10b981', fontWeight: 700, fontFamily: 'var(--font-mono)' }}>
                -{formatCurrency(calculatedDiscount)}
              </span>
            )}
          </div>

          {/* GST Split (2.5% CGST + 2.5% SGST = 5%) */}
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11.5px', color: '#64748b' }}>
            <span>GST (CGST 2.5% + SGST 2.5%):</span>
            <span style={{ fontFamily: 'var(--font-mono)' }}>{formatCurrency(totalTax)}</span>
          </div>

          {/* Grand Total */}
          <div style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'baseline',
            borderTop: '1px solid rgba(255, 255, 255, 0.1)',
            paddingTop: '8px',
            marginTop: '2px'
          }}>
            <span style={{ fontSize: '14px', fontWeight: 800, color: '#f8fafc' }}>
              {isTableOccupied ? 'Running Total:' : 'Total Payable:'}
            </span>
            <span style={{ fontSize: '20px', fontWeight: 900, color: '#fbbf24', fontFamily: 'var(--font-mono)' }}>
              {formatCurrency(grandTotal)}
            </span>
          </div>

          {/* Action Buttons */}
          <div style={{ display: 'flex', gap: '8px', marginTop: '6px' }}>
            {cartItems.length > 0 ? (
              <button
                className="btn btn-gold"
                onClick={handleSendToKitchen}
                style={{ flex: 1, padding: '12px', fontSize: '13.5px' }}
              >
                <Flame size={16} />
                <span>
                  {isTableOccupied
                    ? `🔥 Send Running KOT (+${cartItems.length} Items)`
                    : '🔥 Place Order & Send KOT #1'}
                </span>
              </button>
            ) : isTableOccupied ? (
              <button
                className="btn btn-gold"
                onClick={handleGenerateBillClick}
                style={{ flex: 1, padding: '12px', fontSize: '13.5px' }}
              >
                <Receipt size={16} />
                <span>Generate Bill ({formatCurrency(grandTotal)})</span>
              </button>
            ) : (
              <button
                className="btn btn-secondary"
                disabled
                style={{ flex: 1, padding: '12px', fontSize: '13px', opacity: 0.6 }}
              >
                <span>Select Items to Order</span>
              </button>
            )}

            {isTableOccupied && cartItems.length > 0 && (
              <button
                className="btn btn-purple"
                onClick={handleGenerateBillClick}
                style={{ padding: '12px 14px', fontSize: '12.5px' }}
                title="Generate Bill directly"
              >
                <Receipt size={15} />
                <span>Bill</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Discount Modal */}
      <Modal
        isOpen={discountModalOpen}
        onClose={() => setDiscountModalOpen(false)}
        title="Apply Discount to Table Order"
        subtitle="Provide discount in % or flat ₹ with valid business reason"
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
            <button
              className="btn"
              onClick={() => setDiscountType('PERCENT')}
              style={{
                background: discountType === 'PERCENT' ? 'var(--gold-primary)' : 'var(--bg-elevated)',
                color: discountType === 'PERCENT' ? '#0b0f17' : '#94a3b8',
                border: '1px solid rgba(255,255,255,0.08)'
              }}
            >
              Percentage (%)
            </button>
            <button
              className="btn"
              onClick={() => setDiscountType('FLAT')}
              style={{
                background: discountType === 'FLAT' ? 'var(--gold-primary)' : 'var(--bg-elevated)',
                color: discountType === 'FLAT' ? '#0b0f17' : '#94a3b8',
                border: '1px solid rgba(255,255,255,0.08)'
              }}
            >
              Flat Amount (₹)
            </button>
          </div>

          <div>
            <label style={{ fontSize: '12.5px', fontWeight: 600, color: '#cbd5e1', display: 'block', marginBottom: '4px' }}>
              Discount Value:
            </label>
            <input
              type="number"
              className="form-input"
              value={discountVal}
              onChange={(e) => setDiscountVal(Math.max(0, Number(e.target.value)))}
              placeholder={discountType === 'PERCENT' ? 'e.g. 10 for 10%' : 'e.g. 150'}
            />
          </div>

          <div>
            <label style={{ fontSize: '12.5px', fontWeight: 600, color: '#cbd5e1', display: 'block', marginBottom: '4px' }}>
              Reason / Promo Code:
            </label>
            <input
              type="text"
              className="form-input"
              value={discountReason}
              onChange={(e) => setDiscountReason(e.target.value)}
              placeholder="e.g. Owner Regular Guest, VIP Promo"
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '10px' }}>
            <button
              className="btn btn-secondary"
              onClick={() => {
                setDiscountVal(0);
                setDiscountReason('');
                setDiscountModalOpen(false);
              }}
            >
              Clear Discount
            </button>
            <button
              className="btn btn-gold"
              onClick={() => setDiscountModalOpen(false)}
            >
              Apply Discount
            </button>
          </div>
        </div>
      </Modal>

      {/* Cooking Note Modal */}
      <Modal
        isOpen={itemNoteModal.open}
        onClose={() => setItemNoteModal({ open: false, index: -1, note: '' })}
        title="Kitchen Cooking Instructions"
        subtitle={`Item: ${cartItems[itemNoteModal.index]?.dish_name || ''}`}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <input
            type="text"
            className="form-input"
            value={itemNoteModal.note}
            onChange={(e) => setItemNoteModal({ ...itemNoteModal, note: e.target.value })}
            placeholder="e.g. Extra spicy, Less oil, Crispy naan"
            autoFocus
          />

          <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
            {['Extra Spicy 🌶️', 'Mild / Less Spicy', 'Crispy', 'No Onion/Garlic', 'Extra Gravy', 'Less Butter'].map(tag => (
              <button
                key={tag}
                type="button"
                onClick={() => setItemNoteModal({ ...itemNoteModal, note: tag })}
                style={{
                  padding: '4px 8px',
                  background: 'var(--bg-elevated)',
                  border: '1px solid rgba(255,255,255,0.1)',
                  borderRadius: '6px',
                  fontSize: '11px',
                  color: '#cbd5e1',
                  cursor: 'pointer'
                }}
              >
                {tag}
              </button>
            ))}
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '10px' }}>
            <button
              className="btn btn-secondary"
              onClick={() => setItemNoteModal({ open: false, index: -1, note: '' })}
            >
              Cancel
            </button>
            <button
              className="btn btn-gold"
              onClick={() => {
                if (itemNoteModal.index >= 0 && itemNoteModal.index < cartItems.length) {
                  setCartItems(prev => prev.map((item, idx) =>
                    idx === itemNoteModal.index ? { ...item, notes: itemNoteModal.note } : item
                  ));
                }
                setItemNoteModal({ open: false, index: -1, note: '' });
              }}
            >
              Save Note
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
