// fragrance notes + scent formulas
const FAMILIES = {
  citrus: {name: 'Citrus', color: '#f2c84b'}, fruity: {name: 'Fruity', color: '#e8577a'}, floral: {name: 'Floral', color: '#f4a6c8'},
  fresh: {name: 'Fresh', color: '#7fd0c8'}, green: {name: 'Green', color: '#6aa84f'}, gourmand: {name: 'Sweet', color: '#c98a4a'},
  spicy: {name: 'Spicy', color: '#c0502a'}, amber: {name: 'Amber', color: '#d89a3a'}, woody: {name: 'Woody', color: '#8a5a3a'}, musky: {name: 'Musky', color: '#cfc3d8'}};

// [id, name, tier, family, liquid color]
const NOTES = [
  ['bergamot', 'Bergamot', 'top', 'citrus', '#d9e86a'], ['lemon', 'Lemon', 'top', 'citrus', '#f6e04a'], ['lime', 'Lime', 'top', 'citrus', '#a8d84a'],
  ['tangerine', 'Tangerine', 'top', 'citrus', '#f5a030'], ['grapefruit', 'Pink Grapefruit', 'top', 'citrus', '#f78a7a'], ['pear', 'Juicy Pear', 'top', 'fruity', '#d8e08a'],
  ['greenapple', 'Green Apple', 'top', 'fruity', '#9ad860'], ['redapple', 'Red Apple', 'top', 'fruity', '#e0403a'], ['raspberry', 'Raspberry', 'top', 'fruity', '#e8386a'],
  ['strawberry', 'Strawberry', 'top', 'fruity', '#f0505a'], ['blackcherry', 'Black Cherry', 'top', 'fruity', '#7a1030'], ['berries', 'Sparkling Berries', 'top', 'fruity', '#c03a8a'],
  ['peach', 'Peach', 'top', 'fruity', '#f8a878'], ['pineapple', 'Pineapple', 'top', 'fruity', '#f8d040'], ['kiwi', 'Kiwi', 'top', 'fruity', '#8ac840'],
  ['quince', 'Sparkling Quince', 'top', 'fruity', '#f0d070'], ['melon', 'Honeydew Melon', 'top', 'fruity', '#b8e8a0'], ['watermelon', 'Watermelon', 'top', 'fruity', '#f87888'],
  ['cucumber', 'Cucumber', 'top', 'fresh', '#a8e0b0'], ['prosecco', 'Pink Prosecco', 'top', 'fruity', '#f8c0b0'], ['spearmint', 'Spearmint', 'top', 'fresh', '#80e0b0'],
  ['peppermint', 'Peppermint', 'top', 'fresh', '#a0f0e0'], ['eucalyptus', 'Eucalyptus', 'top', 'fresh', '#80c8b0'], ['seasalt', 'Sea Salt', 'top', 'fresh', '#a8d8f0'],
  ['plum', 'Plum', 'top', 'fruity', '#8a3a7a'], ['blackcurrant', 'Black Currant', 'top', 'fruity', '#5a2050'],
  ['rose', 'Rose', 'heart', 'floral', '#f06080'], ['peony', 'Peony', 'heart', 'floral', '#f8a0c0'], ['jasmine', 'Jasmine', 'heart', 'floral', '#f8f0c0'],
  ['gardenia', 'Gardenia', 'heart', 'floral', '#f8f4e0'], ['freesia', 'Freesia', 'heart', 'floral', '#e8d0f8'], ['sweetpea', 'Sweet Pea', 'heart', 'floral', '#f8b8e0'],
  ['lavender', 'Lavender', 'heart', 'floral', '#b098e0'], ['lily', 'Lily', 'heart', 'floral', '#f8e8f0'], ['magnolia', 'Magnolia', 'heart', 'floral', '#f8d8e0'],
  ['cherryblossom', 'Cherry Blossom', 'heart', 'floral', '#f8c0d8'], ['orchid', 'White Orchid', 'heart', 'floral', '#e8d8f0'], ['violet', 'Violet', 'heart', 'floral', '#9068c8'],
  ['lilac', 'Lilac', 'heart', 'floral', '#c8a0e8'], ['mimosa', 'Mimosa', 'heart', 'floral', '#f8e060'], ['honeysuckle', 'Honeysuckle', 'heart', 'floral', '#f8e8a0'],
  ['cotton', 'Clean Cotton', 'heart', 'fresh', '#f0f4ff'], ['rain', 'Fresh Rain', 'heart', 'fresh', '#b0d0f0'], ['cinnamon', 'Cinnamon', 'heart', 'spicy', '#b05a28'],
  ['clove', 'Clove', 'heart', 'spicy', '#7a3a20'], ['nutmeg', 'Nutmeg', 'heart', 'spicy', '#a06a40'], ['pumpkin', 'Pumpkin', 'heart', 'gourmand', '#f08a30'],
  ['fir', 'Frosted Fir', 'heart', 'green', '#3a7a5a'], ['greenleaves', 'Green Leaves', 'heart', 'green', '#6ab040'],
  ['vanilla', 'Vanilla', 'base', 'gourmand', '#f0d8a0'], ['sugar', 'Sugar Crystals', 'base', 'gourmand', '#fff4e8'], ['caramel', 'Caramel', 'base', 'gourmand', '#c87a28'],
  ['coconut', 'Coconut', 'base', 'gourmand', '#fff8f0'], ['almond', 'Almond Crème', 'base', 'gourmand', '#f0e0c8'], ['marshmallow', 'Marshmallow', 'base', 'gourmand', '#fff0f4'],
  ['praline', 'Praline', 'base', 'gourmand', '#a86a3a'], ['tonka', 'Tonka Bean', 'base', 'gourmand', '#8a5a30'], ['buttercream', 'Buttercream', 'base', 'gourmand', '#fff0c8'],
  ['honey', 'Honey', 'base', 'gourmand', '#f0b030'], ['cocoa', 'Cocoa', 'base', 'gourmand', '#5a3020'], ['amber', 'Amber', 'base', 'amber', '#e0a040'],
  ['musk', 'White Musk', 'base', 'musky', '#f4eef8'], ['cashmere', 'Cashmere Woods', 'base', 'musky', '#e8d8d0'], ['sandalwood', 'Sandalwood', 'base', 'woody', '#d8a878'],
  ['cedar', 'Cedarwood', 'base', 'woody', '#b07848'], ['teak', 'Teakwood', 'base', 'woody', '#8a5030'], ['patchouli', 'Patchouli', 'base', 'woody', '#5a3a28'],
  ['vetiver', 'Vetiver', 'base', 'woody', '#6a6a3a'], ['woodsmoke', 'Woodsmoke', 'base', 'woody', '#5a5050'], ['moss', 'Oakmoss', 'base', 'green', '#4a6a3a'],
].map(([id, name, tier, fam, color]) => ({id, name, tier, fam, color}));
const NOTE = {}; NOTES.forEach(n => NOTE[n.id] = n);

// formulas are based on each scent's listed notes (approximate)
const SCENTS = [
  {id: 'wishes', name: 'Wishing Bubbles', insp: 'A Thousand Wishes', notes: {prosecco: 4, quince: 3, peony: 3, almond: 2, amber: 2, sandalwood: 2}},
  {id: 'sakura', name: 'Sakura Pear', insp: 'Japanese Cherry Blossom', notes: {pear: 3, cherryblossom: 5, mimosa: 3, sandalwood: 2, musk: 2}},
  {id: 'wvs', name: 'Sugared Vanilla', insp: 'Warm Vanilla Sugar', notes: {orchid: 3, coconut: 2, vanilla: 5, sugar: 4, sandalwood: 1, musk: 1}},
  {id: 'toast', name: 'Bubbly Toast', insp: 'Champagne Toast', notes: {prosecco: 5, berries: 4, tangerine: 3, sugar: 2, musk: 1}},
  {id: 'sweetpea', name: 'Sweet Petal', insp: 'Sweet Pea', notes: {sweetpea: 5, pear: 3, raspberry: 3, freesia: 2, musk: 2}},
  {id: 'gingham', name: 'Picnic Linen', insp: 'Gingham', notes: {bergamot: 2, cotton: 4, freesia: 3, rain: 2, musk: 3}},
  {id: 'night', name: 'After Midnight', insp: 'Into the Night', notes: {berries: 3, blackcherry: 2, jasmine: 2, amber: 4, vanilla: 2, musk: 2}},
  {id: 'moon', name: 'Lavender Moon', insp: 'Moonlight Path', notes: {lavender: 5, violet: 3, lily: 2, musk: 4}},
  {id: 'cucmelon', name: 'Melon Splash', insp: 'Cucumber Melon', notes: {cucumber: 4, melon: 5, watermelon: 2, greenleaves: 1, musk: 2}},
  {id: 'teak', name: 'Teak + Oak', insp: 'Mahogany Teakwood', notes: {plum: 2, lavender: 1, teak: 5, cedar: 3, amber: 2, vetiver: 2}},
  {id: 'twilight', name: 'Dusky Woods', insp: 'Twilight Woods', notes: {berries: 2, jasmine: 2, cashmere: 4, cedar: 3, sandalwood: 2, musk: 2}},
  {id: 'sweater', name: 'Cozy Knit', insp: 'Sweater Weather', notes: {fir: 4, greenleaves: 2, cashmere: 3, woodsmoke: 2, musk: 2}},
  {id: 'leaves', name: 'Fallen Leaves', insp: 'Leaves', notes: {redapple: 4, cinnamon: 3, clove: 2, amber: 3, cedar: 2}},
  {id: 'candyapple', name: 'Candy Apple Frost', insp: 'Winter Candy Apple', notes: {redapple: 5, sugar: 3, vanilla: 2, cinnamon: 1, musk: 2}},
  {id: 'noel', name: 'Sugar Cookie Bean', insp: 'Vanilla Bean Noel', notes: {vanilla: 5, sugar: 3, buttercream: 3, caramel: 2, musk: 1}},
  {id: 'peppermint', name: 'Peppermint Twirl', insp: 'Twisted Peppermint', notes: {peppermint: 5, sugar: 3, vanilla: 2, buttercream: 2}},
  {id: 'chiffon', name: 'Pink Tulle', insp: 'Pink Chiffon', notes: {raspberry: 3, peony: 3, sugar: 2, vanilla: 3, musk: 3}},
  {id: 'spa', name: 'Spa Mint', insp: 'Eucalyptus Spearmint', notes: {eucalyptus: 5, spearmint: 4, greenleaves: 1, cedar: 2, musk: 2}},
  {id: 'lime', name: 'Lime Lagoon', insp: 'Coconut Lime Breeze', notes: {lime: 4, coconut: 5, vanilla: 2, seasalt: 2, musk: 1}},
  {id: 'poundcake', name: 'Strawberry Shortcake Swirl', insp: 'Strawberry Pound Cake', notes: {strawberry: 5, buttercream: 4, vanilla: 3, sugar: 2}},
  {id: 'fireside', name: 'Campfire Puff', insp: 'Marshmallow Fireside', notes: {marshmallow: 5, woodsmoke: 3, vanilla: 2, amber: 2, sugar: 1}},
  {id: 'lilac', name: 'Lilac Garden', insp: 'Fresh Cut Lilacs', notes: {lilac: 6, greenleaves: 3, lily: 2, musk: 2}},
  {id: 'pumpkin', name: 'Pumpkin Spice Swirl', insp: 'Sweet Cinnamon Pumpkin', notes: {pumpkin: 5, cinnamon: 3, nutmeg: 2, clove: 1, vanilla: 3}},
  {id: 'pineapple', name: 'Pineapple Sunrise', insp: 'Pink Pineapple Sunrise', notes: {pineapple: 5, grapefruit: 2, coconut: 2, sugar: 2, musk: 2}},
  {id: 'darkkiss', name: 'Dark Smooch', insp: 'Dark Kiss', notes: {blackcherry: 4, berries: 3, rose: 2, amber: 3, musk: 2}},
  {id: 'rose', name: 'Velvet Rose', insp: 'Rose', notes: {rose: 6, peony: 2, raspberry: 2, musk: 3}},
  {id: 'cashmere', name: 'Cashmere Halo', insp: 'Cashmere Glow', notes: {peony: 2, cashmere: 4, vanilla: 2, amber: 3, musk: 3}},
  {id: 'beautiful', name: 'Hello Gorgeous', insp: 'Hello Beautiful', notes: {peach: 2, jasmine: 3, magnolia: 3, sandalwood: 2, musk: 3}},
  {id: 'ocean', name: 'Sea Breeze', insp: 'Ocean', notes: {seasalt: 4, bergamot: 2, rain: 3, cotton: 2, musk: 2}},
  {id: 'merlot', name: 'Midnight Cherry', insp: 'Black Cherry Merlot', notes: {blackcherry: 5, plum: 2, cedar: 1, amber: 3, vanilla: 2}},
];

const STRENGTHS = {mist: {name: 'Body mist', oil: 0.05}, edt: {name: 'Eau de toilette', oil: 0.10}, edp: {name: 'Eau de parfum', oil: 0.20}};
const DROP_ML = 0.05;
const BOTTLES = [['mist', 'Mist'], ['round', 'Round'], ['tall', 'Tall'], ['heart', 'Heart'], ['vintage', 'Vintage']];
const GLASS = [['Clear', '#ffffff'], ['Blush', '#f8c0d0'], ['Oxblood', '#6a1424'], ['Smoke', '#3a3036'], ['Lilac', '#c8b0f0'], ['Mint', '#b0f0d8'], ['Sky', '#b8d8f8'], ['Amber', '#e8a850']];
const CAPS = [['Gold', '#c9a14a'], ['Rose gold', '#d89a8a'], ['Silver', '#c8ccd2'], ['Black', '#141014'], ['Pearl', '#f4eee8'], ['Oxblood', '#6a1424']];
