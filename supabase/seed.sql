-- public.users
INSERT INTO public.users (id, auth_user_id, full_name, role)
VALUES
  ('00000000-0000-0000-0000-0000000000c1', '00000000-0000-0000-0000-0000000000c1', 'Demo Customer', 'customer'),
  ('00000000-0000-0000-0000-0000000000c2', '00000000-0000-0000-0000-0000000000c2', 'Ananya Sharma', 'provider'),
  ('00000000-0000-0000-0000-0000000000c3', '00000000-0000-0000-0000-0000000000c3', 'R. Krishnamurthy', 'provider'),
  ('00000000-0000-0000-0000-0000000000c4', '00000000-0000-0000-0000-0000000000c4', 'Meena Patil', 'provider'),
  ('00000000-0000-0000-0000-0000000000c5', '00000000-0000-0000-0000-0000000000c5', 'Priya Reddy', 'provider');

-- public.home_kitchens
INSERT INTO public.home_kitchens (id, owner_user_id, kitchen_name, city, approval_status, description, address, image_url)
VALUES
  ('00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-0000000000c2', 'Ananya''s Home Kitchen', 'New Delhi', 'approved', 'Authentic North Indian home cooking with organic produce.', '42, Green Park Extension, Delhi', 'https://images.unsplash.com/photo-1565557623262-b51c2513a641?w=600&q=80'),
  ('00000000-0000-0000-0000-0000000000a2', '00000000-0000-0000-0000-0000000000c3', 'Krishnamurthy Tiffin Service', 'Bengaluru', 'approved', 'Traditional South Indian breakfast and lunch boxes.', '15, Basavanagudi, Bengaluru', 'https://images.unsplash.com/photo-1601050690597-df0568f70950?w=600&q=80'),
  ('00000000-0000-0000-0000-0000000000a3', '00000000-0000-0000-0000-0000000000c4', 'Meena''s Maharashtrian Thali', 'Mumbai', 'approved', 'Pure vegetarian Maharashtrian meals with seasonal specialties.', '8, Prabhadevi, Mumbai', 'https://images.unsplash.com/photo-1567337710282-00832b415979?w=600&q=80'),
  ('00000000-0000-0000-0000-0000000000a4', '00000000-0000-0000-0000-0000000000c5', 'Priya''s Healthy Bites', 'Hyderabad', 'approved', 'Nutritionally balanced meals for health-conscious individuals.', '22, Jubilee Hills, Hyderabad', 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=600&q=80');

-- public.kitchen_trust_scores
INSERT INTO public.kitchen_trust_scores (kitchen_id, score, delivery_accuracy, hygiene_compliance, order_consistency, sentiment_score, response_time_score)
VALUES
  ('00000000-0000-0000-0000-0000000000a1', 96, 98, 95, 97, 94, 96),
  ('00000000-0000-0000-0000-0000000000a2', 89, 91, 88, 86, 89, 90),
  ('00000000-0000-0000-0000-0000000000a3', 78, 80, 75, 78, 76, 82),
  ('00000000-0000-0000-0000-0000000000a4', 92, 95, 92, 90, 91, 93);

-- public.menu_items
INSERT INTO public.menu_items (id, kitchen_id, name, description, price_inr, nutrition_fingerprint, qr_public_url, category, dietary_tags, availability_count)
VALUES
  ('00000000-0000-0000-0000-0000000000b1', '00000000-0000-0000-0000-0000000000a1', 'Dal Makhani & Jeera Rice', 'Slow-cooked black lentils simmered overnight in tomato-cream gravy.', 180, '{"calories": 480, "proteinG": 18, "carbG": 62, "fatG": 12, "fiberG": 9, "sodiumMg": 640}', 'https://images.unsplash.com/photo-1585937421612-70a008356fbe?w=600&q=80', 'Dinner', '["vegetarian"]', 10),
  ('00000000-0000-0000-0000-0000000000b2', '00000000-0000-0000-0000-0000000000a1', 'Sarson Ka Saag & Makki Roti', 'Winter mustard greens cooked Punjabi style with desi ghee.', 200, '{"calories": 390, "proteinG": 11, "carbG": 44, "fatG": 18, "fiberG": 8, "sodiumMg": 520}', 'https://images.unsplash.com/photo-1567337710282-00832b415979?w=600&q=80', 'Lunch', '["vegetarian"]', 5),
  ('00000000-0000-0000-0000-0000000000b3', '00000000-0000-0000-0000-0000000000a2', 'Filter Coffee & Idli Sambar Set', '3 soft idlis with sambar and 2 chutneys.', 120, '{"calories": 320, "proteinG": 10, "carbG": 54, "fatG": 6, "fiberG": 4, "sodiumMg": 420}', 'https://images.unsplash.com/photo-1589301760014-d929f3979dbc?w=600&q=80', 'Breakfast', '["vegetarian"]', 20),
  ('00000000-0000-0000-0000-0000000000b4', '00000000-0000-0000-0000-0000000000a2', 'Masala Dosa', 'Crispy rice-lentil crepe with spiced potato filling.', 100, '{"calories": 350, "proteinG": 9, "carbG": 58, "fatG": 8, "fiberG": 5, "sodiumMg": 480}', 'https://images.unsplash.com/photo-1697037539596-bf5f7de7d4ca?w=600&q=80', 'Breakfast', '["vegan"]', 15),
  ('00000000-0000-0000-0000-0000000000b5', '00000000-0000-0000-0000-0000000000a4', 'High-Protein Grilled Chicken Bowl', '48g protein per serving. Herb-marinated chicken breast.', 280, '{"calories": 520, "proteinG": 48, "carbG": 28, "fatG": 22, "fiberG": 7, "sodiumMg": 580}', 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=600&q=80', 'Lunch', '["paleo"]', 8),
  ('00000000-0000-0000-0000-0000000000b6', '00000000-0000-0000-0000-0000000000a4', 'Diabetic-Friendly Veggie Wrap', 'Low-GI whole grain wrap with tofu scramble.', 220, '{"calories": 380, "proteinG": 22, "carbG": 35, "fatG": 16, "fiberG": 10, "sodiumMg": 310}', 'https://images.unsplash.com/photo-1495214783159-3503fd1b572d?w=600&q=80', 'Snacks', '["vegan", "keto"]', 12),
  ('00000000-0000-0000-0000-0000000000b7', '00000000-0000-0000-0000-0000000000a3', 'Maharashtrian Full Thali', '8-item complete meal: dal, sabzi, rice, roti, etc.', 160, '{"calories": 680, "proteinG": 22, "carbG": 90, "fatG": 24, "fiberG": 12, "sodiumMg": 820}', 'https://images.unsplash.com/photo-1567337710282-00832b415979?w=600&q=80', 'Lunch', '["vegetarian"]', 10),
  ('00000000-0000-0000-0000-0000000000b8', '00000000-0000-0000-0000-0000000000a1', 'Rajma Chawal', 'Red kidney beans slow-cooked in onion-tomato masala.', 150, '{"calories": 460, "proteinG": 16, "carbG": 72, "fatG": 8, "fiberG": 14, "sodiumMg": 550}', 'https://images.unsplash.com/photo-1631452180519-c014fe946bc7?w=600&q=80', 'Lunch', '["vegetarian"]', 10),
  ('00000000-0000-0000-0000-0000000000b9', '00000000-0000-0000-0000-0000000000a3', 'Puran Poli', 'Traditional sweet flatbread stuffed with lentil-jaggery paste.', 140, '{"calories": 420, "proteinG": 8, "carbG": 78, "fatG": 10, "fiberG": 6, "sodiumMg": 380}', 'https://images.unsplash.com/photo-1626132646529-5aa2d280e66a?w=600&q=80', 'Desserts', '["vegetarian"]', 15),
  ('00000000-0000-0000-0000-0000000000ba', '00000000-0000-0000-0000-0000000000a4', 'Zucchini & Chickpea Salad', 'Refreshing Mediterranean-style salad.', 240, '{"calories": 310, "proteinG": 14, "carbG": 38, "fatG": 12, "fiberG": 11, "sodiumMg": 280}', 'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?w=600&q=80', 'Lunch', '["vegan", "paleo"]', 10);
