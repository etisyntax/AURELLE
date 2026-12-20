-- AURÉLLE / AUR-WEB-001
-- 07. Seed data
-- Fictional working data from the client brief. Prices, hours and contact details
-- are illustrative and must be confirmed by the client before launch.

-- Settings
insert into public.restaurant_settings (
  id, tagline, address_line, phone, email, whatsapp, map_embed_url, socials,
  announcement_text, announcement_active
) values (
  1,
  'An Artful Expression of Dining.',
  'Adetokunbo Ademola Street (working address, to be confirmed)',
  '+234 800 000 0000',
  'reservations@aurelle.example',
  '+2348000000000',
  'https://www.google.com/maps?q=Victoria+Island,+Lagos&output=embed',
  '{"instagram": "https://instagram.com/", "facebook": "https://facebook.com/", "x": "https://x.com/"}'::jsonb,
  'Private dining for up to 14 guests is now open for December bookings.',
  true
);

insert into public.restaurant_settings_private (id, covers_per_slot, staff_notify_email)
values (1, 40, 'okongoodwill13@gmail.com');

-- Hours (0 = Sunday). Displayed in WAT.
insert into public.opening_hours (weekday, opens_at, closes_at, is_closed) values
  (0, '13:00', '21:00', false),
  (1, '12:00', '22:00', false),
  (2, '12:00', '22:00', false),
  (3, '12:00', '22:00', false),
  (4, '12:00', '22:00', false),
  (5, '12:00', '23:00', false),
  (6, '12:00', '23:00', false);

-- Delivery zones (fees in kobo: ₦2,500 = 250000)
insert into public.delivery_zones (name, fee_kobo, eta_minutes, sort_order) values
  ('Victoria Island',  250000, 35, 1),
  ('Ikoyi',            300000, 40, 2),
  ('Lekki Phase 1',    400000, 50, 3),
  ('Lekki to Ajah',    600000, 70, 4);

-- Menu categories
insert into public.menu_categories (name, slug, sort_order, description) values
  ('Starters',           'starters',           1, 'Small plates to open the evening.'),
  ('Main Courses',       'main-courses',       2, 'Contemporary plates built around the finest cuts and produce.'),
  ('Nigerian Signature', 'nigerian-signature', 3, 'Familiar flavours, reconsidered with care.'),
  ('Seafood',            'seafood',            4, 'From the Atlantic, handled simply.'),
  ('Desserts',           'desserts',           5, 'A slow, sweet close.'),
  ('Drinks',             'drinks',             6, 'Signature serves, wines by the glass and alcohol-free pairings.');

-- Menu items (the eight from the brief, plus enough to give every category a real page)
insert into public.menu_items (category_id, name, slug, description, price_kobo, is_signature, sort_order, dietary)
select c.id, v.name, v.slug, v.description, v.price_kobo, v.is_signature, v.sort_order, v.dietary
from (values
  ('starters', 'Truffle Cream Soup', 'truffle-cream-soup',
   'Velvet wild mushroom soup finished with black truffle oil and a thin parmesan crisp.',
   850000, true, 1, array['vegetarian']),
  ('starters', 'Suya Beef Carpaccio', 'suya-beef-carpaccio',
   'Seared beef fillet sliced paper thin, yaji spice, pickled shallot and rocket.',
   1250000, false, 2, array[]::text[]),
  ('starters', 'Burrata and Roasted Tomato', 'burrata-roasted-tomato',
   'Creamy burrata, slow roasted vine tomatoes, basil oil and toasted sourdough.',
   1100000, false, 3, array['vegetarian']),

  ('main-courses', 'Grilled Ribeye Steak', 'grilled-ribeye-steak',
   'Thirty day aged ribeye over open flame, bone marrow butter, hand cut fries and peppercorn jus.',
   3200000, true, 1, array['gluten-free']),
  ('main-courses', 'Lamb Rack, Uda Glaze', 'lamb-rack-uda-glaze',
   'Herb crusted lamb rack glazed with grains of selim, minted pea purée and charred leeks.',
   3000000, false, 2, array[]::text[]),
  ('main-courses', 'Wild Mushroom Risotto', 'wild-mushroom-risotto',
   'Carnaroli rice, porcini, aged parmesan and a little brown butter.',
   1800000, false, 3, array['vegetarian']),

  ('nigerian-signature', 'AURÉLLE Signature Jollof', 'aurelle-signature-jollof',
   'Smoky party style jollof, slow cooked on wood, with grilled chicken thigh and sweet plantain.',
   1500000, true, 1, array['gluten-free']),
  ('nigerian-signature', 'Ofada Rice, Ayamase', 'ofada-rice-ayamase',
   'Native ofada rice with green pepper ayamase stew, assorted meats and soft boiled egg.',
   1600000, false, 2, array[]::text[]),
  ('nigerian-signature', 'Catfish Pepper Soup', 'catfish-pepper-soup',
   'Fresh catfish in a fragrant broth of uziza, scent leaf and calabash nutmeg.',
   1400000, false, 3, array['gluten-free']),

  ('seafood', 'Grilled Tiger Prawns', 'grilled-tiger-prawns',
   'Jumbo tiger prawns, garlic and lemon butter, charred lime and herb salad.',
   1800000, true, 1, array['gluten-free']),
  ('seafood', 'Pan-Seared Salmon', 'pan-seared-salmon',
   'Crisp skinned salmon, crushed new potatoes, samphire and a light beurre blanc.',
   2700000, true, 2, array['gluten-free']),
  ('seafood', 'Creamy Seafood Pasta', 'creamy-seafood-pasta',
   'Fresh linguine with prawns, calamari and mussels in a white wine cream sauce.',
   2200000, false, 3, array[]::text[]),

  ('desserts', 'Chocolate Fondant', 'chocolate-fondant',
   'Warm dark chocolate fondant with a molten centre and vanilla bean ice cream.',
   900000, true, 1, array['vegetarian']),
  ('desserts', 'Classic Cheesecake', 'classic-cheesecake',
   'Baked vanilla cheesecake, buttery biscuit base and seasonal berry compote.',
   800000, false, 2, array['vegetarian']),
  ('desserts', 'Coconut and Lime Panna Cotta', 'coconut-lime-panna-cotta',
   'Silky coconut panna cotta, lime syrup and toasted coconut.',
   750000, false, 3, array['vegetarian', 'gluten-free']),

  ('drinks', 'Zobo Spritz', 'zobo-spritz',
   'Hibiscus, ginger, orange peel and sparkling water. Alcohol free.',
   450000, false, 1, array['alcohol-free']),
  ('drinks', 'Chapman Royale', 'chapman-royale',
   'The Lagos classic, rebuilt with bitters, citrus and a sparkling top.',
   550000, false, 2, array[]::text[]),
  ('drinks', 'House Red, by the Glass', 'house-red-glass',
   'A rotating red selected by our sommelier to suit the season.',
   700000, false, 3, array[]::text[])
) as v(cat, name, slug, description, price_kobo, is_signature, sort_order, dietary)
join public.menu_categories c on c.slug = v.cat;

-- Dining experiences
insert into public.experiences (title, slug, kicker, summary, cta, requires_deposit, sort_order) values
  ('Everyday Fine Dining', 'everyday-fine-dining', 'Lunch and dinner',
   'An unhurried table, a considered menu and service that reads the room.', 'reserve', false, 1),
  ('Romantic Dining', 'romantic-dining', 'For two',
   'Softer light, a quieter corner and a menu paced around conversation.', 'reserve', false, 2),
  ('Private Dining', 'private-dining', 'Up to 14 guests',
   'A private room with its own service team for the evenings that need a door that closes.', 'reserve', true, 3),
  ('Corporate Dining', 'corporate-dining', 'Meetings and hosting',
   'Business lunches and client dinners handled with discretion and timing.', 'enquire', false, 4),
  ('Birthdays and Anniversaries', 'celebrations', 'Celebrations',
   'A personal touch on the table and a dessert moment that does not feel staged.', 'reserve', false, 5);

-- Demonstration testimonials: clearly flagged as fictional until genuine reviews exist.
insert into public.reviews (author_name, body, rating, is_demo, is_approved, sort_order) values
  ('Demo guest, Ikoyi', 'The jollof alone is worth the visit, but it was the service that made the evening.', 5, true, true, 1),
  ('Demo guest, Lekki', 'We hosted a client dinner in the private room. Calm, precise and genuinely warm.', 5, true, true, 2),
  ('Demo guest, Victoria Island', 'Our anniversary felt personal without anyone making a fuss. We will be back.', 5, true, true, 3);

-- Initial administrator. The role is granted only after this email address is
-- CONFIRMED through Supabase Auth, so registering with it without owning the inbox gives nothing.
insert into public.staff_invites (email, role, expires_at)
values ('okongoodwill13@gmail.com', 'admin', now() + interval '30 days');
