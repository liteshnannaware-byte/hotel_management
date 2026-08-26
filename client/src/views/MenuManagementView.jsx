import React, { useState, useEffect } from 'react';
import { useRestaurant } from '../context/RestaurantContext';
import { useAuth } from '../context/AuthContext';
import { formatCurrency } from '../utils/formatters';
import Modal from '../components/Modal';
import {
  Plus,
  Edit2,
  Trash2,
  Search,
  CheckCircle2,
  XCircle,
  IndianRupee,
  Layers,
  Sparkles,
  Info,
  Flame,
  AlertCircle,
  Ban
} from 'lucide-react';

export default function MenuManagementView() {
  const { toast, triggerRefresh, refreshCounter } = useRestaurant();
  const { isAdmin, currentUser } = useAuth();

  const [categories, setCategories] = useState([]);
  const [dishes, setDishes] = useState([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [selectedCat, setSelectedCat] = useState('ALL');
  const [stockFilter, setStockFilter] = useState('ALL'); // 'ALL' | 'IN_STOCK' | 'OUT_OF_STOCK'
  const [searchQuery, setSearchQuery] = useState('');

  // Dish Modal (Add / Edit)
  const [dishModal, setDishModal] = useState({
    open: false,
    isEdit: false,
    dishId: null,
    formData: {
      category_id: 1,
      name: '',
      description: '',
      price: '',
      food_type: 'VEG',
      is_available: true,
      prep_time: 15,
      image_url: '',
      is_special: false
    }
  });

  // Price Edit Specific Modal
  const [priceModal, setPriceModal] = useState({
    open: false,
    dish: null,
    newPrice: ''
  });

  // Category Modal
  const [catModal, setCatModal] = useState({
    open: false,
    name: '',
    description: '',
    icon: 'Utensils',
    display_order: 1
  });

  const loadData = () => {
    Promise.all([
      fetch('/api/menu/categories').then(r => r.json()),
      fetch('/api/menu/dishes').then(r => r.json())
    ]).then(([cData, dData]) => {
      if (cData.success) setCategories(cData.categories || []);
      if (dData.success) setDishes(dData.dishes || []);
      setLoading(false);
    }).catch(err => {
      console.error(err);
      setLoading(false);
    });
  };

  useEffect(() => {
    loadData();
  }, [refreshCounter]);

  // Toggle Stock Availability
  const handleToggleStock = async (dish) => {
    const nextState = !dish.is_available;
    try {
      const res = await fetch(`/api/menu/dishes/${dish.id}/stock`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ is_available: nextState })
      });
      const data = await res.json();
      if (data.success) {
        toast.success(data.message);
        loadData();
        triggerRefresh();
      } else {
        toast.error(data.message);
      }
    } catch (err) {
      toast.error(err.message);
    }
  };

  // Submit Dish (Create / Edit)
  const handleDishSubmit = async (e) => {
    e.preventDefault();
    const { isEdit, dishId, formData } = dishModal;

    if (!formData.name.trim()) {
      toast.warning('Dish name is required');
      return;
    }
    if (isNaN(Number(formData.price)) || Number(formData.price) < 0) {
      toast.warning('Valid price is required');
      return;
    }

    try {
      const url = isEdit ? `/api/menu/dishes/${dishId}` : '/api/menu/dishes';
      const method = isEdit ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      });
      const data = await res.json();

      if (data.success) {
        toast.success(data.message);
        setDishModal({ open: false, isEdit: false, dishId: null, formData: {} });
        loadData();
        triggerRefresh();
      } else {
        toast.error(data.message);
      }
    } catch (err) {
      toast.error(err.message);
    }
  };

  // Submit Price Update Specifically
  const handlePriceSubmit = async (e) => {
    e.preventDefault();
    if (!priceModal.dish || isNaN(Number(priceModal.newPrice)) || Number(priceModal.newPrice) < 0) {
      toast.warning('Enter a valid price');
      return;
    }

    try {
      const res = await fetch(`/api/menu/dishes/${priceModal.dish.id}/price`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ price: Number(priceModal.newPrice) })
      });
      const data = await res.json();
      if (data.success) {
        toast.success(data.message);
        setPriceModal({ open: false, dish: null, newPrice: '' });
        loadData();
        triggerRefresh();
      } else {
        toast.error(data.message);
      }
    } catch (err) {
      toast.error(err.message);
    }
  };

  // Delete Dish
  const handleDeleteDish = async (dish) => {
    if (!window.confirm(`Are you sure you want to delete "${dish.name}" from the menu?`)) return;
    try {
      const res = await fetch(`/api/menu/dishes/${dish.id}`, { method: 'DELETE' });
      const data = await res.json();
      if (data.success) {
        toast.info(data.message);
        loadData();
        triggerRefresh();
      } else {
        toast.error(data.message);
      }
    } catch (err) {
      toast.error(err.message);
    }
  };

  // Create Category
  const handleCategorySubmit = async (e) => {
    e.preventDefault();
    if (!catModal.name.trim()) {
      toast.warning('Category name is required');
      return;
    }

    try {
      const res = await fetch('/api/menu/categories', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(catModal)
      });
      const data = await res.json();
      if (data.success) {
        toast.success(data.message);
        setCatModal({ open: false, name: '', description: '', icon: 'Utensils', display_order: 1 });
        loadData();
        triggerRefresh();
      } else {
        toast.error(data.message);
      }
    } catch (err) {
      toast.error(err.message);
    }
  };

  const filteredDishes = dishes.filter(d => {
    const matchCat = selectedCat === 'ALL' || String(d.category_id) === String(selectedCat);
    const matchStock =
      stockFilter === 'ALL' ? true :
      stockFilter === 'IN_STOCK' ? d.is_available === true :
      d.is_available === false;
    const matchSearch = !searchQuery || d.name.toLowerCase().includes(searchQuery.toLowerCase()) || (d.description && d.description.toLowerCase().includes(searchQuery.toLowerCase()));
    return matchCat && matchStock && matchSearch;
  });

  const outOfStockCount = dishes.filter(d => d.is_available === false).length;

  return (
    <div className="animate-fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* Top Header & Quick Action Buttons */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '16px' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <h2 style={{ fontSize: '24px', color: '#f8fafc', fontWeight: 800 }}>
              Menu & Price Management
            </h2>
            {!isAdmin && (
              <span style={{ fontSize: '11px', background: 'rgba(59, 130, 246, 0.2)', color: '#60a5fa', padding: '2px 8px', borderRadius: '4px', fontWeight: 700 }}>
                Staff View
              </span>
            )}
          </div>
          <p style={{ fontSize: '13px', color: '#94a3b8', margin: '4px 0 0' }}>
            Update dishes, live pricing, stock availability, and dining categories.
          </p>
        </div>

        <div style={{ display: 'flex', gap: '10px' }}>
          {isAdmin && (
            <>
              <button
                className="btn btn-secondary"
                onClick={() => setCatModal({ open: true, name: '', description: '', icon: 'Utensils', display_order: categories.length + 1 })}
              >
                <Layers size={16} />
                <span>+ Add Category</span>
              </button>

              <button
                className="btn btn-gold"
                onClick={() => setDishModal({
                  open: true,
                  isEdit: false,
                  dishId: null,
                  formData: {
                    category_id: categories[0]?.id || 1,
                    name: '',
                    description: '',
                    price: '',
                    food_type: 'VEG',
                    is_available: true,
                    prep_time: 15,
                    image_url: '',
                    is_special: false
                  }
                })}
              >
                <Plus size={16} />
                <span>+ Add New Dish</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* Notice Banner on Historical Price Integrity */}
      <div style={{
        background: 'linear-gradient(90deg, rgba(245, 158, 11, 0.1) 0%, rgba(18, 25, 38, 0.6) 100%)',
        border: '1px solid rgba(245, 158, 11, 0.25)',
        borderRadius: '12px',
        padding: '12px 18px',
        display: 'flex',
        alignItems: 'center',
        gap: '12px',
        fontSize: '13px',
        color: '#cbd5e1'
      }}>
        <Info size={18} color="#f59e0b" style={{ flexShrink: 0 }} />
        <div>
          <strong style={{ color: '#fbbf24' }}>Price Integrity Active:</strong> When a dish price is updated, only newly created orders will use the new rate. All existing active orders and settled bills retain their original price snapshots.
        </div>
      </div>

      {/* Filter Bar: Categories, Stock Status, Search */}
      <div className="glass-card" style={{ padding: '16px 20px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '14px', flexWrap: 'wrap' }}>
          {/* Search */}
          <div style={{ flex: 1, minWidth: '240px', position: 'relative' }}>
            <Search size={16} color="#94a3b8" style={{ position: 'absolute', left: '12px', top: '11px' }} />
            <input
              type="text"
              className="form-input"
              placeholder="Search dishes by name or ingredients..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              style={{ paddingLeft: '36px', height: '38px' }}
            />
          </div>

          {/* Stock Filter */}
          <div style={{ display: 'flex', gap: '6px' }}>
            {[
              { id: 'ALL', label: `All Items (${dishes.length})` },
              { id: 'IN_STOCK', label: `In Stock (${dishes.length - outOfStockCount})` },
              { id: 'OUT_OF_STOCK', label: `Out of Stock (${outOfStockCount})` }
            ].map(sf => (
              <button
                key={sf.id}
                onClick={() => setStockFilter(sf.id)}
                style={{
                  padding: '7px 14px',
                  borderRadius: '8px',
                  fontSize: '12.5px',
                  fontWeight: 600,
                  cursor: 'pointer',
                  border: stockFilter === sf.id ? '1px solid #f59e0b' : '1px solid rgba(255,255,255,0.08)',
                  background: stockFilter === sf.id ? 'rgba(245, 158, 11, 0.2)' : 'var(--bg-elevated)',
                  color: stockFilter === sf.id ? '#fbbf24' : '#94a3b8'
                }}
              >
                {sf.label}
              </button>
            ))}
          </div>
        </div>

        {/* Category Filter Tabs */}
        <div style={{ display: 'flex', gap: '8px', overflowX: 'auto', paddingBottom: '4px' }}>
          <button
            onClick={() => setSelectedCat('ALL')}
            style={{
              padding: '6px 14px',
              borderRadius: '8px',
              fontSize: '12px',
              fontWeight: 700,
              cursor: 'pointer',
              border: selectedCat === 'ALL' ? '1px solid #f59e0b' : '1px solid rgba(255,255,255,0.08)',
              background: selectedCat === 'ALL' ? '#f59e0b' : 'var(--bg-elevated)',
              color: selectedCat === 'ALL' ? '#0b0f17' : '#94a3b8',
              whiteSpace: 'nowrap'
            }}
          >
            All Categories
          </button>
          {categories.map(c => {
            const isSel = String(selectedCat) === String(c.id);
            return (
              <button
                key={c.id}
                onClick={() => setSelectedCat(c.id)}
                style={{
                  padding: '6px 14px',
                  borderRadius: '8px',
                  fontSize: '12px',
                  fontWeight: 600,
                  cursor: 'pointer',
                  border: isSel ? '1px solid #f59e0b' : '1px solid rgba(255,255,255,0.08)',
                  background: isSel ? '#f59e0b' : 'var(--bg-elevated)',
                  color: isSel ? '#0b0f17' : '#cbd5e1',
                  whiteSpace: 'nowrap'
                }}
              >
                {c.name}
              </button>
            );
          })}
        </div>
      </div>

      {/* Dishes Table / Cards */}
      <div className="glass-card" style={{ padding: '0', overflow: 'hidden' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '13.5px' }}>
          <thead>
            <tr style={{ background: 'var(--bg-elevated)', borderBottom: '1px solid rgba(255,255,255,0.08)', color: '#94a3b8', fontSize: '12px', textTransform: 'uppercase' }}>
              <th style={{ padding: '14px 20px' }}>Dish Name</th>
              <th style={{ padding: '14px 16px' }}>Category</th>
              <th style={{ padding: '14px 16px' }}>Type</th>
              <th style={{ padding: '14px 16px' }}>Current Price</th>
              <th style={{ padding: '14px 16px' }}>Stock Status</th>
              <th style={{ padding: '14px 20px', textAlign: 'right' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filteredDishes.map(dish => {
              const isOut = dish.is_available === false;
              return (
                <tr
                  key={dish.id}
                  style={{
                    borderBottom: '1px solid rgba(255,255,255,0.05)',
                    background: isOut ? 'rgba(239, 68, 68, 0.03)' : 'transparent',
                    transition: 'background 0.1s ease'
                  }}
                >
                  {/* Dish Name & Description */}
                  <td style={{ padding: '14px 20px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <span className={`food-type-icon ${dish.food_type === 'NON_VEG' ? 'non-veg' : dish.food_type === 'EGG' ? 'egg' : 'veg'}`} />
                      <div>
                        <div style={{ fontWeight: 700, color: isOut ? '#94a3b8' : '#f8fafc', fontSize: '14px' }}>
                          {dish.name}
                          {dish.is_special && (
                            <span style={{ fontSize: '10px', color: '#f59e0b', marginLeft: '6px', fontWeight: 700 }}>
                              ★ Special
                            </span>
                          )}
                        </div>
                        {dish.description && (
                          <div style={{ fontSize: '11.5px', color: '#64748b', maxWidth: '320px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                            {dish.description}
                          </div>
                        )}
                      </div>
                    </div>
                  </td>

                  {/* Category */}
                  <td style={{ padding: '14px 16px', color: '#cbd5e1' }}>
                    {dish.category_name || 'General'}
                  </td>

                  {/* Food Type */}
                  <td style={{ padding: '14px 16px' }}>
                    <span style={{
                      fontSize: '11px',
                      fontWeight: 700,
                      padding: '2px 8px',
                      borderRadius: '4px',
                      background: dish.food_type === 'NON_VEG' ? 'rgba(239,68,68,0.15)' : dish.food_type === 'EGG' ? 'rgba(234,179,8,0.15)' : 'rgba(34,197,94,0.15)',
                      color: dish.food_type === 'NON_VEG' ? '#f87171' : dish.food_type === 'EGG' ? '#fde047' : '#4ade80'
                    }}>
                      {dish.food_type}
                    </span>
                  </td>

                  {/* Price */}
                  <td style={{ padding: '14px 16px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <span style={{ fontSize: '15px', fontWeight: 800, color: '#fbbf24', fontFamily: 'var(--font-mono)' }}>
                        {formatCurrency(dish.price)}
                      </span>
                      {isAdmin && (
                        <button
                          onClick={() => setPriceModal({ open: true, dish, newPrice: dish.price })}
                          style={{
                            background: 'rgba(245, 158, 11, 0.1)',
                            border: '1px solid rgba(245, 158, 11, 0.3)',
                            borderRadius: '4px',
                            padding: '2px 6px',
                            color: '#fbbf24',
                            fontSize: '10.5px',
                            fontWeight: 600,
                            cursor: 'pointer'
                          }}
                          title="Change Dish Price"
                        >
                          Edit ₹
                        </button>
                      )}
                    </div>
                  </td>

                  {/* Stock Toggle */}
                  <td style={{ padding: '14px 16px' }}>
                    <button
                      onClick={() => handleToggleStock(dish)}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '6px',
                        padding: '5px 12px',
                        borderRadius: '999px',
                        fontSize: '11.5px',
                        fontWeight: 700,
                        cursor: 'pointer',
                        border: isOut ? '1px solid rgba(239, 68, 68, 0.4)' : '1px solid rgba(16, 185, 129, 0.4)',
                        background: isOut ? 'rgba(239, 68, 68, 0.15)' : 'rgba(16, 185, 129, 0.15)',
                        color: isOut ? '#f87171' : '#34d399',
                        transition: 'all 0.15s ease'
                      }}
                      title="Click to toggle Available vs Out of Stock"
                    >
                      {isOut ? <XCircle size={14} /> : <CheckCircle2 size={14} />}
                      <span>{isOut ? 'Out of Stock' : 'In Stock'}</span>
                    </button>
                  </td>

                  {/* Actions */}
                  <td style={{ padding: '14px 20px', textAlign: 'right' }}>
                    {isAdmin ? (
                      <div style={{ display: 'inline-flex', gap: '8px' }}>
                        <button
                          className="btn btn-secondary"
                          onClick={() => setDishModal({
                            open: true,
                            isEdit: true,
                            dishId: dish.id,
                            formData: {
                              category_id: dish.category_id,
                              name: dish.name,
                              description: dish.description || '',
                              price: dish.price,
                              food_type: dish.food_type || 'VEG',
                              is_available: dish.is_available,
                              prep_time: dish.prep_time || 15,
                              image_url: dish.image_url || '',
                              is_special: dish.is_special || false
                            }
                          })}
                          style={{ padding: '6px 10px', fontSize: '12px' }}
                          title="Edit Full Dish Details"
                        >
                          <Edit2 size={13} />
                          <span>Edit</span>
                        </button>

                        <button
                          className="btn btn-secondary"
                          onClick={() => handleDeleteDish(dish)}
                          style={{ padding: '6px 8px', color: '#f87171' }}
                          title="Delete Dish"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    ) : (
                      <span style={{ fontSize: '11px', color: '#64748b' }}>Admin Only</span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>

        {filteredDishes.length === 0 && (
          <div style={{ textAlign: 'center', padding: '40px', color: '#64748b' }}>
            No dishes match the selected filter.
          </div>
        )}
      </div>

      {/* Dish Add/Edit Modal */}
      <Modal
        isOpen={dishModal.open}
        onClose={() => setDishModal({ open: false, isEdit: false, dishId: null, formData: {} })}
        title={dishModal.isEdit ? `Edit Dish: ${dishModal.formData.name}` : 'Add New Dish to Menu'}
        subtitle="Configure dish pricing, category, food classification, and stock"
        maxWidth="600px"
      >
        <form onSubmit={handleDishSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
            <div>
              <label style={{ fontSize: '12.5px', fontWeight: 600, color: '#cbd5e1', display: 'block', marginBottom: '4px' }}>
                Dish Name *
              </label>
              <input
                type="text"
                className="form-input"
                required
                placeholder="e.g. Sarkar Shahi Mutton Handi"
                value={dishModal.formData.name || ''}
                onChange={(e) => setDishModal({ ...dishModal, formData: { ...dishModal.formData, name: e.target.value } })}
              />
            </div>

            <div>
              <label style={{ fontSize: '12.5px', fontWeight: 600, color: '#cbd5e1', display: 'block', marginBottom: '4px' }}>
                Category *
              </label>
              <select
                className="form-input"
                value={dishModal.formData.category_id || ''}
                onChange={(e) => setDishModal({ ...dishModal, formData: { ...dishModal.formData, category_id: e.target.value } })}
              >
                {categories.map(c => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '12px' }}>
            <div>
              <label style={{ fontSize: '12.5px', fontWeight: 600, color: '#cbd5e1', display: 'block', marginBottom: '4px' }}>
                Price (₹) *
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                className="form-input"
                required
                placeholder="350.00"
                value={dishModal.formData.price || ''}
                onChange={(e) => setDishModal({ ...dishModal, formData: { ...dishModal.formData, price: e.target.value } })}
              />
            </div>

            <div>
              <label style={{ fontSize: '12.5px', fontWeight: 600, color: '#cbd5e1', display: 'block', marginBottom: '4px' }}>
                Food Type
              </label>
              <select
                className="form-input"
                value={dishModal.formData.food_type || 'VEG'}
                onChange={(e) => setDishModal({ ...dishModal, formData: { ...dishModal.formData, food_type: e.target.value } })}
              >
                <option value="VEG">VEG (🟢)</option>
                <option value="NON_VEG">NON-VEG (🔴)</option>
                <option value="EGG">EGG (🟡)</option>
                <option value="BEVERAGE">BEVERAGE (🍹)</option>
                <option value="DESSERT">DESSERT (🍨)</option>
              </select>
            </div>

            <div>
              <label style={{ fontSize: '12.5px', fontWeight: 600, color: '#cbd5e1', display: 'block', marginBottom: '4px' }}>
                Prep Time (min)
              </label>
              <input
                type="number"
                min="1"
                className="form-input"
                value={dishModal.formData.prep_time || 15}
                onChange={(e) => setDishModal({ ...dishModal, formData: { ...dishModal.formData, prep_time: e.target.value } })}
              />
            </div>
          </div>

          <div>
            <label style={{ fontSize: '12.5px', fontWeight: 600, color: '#cbd5e1', display: 'block', marginBottom: '4px' }}>
              Description & Ingredients
            </label>
            <textarea
              className="form-input"
              rows="2"
              placeholder="e.g. Slow-cooked aromatic basmati rice layered with royal saffron and whole spices."
              value={dishModal.formData.description || ''}
              onChange={(e) => setDishModal({ ...dishModal, formData: { ...dishModal.formData, description: e.target.value } })}
            />
          </div>

          <div style={{ display: 'flex', gap: '20px', padding: '10px 0' }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontSize: '13px', color: '#cbd5e1' }}>
              <input
                type="checkbox"
                checked={dishModal.formData.is_available ?? true}
                onChange={(e) => setDishModal({ ...dishModal, formData: { ...dishModal.formData, is_available: e.target.checked } })}
              />
              <span>In Stock (Available for ordering)</span>
            </label>

            <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontSize: '13px', color: '#fbbf24' }}>
              <input
                type="checkbox"
                checked={dishModal.formData.is_special ?? false}
                onChange={(e) => setDishModal({ ...dishModal, formData: { ...dishModal.formData, is_special: e.target.checked } })}
              />
              <span>Chef's Special Recommendation</span>
            </label>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '10px' }}>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setDishModal({ open: false, isEdit: false, dishId: null, formData: {} })}
            >
              Cancel
            </button>
            <button type="submit" className="btn btn-gold">
              {dishModal.isEdit ? 'Save Changes' : 'Add Dish to Menu'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Price Update Modal */}
      <Modal
        isOpen={priceModal.open}
        onClose={() => setPriceModal({ open: false, dish: null, newPrice: '' })}
        title={`Update Price: ${priceModal.dish?.name}`}
        subtitle="Rule: Price update only impacts future orders. Active & past orders retain their price snapshot."
      >
        <form onSubmit={handlePriceSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div>
            <label style={{ fontSize: '13px', fontWeight: 600, color: '#cbd5e1', display: 'block', marginBottom: '6px' }}>
              Current Rate: <strong style={{ color: '#94a3b8' }}>{formatCurrency(priceModal.dish?.price)}</strong>
            </label>
            <label style={{ fontSize: '13px', fontWeight: 600, color: '#fbbf24', display: 'block', marginBottom: '6px' }}>
              New Price (₹):
            </label>
            <input
              type="number"
              step="0.01"
              min="0"
              required
              className="form-input"
              value={priceModal.newPrice}
              onChange={(e) => setPriceModal({ ...priceModal, newPrice: e.target.value })}
              placeholder="e.g. 380.00"
              autoFocus
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '10px' }}>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setPriceModal({ open: false, dish: null, newPrice: '' })}
            >
              Cancel
            </button>
            <button type="submit" className="btn btn-gold">
              Update Price
            </button>
          </div>
        </form>
      </Modal>

      {/* Category Modal */}
      <Modal
        isOpen={catModal.open}
        onClose={() => setCatModal({ open: false, name: '', description: '', icon: 'Utensils', display_order: 1 })}
        title="Create Menu Category"
        subtitle="Add a new section to the Sarkar Hotel menu"
      >
        <form onSubmit={handleCategorySubmit} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <div>
            <label style={{ fontSize: '12.5px', fontWeight: 600, color: '#cbd5e1', display: 'block', marginBottom: '4px' }}>
              Category Name *
            </label>
            <input
              type="text"
              className="form-input"
              required
              placeholder="e.g. Coastal Seafood Delights"
              value={catModal.name}
              onChange={(e) => setCatModal({ ...catModal, name: e.target.value })}
            />
          </div>

          <div>
            <label style={{ fontSize: '12.5px', fontWeight: 600, color: '#cbd5e1', display: 'block', marginBottom: '4px' }}>
              Description
            </label>
            <input
              type="text"
              className="form-input"
              placeholder="e.g. Fresh ocean fish, prawns, and crab curries"
              value={catModal.description}
              onChange={(e) => setCatModal({ ...catModal, description: e.target.value })}
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '10px' }}>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setCatModal({ open: false, name: '', description: '', icon: 'Utensils', display_order: 1 })}
            >
              Cancel
            </button>
            <button type="submit" className="btn btn-gold">
              Save Category
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
