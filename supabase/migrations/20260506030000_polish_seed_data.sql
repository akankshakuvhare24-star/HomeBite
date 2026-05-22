-- ============================================================================
-- POLISH: Expanded seed data, ingredient metadata, fixed images
-- Run this in Supabase SQL Editor AFTER the fix_everything migration
-- ============================================================================

-- ─────────────────────────────────────────────────────────────────────────────
-- 1. FIX BROKEN IMAGES on existing items
-- ─────────────────────────────────────────────────────────────────────────────
UPDATE public.menu_items SET qr_public_url = 'https://images.unsplash.com/photo-1630383249896-424e482df921?w=600&q=80' WHERE id = '00000000-0000-0000-0000-0000000000b4'; -- Masala Dosa

-- ─────────────────────────────────────────────────────────────────────────────
-- 2. ADD MORE MENU ITEMS (20 new dishes across all categories)
-- ─────────────────────────────────────────────────────────────────────────────

INSERT INTO public.menu_items (id, kitchen_id, name, description, price_inr, nutrition_fingerprint, qr_public_url, category, dietary_tags, availability_count, rating, review_count, prep_time_min) VALUES

-- BREAKFAST (4 new)
('00000000-0000-0000-0000-000000000c01', '00000000-0000-0000-0000-0000000000a1', 'Aloo Paratha & Curd', 'Crispy whole wheat paratha stuffed with spiced potatoes, served with fresh curd and pickle.', 130, '{"calories": 420, "proteinG": 12, "carbG": 58, "fatG": 16, "fiberG": 6, "sodiumMg": 490}', 'https://images.unsplash.com/photo-1589647363585-f4a7d3877b10?w=600&q=80', 'Breakfast', '["vegetarian"]', 15, 4.7, 34, 20),

('00000000-0000-0000-0000-000000000c02', '00000000-0000-0000-0000-0000000000a2', 'Upma & Coconut Chutney', 'Semolina tempered with mustard seeds, curry leaves, and fresh vegetables.', 90, '{"calories": 280, "proteinG": 7, "carbG": 42, "fatG": 8, "fiberG": 4, "sodiumMg": 380}', 'https://images.unsplash.com/photo-1630383249896-424e482df921?w=600&q=80', 'Breakfast', '["vegan"]', 20, 4.3, 18, 15),

('00000000-0000-0000-0000-000000000c03', '00000000-0000-0000-0000-0000000000a4', 'Overnight Oats Bowl', 'Rolled oats soaked in almond milk with chia seeds, berries, and honey.', 180, '{"calories": 340, "proteinG": 14, "carbG": 48, "fatG": 10, "fiberG": 8, "sodiumMg": 120}', 'https://images.unsplash.com/photo-1517673400267-0251440c45dc?w=600&q=80', 'Breakfast', '["vegetarian", "keto"]', 12, 4.8, 42, 5),

('00000000-0000-0000-0000-000000000c04', '00000000-0000-0000-0000-0000000000a3', 'Poha Jalebi', 'Flattened rice with turmeric and peanuts, served with crispy mini jalebis.', 110, '{"calories": 380, "proteinG": 8, "carbG": 62, "fatG": 12, "fiberG": 3, "sodiumMg": 420}', 'https://images.unsplash.com/photo-1645177628172-a94c1f96e6db?w=600&q=80', 'Breakfast', '["vegetarian"]', 18, 4.5, 27, 15),

-- LUNCH (3 new)
('00000000-0000-0000-0000-000000000c05', '00000000-0000-0000-0000-0000000000a1', 'Chole Bhature', 'Spicy chickpea curry with fluffy deep-fried bread. A Punjabi classic.', 170, '{"calories": 580, "proteinG": 16, "carbG": 72, "fatG": 24, "fiberG": 10, "sodiumMg": 680}', 'https://images.unsplash.com/photo-1626132647523-66c5b4599df7?w=600&q=80', 'Lunch', '["vegetarian"]', 10, 4.6, 56, 35),

('00000000-0000-0000-0000-000000000c06', '00000000-0000-0000-0000-0000000000a4', 'Quinoa Buddha Bowl', 'Organic quinoa, roasted sweet potato, avocado, chickpeas & tahini dressing.', 320, '{"calories": 480, "proteinG": 18, "carbG": 52, "fatG": 22, "fiberG": 14, "sodiumMg": 340}', 'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?w=600&q=80', 'Lunch', '["vegan", "paleo"]', 8, 4.9, 67, 25),

('00000000-0000-0000-0000-000000000c07', '00000000-0000-0000-0000-0000000000a2', 'Bisi Bele Bath', 'Karnataka-style spiced rice with lentils and seasonal vegetables.', 140, '{"calories": 440, "proteinG": 14, "carbG": 68, "fatG": 10, "fiberG": 8, "sodiumMg": 520}', 'https://images.unsplash.com/photo-1596797038530-2c107229654b?w=600&q=80', 'Lunch', '["vegetarian"]', 12, 4.4, 31, 30),

-- DINNER (3 new)
('00000000-0000-0000-0000-000000000c08', '00000000-0000-0000-0000-0000000000a1', 'Paneer Butter Masala & Naan', 'Rich, creamy tomato-cashew gravy with soft cottage cheese cubes.', 220, '{"calories": 560, "proteinG": 22, "carbG": 48, "fatG": 30, "fiberG": 4, "sodiumMg": 720}', 'https://images.unsplash.com/photo-1631452180519-c014fe946bc7?w=600&q=80', 'Dinner', '["vegetarian"]', 10, 4.8, 89, 35),

('00000000-0000-0000-0000-000000000c09', '00000000-0000-0000-0000-0000000000a3', 'Misal Pav', 'Fiery Maharashtrian sprouted moth bean curry topped with farsan and onions.', 130, '{"calories": 420, "proteinG": 18, "carbG": 54, "fatG": 14, "fiberG": 12, "sodiumMg": 580}', 'https://images.unsplash.com/photo-1606491956689-2ea866880049?w=600&q=80', 'Dinner', '["vegan"]', 14, 4.5, 38, 25),

('00000000-0000-0000-0000-000000000c10', '00000000-0000-0000-0000-0000000000a4', 'Grilled Fish with Herb Rice', 'Lemon-herb marinated grilled fish fillet on a bed of basmati rice.', 340, '{"calories": 490, "proteinG": 42, "carbG": 38, "fatG": 16, "fiberG": 3, "sodiumMg": 480}', 'https://images.unsplash.com/photo-1467003909585-2f8a72700288?w=600&q=80', 'Dinner', '["paleo"]', 6, 4.7, 52, 40),

-- SNACKS (3 new)
('00000000-0000-0000-0000-000000000c11', '00000000-0000-0000-0000-0000000000a1', 'Samosa Chaat', 'Crushed samosas topped with chickpeas, yogurt, chutneys and sev.', 100, '{"calories": 320, "proteinG": 8, "carbG": 44, "fatG": 14, "fiberG": 4, "sodiumMg": 520}', 'https://images.unsplash.com/photo-1601050690597-df0568f70950?w=600&q=80', 'Snacks', '["vegetarian"]', 25, 4.6, 73, 10),

('00000000-0000-0000-0000-000000000c12', '00000000-0000-0000-0000-0000000000a4', 'Protein Energy Balls', '6-pack: dates, almonds, whey, cocoa, and coconut. No added sugar.', 200, '{"calories": 240, "proteinG": 18, "carbG": 22, "fatG": 12, "fiberG": 6, "sodiumMg": 80}', 'https://images.unsplash.com/photo-1604329760661-e71dc83f8f26?w=600&q=80', 'Snacks', '["vegetarian", "keto"]', 20, 4.9, 44, 5),

('00000000-0000-0000-0000-000000000c13', '00000000-0000-0000-0000-0000000000a2', 'Medu Vada & Sambar', 'Crispy urad dal doughnuts with piping hot sambar.', 80, '{"calories": 290, "proteinG": 10, "carbG": 36, "fatG": 12, "fiberG": 5, "sodiumMg": 440}', 'https://images.unsplash.com/photo-1589301760014-d929f3979dbc?w=600&q=80', 'Snacks', '["vegan"]', 18, 4.4, 29, 15),

-- DESSERTS (3 new)
('00000000-0000-0000-0000-000000000c14', '00000000-0000-0000-0000-0000000000a1', 'Gulab Jamun (4 pcs)', 'Golden fried milk dumplings soaked in rose-cardamom sugar syrup.', 120, '{"calories": 360, "proteinG": 6, "carbG": 58, "fatG": 12, "fiberG": 1, "sodiumMg": 180}', 'https://images.unsplash.com/photo-1666190840046-2ac80f83ef66?w=600&q=80', 'Desserts', '["vegetarian"]', 20, 4.8, 91, 10),

('00000000-0000-0000-0000-000000000c15', '00000000-0000-0000-0000-0000000000a3', 'Shrikhand', 'Hung curd sweetened with saffron, cardamom and pistachio.', 100, '{"calories": 220, "proteinG": 8, "carbG": 32, "fatG": 8, "fiberG": 0, "sodiumMg": 120}', 'https://images.unsplash.com/photo-1571115177098-24ec42ed204d?w=600&q=80', 'Desserts', '["vegetarian"]', 15, 4.6, 36, 5),

('00000000-0000-0000-0000-000000000c16', '00000000-0000-0000-0000-0000000000a4', 'Sugar-Free Ragi Brownie', 'Guilt-free finger millet brownie sweetened with stevia and dates.', 160, '{"calories": 180, "proteinG": 6, "carbG": 24, "fatG": 8, "fiberG": 4, "sodiumMg": 90}', 'https://images.unsplash.com/photo-1606313564200-e75d5e30476c?w=600&q=80', 'Desserts', '["vegan", "keto"]', 10, 4.7, 28, 10),

-- BEVERAGES (4 new — this category was completely empty)
('00000000-0000-0000-0000-000000000c17', '00000000-0000-0000-0000-0000000000a2', 'Fresh Filter Coffee', 'Traditional South Indian decoction coffee with frothy milk.', 60, '{"calories": 80, "proteinG": 3, "carbG": 8, "fatG": 4, "fiberG": 0, "sodiumMg": 40}', 'https://images.unsplash.com/photo-1610889556528-9a770e32642f?w=600&q=80', 'Beverages', '["vegetarian"]', 30, 4.9, 112, 5),

('00000000-0000-0000-0000-000000000c18', '00000000-0000-0000-0000-0000000000a4', 'Green Detox Smoothie', 'Spinach, banana, ginger, lemon and chia seeds blended fresh.', 180, '{"calories": 160, "proteinG": 6, "carbG": 28, "fatG": 4, "fiberG": 6, "sodiumMg": 60}', 'https://images.unsplash.com/photo-1638176066666-ffb2f013c7dd?w=600&q=80', 'Beverages', '["vegan"]', 15, 4.8, 58, 5),

('00000000-0000-0000-0000-000000000c19', '00000000-0000-0000-0000-0000000000a1', 'Masala Chai', 'Hand-brewed tea with ginger, cardamom, cloves and fresh milk.', 40, '{"calories": 90, "proteinG": 3, "carbG": 12, "fatG": 3, "fiberG": 0, "sodiumMg": 30}', 'https://images.unsplash.com/photo-1564890369478-c89ca6d9cde9?w=600&q=80', 'Beverages', '["vegetarian"]', 40, 4.7, 87, 5),

('00000000-0000-0000-0000-000000000c20', '00000000-0000-0000-0000-0000000000a3', 'Mango Lassi', 'Thick yogurt smoothie blended with Alphonso mango pulp.', 90, '{"calories": 200, "proteinG": 6, "carbG": 34, "fatG": 5, "fiberG": 1, "sodiumMg": 80}', 'https://images.unsplash.com/photo-1527661591475-527312dd65f5?w=600&q=80', 'Beverages', '["vegetarian"]', 20, 4.6, 65, 5)

ON CONFLICT (id) DO NOTHING;

-- ─────────────────────────────────────────────────────────────────────────────
-- 3. ADD INGREDIENT METADATA for key items (traceability feature)
-- ─────────────────────────────────────────────────────────────────────────────

INSERT INTO public.ingredient_metadata (menu_item_id, ingredient_name, sourcing_region, supplier_name, allergen_flags, preparation_method, nutritional_values) VALUES

-- Dal Makhani
('00000000-0000-0000-0000-0000000000b1', 'Black Urad Dal', 'Punjab, India', 'Amritsar Organic Farms', '{}', 'Soaked overnight, slow-cooked 8 hours', '{"proteinG": 12, "fiberG": 6}'),
('00000000-0000-0000-0000-0000000000b1', 'Desi Ghee', 'Rajasthan, India', 'Gir Cow Dairy Co-op', '{dairy}', 'Clarified from A2 cow milk', '{"fatG": 14, "vitaminA_IU": 500}'),
('00000000-0000-0000-0000-0000000000b1', 'Basmati Rice', 'Dehradun, India', 'Himalayan Grain Collective', '{}', 'Aged 18 months, steam cooked', '{"carbG": 45, "fiberG": 1}'),

-- Filter Coffee & Idli
('00000000-0000-0000-0000-0000000000b3', 'Idli Rice Batter', 'Tamil Nadu, India', 'Chettinad Mill', '{}', 'Fermented 12 hours, stone-ground', '{"carbG": 38, "proteinG": 6}'),
('00000000-0000-0000-0000-0000000000b3', 'Filter Coffee Powder', 'Coorg, Karnataka', 'Tata Coffee Estates', '{}', 'Medium roast, chicory blended', '{"caffeineMg": 80}'),
('00000000-0000-0000-0000-0000000000b3', 'Sambar Powder', 'Kerala, India', 'Spice Garden Munnar', '{}', 'Sun-dried, hand-ground', '{"ironMg": 4}'),

-- Masala Dosa
('00000000-0000-0000-0000-0000000000b4', 'Dosa Batter', 'Tamil Nadu, India', 'Chettinad Mill', '{}', 'Fermented rice-lentil batter, stone-ground', '{"carbG": 42, "proteinG": 5}'),
('00000000-0000-0000-0000-0000000000b4', 'Potato Filling', 'Karnataka, India', 'Local Organic Market', '{}', 'Boiled, tempered with mustard seeds', '{"carbG": 16, "fiberG": 2}'),

-- High-Protein Grilled Chicken Bowl
('00000000-0000-0000-0000-0000000000b5', 'Chicken Breast', 'Andhra Pradesh, India', 'Suguna Free Range', '{}', 'Herb-marinated, charcoal grilled', '{"proteinG": 42, "fatG": 8}'),
('00000000-0000-0000-0000-0000000000b5', 'Brown Rice', 'Telangana, India', 'Deccan Organic Co-op', '{}', 'Pressure-cooked with turmeric', '{"carbG": 24, "fiberG": 3}'),
('00000000-0000-0000-0000-0000000000b5', 'Seasonal Vegetables', 'Hyderabad, India', 'Farm Fresh Direct', '{}', 'Lightly sautéed in olive oil', '{"fiberG": 4, "vitaminC_mg": 30}'),

-- Maharashtrian Thali
('00000000-0000-0000-0000-0000000000b7', 'Toor Dal', 'Maharashtra, India', 'Vidarbha Farmer Union', '{}', 'Pressure-cooked with kokum', '{"proteinG": 10, "fiberG": 5}'),
('00000000-0000-0000-0000-0000000000b7', 'Jowar Bhakri', 'Marathwada, India', 'Millet Mission Co-op', '{}', 'Stone-ground, hand-pressed, tawa-roasted', '{"carbG": 32, "fiberG": 4}'),
('00000000-0000-0000-0000-0000000000b7', 'Peanut Chutney', 'Kolhapur, India', 'Shahu Mills', '{nuts}', 'Roasted peanuts, dry red chili, garlic', '{"proteinG": 4, "fatG": 8}'),

-- Paneer Butter Masala
('00000000-0000-0000-0000-000000000c08', 'Fresh Paneer', 'Uttar Pradesh, India', 'Mother Dairy', '{dairy}', 'Made from full-cream buffalo milk', '{"proteinG": 18, "fatG": 20}'),
('00000000-0000-0000-0000-000000000c08', 'Cashew Paste', 'Goa, India', 'Goan Cashew Traders', '{nuts}', 'Soaked and blended into gravy', '{"fatG": 10, "proteinG": 3}'),
('00000000-0000-0000-0000-000000000c08', 'Tandoori Naan', 'Delhi, India', 'In-house Tandoor', '{gluten}', 'Maida dough, baked in clay oven', '{"carbG": 28, "proteinG": 4}'),

-- Quinoa Buddha Bowl
('00000000-0000-0000-0000-000000000c06', 'Organic Quinoa', 'Uttarakhand, India', 'Himalayan Superfood Co.', '{}', 'Triple-washed, fluffy steamed', '{"proteinG": 8, "fiberG": 5}'),
('00000000-0000-0000-0000-000000000c06', 'Avocado', 'Karnataka, India', 'Coorg Tropical Farms', '{}', 'Ripe Hass variety, sliced fresh', '{"fatG": 15, "fiberG": 7}'),
('00000000-0000-0000-0000-000000000c06', 'Tahini Dressing', 'Rajasthan, India', 'Jaipur Sesame Mills', '{sesame}', 'Cold-pressed sesame, lemon, garlic', '{"fatG": 8, "proteinG": 3}')

ON CONFLICT DO NOTHING;

-- ─────────────────────────────────────────────────────────────────────────────
-- 4. UPDATE review_count and rating for existing items to feel more real
-- ─────────────────────────────────────────────────────────────────────────────
UPDATE public.menu_items SET rating = 4.7, review_count = 62 WHERE id = '00000000-0000-0000-0000-0000000000b1';
UPDATE public.menu_items SET rating = 4.4, review_count = 28 WHERE id = '00000000-0000-0000-0000-0000000000b2';
UPDATE public.menu_items SET rating = 4.8, review_count = 95 WHERE id = '00000000-0000-0000-0000-0000000000b3';
UPDATE public.menu_items SET rating = 4.6, review_count = 41 WHERE id = '00000000-0000-0000-0000-0000000000b4';
UPDATE public.menu_items SET rating = 4.5, review_count = 33 WHERE id = '00000000-0000-0000-0000-0000000000b5';
UPDATE public.menu_items SET rating = 4.3, review_count = 19 WHERE id = '00000000-0000-0000-0000-0000000000b6';
UPDATE public.menu_items SET rating = 4.7, review_count = 54 WHERE id = '00000000-0000-0000-0000-0000000000b7';
UPDATE public.menu_items SET rating = 4.6, review_count = 47 WHERE id = '00000000-0000-0000-0000-0000000000b8';
UPDATE public.menu_items SET rating = 4.4, review_count = 22 WHERE id = '00000000-0000-0000-0000-0000000000b9';
UPDATE public.menu_items SET rating = 4.8, review_count = 38 WHERE id = '00000000-0000-0000-0000-0000000000ba';
