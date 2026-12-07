// Rezeptdatenbank (Grundportion für 1 Person). Nährwerte werden aus der Lebensmitteldatenbank berechnet.
// meal: fruehstueck | mittag | abend | snack
// Bild: Für jedes Rezept wird ein Farbverlauf + Emoji angezeigt; optional kann `image` (URL) gesetzt werden.

const R = [];
function r(id, name, meal, emoji, minutes, ingredients, steps, extra = {}) {
  R.push({ id, name, meal, emoji, minutes, ingredients: ingredients.map(([food, g]) => ({ food, g })), steps, image: null, ...extra });
}

/* ---------- Frühstück ---------- */
r('bircher', 'Birchermüesli mit Apfel & Quark', 'fruehstueck', '🥣', 10,
  [['haferflocken', 60], ['magerquark', 150], ['milch', 100], ['apfel', 120], ['baumnuesse', 10], ['zitrone', 5], ['honig', 8]],
  ['Haferflocken mit Milch mischen und mindestens 10 Min. (oder über Nacht) quellen lassen.', 'Apfel mit Schale an der Bircherraffel reiben und mit Zitronensaft mischen.', 'Quark und Apfel unter die Flocken rühren, mit Honig süssen.', 'Mit gehackten Baumnüssen bestreuen.']);
r('overnight_oats', 'Protein Overnight Oats mit Beeren', 'fruehstueck', '🫐', 5,
  [['haferflocken', 60], ['skyr', 150], ['milch_mager', 120], ['beeren', 100], ['chiasamen', 10]],
  ['Haferflocken, Chiasamen, Skyr und Milch in ein Glas geben und verrühren.', 'Über Nacht im Kühlschrank quellen lassen.', 'Morgens mit Beeren toppen.']);
r('ruehrei_ruchbrot', 'Rührei mit Spinat auf Ruchbrot', 'fruehstueck', '🍳', 10,
  [['ei', 120], ['eiweiss', 60], ['spinat', 60], ['ruchbrot', 80], ['tomaten', 80], ['butter', 5]],
  ['Eier und Eiklar verquirlen, salzen und pfeffern.', 'Spinat in wenig Butter zusammenfallen lassen.', 'Eier dazugeben und bei mittlerer Hitze stocken lassen.', 'Mit Ruchbrot und Tomaten servieren.']);
r('quark_bowl', 'Quark-Bowl mit Banane & Nüssen', 'fruehstueck', '🍌', 5,
  [['magerquark', 250], ['banane', 100], ['haselnuesse', 15], ['haferflocken', 30], ['honig', 10]],
  ['Quark cremig rühren.', 'Banane in Scheiben schneiden.', 'Alles mit Haferflocken und Haselnüssen in einer Schale anrichten, mit Honig beträufeln.']);
r('tofu_scramble', 'Tofu-Scramble mit Gemüse', 'fruehstueck', '🌱', 15,
  [['tofu', 180], ['peperoni', 80], ['spinat', 50], ['zwiebel', 30], ['vollkornbrot', 70], ['olivenoel', 5]],
  ['Zwiebel und Peperoni in Olivenöl anbraten.', 'Tofu mit der Gabel zerdrücken, dazugeben und mit Kurkuma, Salz und Pfeffer würzen.', 'Spinat unterheben.', 'Mit Vollkornbrot servieren.']);
r('smoothie_bowl', 'Protein-Smoothie-Bowl', 'fruehstueck', '🍓', 5,
  [['beeren', 150], ['banane', 80], ['protein_vegan', 25], ['sojamilch', 150], ['haferflocken', 30], ['kuerbiskerne', 10]],
  ['Beeren, Banane, Proteinpulver und Sojadrink cremig mixen.', 'In eine Schale geben.', 'Mit Haferflocken und Kürbiskernen toppen.']);
r('zopf_fruehstueck', 'Sonntagszopf mit Hüttenkäse & Schinken', 'fruehstueck', '🥐', 5,
  [['zopf', 70], ['huettenkaese', 150], ['schinken', 50], ['gurke', 80], ['orange', 150]],
  ['Zopf in Scheiben schneiden.', 'Mit Hüttenkäse bestreichen, Schinken und Gurkenscheiben darauflegen.', 'Dazu eine Orange.']);
r('avocado_toast', 'Avocado-Toast mit Ei', 'fruehstueck', '🥑', 10,
  [['vollkornbrot', 80], ['avocado', 60], ['ei', 120], ['tomaten', 60], ['zitrone', 5]],
  ['Brot toasten.', 'Avocado mit Zitronensaft, Salz und Pfeffer zerdrücken und auf das Brot streichen.', 'Eier pochieren oder 7 Min. kochen und darauflegen.', 'Mit Tomatenscheiben servieren.']);
r('skyr_granola', 'Skyr mit Hafer-Crunch & Kiwi', 'fruehstueck', '🥝', 5,
  [['skyr', 200], ['haferflocken', 40], ['kiwi', 150], ['mandeln', 10], ['ahornsirup', 8]],
  ['Haferflocken und gehackte Mandeln in einer Pfanne ohne Fett rösten, mit Ahornsirup karamellisieren.', 'Skyr in eine Schale geben.', 'Mit Kiwi und Crunch toppen.']);

/* ---------- Mittagessen ---------- */
r('poulet_reis_broccoli', 'Pouletbrust mit Reis & Broccoli', 'mittag', '🍗', 25,
  [['poulet_brust', 150], ['reis', 80], ['broccoli', 200], ['olivenoel', 8], ['zitrone', 5]],
  ['Reis nach Packungsanleitung kochen.', 'Pouletbrust würzen und in Olivenöl beidseitig je 5–6 Min. braten.', 'Broccoli 5 Min. dämpfen.', 'Mit Zitronensaft beträufelt servieren.']);
r('alplermagronen_light', 'Älplermagronen (Fitness-Version)', 'mittag', '🧀', 30,
  [['hoernli', 75], ['kartoffeln', 120], ['huettenkaese', 100], ['gruyere', 20], ['milch_mager', 100], ['zwiebel', 60], ['apfel', 120]],
  ['Kartoffeln würfeln und mit den Hörnli im Salzwasser kochen.', 'Zwiebeln in Ringe schneiden und in einer beschichteten Pfanne goldbraun rösten.', 'Milch erwärmen, Hüttenkäse und geriebenen Gruyère einrühren.', 'Teigwaren und Kartoffeln untermischen, mit Zwiebeln garnieren.', 'Apfel als Kompott oder frisch dazu servieren.']);
r('lachs_quinoa', 'Lachs mit Quinoa & Zucchetti', 'mittag', '🐟', 25,
  [['lachs', 130], ['quinoa', 70], ['zucchetti', 200], ['zitrone', 10], ['olivenoel', 5]],
  ['Quinoa spülen und 15 Min. kochen.', 'Lachs würzen und auf der Hautseite 4 Min., dann 2 Min. auf der anderen Seite braten.', 'Zucchetti in Scheiben schneiden und kurz anbraten.', 'Alles mit Zitrone anrichten.']);
r('linsen_curry', 'Rotes Linsen-Curry mit Reis', 'mittag', '🍛', 30,
  [['linsen_rot', 70], ['reis', 50], ['kokosmilch', 100], ['tomaten_passiert', 150], ['spinat', 80], ['zwiebel', 50], ['currypaste', 15]],
  ['Zwiebel andünsten, Currypaste kurz mitrösten.', 'Linsen, passierte Tomaten, Kokosmilch und 200 ml Wasser dazugeben, 15 Min. köcheln.', 'Spinat unterrühren.', 'Mit Reis servieren.']);
r('rinds_bowl', 'Rindfleisch-Bowl mit Süsskartoffel', 'mittag', '🥩', 30,
  [['rind_huft', 140], ['suesskartoffel', 200], ['peperoni', 100], ['salat', 50], ['griechisch_joghurt', 50], ['olivenoel', 8]],
  ['Süsskartoffel würfeln, mit etwas Öl im Ofen bei 200 °C 20 Min. backen.', 'Rindshuft in Streifen schneiden und scharf anbraten.', 'Peperoni in Streifen schneiden.', 'Alles auf Salat anrichten, mit Joghurt-Dip servieren.']);
r('thon_salat', 'Thon-Kichererbsen-Salat', 'mittag', '🥗', 10,
  [['thunfisch_dose', 120], ['kichererbsen', 150], ['tomaten', 120], ['gurke', 100], ['salat', 60], ['olivenoel', 10], ['zitrone', 10], ['vollkornbrot', 50]],
  ['Gemüse klein schneiden.', 'Mit Kichererbsen und Thunfisch mischen.', 'Mit Olivenöl, Zitronensaft, Salz und Pfeffer anmachen.', 'Mit Vollkornbrot servieren.']);
r('tofu_stirfry', 'Tofu-Gemüse-Stir-Fry mit Reis', 'mittag', '🥢', 20,
  [['tofu', 200], ['reis', 70], ['broccoli', 120], ['peperoni', 100], ['karotten', 80], ['sojasauce', 15], ['rapsoel', 8]],
  ['Reis kochen.', 'Tofu würfeln und im Rapsöl knusprig braten.', 'Gemüse dazugeben und 5 Min. bissfest braten.', 'Mit Sojasauce ablöschen und mit Reis servieren.']);
r('trute_wrap', 'Truten-Wrap mit Hummus', 'mittag', '🌯', 10,
  [['wrap', 70], ['trutenbrust', 120], ['hummus', 40], ['salat', 40], ['tomaten', 80], ['gurke', 60]],
  ['Trutenbrust in Streifen schneiden und anbraten.', 'Wrap mit Hummus bestreichen.', 'Mit Salat, Tomaten, Gurke und Truten belegen und einrollen.']);
r('quinoa_feta_salat', 'Quinoa-Salat mit Feta & Kichererbsen', 'mittag', '🥙', 20,
  [['quinoa', 60], ['kichererbsen', 120], ['feta', 50], ['gurke', 100], ['tomaten', 100], ['olivenoel', 8], ['zitrone', 10]],
  ['Quinoa kochen und abkühlen lassen.', 'Gemüse würfeln, Feta zerbröckeln.', 'Alles mischen und mit Öl, Zitrone, Salz und Pfeffer abschmecken.']);
r('pasta_bolo', 'Vollkornpasta Bolognese', 'mittag', '🍝', 30,
  [['vollkornteigwaren', 90], ['rind_hack', 120], ['tomaten_passiert', 200], ['karotten', 60], ['zwiebel', 50], ['olivenoel', 5], ['gruyere', 10]],
  ['Zwiebel und Rüebli fein hacken und in Öl andünsten.', 'Hackfleisch dazugeben und krümelig anbraten.', 'Passierte Tomaten dazugeben und 15 Min. köcheln.', 'Pasta al dente kochen und mit Sauce und etwas Käse servieren.']);
r('pasta_bolo_veg', 'Vollkornpasta mit Linsen-Bolognese', 'mittag', '🍝', 30,
  [['vollkornteigwaren', 85], ['linsen_rot', 50], ['tomaten_passiert', 200], ['karotten', 60], ['zwiebel', 50], ['olivenoel', 8]],
  ['Zwiebel und Rüebli fein hacken und in Öl andünsten.', 'Linsen und passierte Tomaten mit 150 ml Wasser dazugeben, 15 Min. köcheln.', 'Pasta kochen und mit der Sauce servieren.']);
r('poulet_curry', 'Poulet-Curry mit Basmatireis', 'mittag', '🍛', 25,
  [['poulet_geschnetzeltes', 150], ['reis', 75], ['kokosmilch', 80], ['peperoni', 100], ['zwiebel', 50], ['currypaste', 15], ['erbsen', 60]],
  ['Reis kochen.', 'Poulet anbraten, herausnehmen.', 'Zwiebel und Peperoni andünsten, Currypaste kurz mitrösten.', 'Mit Kokosmilch ablöschen, Erbsen und Poulet dazugeben und 5 Min. köcheln.']);

/* ---------- Abendessen ---------- */
r('zuercher_geschnetzeltes', 'Zürcher Geschnetzeltes (leicht) mit Rösti', 'abend', '🍽️', 30,
  [['kalb_geschnetzeltes', 150], ['champignons', 120], ['kartoffeln', 220], ['milch_mager', 80], ['rahm_halb', 30], ['zwiebel', 40], ['rapsoel', 8]],
  ['Kartoffeln grob reiben, auspressen, salzen und in wenig Öl zu einer Rösti braten (je Seite 8 Min.).', 'Fleisch portionenweise scharf anbraten, herausnehmen.', 'Zwiebel und Champignons dünsten, mit Milch und Halbrahm ablöschen, kurz einkochen.', 'Fleisch zurück in die Sauce geben, nur noch erwärmen.']);
r('egli_kartoffeln', 'Eglifilets mit Salzkartoffeln & Spinat', 'abend', '🐠', 25,
  [['egli', 160], ['kartoffeln', 250], ['spinat', 150], ['butter', 8], ['zitrone', 10]],
  ['Kartoffeln in Salzwasser 20 Min. kochen.', 'Eglifilets würzen und in Butter kurz braten (je Seite 2 Min.).', 'Spinat in der Pfanne zusammenfallen lassen.', 'Mit Zitrone servieren.']);
r('omelette_gemuese', 'Gemüse-Omelette mit Salat', 'abend', '🥚', 15,
  [['ei', 180], ['champignons', 80], ['peperoni', 80], ['mozzarella', 40], ['salat', 80], ['vollkornbrot', 50], ['olivenoel', 5]],
  ['Gemüse klein schneiden und in Öl anbraten.', 'Eier verquirlen, würzen und darübergiessen.', 'Mozzarella darüberzupfen und zugedeckt stocken lassen.', 'Mit Salat und Brot servieren.']);
r('poulet_ofengemuese', 'Poulet mit Ofengemüse', 'abend', '🥕', 35,
  [['poulet_brust', 150], ['kartoffeln', 180], ['karotten', 100], ['zucchetti', 120], ['zwiebel', 50], ['olivenoel', 10]],
  ['Ofen auf 200 °C vorheizen.', 'Kartoffeln und Gemüse schneiden, mit Öl und Kräutern mischen, 25 Min. backen.', 'Poulet würzen und die letzten 15 Min. mitbacken.']);
r('tofu_bowl', 'Teriyaki-Tofu-Bowl', 'abend', '🍱', 25,
  [['tofu', 180], ['reis', 60], ['edamame', 80], ['karotten', 60], ['gurke', 80], ['sojasauce', 15], ['honig', 8]],
  ['Reis kochen.', 'Tofu würfeln und knusprig braten, mit Sojasauce und Honig glasieren.', 'Gemüse in Streifen schneiden.', 'Alles in einer Schale anrichten.']);
r('forelle_polenta', 'Forelle mit Polenta & Bohnen', 'abend', '🐟', 25,
  [['forelle', 150], ['polenta', 60], ['bohnen_gruen', 150], ['milch_mager', 100], ['olivenoel', 5]],
  ['Polenta in Milch-Wasser-Gemisch 10 Min. unter Rühren kochen.', 'Bohnen 8 Min. kochen.', 'Forelle auf der Hautseite knusprig braten.']);
r('raclette_light', 'Raclette-Kartoffeln mit Gemüse (leicht)', 'abend', '🧀', 25,
  [['kartoffeln', 250], ['raclette', 60], ['champignons', 100], ['peperoni', 100], ['gurke', 80], ['zwiebel', 30]],
  ['Kartoffeln in der Schale kochen.', 'Gemüse in der Pfanne oder auf dem Raclette-Grill garen.', 'Käse schmelzen und über Kartoffeln und Gemüse geben.', 'Mit Essiggurken und Zwiebeln servieren.']);
r('chili_sin_carne', 'Chili sin Carne', 'abend', '🌶️', 30,
  [['kidneybohnen', 150], ['mais', 60], ['quorn', 100], ['tomaten_passiert', 200], ['peperoni', 100], ['zwiebel', 50], ['reis', 50], ['olivenoel', 5]],
  ['Zwiebel und Peperoni anbraten.', 'Vegi-Hack dazugeben und kurz mitbraten.', 'Tomaten, Bohnen und Mais beigeben, mit Chili und Kreuzkümmel würzen, 15 Min. köcheln.', 'Mit Reis servieren.']);
r('chili_con_carne', 'Chili con Carne', 'abend', '🌶️', 35,
  [['rind_hack', 130], ['kidneybohnen', 120], ['mais', 50], ['tomaten_passiert', 200], ['peperoni', 100], ['zwiebel', 50], ['reis', 50]],
  ['Hackfleisch mit Zwiebel anbraten.', 'Peperoni, Tomaten, Bohnen und Mais dazugeben.', 'Würzen und 20 Min. köcheln.', 'Mit Reis servieren.']);
r('lachs_suesskartoffel', 'Ofenlachs mit Süsskartoffel & Broccoli', 'abend', '🍠', 30,
  [['lachs', 140], ['suesskartoffel', 200], ['broccoli', 150], ['olivenoel', 5]],
  ['Süsskartoffel in Spalten schneiden, mit Öl 25 Min. bei 200 °C backen.', 'Lachs die letzten 12 Min. mitbacken.', 'Broccoli dämpfen.']);
r('kuerbis_risotto', 'Kürbis-Risotto mit Hüttenkäse', 'abend', '🎃', 35,
  [['reis', 75], ['kuerbis', 200], ['huettenkaese', 120], ['gruyere', 15], ['zwiebel', 40], ['gemuesebouillon', 300], ['olivenoel', 5]],
  ['Zwiebel in Öl andünsten, Reis glasig dünsten.', 'Kürbiswürfel dazugeben, nach und nach Bouillon zugeben und 18 Min. rühren.', 'Hüttenkäse und Gruyère unterziehen.']);
r('gemuese_suppe_brot', 'Bündner Gerstensuppe-Style Gemüsesuppe mit Bündnerfleisch', 'abend', '🍲', 35,
  [['lauch', 80], ['karotten', 80], ['kartoffeln', 120], ['bundnerfleisch', 40], ['gemuesebouillon', 400], ['ruchbrot', 60], ['rahm_halb', 20]],
  ['Gemüse und Kartoffeln klein würfeln.', 'In Bouillon 20 Min. köcheln.', 'Bündnerfleisch in Streifen schneiden und zugeben, mit einem Schuss Rahm verfeinern.', 'Mit Ruchbrot servieren.']);

/* ---------- Snacks ---------- */
r('snack_quark_beeren', 'Magerquark mit Beeren', 'snack', '🍓', 2,
  [['magerquark', 200], ['beeren', 100]], ['Quark mit Beeren mischen.']);
r('snack_apfel_nuesse', 'Apfel mit Mandeln', 'snack', '🍎', 1,
  [['apfel', 150], ['mandeln', 20]], ['Apfel in Schnitze schneiden und mit Mandeln geniessen.']);
r('snack_shake', 'Protein-Shake mit Banane', 'snack', '🥤', 2,
  [['protein_pulver', 30], ['milch_mager', 300], ['banane', 100]], ['Alles im Mixer oder Shaker mischen.']);
r('snack_huettenkaese', 'Hüttenkäse auf Knäckebrot', 'snack', '🍘', 3,
  [['huettenkaese', 150], ['knaeckebrot', 30], ['gurke', 60]], ['Knäckebrot mit Hüttenkäse bestreichen und mit Gurkenscheiben belegen.']);
r('snack_edamame', 'Edamame mit Meersalz', 'snack', '🫛', 6,
  [['edamame', 150]], ['Edamame 5 Min. kochen und mit Meersalz bestreuen.']);
r('snack_vegan_shake', 'Veganer Beeren-Shake', 'snack', '🫐', 2,
  [['protein_vegan', 30], ['sojamilch', 250], ['beeren', 100]], ['Alles mixen.']);
r('snack_skyr_honig', 'Skyr mit Honig & Baumnüssen', 'snack', '🍯', 2,
  [['skyr', 170], ['honig', 10], ['baumnuesse', 10]], ['Skyr mit Honig und gehackten Nüssen toppen.']);
r('snack_reiswaffel', 'Reiswaffeln mit Erdnussbutter & Banane', 'snack', '🍌', 2,
  [['reiswaffeln', 25], ['erdnussbutter', 15], ['banane', 80]], ['Reiswaffeln mit Erdnussbutter bestreichen und mit Bananenscheiben belegen.']);

/* ---------- Erweiterung: mehr Abwechslung ---------- */
// Frühstück
r('feta_omelette', 'Peperoni-Omelette mit Feta', 'fruehstueck', '🥚', 12,
  [['ei', 120], ['eiweiss', 90], ['peperoni', 60], ['spinat', 40], ['feta', 25], ['vollkornbrot', 50], ['olivenoel', 4]],
  ['Peperoni in Streifen schneiden und in Olivenöl anbraten.', 'Spinat kurz mitdünsten.', 'Eier und Eiklar verquirlen, würzen und darübergiessen.', 'Bei kleiner Hitze stocken lassen, Feta darüberbröseln und zuklappen.', 'Mit Vollkornbrot servieren.']);
r('skyr_apfel_zimt', 'Skyr mit Zimt-Apfel & Mandeln', 'fruehstueck', '🍎', 8,
  [['skyr', 250], ['apfel', 150], ['mandeln', 15], ['haferflocken', 30], ['ahornsirup', 8]],
  ['Apfel würfeln und mit wenig Wasser und Zimt 3 Min. dünsten.', 'Skyr in eine Schale geben.', 'Warme Apfelwürfel, Haferflocken und gehackte Mandeln darauf verteilen.', 'Mit Ahornsirup beträufeln.']);
r('avocado_brot_ei', 'Avocado-Brot mit pochiertem Ei', 'fruehstueck', '🥑', 10,
  [['ruchbrot', 80], ['avocado', 60], ['ei', 110], ['tomaten', 60], ['zitrone', 5]],
  ['Wasser mit einem Schuss Essig zum Sieden bringen, Eier 3–4 Min. pochieren.', 'Avocado mit Zitronensaft, Salz und Pfeffer zerdrücken.', 'Brot toasten und mit Avocado bestreichen.', 'Tomatenscheiben und Eier darauflegen.']);
r('vegan_oats', 'Erdnuss-Banane Porridge (vegan)', 'fruehstueck', '🥜', 8,
  [['haferflocken', 60], ['sojamilch', 250], ['protein_vegan', 20], ['banane', 80], ['erdnussbutter', 12]],
  ['Haferflocken mit Sojadrink aufkochen und 3–4 Min. köcheln lassen.', 'Vom Herd nehmen und Proteinpulver einrühren.', 'Mit Bananenscheiben und Erdnussbutter toppen.']);
r('huettenkaese_knaecke', 'Knäckebrot mit Hüttenkäse & Gurke', 'fruehstueck', '🥒', 5,
  [['knaeckebrot', 40], ['huettenkaese', 200], ['gurke', 100], ['tomaten', 80], ['kiwi', 100]],
  ['Knäckebrot mit Hüttenkäse bestreichen.', 'Mit Gurken- und Tomatenscheiben belegen, mit Pfeffer und Schnittlauch würzen.', 'Kiwi als Dessert dazu.']);

// Mittagessen
r('poulet_quinoa_bowl', 'Poulet-Quinoa-Bowl mit Gemüse', 'mittag', '🥗', 25,
  [['poulet_brust', 150], ['quinoa', 70], ['broccoli', 120], ['karotten', 80], ['mais', 40], ['olivenoel', 8], ['zitrone', 10]],
  ['Quinoa gründlich spülen und in der doppelten Menge Salzwasser 15 Min. garen.', 'Broccoli und Rüebli dämpfen.', 'Pouletbrust würzen und in Olivenöl braten, in Streifen schneiden.', 'Alles in einer Schale anrichten, mit Zitronensaft und Mais vollenden.']);
r('linsensalat_feta', 'Linsensalat mit Feta & Randen', 'mittag', '🥙', 20,
  [['linsen_rot', 70], ['randen', 120], ['feta', 40], ['salat', 60], ['baumnuesse', 10], ['olivenoel', 8], ['zitrone', 10]],
  ['Linsen in Salzwasser 8–10 Min. bissfest kochen, abgiessen und abkühlen lassen.', 'Randen würfeln.', 'Dressing aus Olivenöl, Zitrone, Senf, Salz und Pfeffer rühren.', 'Linsen, Randen und Salat mischen, mit Feta und Baumnüssen bestreuen.']);
r('thunfisch_bohnensalat', 'Thunfisch-Bohnen-Salat mit Ruchbrot', 'mittag', '🐟', 10,
  [['thunfisch_dose', 120], ['kidneybohnen', 120], ['mais', 50], ['salat', 60], ['tomaten', 100], ['olivenoel', 8], ['zitrone', 10], ['ruchbrot', 60]],
  ['Bohnen und Mais abspülen und abtropfen lassen.', 'Tomaten würfeln, Salat zupfen.', 'Dressing aus Olivenöl, Zitronensaft, Senf, Salz und Pfeffer rühren.', 'Alles mit dem Thunfisch mischen und mit Ruchbrot servieren.']);
r('tempeh_wok', 'Tempeh-Wok mit Vollkornreis', 'mittag', '🥢', 25,
  [['tempeh', 140], ['vollkornreis', 70], ['peperoni', 100], ['broccoli', 100], ['sojasauce', 15], ['rapsoel', 8]],
  ['Vollkornreis nach Packungsangabe kochen.', 'Tempeh in Würfel schneiden und im Rapsöl knusprig anbraten.', 'Gemüse dazugeben und 4–5 Min. pfannenrühren.', 'Mit Sojasauce, Ingwer und Knoblauch abschmecken, mit Reis servieren.']);
r('truten_wrap', 'Truten-Wrap mit Hummus', 'mittag', '🌯', 10,
  [['wrap', 70], ['trockenfleisch_truten', 80], ['hummus', 40], ['salat', 40], ['tomaten', 80], ['gurke', 60]],
  ['Tortilla kurz in der Pfanne erwärmen.', 'Mit Hummus bestreichen.', 'Mit Salat, Truten-Aufschnitt, Tomaten und Gurke belegen.', 'Fest einrollen und halbieren.']);
r('kichererbsen_curry', 'Kichererbsen-Spinat-Curry', 'mittag', '🍛', 25,
  [['kichererbsen', 200], ['spinat', 100], ['tomaten_passiert', 150], ['kokosmilch', 60], ['reis', 60], ['zwiebel', 40], ['currypaste', 15]],
  ['Reis kochen.', 'Zwiebel andünsten, Currypaste kurz mitrösten.', 'Passierte Tomaten, Kokosmilch und Kichererbsen dazugeben, 10 Min. köcheln.', 'Spinat unterrühren, bis er zusammenfällt.', 'Mit Reis servieren.']);
r('hoernli_gehacktes', 'Hörnli mit Gehacktem & Apfelmus-Salat', 'mittag', '🍝', 25,
  [['hoernli', 80], ['rind_hack', 120], ['zwiebel', 40], ['tomaten_passiert', 100], ['salat', 60], ['emmentaler', 15]],
  ['Hörnli in Salzwasser al dente kochen.', 'Zwiebel und Hackfleisch krümelig anbraten, mit passierten Tomaten ablöschen und 10 Min. köcheln.', 'Hörnli mit dem Gehackten mischen und mit geriebenem Emmentaler bestreuen.', 'Mit grünem Salat servieren – klassisch dazu ein Löffel Apfelmus.']);

// Abendessen
r('forelle_kartoffeln', 'Forelle mit Petersilienkartoffeln', 'abend', '🐠', 25,
  [['forelle', 150], ['kartoffeln', 220], ['rosenkohl', 150], ['butter', 8], ['zitrone', 10]],
  ['Kartoffeln in Salzwasser 20 Min. kochen.', 'Rosenkohl halbieren und 8 Min. dämpfen.', 'Forelle salzen und in Butter je Seite 3 Min. braten.', 'Kartoffeln mit Petersilie schwenken und mit Zitrone servieren.']);
r('gefuellte_peperoni', 'Gefüllte Peperoni mit Quinoa & Mozzarella', 'abend', '🫑', 35,
  [['peperoni', 250], ['quinoa', 50], ['mozzarella', 80], ['tomaten_passiert', 100], ['zucchetti', 80], ['olivenoel', 5]],
  ['Ofen auf 200 °C vorheizen, Quinoa kochen.', 'Zucchetti würfeln, anbraten und mit Quinoa und der Hälfte der Tomaten mischen.', 'Peperoni halbieren, entkernen und füllen.', 'Restliche Tomaten in die Form geben, Peperoni darauf setzen, mit Mozzarella belegen und 20 Min. backen.']);
r('tofu_gemuese_pfanne', 'Knusper-Tofu mit Gemüse & Erdnusssauce', 'abend', '🥜', 25,
  [['tofu', 200], ['broccoli', 120], ['karotten', 80], ['reis', 50], ['erdnussbutter', 15], ['sojasauce', 15], ['rapsoel', 6]],
  ['Reis kochen.', 'Tofu würfeln, trocken tupfen und im Rapsöl rundum knusprig braten.', 'Gemüse 5 Min. mitbraten.', 'Erdnussbutter mit Sojasauce und etwas heissem Wasser glatt rühren und über das Gemüse geben.']);
r('rindsgeschnetzeltes_polenta', 'Rindsgeschnetzeltes mit Polenta', 'abend', '🥩', 25,
  [['rind_huft', 140], ['polenta', 60], ['champignons', 120], ['zwiebel', 40], ['milch', 150], ['rapsoel', 6]],
  ['Milch mit gleich viel Wasser aufkochen, Polenta einrieseln lassen und unter Rühren 10 Min. köcheln.', 'Rindfleisch in Streifen schneiden und portionenweise scharf anbraten, herausnehmen.', 'Zwiebel und Champignons andünsten, Fleisch zurückgeben und kurz erhitzen.', 'Mit Polenta servieren.']);
r('crevetten_zucchetti', 'Crevetten mit Zucchetti-Spaghetti', 'abend', '🦐', 15,
  [['crevetten', 150], ['zucchetti', 300], ['tomaten', 120], ['olivenoel', 8], ['vollkornteigwaren', 40]],
  ['Vollkornteigwaren kochen.', 'Zucchetti mit dem Spiralschneider in Streifen schneiden.', 'Crevetten in Olivenöl mit Knoblauch 2–3 Min. braten.', 'Tomaten und Zucchetti dazugeben, 2 Min. schwenken.', 'Mit den Teigwaren mischen und mit Chili abschmecken.']);
r('ofengemuese_halloumi', 'Ofengemüse mit Kichererbsen & Feta', 'abend', '🥕', 35,
  [['kuerbis', 200], ['kichererbsen', 150], ['zwiebel', 50], ['feta', 50], ['olivenoel', 8], ['salat', 40]],
  ['Ofen auf 210 °C vorheizen.', 'Kürbis und Zwiebel in Spalten schneiden, mit Kichererbsen, Olivenöl, Salz und Paprika mischen.', 'Auf dem Blech 25–30 Min. rösten.', 'Mit zerbröckeltem Feta und etwas Salat servieren.']);
r('seitan_spaetzli', 'Seitan-Gulasch mit Spätzli', 'abend', '🍲', 30,
  [['seitan', 130], ['spaetzli', 150], ['zwiebel', 60], ['peperoni', 100], ['tomaten_passiert', 120], ['rapsoel', 6]],
  ['Seitan in Würfel schneiden und in Rapsöl anbraten.', 'Zwiebeln und Peperoni dazugeben, mit Paprikapulver bestäuben.', 'Mit passierten Tomaten und wenig Wasser ablöschen, 15 Min. schmoren.', 'Spätzli in der Pfanne erwärmen und dazu servieren.']);

// Snacks
r('skyr_beeren', 'Skyr mit Beeren', 'snack', '🫐', 2,
  [['skyr', 200], ['beeren', 100]], ['Skyr in eine Schale geben und mit Beeren toppen.']);
r('edamame_snack', 'Edamame mit Meersalz', 'snack', '🫛', 6,
  [['edamame', 150]], ['Edamame 4–5 Min. in Salzwasser kochen.', 'Abtropfen lassen und mit Meersalz bestreuen.']);
r('apfel_erdnuss', 'Apfelschnitze mit Erdnussbutter', 'snack', '🍏', 3,
  [['apfel', 150], ['erdnussbutter', 15]], ['Apfel in Schnitze schneiden und mit Erdnussbutter servieren.']);
r('huettenkaese_tomate', 'Hüttenkäse mit Cherrytomaten', 'snack', '🍅', 3,
  [['huettenkaese', 150], ['tomaten', 120], ['knaeckebrot', 20]], ['Hüttenkäse mit Pfeffer würzen.', 'Mit Tomaten und Knäckebrot servieren.']);
r('soja_joghurt_nuss', 'Soja-Joghurt mit Nüssen & Datteln (vegan)', 'snack', '🌰', 3,
  [['soja_joghurt', 200], ['baumnuesse', 15], ['datteln', 20]], ['Soja-Joghurt in eine Schale geben.', 'Mit gehackten Baumnüssen und Datteln toppen.']);

export const RECIPES = R;
export const RECIPE_MAP = Object.fromEntries(R.map((x) => [x.id, x]));
export const MEAL_NAMES = { fruehstueck: 'Frühstück', mittag: 'Mittagessen', abend: 'Abendessen', snack: 'Snack' };
