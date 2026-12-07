// Lebensmitteldatenbank – Nährwerte pro 100 g (bzw. 100 ml), Richtwerte angelehnt an die Schweizer Nährwertdatenbank.
// Felder: id, name, kcal, protein, carbs, fat, group, diet (meat|fish|veg|vegan), allergens[], unit (optional: Stückgewicht)
// group: protein | carb | fat | veg | fruit | dairy | snack | drink | other

const F = [];
function f(id, name, kcal, p, c, fat, group, diet, allergens = [], extra = {}) {
  F.push({ id, name, kcal, protein: p, carbs: c, fat, group, diet, allergens, ...extra });
}

// Fleisch & Geflügel
f('poulet_brust', 'Pouletbrust (roh)', 110, 23.5, 0, 1.5, 'protein', 'meat');
f('poulet_geschnetzeltes', 'Pouletgeschnetzeltes', 115, 22, 0, 2.5, 'protein', 'meat');
f('trutenbrust', 'Trutenbrust (roh)', 105, 24, 0, 1, 'protein', 'meat');
f('rind_huft', 'Rindshuft (roh)', 120, 22, 0, 3.5, 'protein', 'meat');
f('rind_hack', 'Rindshackfleisch (mager)', 175, 20.5, 0, 10, 'protein', 'meat');
f('schwein_filet', 'Schweinsfilet (roh)', 115, 21.5, 0, 3, 'protein', 'meat');
f('kalb_geschnetzeltes', 'Kalbsgeschnetzeltes', 105, 21, 0, 2, 'protein', 'meat');
f('bundnerfleisch', 'Bündnerfleisch', 205, 38, 1, 5, 'protein', 'meat');
f('cervelat', 'Cervelat', 265, 12, 1, 23.5, 'protein', 'meat', ['senf'], { unit: 100 });
f('schinken', 'Hinterschinken', 115, 19, 1, 4, 'protein', 'meat');
f('trockenfleisch_truten', 'Truten-Aufschnitt', 100, 20, 1.5, 1.5, 'protein', 'meat');
// Fisch
f('lachs', 'Lachsfilet (roh)', 200, 20, 0, 13, 'protein', 'fish', ['fisch']);
f('egli', 'Eglifilet (roh)', 85, 19, 0, 0.8, 'protein', 'fish', ['fisch']);
f('thunfisch_dose', 'Thunfisch in Wasser (abgetropft)', 110, 25, 0, 1, 'protein', 'fish', ['fisch']);
f('crevetten', 'Crevetten (gekocht)', 95, 21, 0, 1.2, 'protein', 'fish', ['krebstiere']);
f('forelle', 'Forellenfilet (roh)', 120, 20, 0, 4.5, 'protein', 'fish', ['fisch']);
// Eier & vegetarische Proteine
f('ei', 'Ei (ganz)', 140, 12.5, 0.5, 9.5, 'protein', 'veg', ['ei'], { unit: 60 });
f('eiweiss', 'Eiklar', 50, 11, 0.7, 0.2, 'protein', 'veg', ['ei'], { noSub: true });
f('tofu', 'Tofu nature', 125, 13, 1.5, 7.5, 'protein', 'vegan', ['soja']);
f('tempeh', 'Tempeh', 195, 19, 7.5, 11, 'protein', 'vegan', ['soja']);
f('seitan', 'Seitan', 145, 25, 5, 2, 'protein', 'vegan', ['gluten']);
f('linsen_rot', 'Rote Linsen (trocken)', 340, 25, 50, 1.5, 'protein', 'vegan');
f('kichererbsen', 'Kichererbsen (Dose, abgetropft)', 125, 7, 16, 2.5, 'protein', 'vegan');
f('kidneybohnen', 'Kidneybohnen (Dose, abgetropft)', 105, 7.5, 14, 0.5, 'protein', 'vegan');
f('quorn', 'Mycoprotein-Hack (vegetarisch)', 105, 14.5, 4.5, 2.5, 'protein', 'veg', ['ei']);
f('edamame', 'Edamame (TK)', 125, 11.5, 6, 5.5, 'protein', 'vegan', ['soja']);
f('protein_pulver', 'Proteinpulver (Molke)', 380, 78, 6, 5, 'protein', 'veg', ['milch'], { noSub: true });
f('protein_vegan', 'Proteinpulver (Erbse/Reis)', 375, 75, 6, 6, 'protein', 'vegan', [], { noSub: true });
// Milchprodukte
f('magerquark', 'Magerquark', 65, 12, 3.5, 0.2, 'dairy', 'veg', ['milch']);
f('huettenkaese', 'Hüttenkäse', 95, 12.5, 2.5, 4, 'dairy', 'veg', ['milch']);
f('skyr', 'Skyr nature', 62, 11, 4, 0.2, 'dairy', 'veg', ['milch']);
f('joghurt_nature', 'Joghurt nature', 70, 4, 5, 3.5, 'dairy', 'veg', ['milch']);
f('griechisch_joghurt', 'Griechischer Joghurt 2%', 75, 9, 4, 2, 'dairy', 'veg', ['milch']);
f('milch', 'Milch (Halbrahm/UHT 2.7%)', 60, 3.3, 4.8, 2.7, 'dairy', 'veg', ['milch']);
f('milch_mager', 'Milchdrink 0.1%', 35, 3.4, 4.9, 0.1, 'dairy', 'veg', ['milch']);
f('mozzarella', 'Mozzarella light', 165, 18, 1, 9.5, 'dairy', 'veg', ['milch']);
f('feta', 'Feta', 260, 16, 0.5, 21, 'dairy', 'veg', ['milch']);
f('gruyere', 'Le Gruyère AOP', 410, 27, 0, 33, 'dairy', 'veg', ['milch']);
f('emmentaler', 'Emmentaler AOP', 385, 29, 0, 30, 'dairy', 'veg', ['milch']);
f('raclette', 'Raclettekäse', 345, 24, 0, 27.5, 'dairy', 'veg', ['milch']);
f('hafermilch', 'Haferdrink', 45, 0.5, 7, 1.5, 'drink', 'vegan', ['gluten']);
f('sojamilch', 'Sojadrink', 40, 3.3, 2.5, 1.8, 'drink', 'vegan', ['soja']);
f('soja_joghurt', 'Soja-Joghurt nature', 50, 4, 2.5, 2.5, 'dairy', 'vegan', ['soja']);
// Kohlenhydrate
f('haferflocken', 'Haferflocken (Schweizer)', 370, 13, 59, 7, 'carb', 'vegan', ['gluten']);
f('birchermuesli_mix', 'Birchermüesli-Mischung', 365, 10, 60, 7.5, 'carb', 'vegan', ['gluten', 'nuesse']);
f('reis', 'Reis (trocken)', 350, 7, 78, 0.6, 'carb', 'vegan');
f('vollkornreis', 'Vollkornreis (trocken)', 350, 7.5, 74, 2.5, 'carb', 'vegan');
f('teigwaren', 'Teigwaren (trocken)', 355, 12.5, 71, 1.5, 'carb', 'vegan', ['gluten']);
f('vollkornteigwaren', 'Vollkorn-Teigwaren (trocken)', 345, 14, 64, 2.5, 'carb', 'vegan', ['gluten']);
f('hoernli', 'Hörnli (trocken)', 355, 12, 72, 1.5, 'carb', 'vegan', ['gluten']);
f('kartoffeln', 'Kartoffeln (roh)', 75, 2, 16, 0.1, 'carb', 'vegan');
f('suesskartoffel', 'Süsskartoffel (roh)', 85, 1.6, 18.5, 0.1, 'carb', 'vegan');
f('quinoa', 'Quinoa (trocken)', 365, 14, 61, 6, 'carb', 'vegan');
f('couscous', 'Couscous (trocken)', 355, 12, 72, 1.5, 'carb', 'vegan', ['gluten']);
f('polenta', 'Polenta / Maisgriess (trocken)', 355, 8, 76, 1.5, 'carb', 'vegan');
f('ruchbrot', 'Ruchbrot', 240, 8.5, 47, 1.5, 'carb', 'vegan', ['gluten']);
f('vollkornbrot', 'Vollkornbrot', 225, 8.5, 40, 2.5, 'carb', 'vegan', ['gluten']);
f('zopf', 'Butterzopf', 310, 9, 48, 9, 'carb', 'veg', ['gluten', 'milch', 'ei']);
f('knaeckebrot', 'Knäckebrot (Vollkorn)', 345, 10, 62, 2, 'carb', 'vegan', ['gluten']);
f('reiswaffeln', 'Reiswaffeln', 385, 8, 81, 3, 'carb', 'vegan');
f('wrap', 'Weizen-Tortilla', 300, 8.5, 50, 7, 'carb', 'vegan', ['gluten']);
f('glutenfreies_brot', 'Glutenfreies Brot', 245, 4, 43, 5.5, 'carb', 'vegan');
f('spaetzli', 'Spätzli (frisch)', 165, 6, 28, 3, 'carb', 'veg', ['gluten', 'ei']);
// Gemüse
f('broccoli', 'Broccoli', 35, 3.5, 3, 0.4, 'veg', 'vegan');
f('spinat', 'Blattspinat', 25, 2.5, 1.5, 0.4, 'veg', 'vegan');
f('zucchetti', 'Zucchetti', 20, 1.5, 2.5, 0.3, 'veg', 'vegan');
f('peperoni', 'Peperoni (rot)', 35, 1, 6, 0.4, 'veg', 'vegan');
f('tomaten', 'Tomaten', 20, 1, 3, 0.2, 'veg', 'vegan');
f('gurke', 'Gurke', 13, 0.6, 2, 0.1, 'veg', 'vegan');
f('karotten', 'Rüebli', 35, 0.8, 7, 0.2, 'veg', 'vegan');
f('blumenkohl', 'Blumenkohl', 28, 2.5, 3, 0.3, 'veg', 'vegan');
f('salat', 'Blattsalat (Kopfsalat/Nüsslisalat)', 18, 1.5, 2, 0.3, 'veg', 'vegan');
f('champignons', 'Champignons', 25, 3, 1, 0.3, 'veg', 'vegan');
f('zwiebel', 'Zwiebel', 35, 1.2, 7, 0.2, 'veg', 'vegan');
f('lauch', 'Lauch', 30, 2, 4, 0.3, 'veg', 'vegan');
f('bohnen_gruen', 'Grüne Bohnen', 30, 2, 5, 0.2, 'veg', 'vegan');
f('kuerbis', 'Kürbis', 25, 1, 5, 0.1, 'veg', 'vegan');
f('randen', 'Randen (gekocht)', 45, 1.5, 9, 0.1, 'veg', 'vegan');
f('rosenkohl', 'Rosenkohl', 40, 4, 4, 0.3, 'veg', 'vegan');
f('tomaten_passiert', 'Tomaten passiert', 30, 1.5, 5, 0.2, 'veg', 'vegan');
f('mais', 'Mais (Dose)', 85, 3, 15, 1.2, 'veg', 'vegan');
f('erbsen', 'Erbsen (TK)', 75, 5.5, 11, 0.5, 'veg', 'vegan');
// Früchte
f('apfel', 'Apfel (Schweizer)', 55, 0.3, 12.5, 0.3, 'fruit', 'vegan', [], { unit: 150 });
f('banane', 'Banane', 95, 1.2, 21, 0.2, 'fruit', 'vegan', [], { unit: 120 });
f('beeren', 'Beerenmischung (TK)', 45, 1, 8, 0.4, 'fruit', 'vegan');
f('heidelbeeren', 'Heidelbeeren', 45, 0.6, 7.5, 0.6, 'fruit', 'vegan');
f('birne', 'Birne', 55, 0.4, 12.5, 0.3, 'fruit', 'vegan', [], { unit: 160 });
f('orange', 'Orange', 45, 1, 9, 0.2, 'fruit', 'vegan', [], { unit: 180 });
f('kiwi', 'Kiwi', 55, 1, 10, 0.6, 'fruit', 'vegan', [], { unit: 75 });
f('zitrone', 'Zitronensaft', 25, 0.4, 3, 0.2, 'fruit', 'vegan');
f('datteln', 'Datteln (getrocknet)', 285, 2, 65, 0.5, 'fruit', 'vegan');
// Fette, Nüsse, Samen
f('olivenoel', 'Olivenöl', 900, 0, 0, 100, 'fat', 'vegan');
f('rapsoel', 'Rapsöl (Schweizer)', 900, 0, 0, 100, 'fat', 'vegan');
f('butter', 'Butter', 740, 0.7, 0.6, 82, 'fat', 'veg', ['milch']);
f('mandeln', 'Mandeln', 610, 21, 6, 53, 'fat', 'vegan', ['nuesse']);
f('baumnuesse', 'Baumnüsse', 690, 15, 7, 65, 'fat', 'vegan', ['nuesse']);
f('haselnuesse', 'Haselnüsse', 660, 14, 11, 62, 'fat', 'vegan', ['nuesse']);
f('erdnussbutter', 'Erdnussbutter', 620, 25, 13, 50, 'fat', 'vegan', ['erdnuesse']);
f('avocado', 'Avocado', 205, 2, 1, 21, 'fat', 'vegan');
f('leinsamen', 'Leinsamen', 500, 24, 1.5, 38, 'fat', 'vegan');
f('chiasamen', 'Chiasamen', 470, 20, 8, 31, 'fat', 'vegan');
f('kuerbiskerne', 'Kürbiskerne', 585, 35, 4, 49, 'fat', 'vegan');
f('pesto', 'Basilikum-Pesto', 480, 5, 6, 48, 'fat', 'veg', ['milch', 'nuesse']);
f('hummus', 'Hummus', 250, 7, 14, 18, 'fat', 'vegan', ['sesam']);
// Snacks & Sonstiges
f('honig', 'Schweizer Honig', 320, 0.4, 80, 0, 'other', 'veg');
f('ahornsirup', 'Ahornsirup', 260, 0, 67, 0, 'other', 'vegan');
f('dunkle_schokolade', 'Dunkle Schokolade 70%', 560, 8, 33, 42, 'snack', 'vegan');
f('milchschokolade', 'Milchschokolade', 545, 7, 56, 32, 'snack', 'veg', ['milch']);
f('proteinriegel', 'Proteinriegel', 365, 32, 33, 12, 'snack', 'veg', ['milch', 'soja'], { noSub: true });
f('gemuesebouillon', 'Gemüsebouillon (zubereitet)', 5, 0.2, 0.5, 0.2, 'other', 'vegan', ['sellerie']);
f('kokosmilch', 'Kokosmilch (light)', 75, 0.7, 2, 7, 'fat', 'vegan');
f('sojasauce', 'Sojasauce', 60, 8, 5, 0.5, 'other', 'vegan', ['soja', 'gluten']);
f('currypaste', 'Currypaste', 110, 2, 10, 7, 'other', 'vegan');
f('senf', 'Senf', 90, 6, 5, 5, 'other', 'vegan', ['senf']);
f('rahm_halb', 'Halbrahm', 195, 2.8, 4, 18, 'dairy', 'veg', ['milch']);
f('cola_zero', 'Cola Zero', 0.3, 0, 0, 0, 'drink', 'vegan');
f('orangensaft', 'Orangensaft', 45, 0.7, 9, 0.2, 'drink', 'vegan');
f('kaffee', 'Kaffee schwarz', 2, 0.1, 0, 0, 'drink', 'vegan');
f('bier', 'Lagerbier', 42, 0.4, 3, 0, 'drink', 'vegan', ['gluten']);
f('rivella', 'Rivella Rot', 34, 0, 8.4, 0, 'drink', 'veg', ['milch']);
f('gipfeli', 'Buttergipfeli', 430, 8, 45, 24, 'carb', 'veg', ['gluten', 'milch', 'ei'], { unit: 50 });
f('rösti_fertig', 'Rösti (Fertigprodukt)', 125, 2, 16, 5.5, 'carb', 'vegan');
f('pizza_margherita', 'Pizza Margherita', 250, 10, 32, 9, 'carb', 'veg', ['gluten', 'milch']);
f('chips', 'Paprika-Chips', 525, 6, 52, 32, 'snack', 'vegan');

export const FOODS = F;
export const FOOD_MAP = Object.fromEntries(F.map((x) => [x.id, x]));

export const ALLERGENS = [
  { id: 'gluten', name: 'Gluten' }, { id: 'milch', name: 'Milch / Laktose' }, { id: 'ei', name: 'Ei' },
  { id: 'nuesse', name: 'Nüsse' }, { id: 'erdnuesse', name: 'Erdnüsse' }, { id: 'soja', name: 'Soja' },
  { id: 'fisch', name: 'Fisch' }, { id: 'krebstiere', name: 'Krebstiere' }, { id: 'sesam', name: 'Sesam' },
  { id: 'sellerie', name: 'Sellerie' }, { id: 'senf', name: 'Senf' },
];

export const GROUP_NAMES = {
  protein: 'Eiweissquellen', carb: 'Kohlenhydrate', fat: 'Fette & Nüsse', veg: 'Gemüse', fruit: 'Früchte',
  dairy: 'Milchprodukte', snack: 'Snacks', drink: 'Getränke', other: 'Sonstiges',
};

// Allowed diet levels per diet preference
export function dietAllows(pref, foodDiet) {
  if (pref === 'vegan') return foodDiet === 'vegan';
  if (pref === 'vegetarisch') return foodDiet === 'vegan' || foodDiet === 'veg';
  if (pref === 'pescetarisch') return foodDiet !== 'meat';
  return true;
}
