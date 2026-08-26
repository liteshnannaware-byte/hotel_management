import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const storePath = path.join(__dirname, 'data', 'sarkar_store.json');

export function resetToProductionFresh() {
  console.log('🧹 Clearing all test transactions, orders, and payments...');

  // 1. Restaurant Profile
  const restaurant_settings = [
    {
      id: 1,
      name: 'SARKAR HOTEL',
      tagline: 'Royal Taste, Regal Hospitality',
      address: 'Opp. North Maharashtra University Main Gate, Bambhori, Jalgaon, Maharashtra 425001',
      phone: '+91 74996 01615',
      whatsapp_number: '7499601615',
      email: 'billing@sarkarhotel.com',
      gstin: '27AAACH1234F1Z5',
      fssai: '11521055000123',
      default_tax_rate: 5.00,
      upi_id: 'sarkarhotel@upi',
      currency_symbol: '₹',
      created_at: new Date().toISOString()
    }
  ];

  // 2. Official Staff & Admin Users
  const users = [
    {
      id: 1,
      username: 'admin',
      name: 'Litesh Sarkar (Owner/Admin)',
      role: 'ADMIN',
      pin: '1234',
      is_active: true,
      created_at: new Date().toISOString()
    },
    {
      id: 2,
      username: 'cashier',
      name: 'Rahul Sharma (Cashier)',
      role: 'CASHIER',
      pin: '2222',
      is_active: true,
      created_at: new Date().toISOString()
    },
    {
      id: 3,
      username: 'waiter1',
      name: 'Anil Kumar (Floor Captain)',
      role: 'WAITER',
      pin: '3333',
      is_active: true,
      created_at: new Date().toISOString()
    },
    {
      id: 4,
      username: 'staff',
      name: 'Pooja Verma (Staff)',
      role: 'STAFF',
      pin: '4444',
      is_active: true,
      created_at: new Date().toISOString()
    }
  ];

  // 3. Menu Categories
  const categories = [
    {
      id: 1,
      name: 'Sarkar Special Biryani',
      slug: 'biryani',
      description: 'Royal aromatic dum biryanis layered with secret royal spices',
      icon: 'Flame',
      display_order: 1,
      is_active: true,
      created_at: new Date().toISOString()
    },
    {
      id: 2,
      name: 'Tandoor & Starters',
      slug: 'starters',
      description: 'Charcoal-grilled kebabs, tikkas, and crispy delicacies',
      icon: 'Flame',
      display_order: 2,
      is_active: true,
      created_at: new Date().toISOString()
    },
    {
      id: 3,
      name: 'Royal Non-Veg Curries',
      slug: 'non-veg-curries',
      description: 'Rich slow-cooked gravies, Maratha rassa, and handi delights',
      icon: 'Utensils',
      display_order: 3,
      is_active: true,
      created_at: new Date().toISOString()
    },
    {
      id: 4,
      name: 'Royal Veg Curries',
      slug: 'veg-curries',
      description: 'Creamy paneer, fresh garden vegetables and authentic dal',
      icon: 'Salad',
      display_order: 4,
      is_active: true,
      created_at: new Date().toISOString()
    },
    {
      id: 5,
      name: 'Tandoori Roti & Breads',
      slug: 'breads',
      description: 'Clay-oven fresh naan, parathas, and rotis',
      icon: 'Wheat',
      display_order: 5,
      is_active: true,
      created_at: new Date().toISOString()
    },
    {
      id: 6,
      name: 'Sarkar Maharaja Thali',
      slug: 'thali',
      description: 'Complete grand feast served with royal assortment',
      icon: 'Award',
      display_order: 6,
      is_active: true,
      created_at: new Date().toISOString()
    },
    {
      id: 7,
      name: 'Beverages & Mocktails',
      slug: 'beverages',
      description: 'Chilled refreshes, coolers, and traditional lassis',
      icon: 'GlassWater',
      display_order: 7,
      is_active: true,
      created_at: new Date().toISOString()
    },
    {
      id: 8,
      name: 'Royal Desserts',
      slug: 'desserts',
      description: 'Sweet indulgences to conclude the royal feast',
      icon: 'IceCream',
      display_order: 8,
      is_active: true,
      created_at: new Date().toISOString()
    }
  ];

  // 4. Menu Dishes (All 24 Items Clean & In-Stock)
  const dishes = [
    {
      id: 1,
      category_id: 1,
      name: 'Sarkar Chicken Dum Biryani (Full)',
      description: 'Fragrant basmati rice slow cooked with tender chicken, saffron, and fried onions.',
      price: 340.00,
      food_type: 'NON_VEG',
      is_available: true,
      prep_time: 20,
      image_url: 'https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?w=500&auto=format&fit=crop&q=60',
      is_special: true,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    },
    {
      id: 2,
      category_id: 1,
      name: 'Sarkar Royal Mutton Biryani',
      description: 'Succulent baby goat meat marinated overnight, cooked in authentic dum style.',
      price: 450.00,
      food_type: 'NON_VEG',
      is_available: true,
      prep_time: 25,
      image_url: 'https://images.unsplash.com/photo-1633945274405-b6c8069047b0?w=500&auto=format&fit=crop&q=60',
      is_special: true,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    },
    {
      id: 3,
      category_id: 1,
      name: 'Shahi Veg Dum Biryani',
      description: 'Assorted seasonal vegetables, paneer cubes, and mint layered with long-grain rice.',
      price: 260.00,
      food_type: 'VEG',
      is_available: true,
      prep_time: 15,
      image_url: 'https://images.unsplash.com/photo-1642821373181-696a54913e93?w=500&auto=format&fit=crop&q=60',
      is_special: false,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    },
    {
      id: 4,
      category_id: 1,
      name: 'Egg Dum Biryani',
      description: 'Spiced boiled eggs roasted in ghee and layered with fragrant spiced rice.',
      price: 280.00,
      food_type: 'EGG',
      is_available: true,
      prep_time: 15,
      image_url: 'https://images.unsplash.com/photo-1589302168068-964664d93dc0?w=500&auto=format&fit=crop&q=60',
      is_special: false,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    },
    {
      id: 5,
      category_id: 2,
      name: 'Paneer Tikka Angara',
      description: 'Charcoal-grilled cottage cheese marinated in hot Rajasthani red chili yogurt masala.',
      price: 290.00,
      food_type: 'VEG',
      is_available: true,
      prep_time: 15,
      image_url: 'https://images.unsplash.com/photo-1599488615731-7e5c2823ff28?w=500&auto=format&fit=crop&q=60',
      is_special: true,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    },
    {
      id: 6,
      category_id: 2,
      name: 'Sarkar Pahadi Murgh Tikka',
      description: 'Boneless chicken cubes infused with fresh cilantro, mint, green chilies, and garlic.',
      price: 330.00,
      food_type: 'NON_VEG',
      is_available: true,
      prep_time: 18,
      image_url: 'https://images.unsplash.com/photo-1610057099443-fde8c4d50f91?w=500&auto=format&fit=crop&q=60',
      is_special: false,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    },
    {
      id: 7,
      category_id: 2,
      name: 'Tandoori Chicken (Half / Full)',
      description: 'Classic whole bone-in chicken marinated in hung curd, Kashmiri deghi mirch, and garam masala.',
      price: 360.00,
      food_type: 'NON_VEG',
      is_available: true,
      prep_time: 20,
      image_url: 'https://images.unsplash.com/photo-1628294895950-9805252327bc?w=500&auto=format&fit=crop&q=60',
      is_special: true,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    },
    {
      id: 8,
      category_id: 2,
      name: 'Crispy Corn Salt & Pepper',
      description: 'Tender sweet corn kernels fried crisp and tossed with spring onions and crushed pepper.',
      price: 220.00,
      food_type: 'VEG',
      is_available: true,
      prep_time: 12,
      image_url: 'https://images.unsplash.com/photo-1514944298350-48286a60dbb6?w=500&auto=format&fit=crop&q=60',
      is_special: false,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    },
    {
      id: 9,
      category_id: 3,
      name: 'Sarkar Special Butter Chicken',
      description: 'Tandoor-roasted chicken simmered in a velvety tomato, cashew, butter, and kasoori methi gravy.',
      price: 380.00,
      food_type: 'NON_VEG',
      is_available: true,
      prep_time: 18,
      image_url: 'https://images.unsplash.com/photo-1603894584373-5ac82b2ae398?w=500&auto=format&fit=crop&q=60',
      is_special: true,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    },
    {
      id: 10,
      category_id: 3,
      name: 'Saoji Mutton Handi (Sarkar Signature)',
      description: 'Traditional Vidarbha style spicy black pepper mutton curry cooked in clay handi.',
      price: 480.00,
      food_type: 'NON_VEG',
      is_available: true,
      prep_time: 25,
      image_url: 'https://images.unsplash.com/photo-1545247181-516773cae7be?w=500&auto=format&fit=crop&q=60',
      is_special: true,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    },
    {
      id: 11,
      category_id: 3,
      name: 'Murgh Rara Masala',
      description: 'Tender chicken pieces cooked with rich chicken keema gravy and royal whole spices.',
      price: 390.00,
      food_type: 'NON_VEG',
      is_available: true,
      prep_time: 20,
      image_url: 'https://images.unsplash.com/photo-1588166524941-3bf61a9c41db?w=500&auto=format&fit=crop&q=60',
      is_special: false,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    },
    {
      id: 12,
      category_id: 3,
      name: 'Prawns Malvani Masala',
      description: 'Fresh ocean prawns tossed in coastal Malvani coconut and red chili curry.',
      price: 490.00,
      food_type: 'NON_VEG',
      is_available: true,
      prep_time: 20,
      image_url: 'https://images.unsplash.com/photo-1559847844-5315695dadae?w=500&auto=format&fit=crop&q=60',
      is_special: true,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    },
    {
      id: 13,
      category_id: 4,
      name: 'Paneer Butter Masala',
      description: 'Soft cottage cheese cubes in a rich, buttery, creamy tomato sauce.',
      price: 290.00,
      food_type: 'VEG',
      is_available: true,
      prep_time: 15,
      image_url: 'https://images.unsplash.com/photo-1631452180519-c014fe946bc7?w=500&auto=format&fit=crop&q=60',
      is_special: false,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    },
    {
      id: 14,
      category_id: 4,
      name: 'Dal Makhani Shahi Royal',
      description: 'Black lentils slow cooked overnight on charcoal, enriched with churned white butter and cream.',
      price: 250.00,
      food_type: 'VEG',
      is_available: true,
      prep_time: 15,
      image_url: 'https://images.unsplash.com/photo-1546833999-b9f581a1996d?w=500&auto=format&fit=crop&q=60',
      is_special: true,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    },
    {
      id: 15,
      category_id: 4,
      name: 'Kaju Curry (White / Red Gravy)',
      description: 'Whole roasted cashew nuts simmered in rich saffron infused royal gravy.',
      price: 320.00,
      food_type: 'VEG',
      is_available: true,
      prep_time: 15,
      image_url: 'https://images.unsplash.com/photo-1589301760014-d929f3979dbc?w=500&auto=format&fit=crop&q=60',
      is_special: false,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    },
    {
      id: 16,
      category_id: 5,
      name: 'Butter Garlic Naan',
      description: 'Crisp soft clay oven naan brushed with roasted garlic butter and fresh coriander.',
      price: 70.00,
      food_type: 'VEG',
      is_available: true,
      prep_time: 8,
      image_url: 'https://images.unsplash.com/photo-1626074353765-517a681e40be?w=500&auto=format&fit=crop&q=60',
      is_special: true,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    },
    {
      id: 17,
      category_id: 5,
      name: 'Tandoori Butter Roti',
      description: 'Whole wheat bread baked in clay tandoor and topped with pure cow ghee.',
      price: 30.00,
      food_type: 'VEG',
      is_available: true,
      prep_time: 5,
      image_url: 'https://images.unsplash.com/photo-1601050690597-df0568f70950?w=500&auto=format&fit=crop&q=60',
      is_special: false,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    },
    {
      id: 18,
      category_id: 5,
      name: 'Laccha Paratha Multi-Layered',
      description: 'Flaky layered whole wheat paratha crisped on the tandoor.',
      price: 60.00,
      food_type: 'VEG',
      is_available: true,
      prep_time: 8,
      image_url: 'https://images.unsplash.com/photo-1565557623262-b51c2513a641?w=500&auto=format&fit=crop&q=60',
      is_special: false,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    },
    {
      id: 19,
      category_id: 6,
      name: 'Sarkar Special Maharaja Non-Veg Thali',
      description: 'Chicken Masala, Mutton Sukka, Tambada Rassa, Pandhra Rassa, 2 Butter Rotis, Biryani Rice, Solkadhi & Gulab Jamun.',
      price: 520.00,
      food_type: 'NON_VEG',
      is_available: true,
      prep_time: 20,
      image_url: 'https://images.unsplash.com/photo-1610057099431-d73a1c9d2f2f?w=500&auto=format&fit=crop&q=60',
      is_special: true,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    },
    {
      id: 20,
      category_id: 6,
      name: 'Sarkar Deluxe Veg Royal Thali',
      description: 'Paneer Masala, Dal Makhani, Veg Kolhapuri, 2 Butter Naan, Jeera Rice, Curd, Salad, Papad & Gulab Jamun.',
      price: 380.00,
      food_type: 'VEG',
      is_available: true,
      prep_time: 18,
      image_url: 'https://images.unsplash.com/photo-1546833999-b9f581a1996d?w=500&auto=format&fit=crop&q=60',
      is_special: false,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    },
    {
      id: 21,
      category_id: 7,
      name: 'Royal Kesar Mango Lassi',
      description: 'Thick churned creamy yogurt infused with Alphonso mango pulp, saffron, and pistachios.',
      price: 120.00,
      food_type: 'BEVERAGE',
      is_available: true,
      prep_time: 5,
      image_url: 'https://images.unsplash.com/photo-1571006687087-b9c1d9326e0e?w=500&auto=format&fit=crop&q=60',
      is_special: true,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    },
    {
      id: 22,
      category_id: 7,
      name: 'Fresh Lime Soda (Sweet / Salt)',
      description: 'Refreshing sparkling cooler with freshly squeezed key lime and mint.',
      price: 80.00,
      food_type: 'BEVERAGE',
      is_available: true,
      prep_time: 5,
      image_url: 'https://images.unsplash.com/photo-1513558161293-cdaf765ed2fd?w=500&auto=format&fit=crop&q=60',
      is_special: false,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    },
    {
      id: 23,
      category_id: 8,
      name: 'Shahi Rabdi Gulab Jamun (2 pcs)',
      description: 'Hot golden khoya dumplings served soaked in thick saffron rabdi and dry fruits.',
      price: 140.00,
      food_type: 'DESSERT',
      is_available: true,
      prep_time: 5,
      image_url: 'https://images.unsplash.com/photo-1589119908995-c6837fa14d48?w=500&auto=format&fit=crop&q=60',
      is_special: true,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    },
    {
      id: 24,
      category_id: 8,
      name: 'Matka Malai Kulfi',
      description: 'Traditional slow-reduced frozen milk dessert served in an earthen clay pot.',
      price: 110.00,
      food_type: 'DESSERT',
      is_available: true,
      prep_time: 5,
      image_url: 'https://images.unsplash.com/photo-1563805042-7684c019e1cb?w=500&auto=format&fit=crop&q=60',
      is_special: false,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    }
  ];

  // 5. Exactly 30 Fresh Tables (Table 1 to Table 30, All AVAILABLE)
  const tables = [];
  for (let i = 1; i <= 30; i++) {
    const numPadded = String(i).padStart(2, '0');
    let cap = 4;
    if (i <= 6) cap = 2;
    else if (i <= 18) cap = 4;
    else if (i <= 26) cap = 6;
    else cap = 8;

    tables.push({
      id: i,
      table_number: `T-${numPadded}`,
      name: `Table ${i}`,
      capacity: cap,
      section: 'MAIN_HALL',
      status: 'AVAILABLE',
      current_order_id: null,
      created_at: new Date().toISOString()
    });
  }

  // 6. ZERO Orders, ZERO Items, ZERO Bills (Clean Production State)
  const orders = [];
  const order_items = [];
  const bills = [];

  const sequences = {
    restaurant_settings: 2,
    users: 5,
    categories: 9,
    dishes: 25,
    tables: 31,
    orders: 1,
    order_items: 1,
    bills: 1
  };

  const freshDatabase = {
    restaurant_settings,
    users,
    categories,
    dishes,
    tables,
    orders,
    order_items,
    bills,
    sequences
  };

  fs.mkdirSync(path.dirname(storePath), { recursive: true });
  fs.writeFileSync(storePath, JSON.stringify(freshDatabase, null, 2), 'utf-8');

  console.log('✅ SARKAR HOTEL Database Reset Successfully:');
  console.log(`   • Tables: 30 (All AVAILABLE)`);
  console.log(`   • Menu: 24 authentic dishes (8 categories)`);
  console.log(`   • Orders: 0 (Fresh #ORD-0001 start)`);
  console.log(`   • Bills & Payments: 0 (Fresh SKR-YYYYMMDD-0001 start)`);
  console.log(`   • Official WhatsApp: +91 74996 01615`);
  console.log(`   • Ready for 24/7 Cloud Production Deployment!\n`);
}

resetToProductionFresh();
