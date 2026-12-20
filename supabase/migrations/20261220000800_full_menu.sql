-- AURÉLLE / AUR-WEB-001
-- 08. Full menu
-- Expands the seed menu to 100 items: 58 dishes and 42 drinks.
-- Prices are illustrative (stored in kobo) and must be approved by the client before launch.
-- Safe to run more than once: existing slugs are skipped.

insert into public.menu_items (category_id, name, slug, description, price_kobo, is_signature, sort_order, dietary)
select c.id, v.name, v.slug, v.description, v.price_kobo, v.is_signature, v.sort_order, v.dietary
from (values
  ('starters', 'Peppered Snail Skewers', 'peppered-snail-skewers',
   'Giant African snails grilled over charcoal and glazed in scotch bonnet garlic butter.',
   1350000, false, 4, array[]::text[]),

  ('starters', 'Plantain and Goat Cheese Tartlet', 'plantain-and-goat-cheese-tartlet',
   'Caramelised ripe plantain on crisp pastry with whipped goat cheese and wild honey.',
   950000, false, 5, array['vegetarian']),

  ('starters', 'Asun Lettuce Cups', 'asun-lettuce-cups',
   'Smoked goat chopped fine and tossed in pepper sauce, served in chilled butter lettuce.',
   1200000, false, 6, array['gluten-free']),

  ('starters', 'Yellowfin Tuna Tartare', 'yellowfin-tuna-tartare',
   'Hand cut tuna, avocado and citrus with a little ata dodo oil and rice crackers.',
   1450000, false, 7, array[]::text[]),

  ('starters', 'Moi Moi Terrine', 'moi-moi-terrine',
   'Steamed bean terrine layered with egg and smoked fish, with a bright pepper relish.',
   900000, false, 8, array['gluten-free']),

  ('starters', 'Burnt Aubergine and Labneh', 'burnt-aubergine-and-labneh',
   'Fire charred aubergine over thick labneh with pomegranate and warm flatbread.',
   850000, false, 9, array['vegetarian']),

  ('starters', 'Chicken Suya Croquettes', 'chicken-suya-croquettes',
   'Golden croquettes of suya spiced chicken with a cooling yoghurt dip.',
   1000000, false, 10, array[]::text[]),

  ('starters', 'Beef Tartare, Uziza Mayo', 'beef-tartare-uziza-mayo',
   'Hand chopped beef fillet, capers and cured yolk with peppery uziza mayonnaise.',
   1550000, false, 11, array[]::text[]),

  ('starters', 'Garden Leaves and Citrus', 'garden-leaves-and-citrus',
   'Young leaves, orange segments and toasted seeds in a light honey vinaigrette.',
   750000, false, 12, array['vegetarian', 'gluten-free']),

  ('main-courses', 'Beef Wellington for One', 'beef-wellington-for-one',
   'Beef fillet wrapped in mushroom duxelles and golden puff pastry, with red wine jus.',
   3800000, false, 4, array[]::text[]),

  ('main-courses', 'Roast Half Chicken, Lemon and Thyme', 'roast-half-chicken-lemon-and-thyme',
   'Free range chicken roasted on the bone with crisp potatoes and its own pan juices.',
   2000000, false, 5, array['gluten-free']),

  ('main-courses', 'Braised Short Rib, Yam Purée', 'braised-short-rib-yam-puree',
   'Beef short rib braised for eight hours, set on silky yam purée with glazed carrots.',
   2900000, false, 6, array['gluten-free']),

  ('main-courses', 'Truffle Tagliatelle', 'truffle-tagliatelle',
   'Fresh egg pasta in parmesan cream, finished with shaved black truffle.',
   2300000, false, 7, array['vegetarian']),

  ('main-courses', 'Duck Breast, Hibiscus Glaze', 'duck-breast-hibiscus-glaze',
   'Pink roasted duck breast with a zobo reduction, sweet potato and wilted greens.',
   3100000, false, 8, array['gluten-free']),

  ('main-courses', 'Slow Roasted Lamb Shoulder', 'slow-roasted-lamb-shoulder',
   'Pulled lamb shoulder with spiced chickpeas, herb yoghurt and flatbread.',
   3400000, false, 9, array[]::text[]),

  ('main-courses', 'Tomahawk Steak to Share', 'tomahawk-steak-to-share',
   'A 1.1kg tomahawk for two, carved at the table with three sauces and two sides.',
   7500000, false, 10, array['gluten-free']),

  ('main-courses', 'Grilled Veal Chop', 'grilled-veal-chop',
   'Bone in veal chop with sage butter, creamed spinach and roasted shallots.',
   3600000, false, 11, array['gluten-free']),

  ('main-courses', 'Roasted Cauliflower Steak', 'roasted-cauliflower-steak',
   'Spice roasted cauliflower with tahini, toasted almonds and green herb salsa.',
   1700000, false, 12, array['vegan', 'gluten-free']),

  ('nigerian-signature', 'Seafood Okra', 'seafood-okra',
   'Fresh okra with prawns, crab and periwinkle, served with your choice of swallow.',
   2400000, false, 4, array[]::text[]),

  ('nigerian-signature', 'Egusi, Pounded Yam and Goat', 'egusi-pounded-yam-and-goat',
   'Melon seed soup slow cooked with bitter leaf and tender goat, with smooth pounded yam.',
   1900000, false, 5, array['gluten-free']),

  ('nigerian-signature', 'Gizdodo Royale', 'gizdodo-royale',
   'Peppered gizzard and plantain tossed in a rich tomato and bell pepper sauce.',
   1300000, false, 6, array['gluten-free']),

  ('nigerian-signature', 'Nkwobi, Reimagined', 'nkwobi-reimagined',
   'Cow foot in a spiced palm oil emulsion with utazi, served the traditional way.',
   1600000, false, 7, array['gluten-free']),

  ('nigerian-signature', 'Banga Soup with Starch', 'banga-soup-with-starch',
   'Palm fruit soup fragrant with beletete leaves and fresh fish, with smooth starch.',
   2100000, false, 8, array['gluten-free']),

  ('nigerian-signature', 'Asun Fried Rice', 'asun-fried-rice',
   'Wok fried rice with smoked goat, mixed peppers and spring onion.',
   1700000, false, 9, array[]::text[]),

  ('nigerian-signature', 'Ofe Nsala with Catfish', 'ofe-nsala-with-catfish',
   'White soup thickened with yam, with fresh catfish and utazi and pounded yam on the side.',
   2200000, false, 10, array['gluten-free']),

  ('nigerian-signature', 'Peppered Turkey Wings', 'peppered-turkey-wings',
   'Slow braised turkey wings finished on the grill in a sticky pepper glaze.',
   1500000, false, 11, array['gluten-free']),

  ('nigerian-signature', 'Abacha Salad', 'abacha-salad',
   'Shredded cassava with ugba, garden egg and crayfish in a palm oil dressing.',
   1100000, false, 12, array['gluten-free']),

  ('seafood', 'Whole Grilled Croaker, Pepper Sauce', 'whole-grilled-croaker-pepper-sauce',
   'Whole croaker grilled over charcoal, with fried yam and our house pepper sauce.',
   2600000, false, 4, array['gluten-free']),

  ('seafood', 'Lobster Thermidor', 'lobster-thermidor',
   'Half lobster baked in brandy cream and gruyère, with buttered greens.',
   5500000, false, 5, array['gluten-free']),

  ('seafood', 'Seared Scallops, Plantain Purée', 'seared-scallops-plantain-puree',
   'King scallops on ripe plantain purée with brown butter and crisp pancetta.',
   2800000, false, 6, array['gluten-free']),

  ('seafood', 'Calamari Fritti', 'calamari-fritti',
   'Lightly floured squid with lemon and a smoked pepper aioli.',
   1300000, false, 7, array[]::text[]),

  ('seafood', 'Seafood Platter for Two', 'seafood-platter-for-two',
   'Lobster, prawns, crab claws, calamari and mussels with three dipping sauces.',
   8500000, false, 8, array[]::text[]),

  ('seafood', 'Garlic Butter Crab Claws', 'garlic-butter-crab-claws',
   'Sweet crab claws roasted in garlic butter and herbs, with toasted bread.',
   3200000, false, 9, array[]::text[]),

  ('seafood', 'Grilled Sea Bass, Salsa Verde', 'grilled-sea-bass-salsa-verde',
   'Butterflied sea bass with herb salsa verde and charred lemon.',
   2900000, false, 10, array['gluten-free']),

  ('seafood', 'Mussels in White Wine', 'mussels-in-white-wine',
   'Steamed mussels with shallot, garlic, cream and parsley, served with fries.',
   2100000, false, 11, array[]::text[]),

  ('seafood', 'Prawn and Coconut Curry', 'prawn-and-coconut-curry',
   'Tiger prawns in a mild coconut and lemongrass curry with jasmine rice.',
   2500000, false, 12, array['gluten-free']),

  ('desserts', 'Puff Puff, Salted Caramel', 'puff-puff-salted-caramel',
   'Warm puff puff rolled in cinnamon sugar, with salted caramel for dipping.',
   650000, false, 4, array['vegetarian']),

  ('desserts', 'Crème Brûlée', 'creme-brulee',
   'Vanilla custard under a crackling burnt sugar top.',
   850000, false, 5, array['vegetarian', 'gluten-free']),

  ('desserts', 'Tiramisu', 'tiramisu',
   'Espresso soaked sponge layered with mascarpone cream and cocoa.',
   900000, false, 6, array['vegetarian']),

  ('desserts', 'Seasonal Fruit and Sorbet', 'seasonal-fruit-and-sorbet',
   'Cut tropical fruit with a scoop of house made sorbet.',
   700000, false, 7, array['vegan', 'gluten-free']),

  ('desserts', 'Chin Chin Ice Cream Sandwich', 'chin-chin-ice-cream-sandwich',
   'Vanilla ice cream pressed between crisp chin chin wafers.',
   800000, false, 8, array['vegetarian']),

  ('desserts', 'Sticky Date Pudding', 'sticky-date-pudding',
   'Warm date sponge with toffee sauce and clotted cream.',
   850000, false, 9, array['vegetarian']),

  ('desserts', 'Dark Chocolate and Zobo Tart', 'dark-chocolate-and-zobo-tart',
   'Bitter chocolate ganache on a hibiscus scented base with crème fraîche.',
   950000, false, 10, array['vegetarian']),

  ('drinks', 'Palm Wine Sour', 'palm-wine-sour',
   'Fresh palm wine shaken with citrus and a touch of honey.',
   600000, false, 4, array[]::text[]),

  ('drinks', 'Hibiscus Negroni', 'hibiscus-negroni',
   'Gin, bitter aperitivo and vermouth infused with dried hibiscus.',
   650000, false, 5, array[]::text[]),

  ('drinks', 'Lagos Old Fashioned', 'lagos-old-fashioned',
   'Bourbon stirred with demerara, orange and a few drops of grains of selim bitters.',
   700000, false, 6, array[]::text[]),

  ('drinks', 'Tigernut Espresso Martini', 'tigernut-espresso-martini',
   'Vodka, fresh espresso and creamy tigernut milk.',
   700000, false, 7, array[]::text[]),

  ('drinks', 'Pineapple and Uda Margarita', 'pineapple-and-uda-margarita',
   'Tequila, pineapple and lime with a smoky uda salt rim.',
   650000, false, 8, array[]::text[]),

  ('drinks', 'Smoked Mango Daiquiri', 'smoked-mango-daiquiri',
   'Aged rum, ripe mango and lime, finished with a wisp of smoke.',
   650000, false, 9, array[]::text[]),

  ('drinks', 'Ginger and Lime Mule', 'ginger-and-lime-mule',
   'Vodka, fresh ginger, lime and ginger beer over crushed ice.',
   600000, false, 10, array[]::text[]),

  ('drinks', 'Victoria Island Spritz', 'victoria-island-spritz',
   'Prosecco, orange aperitivo and soda with a slice of blood orange.',
   600000, false, 11, array[]::text[]),

  ('drinks', 'Bitter Kola Manhattan', 'bitter-kola-manhattan',
   'Rye whiskey, sweet vermouth and a bitter kola infusion.',
   750000, false, 12, array[]::text[]),

  ('drinks', 'Champagne and Zobo Royale', 'champagne-and-zobo-royale',
   'Chilled champagne topped with a measure of house zobo syrup.',
   900000, false, 13, array[]::text[]),

  ('drinks', 'Chilled Tigernut Milk', 'chilled-tigernut-milk',
   'Kunu aya, blended with dates and coconut and served ice cold.',
   400000, false, 14, array['alcohol-free']),

  ('drinks', 'Fresh Pineapple and Ginger', 'fresh-pineapple-and-ginger',
   'Pressed pineapple with a sharp kick of fresh ginger.',
   350000, false, 15, array['alcohol-free']),

  ('drinks', 'Virgin Chapman', 'virgin-chapman',
   'The classic Lagos cooler, without the alcohol.',
   400000, false, 16, array['alcohol-free']),

  ('drinks', 'Cucumber and Mint Cooler', 'cucumber-and-mint-cooler',
   'Cucumber, mint and lime topped with sparkling water.',
   350000, false, 17, array['alcohol-free']),

  ('drinks', 'Passion Fruit Lemonade', 'passion-fruit-lemonade',
   'Fresh passion fruit and lemon over ice.',
   400000, false, 18, array['alcohol-free']),

  ('drinks', 'Hibiscus Iced Tea', 'hibiscus-iced-tea',
   'Cold brewed hibiscus with orange peel and a little honey.',
   350000, false, 19, array['alcohol-free']),

  ('drinks', 'Watermelon and Basil Fizz', 'watermelon-and-basil-fizz',
   'Pressed watermelon, basil and soda.',
   400000, false, 20, array['alcohol-free']),

  ('drinks', 'Fresh Orange Juice', 'fresh-orange-juice',
   'Squeezed to order.',
   350000, false, 21, array['alcohol-free']),

  ('drinks', 'Still Water, 1 Litre', 'still-water-1-litre',
   'Chilled still mineral water.',
   200000, false, 22, array['alcohol-free']),

  ('drinks', 'Sparkling Water, 1 Litre', 'sparkling-water-1-litre',
   'Chilled sparkling mineral water.',
   250000, false, 23, array['alcohol-free']),

  ('drinks', 'House White, by the Glass', 'house-white-by-the-glass',
   'A crisp white selected by our sommelier to suit the season.',
   700000, false, 24, array[]::text[]),

  ('drinks', 'House Rosé, by the Glass', 'house-rose-by-the-glass',
   'A dry, pale rosé chosen for the Lagos heat.',
   700000, false, 25, array[]::text[]),

  ('drinks', 'Sauvignon Blanc, Marlborough', 'sauvignon-blanc-marlborough',
   'Bottle. Bright, citrusy and lively, made for seafood.',
   3500000, false, 26, array[]::text[]),

  ('drinks', 'Chardonnay, Burgundy', 'chardonnay-burgundy',
   'Bottle. Elegant, lightly oaked and quietly rich.',
   4800000, false, 27, array[]::text[]),

  ('drinks', 'Malbec, Mendoza', 'malbec-mendoza',
   'Bottle. Dark fruit and soft spice, a natural partner for steak.',
   3800000, false, 28, array[]::text[]),

  ('drinks', 'Cabernet Sauvignon, Napa Valley', 'cabernet-sauvignon-napa-valley',
   'Bottle. Full bodied with blackcurrant and a long finish.',
   6500000, false, 29, array[]::text[]),

  ('drinks', 'Rioja Reserva', 'rioja-reserva',
   'Bottle. Oak aged Tempranillo with notes of cherry and vanilla.',
   4200000, false, 30, array[]::text[]),

  ('drinks', 'Prosecco', 'prosecco',
   'Bottle. Light, fresh and gently sparkling.',
   3200000, false, 31, array[]::text[]),

  ('drinks', 'Moët et Chandon Brut Impérial', 'moet-et-chandon-brut-imperial',
   'Bottle. The celebration classic.',
   9500000, false, 32, array[]::text[]),

  ('drinks', 'Veuve Clicquot Yellow Label', 'veuve-clicquot-yellow-label',
   'Bottle. Rich, toasty and full of character.',
   11000000, false, 33, array[]::text[]),

  ('drinks', 'Single Malt Whisky', 'single-malt-whisky',
   '25ml. Ask your server for tonight''s selection.',
   900000, false, 34, array[]::text[]),

  ('drinks', 'Cognac VS', 'cognac-vs',
   '25ml. Served neat or over a single large ice cube.',
   800000, false, 35, array[]::text[]),

  ('drinks', 'Premium Tequila', 'premium-tequila',
   '25ml. Blanco or reposado, served with orange and cinnamon.',
   800000, false, 36, array[]::text[]),

  ('drinks', 'Aged Rum', 'aged-rum',
   '25ml. Caribbean rum aged in oak barrels.',
   700000, false, 37, array[]::text[]),

  ('drinks', 'Gin and Tonic', 'gin-and-tonic',
   'Premium gin, light tonic, cucumber and juniper.',
   650000, false, 38, array[]::text[]),

  ('drinks', 'Espresso', 'espresso',
   'A double shot from freshly ground beans.',
   300000, false, 39, array['alcohol-free']),

  ('drinks', 'Cappuccino', 'cappuccino',
   'Espresso with steamed, textured milk.',
   400000, false, 40, array['alcohol-free']),

  ('drinks', 'Selection of Teas', 'selection-of-teas',
   'English breakfast, green, chamomile or fresh mint.',
   300000, false, 41, array['alcohol-free']),

  ('drinks', 'Hot Chocolate', 'hot-chocolate',
   'Rich dark chocolate with steamed milk.',
   450000, false, 42, array['alcohol-free'])
) as v(cat, name, slug, description, price_kobo, is_signature, sort_order, dietary)
join public.menu_categories c on c.slug = v.cat
on conflict (slug) do nothing;
