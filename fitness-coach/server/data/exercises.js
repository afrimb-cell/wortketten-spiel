// Übungsdatenbank
// equip: benötigte Geräte (alle erforderlich). Leeres Array = Körpergewicht.
// load: bb=Langhantel, db=Kurzhantel (Gewicht pro Hand), kb=Kettlebell, machine, cable, bw=Körpergewicht, band, time=zeitbasiert
// ratio: Startgewicht als Anteil des Körpergewichts für Anfänger (wird nach Level/Geschlecht skaliert)
// contra: Körperbereiche, bei deren Verletzung die Übung vermieden wird
// anim: Bewegungsmuster für die animierte Übungsdemo
// level: 1=Anfänger, 2=Fortgeschritten, 3=Profi

const E = [];
function ex(o) { E.push({ secondary: [], equip: [], contra: [], alt: [], compound: false, level: 1, prop: null, video: null, ...o }); }

/* ===================== BRUST ===================== */
ex({ id: 'bankdruecken', name: 'Bankdrücken (Langhantel)', cat: 'brust', primary: ['Brust'], secondary: ['Trizeps', 'vordere Schulter'],
  equip: ['barbell', 'bench'], level: 1, anim: 'bench', prop: 'barbell', compound: true, load: 'bb', ratio: 0.45, contra: ['schulter', 'handgelenk'],
  position: 'Rücken flach auf der Bank, Schulterblätter zusammen und nach unten gezogen, Füsse fest am Boden, leichtes Hohlkreuz.',
  steps: ['Stange etwas breiter als schulterbreit greifen.', 'Stange aus der Ablage heben und über die Brust bringen.', 'Kontrolliert zur unteren Brust absenken (ca. 2–3 Sekunden).', 'Ellbogen ca. 45–70° vom Körper weg.', 'Explosiv nach oben drücken, ohne die Ellbogen ganz zu blockieren.'],
  mistakes: ['Stange auf die Brust prallen lassen', 'Gesäss hebt von der Bank ab', 'Ellbogen 90° seitlich abgespreizt', 'Handgelenke nach hinten abgeknickt'],
  alt: ['kh_bankdruecken', 'liegestuetz', 'brustpresse'] });
ex({ id: 'kh_bankdruecken', name: 'Kurzhantel-Bankdrücken', cat: 'brust', primary: ['Brust'], secondary: ['Trizeps', 'vordere Schulter'],
  equip: ['dumbbell', 'bench'], level: 1, anim: 'bench', prop: 'dumbbell', compound: true, load: 'db', ratio: 0.16, contra: ['schulter'],
  position: 'Flach auf der Bank, Kurzhanteln seitlich der Brust, Schulterblätter zurückgezogen.',
  steps: ['Hanteln mit leicht nach innen gedrehten Handflächen über der Brust halten.', 'Langsam absenken, bis die Oberarme leicht unter Bankniveau sind.', 'In einem leichten Bogen nach oben drücken.', 'Oben kurz die Brust anspannen.'],
  mistakes: ['Hanteln oben aneinanderschlagen', 'Zu tiefes Absenken mit Schulterschmerz', 'Unkontrollierte Bewegung'],
  alt: ['bankdruecken', 'liegestuetz', 'brustpresse'] });
ex({ id: 'schraegbank_kh', name: 'Schrägbankdrücken (Kurzhantel)', cat: 'brust', primary: ['obere Brust'], secondary: ['vordere Schulter', 'Trizeps'],
  equip: ['dumbbell', 'bench'], level: 2, anim: 'incline', prop: 'dumbbell', compound: true, load: 'db', ratio: 0.14, contra: ['schulter'],
  position: 'Bank auf 30–45° einstellen, Rücken anlehnen, Füsse fest am Boden.',
  steps: ['Hanteln auf Brusthöhe neben der oberen Brust halten.', 'Nach oben über die Schultern drücken.', 'Kontrolliert zurück absenken.'],
  mistakes: ['Bank zu steil (wird zur Schulterübung)', 'Hohlkreuz übertrieben', 'Ellbogen zu weit abgespreizt'],
  alt: ['kh_bankdruecken', 'schraegbank_lh', 'liegestuetz_erhoeht'] });
ex({ id: 'schraegbank_lh', name: 'Schrägbankdrücken (Langhantel)', cat: 'brust', primary: ['obere Brust'], secondary: ['vordere Schulter', 'Trizeps'],
  equip: ['barbell', 'bench'], level: 2, anim: 'incline', prop: 'barbell', compound: true, load: 'bb', ratio: 0.38, contra: ['schulter'],
  position: 'Schrägbank 30°, Schulterblätter zusammen, Füsse am Boden.',
  steps: ['Stange schulterbreit greifen und ausheben.', 'Zum oberen Brustbereich absenken.', 'Senkrecht nach oben drücken.'],
  mistakes: ['Stange zu weit unten ablegen', 'Gesäss hebt ab', 'Halbe Wiederholungen'],
  alt: ['schraegbank_kh', 'bankdruecken'] });
ex({ id: 'liegestuetz', name: 'Liegestütz', cat: 'brust', primary: ['Brust'], secondary: ['Trizeps', 'Schulter', 'Rumpf'],
  equip: [], level: 1, anim: 'pushup', compound: true, load: 'bw', contra: ['handgelenk', 'schulter'],
  position: 'Hände etwas breiter als schulterbreit, Körper bildet eine gerade Linie von Kopf bis Ferse, Bauch und Gesäss angespannt.',
  steps: ['In die hohe Plank-Position gehen.', 'Ellbogen ca. 45° vom Körper beugen und die Brust Richtung Boden senken.', 'Kurz über dem Boden stoppen.', 'Kraftvoll nach oben drücken.'],
  mistakes: ['Hüfte hängt durch', 'Gesäss zu hoch', 'Kopf nach vorne gestreckt', 'Nur halbe Bewegung'],
  alt: ['liegestuetz_erhoeht', 'kniestuetz', 'kh_bankdruecken'] });
ex({ id: 'kniestuetz', name: 'Knie-Liegestütz', cat: 'brust', primary: ['Brust'], secondary: ['Trizeps', 'Schulter'],
  equip: ['mat'], level: 1, anim: 'pushup_knee', compound: true, load: 'bw', contra: ['handgelenk', 'knie'],
  position: 'Knie auf der Matte, Hände unter den Schultern, Linie von Kopf bis Knie.',
  steps: ['Rumpf anspannen.', 'Brust kontrolliert zum Boden senken.', 'Hochdrücken, bis die Arme fast gestreckt sind.'],
  mistakes: ['Hüfte knickt ein', 'Hände zu weit vorne'],
  alt: ['liegestuetz_erhoeht', 'liegestuetz'] });
ex({ id: 'liegestuetz_erhoeht', name: 'Erhöhte Liegestütz (Hände auf Bank)', cat: 'brust', primary: ['untere Brust'], secondary: ['Trizeps'],
  equip: [], level: 1, anim: 'pushup', compound: true, load: 'bw', contra: ['handgelenk'],
  position: 'Hände auf einer Bank, Stuhl oder Tisch, Körper gerade.',
  steps: ['Brust zur Kante absenken.', 'Ellbogen nah am Körper führen.', 'Wieder hochdrücken.'],
  mistakes: ['Hüfte hängt durch', 'Unstabile Unterlage'],
  alt: ['kniestuetz', 'liegestuetz'] });
ex({ id: 'diamond_pushup', name: 'Enge Liegestütz (Diamond)', cat: 'trizeps', primary: ['Trizeps'], secondary: ['innere Brust'],
  equip: [], level: 2, anim: 'pushup', compound: true, load: 'bw', contra: ['handgelenk', 'ellbogen'],
  position: 'Hände unter der Brust, Daumen und Zeigefinger bilden eine Raute.',
  steps: ['Körper gerade halten.', 'Brust zu den Händen absenken, Ellbogen nah am Körper.', 'Hochdrücken.'],
  mistakes: ['Ellbogen gehen nach aussen', 'Hüfte sackt ab'],
  alt: ['kniestuetz', 'dips_bank'] });
ex({ id: 'fliegende_kh', name: 'Fliegende (Kurzhantel)', cat: 'brust', primary: ['Brust'], secondary: ['vordere Schulter'],
  equip: ['dumbbell', 'bench'], level: 1, anim: 'fly', prop: 'dumbbell', load: 'db', ratio: 0.08, contra: ['schulter'],
  position: 'Flach auf der Bank, Arme leicht gebeugt über der Brust.',
  steps: ['Hanteln in einem weiten Bogen seitlich absenken.', 'Dehnung in der Brust spüren, Ellbogen bleiben leicht gebeugt.', 'Im gleichen Bogen zurückführen.'],
  mistakes: ['Arme zu stark beugen (wird zum Drücken)', 'Zu schwere Gewichte', 'Zu tiefes Absenken'],
  alt: ['kabelzug_crossover', 'butterfly'] });
ex({ id: 'kabelzug_crossover', name: 'Kabelzug-Crossover', cat: 'brust', primary: ['Brust'], secondary: ['vordere Schulter'],
  equip: ['cable'], level: 2, anim: 'fly_stand', prop: 'cable', load: 'cable', ratio: 0.08, contra: ['schulter'],
  position: 'Mittig zwischen den Kabeltürmen, ein Fuss vorne, Oberkörper leicht nach vorne geneigt.',
  steps: ['Griffe mit leicht gebeugten Armen fassen.', 'Hände in einem Bogen vor der Brust zusammenführen.', 'Kurz halten und langsam zurück.'],
  mistakes: ['Schwung aus dem Rücken', 'Arme strecken und beugen'],
  alt: ['fliegende_kh', 'butterfly'] });
ex({ id: 'butterfly', name: 'Butterfly-Maschine', cat: 'brust', primary: ['Brust'], secondary: [],
  equip: ['machine'], level: 1, anim: 'pec_deck', load: 'machine', ratio: 0.25, contra: ['schulter'],
  position: 'Sitz so einstellen, dass die Griffe auf Brusthöhe sind, Rücken fest am Polster.',
  steps: ['Griffe fassen, Ellbogen leicht gebeugt.', 'Arme vor der Brust zusammenführen.', 'Langsam zurück bis zur Dehnung.'],
  mistakes: ['Rücken löst sich vom Polster', 'Gewicht fallen lassen'],
  alt: ['fliegende_kh', 'kabelzug_crossover'] });
ex({ id: 'brustpresse', name: 'Brustpresse (Maschine)', cat: 'brust', primary: ['Brust'], secondary: ['Trizeps', 'vordere Schulter'],
  equip: ['machine'], level: 1, anim: 'chest_press', load: 'machine', ratio: 0.45, compound: true, contra: ['schulter'],
  position: 'Sitzhöhe so, dass die Griffe auf mittlerer Brusthöhe sind.',
  steps: ['Griffe fassen, Schulterblätter zurück.', 'Nach vorne drücken bis die Arme fast gestreckt sind.', 'Kontrolliert zurückführen.'],
  mistakes: ['Schultern nach vorne ziehen', 'Ellbogen durchstrecken'],
  alt: ['bankdruecken', 'liegestuetz'] });
ex({ id: 'dips', name: 'Dips (Barren)', cat: 'brust', primary: ['untere Brust', 'Trizeps'], secondary: ['vordere Schulter'],
  equip: ['dip_bar'], level: 2, anim: 'dips', compound: true, load: 'bw', contra: ['schulter', 'ellbogen'],
  position: 'Am Barren stützen, Arme gestreckt, Oberkörper leicht nach vorne geneigt.',
  steps: ['Ellbogen beugen und den Körper absenken, bis die Oberarme parallel zum Boden sind.', 'Kraftvoll wieder hochdrücken.'],
  mistakes: ['Zu tief absenken', 'Schultern hochziehen', 'Schwingen'],
  alt: ['dips_bank', 'liegestuetz'] });

/* ===================== RÜCKEN ===================== */
ex({ id: 'klimmzug', name: 'Klimmzug', cat: 'ruecken', primary: ['Latissimus'], secondary: ['Bizeps', 'hinterer Deltamuskel', 'Rumpf'],
  equip: ['pullup_bar'], level: 2, anim: 'pullup', prop: 'pullbar', compound: true, load: 'bw', contra: ['schulter', 'ellbogen'],
  position: 'Schulterbreiter Obergriff, Arme gestreckt hängend, Rumpf angespannt.',
  steps: ['Schulterblätter nach unten ziehen.', 'Brust Richtung Stange ziehen, bis das Kinn über der Stange ist.', 'Kontrolliert ganz ablassen.'],
  mistakes: ['Schwung mit den Beinen (Kipping)', 'Nur halbe Wiederholungen', 'Schultern hochziehen'],
  alt: ['latzug', 'negativ_klimmzug', 'band_klimmzug'] });
ex({ id: 'negativ_klimmzug', name: 'Negative Klimmzüge', cat: 'ruecken', primary: ['Latissimus'], secondary: ['Bizeps'],
  equip: ['pullup_bar'], level: 1, anim: 'pullup', prop: 'pullbar', compound: true, load: 'bw', contra: ['schulter', 'ellbogen'],
  position: 'Mit Hilfe eines Stuhls/Sprungs in die obere Position kommen (Kinn über der Stange).',
  steps: ['Obere Position halten.', 'Langsam über 3–5 Sekunden ablassen.', 'Wieder hochsteigen und wiederholen.'],
  mistakes: ['Zu schnell fallen lassen', 'Schultern locker lassen'],
  alt: ['latzug', 'band_klimmzug', 'tisch_rudern'] });
ex({ id: 'band_klimmzug', name: 'Klimmzug mit Widerstandsband', cat: 'ruecken', primary: ['Latissimus'], secondary: ['Bizeps'],
  equip: ['pullup_bar', 'band'], level: 1, anim: 'pullup', prop: 'pullbar', compound: true, load: 'bw', contra: ['schulter'],
  position: 'Band an der Stange befestigen, Knie oder Fuss ins Band stellen.',
  steps: ['Schulterbreit greifen.', 'Mit Unterstützung des Bandes hochziehen.', 'Langsam ablassen.'],
  mistakes: ['Schwung', 'Ungenügende Bewegungsamplitude'],
  alt: ['negativ_klimmzug', 'latzug'] });
ex({ id: 'latzug', name: 'Latziehen (Kabelzug)', cat: 'ruecken', primary: ['Latissimus'], secondary: ['Bizeps', 'Rhomboiden'],
  equip: ['cable'], level: 1, anim: 'pulldown', prop: 'cable_top', compound: true, load: 'cable', ratio: 0.5, contra: ['schulter'],
  position: 'Aufrecht sitzen, Oberschenkel unter dem Polster fixiert, Stange breit greifen.',
  steps: ['Brust heraus, leicht nach hinten lehnen.', 'Stange zur oberen Brust ziehen, Ellbogen nach unten führen.', 'Kontrolliert nach oben zurückführen.'],
  mistakes: ['Stange hinter den Nacken ziehen', 'Starkes Zurücklehnen mit Schwung', 'Schultern hochziehen'],
  alt: ['klimmzug', 'band_latzug'] });
ex({ id: 'band_latzug', name: 'Latziehen mit Band', cat: 'ruecken', primary: ['Latissimus'], secondary: ['Bizeps'],
  equip: ['band'], level: 1, anim: 'pulldown', compound: true, load: 'band', contra: [],
  position: 'Band oben (z. B. an Tür) befestigen, kniend oder sitzend.',
  steps: ['Band mit gestreckten Armen fassen.', 'Ellbogen nach unten zu den Hüften ziehen.', 'Langsam zurück.'],
  mistakes: ['Schultern hochziehen', 'Ruckartige Bewegung'],
  alt: ['latzug', 'klimmzug'] });
ex({ id: 'langhantelrudern', name: 'Langhantelrudern', cat: 'ruecken', primary: ['mittlerer Rücken', 'Latissimus'], secondary: ['Bizeps', 'hinterer Deltamuskel', 'unterer Rücken'],
  equip: ['barbell'], level: 2, anim: 'row', prop: 'barbell', compound: true, load: 'bb', ratio: 0.4, contra: ['ruecken'],
  position: 'Hüftbreiter Stand, Knie leicht gebeugt, Oberkörper ca. 45° vorgebeugt, Rücken gerade.',
  steps: ['Stange schulterbreit greifen.', 'Zum Bauchnabel ziehen, Schulterblätter zusammen.', 'Kontrolliert ablassen.'],
  mistakes: ['Runder Rücken', 'Oberkörper richtet sich auf', 'Schwung aus der Hüfte'],
  alt: ['kh_rudern', 'kabelrudern', 'tisch_rudern'] });
ex({ id: 'kh_rudern', name: 'Einarmiges Kurzhantelrudern', cat: 'ruecken', primary: ['Latissimus', 'mittlerer Rücken'], secondary: ['Bizeps'],
  equip: ['dumbbell'], level: 1, anim: 'row', prop: 'dumbbell', compound: true, load: 'db', ratio: 0.2, contra: [],
  position: 'Eine Hand und ein Knie auf der Bank (oder Hand auf Oberschenkel), Rücken waagrecht und gerade.',
  steps: ['Hantel mit gestrecktem Arm hängen lassen.', 'Ellbogen nah am Körper zur Hüfte ziehen.', 'Langsam ablassen. Seite wechseln.'],
  mistakes: ['Oberkörper verdrehen', 'Schulter hochziehen', 'Zu schweres Gewicht'],
  alt: ['langhantelrudern', 'kabelrudern', 'band_rudern'] });
ex({ id: 'kabelrudern', name: 'Rudern am Kabelzug (sitzend)', cat: 'ruecken', primary: ['mittlerer Rücken'], secondary: ['Latissimus', 'Bizeps'],
  equip: ['cable'], level: 1, anim: 'cable_row', prop: 'cable', compound: true, load: 'cable', ratio: 0.45, contra: [],
  position: 'Aufrecht auf der Bank sitzen, Füsse an der Fussplatte, Knie leicht gebeugt, V-Griff (enger Griff) fassen.',
  steps: ['Griff mit gestreckten Armen fassen.', 'Zum Bauch ziehen, Brust raus, Schulterblätter zusammen.', 'Kontrolliert nach vorne lassen.'],
  mistakes: ['Mit dem Oberkörper schwingen', 'Runder Rücken'],
  alt: ['kh_rudern', 'langhantelrudern', 'band_rudern'] });
ex({ id: 'rudermaschine', name: 'Rudermaschine mit Brustpolster', cat: 'ruecken', primary: ['mittlerer Rücken', 'Latissimus'], secondary: ['Bizeps', 'hinterer Deltamuskel'],
  equip: ['machine'], level: 1, anim: 'row_machine', compound: true, load: 'machine', ratio: 0.4, contra: [],
  position: 'Sitz so einstellen, dass die Griffe auf Brusthöhe sind. Brust fest am Polster, Füsse flach am Boden. Gewicht mit dem Stift am Gewichtsblock wählen.',
  steps: ['Griffe mit gestreckten Armen fassen, Schultern tief.', 'Ellbogen eng am Körper nach hinten ziehen, Schulterblätter zusammen.', 'Kurz halten, dann die Arme langsam nach vorne strecken.'],
  mistakes: ['Brust löst sich vom Polster', 'Schultern hochziehen', 'Gewicht zurückschnellen lassen'],
  alt: ['kabelrudern', 'kh_rudern', 'langhantelrudern'] });
ex({ id: 'latzug_maschine', name: 'Latziehen an der Maschine (fixe Griffe)', cat: 'ruecken', primary: ['Latissimus'], secondary: ['Bizeps', 'Rhomboiden'],
  equip: ['machine'], level: 1, anim: 'pulldown_machine', compound: true, load: 'machine', ratio: 0.45, contra: ['schulter'],
  position: 'Sitzhöhe so einstellen, dass die Oberschenkel satt unter dem Polster liegen und die Griffe gerade noch erreichbar sind.',
  steps: ['Griffe mit gestreckten Armen fassen, Brust heraus.', 'Ellbogen nach unten und hinten zur Hüfte ziehen, bis die Hände auf Brusthöhe sind.', 'Langsam nach oben zurückführen, bis die Arme gestreckt sind.'],
  mistakes: ['Mit dem Oberkörper nach hinten schwingen', 'Schultern zu den Ohren ziehen', 'Halbe Bewegung'],
  alt: ['latzug', 'klimmzug', 'band_latzug'] });
ex({ id: 'band_rudern', name: 'Rudern mit Widerstandsband', cat: 'ruecken', primary: ['mittlerer Rücken'], secondary: ['Bizeps'],
  equip: ['band'], level: 1, anim: 'row_seated', compound: true, load: 'band', contra: [],
  position: 'Sitzend, Band um die Füsse gelegt, Rücken gerade.',
  steps: ['Band mit gestreckten Armen fassen.', 'Ellbogen nach hinten ziehen.', 'Langsam zurück.'],
  mistakes: ['Runder Rücken', 'Schultern hochziehen'],
  alt: ['kabelrudern', 'kh_rudern'] });
ex({ id: 'tisch_rudern', name: 'Rudern unter dem Tisch (Inverted Row)', cat: 'ruecken', primary: ['mittlerer Rücken'], secondary: ['Bizeps', 'Rumpf'],
  equip: [], level: 1, anim: 'inverted_row', compound: true, load: 'bw', contra: [],
  position: 'Unter einem stabilen Tisch (oder Stange) liegen, Kante greifen, Körper gerade.',
  steps: ['Brust zur Tischkante ziehen.', 'Schulterblätter zusammenpressen.', 'Langsam ablassen.'],
  mistakes: ['Hüfte hängt', 'Instabiler Tisch – Sicherheit prüfen!'],
  alt: ['kh_rudern', 'band_rudern'] });
ex({ id: 'kreuzheben', name: 'Kreuzheben', cat: 'ruecken', primary: ['unterer Rücken', 'Gesäss', 'hintere Oberschenkel'], secondary: ['Trapez', 'Unterarme', 'Quadrizeps'],
  equip: ['barbell'], level: 2, anim: 'deadlift', prop: 'barbell', compound: true, load: 'bb', ratio: 0.75, contra: ['ruecken'],
  position: 'Hüftbreiter Stand, Stange über der Fussmitte, Rücken neutral, Brust raus.',
  steps: ['Stange knapp ausserhalb der Beine greifen.', 'Bauch anspannen, Rücken gerade.', 'Aus den Beinen hochdrücken, Stange nah am Körper.', 'Oben Hüfte strecken (nicht überstrecken).', 'Kontrolliert über die Hüftbeuge absenken.'],
  mistakes: ['Runder Rücken', 'Stange weit vom Körper', 'Hüfte schiesst zuerst hoch', 'Oben überstrecken'],
  alt: ['rumaenisches_kh', 'kb_swing', 'hyperextension'] });
ex({ id: 'hyperextension', name: 'Hyperextension (Rückenstrecker)', cat: 'ruecken', primary: ['unterer Rücken'], secondary: ['Gesäss', 'hintere Oberschenkel'],
  equip: ['machine'], level: 1, anim: 'hyperext', load: 'bw', contra: [],
  position: 'Hüfte auf dem Polster, Füsse fixiert, Arme vor der Brust.',
  steps: ['Oberkörper langsam absenken.', 'Bis zur Linie mit den Beinen hochkommen.', 'Nicht überstrecken.'],
  mistakes: ['Ins Hohlkreuz überstrecken', 'Schwung'],
  alt: ['superman', 'glute_bridge'] });
ex({ id: 'superman', name: 'Superman', cat: 'ruecken', primary: ['unterer Rücken'], secondary: ['Gesäss', 'Schulter'],
  equip: ['mat'], level: 1, anim: 'superman', load: 'bw', contra: [],
  position: 'Bauchlage, Arme nach vorne gestreckt.',
  steps: ['Arme und Beine gleichzeitig leicht anheben.', '2 Sekunden halten.', 'Langsam absenken.'],
  mistakes: ['Kopf in den Nacken', 'Zu hoch heben'],
  alt: ['hyperextension', 'vierfuessler'] });
ex({ id: 'face_pull', name: 'Face Pulls', cat: 'schultern', primary: ['hinterer Deltamuskel'], secondary: ['oberer Rücken', 'Rotatorenmanschette'],
  equip: ['cable'], level: 1, anim: 'facepull', prop: 'cable', load: 'cable', ratio: 0.15, contra: [],
  position: 'Kabel auf Augenhöhe, Seil-Griff, stabiler Stand.',
  steps: ['Seil zum Gesicht ziehen, Ellbogen hoch.', 'Hände am Ende nach aussen drehen.', 'Langsam zurück.'],
  mistakes: ['Zu schweres Gewicht', 'Ellbogen zu tief'],
  alt: ['band_pull_apart', 'reverse_fly'] });
ex({ id: 'band_pull_apart', name: 'Band Pull-Aparts', cat: 'schultern', primary: ['hinterer Deltamuskel'], secondary: ['oberer Rücken'],
  equip: ['band'], level: 1, anim: 'pullapart', load: 'band', contra: [],
  position: 'Aufrecht stehen, Band schulterbreit vor dem Körper halten.',
  steps: ['Arme gestreckt seitlich auseinanderziehen.', 'Schulterblätter zusammen.', 'Kontrolliert zurück.'],
  mistakes: ['Schultern hochziehen', 'Hohlkreuz'],
  alt: ['face_pull', 'reverse_fly'] });

/* ===================== SCHULTERN ===================== */
ex({ id: 'schulterdruecken_kh', name: 'Schulterdrücken (Kurzhantel)', cat: 'schultern', primary: ['vordere/seitliche Schulter'], secondary: ['Trizeps', 'oberer Trapez'],
  equip: ['dumbbell'], level: 1, anim: 'ohp', prop: 'dumbbell', compound: true, load: 'db', ratio: 0.12, contra: ['schulter'],
  position: 'Aufrecht sitzend oder stehend, Hanteln auf Schulterhöhe, Rumpf angespannt.',
  steps: ['Hanteln über den Kopf drücken.', 'Oben nicht blockieren.', 'Kontrolliert auf Schulterhöhe absenken.'],
  mistakes: ['Hohlkreuz', 'Ellbogen zu weit hinten', 'Halbe Bewegung'],
  alt: ['schulterdruecken_lh', 'pike_pushup', 'schulterpresse'] });
ex({ id: 'schulterdruecken_lh', name: 'Military Press (Langhantel)', cat: 'schultern', primary: ['vordere Schulter'], secondary: ['Trizeps', 'Rumpf'],
  equip: ['barbell'], level: 2, anim: 'ohp', prop: 'barbell', compound: true, load: 'bb', ratio: 0.3, contra: ['schulter', 'ruecken'],
  position: 'Stehend, Stange auf der oberen Brust, Gesäss und Bauch angespannt.',
  steps: ['Stange senkrecht nach oben drücken, Kopf leicht zurück.', 'Oben Kopf unter die Stange bringen.', 'Kontrolliert zur Brust zurück.'],
  mistakes: ['Starkes Hohlkreuz', 'Schwung aus den Beinen'],
  alt: ['schulterdruecken_kh', 'schulterpresse'] });
ex({ id: 'schulterpresse', name: 'Schulterpresse (Maschine)', cat: 'schultern', primary: ['vordere Schulter'], secondary: ['Trizeps'],
  equip: ['machine'], level: 1, anim: 'shoulder_press_machine', compound: true, load: 'machine', ratio: 0.3, contra: ['schulter'],
  position: 'Sitz so einstellen, dass die Griffe auf Schulterhöhe sind.',
  steps: ['Griffe nach oben drücken.', 'Langsam zurückführen.'],
  mistakes: ['Rücken löst sich vom Polster'],
  alt: ['schulterdruecken_kh'] });
ex({ id: 'pike_pushup', name: 'Pike-Liegestütz', cat: 'schultern', primary: ['vordere Schulter'], secondary: ['Trizeps'],
  equip: [], level: 2, anim: 'pike', compound: true, load: 'bw', contra: ['schulter', 'handgelenk'],
  position: 'Umgekehrte V-Position, Gesäss hoch, Hände schulterbreit.',
  steps: ['Kopf zwischen den Händen Richtung Boden senken.', 'Wieder hochdrücken.'],
  mistakes: ['Hüfte sinkt ab', 'Ellbogen zu weit nach aussen'],
  alt: ['schulterdruecken_kh', 'liegestuetz'] });
ex({ id: 'seitheben', name: 'Seitheben (Kurzhantel)', cat: 'schultern', primary: ['seitliche Schulter'], secondary: ['Trapez'],
  equip: ['dumbbell'], level: 1, anim: 'lateral', prop: 'dumbbell', load: 'db', ratio: 0.06, contra: ['schulter'],
  position: 'Aufrecht stehen, Hanteln seitlich, Ellbogen leicht gebeugt.',
  steps: ['Arme seitlich bis auf Schulterhöhe heben.', 'Kleiner Finger leicht höher als der Daumen.', 'Langsam absenken.'],
  mistakes: ['Schwung', 'Schultern hochziehen', 'Über Schulterhöhe heben'],
  alt: ['seitheben_kabel', 'band_seitheben'] });
ex({ id: 'seitheben_kabel', name: 'Seitheben am Kabel', cat: 'schultern', primary: ['seitliche Schulter'], secondary: [],
  equip: ['cable'], level: 2, anim: 'lateral', prop: 'cable', load: 'cable', ratio: 0.05, contra: ['schulter'],
  position: 'Seitlich zum Kabelturm, Griff unten mit der entfernten Hand.',
  steps: ['Arm seitlich bis Schulterhöhe heben.', 'Langsam absenken.'],
  mistakes: ['Oberkörper neigen', 'Schwung'],
  alt: ['seitheben'] });
ex({ id: 'band_seitheben', name: 'Seitheben mit Band', cat: 'schultern', primary: ['seitliche Schulter'], secondary: [],
  equip: ['band'], level: 1, anim: 'lateral', load: 'band', contra: ['schulter'],
  position: 'Auf das Band stehen, Enden seitlich halten.',
  steps: ['Arme seitlich heben.', 'Langsam ablassen.'],
  mistakes: ['Schultern hochziehen'],
  alt: ['seitheben'] });
ex({ id: 'frontheben', name: 'Frontheben', cat: 'schultern', primary: ['vordere Schulter'], secondary: [],
  equip: ['dumbbell'], level: 1, anim: 'front_raise', prop: 'dumbbell', load: 'db', ratio: 0.06, contra: ['schulter'],
  position: 'Aufrecht, Hanteln vor den Oberschenkeln.',
  steps: ['Arme gestreckt nach vorne bis Schulterhöhe heben.', 'Langsam absenken.'],
  mistakes: ['Schwung aus dem Rücken'],
  alt: ['schulterdruecken_kh'] });
ex({ id: 'reverse_fly', name: 'Reverse Flys (vorgebeugt)', cat: 'schultern', primary: ['hinterer Deltamuskel'], secondary: ['Rhomboiden'],
  equip: ['dumbbell'], level: 1, anim: 'reverse_fly', prop: 'dumbbell', load: 'db', ratio: 0.05, contra: ['ruecken'],
  position: 'Vorgebeugt (ca. 60°), Rücken gerade, Hanteln hängen unter der Brust.',
  steps: ['Arme mit leicht gebeugten Ellbogen seitlich heben.', 'Schulterblätter zusammen.', 'Langsam absenken.'],
  mistakes: ['Schwung', 'Runder Rücken'],
  alt: ['face_pull', 'band_pull_apart'] });
ex({ id: 'shrugs', name: 'Schulterheben (Shrugs)', cat: 'schultern', primary: ['Trapez'], secondary: [],
  equip: ['dumbbell'], level: 1, anim: 'shrug', prop: 'dumbbell', load: 'db', ratio: 0.25, contra: ['nacken'],
  position: 'Aufrecht, Hanteln seitlich.',
  steps: ['Schultern gerade nach oben ziehen.', '1 Sekunde halten.', 'Langsam ablassen.'],
  mistakes: ['Schultern kreisen', 'Kopf nach vorne'],
  alt: ['face_pull'] });

/* ===================== BIZEPS ===================== */
ex({ id: 'kh_curl', name: 'Bizepscurl (Kurzhantel)', cat: 'bizeps', primary: ['Bizeps'], secondary: ['Unterarme'],
  equip: ['dumbbell'], level: 1, anim: 'curl', prop: 'dumbbell', load: 'db', ratio: 0.1, contra: ['ellbogen'],
  position: 'Aufrecht, Ellbogen nah am Körper, Handflächen nach vorne.',
  steps: ['Hanteln nach oben beugen, Ellbogen bleiben fix.', 'Oben Bizeps anspannen.', 'Langsam (2–3 s) absenken.'],
  mistakes: ['Schwung aus dem Rücken', 'Ellbogen wandern nach vorne', 'Nicht ganz strecken'],
  alt: ['lh_curl', 'hammer_curl', 'band_curl'] });
ex({ id: 'lh_curl', name: 'Langhantel-Curl', cat: 'bizeps', primary: ['Bizeps'], secondary: ['Unterarme'],
  equip: ['barbell'], level: 1, anim: 'curl', prop: 'barbell', load: 'bb', ratio: 0.22, contra: ['ellbogen', 'handgelenk'],
  position: 'Schulterbreiter Untergriff, aufrecht stehend.',
  steps: ['Stange zur Brust beugen.', 'Langsam absenken.'],
  mistakes: ['Hohlkreuz', 'Schwung'],
  alt: ['kh_curl', 'kabel_curl'] });
ex({ id: 'hammer_curl', name: 'Hammer-Curl', cat: 'bizeps', primary: ['Brachialis', 'Bizeps'], secondary: ['Unterarme'],
  equip: ['dumbbell'], level: 1, anim: 'curl', prop: 'dumbbell', load: 'db', ratio: 0.11, contra: ['ellbogen'],
  position: 'Neutraler Griff (Daumen oben), Ellbogen am Körper.',
  steps: ['Hanteln nach oben beugen.', 'Langsam absenken.'],
  mistakes: ['Schwung', 'Ellbogen bewegen sich'],
  alt: ['kh_curl', 'band_curl'] });
ex({ id: 'konzentrationscurl', name: 'Konzentrationscurl', cat: 'bizeps', primary: ['Bizeps'], secondary: [],
  equip: ['dumbbell', 'bench'], level: 2, anim: 'curl', prop: 'dumbbell', load: 'db', ratio: 0.07, contra: ['ellbogen'],
  position: 'Sitzend, Ellbogen an der Innenseite des Oberschenkels abstützen.',
  steps: ['Hantel zur Schulter beugen.', 'Oben anspannen.', 'Langsam ablassen.'],
  mistakes: ['Oberkörper bewegt mit'],
  alt: ['kh_curl'] });
ex({ id: 'kabel_curl', name: 'Bizepscurl am Kabel', cat: 'bizeps', primary: ['Bizeps'], secondary: [],
  equip: ['cable'], level: 1, anim: 'curl', prop: 'cable', load: 'cable', ratio: 0.15, contra: ['ellbogen'],
  position: 'Vor dem unteren Kabelzug stehen, Stange im Untergriff.',
  steps: ['Zur Brust beugen.', 'Langsam zurück.'],
  mistakes: ['Ellbogen nach vorne'],
  alt: ['kh_curl'] });
ex({ id: 'band_curl', name: 'Bizepscurl mit Band', cat: 'bizeps', primary: ['Bizeps'], secondary: [],
  equip: ['band'], level: 1, anim: 'curl', load: 'band', contra: ['ellbogen'],
  position: 'Auf dem Band stehen, Enden im Untergriff.',
  steps: ['Hände zu den Schultern beugen.', 'Langsam zurück.'],
  mistakes: ['Schwung'],
  alt: ['kh_curl'] });
ex({ id: 'chinup', name: 'Chin-Up (Untergriff-Klimmzug)', cat: 'bizeps', primary: ['Bizeps', 'Latissimus'], secondary: [],
  equip: ['pullup_bar'], level: 2, anim: 'pullup', prop: 'pullbar', compound: true, load: 'bw', contra: ['ellbogen', 'schulter'],
  position: 'Schulterbreiter Untergriff, hängend.',
  steps: ['Kinn über die Stange ziehen.', 'Langsam ablassen.'],
  mistakes: ['Kipping', 'Halbe Bewegung'],
  alt: ['negativ_klimmzug', 'kh_curl'] });

/* ===================== TRIZEPS ===================== */
ex({ id: 'trizepsdruecken_kabel', name: 'Trizepsdrücken am Kabel', cat: 'trizeps', primary: ['Trizeps'], secondary: [],
  equip: ['cable'], level: 1, anim: 'pushdown', prop: 'cable_top', load: 'cable', ratio: 0.2, contra: ['ellbogen'],
  position: 'Vor dem oberen Kabelzug, Ellbogen am Körper, leichte Vorneigung.',
  steps: ['Seil/Stange nach unten drücken bis die Arme gestreckt sind.', 'Unten anspannen.', 'Langsam bis ca. 90° zurück.'],
  mistakes: ['Ellbogen wandern', 'Oberkörper hilft mit'],
  alt: ['ueberkopf_trizeps', 'band_pushdown', 'dips_bank'] });
ex({ id: 'ueberkopf_trizeps', name: 'Trizepsstrecken über Kopf (Kurzhantel)', cat: 'trizeps', primary: ['Trizeps (langer Kopf)'], secondary: [],
  equip: ['dumbbell'], level: 1, anim: 'overhead_ext', prop: 'dumbbell', load: 'db', ratio: 0.15, contra: ['ellbogen', 'schulter'],
  position: 'Sitzend oder stehend, eine Hantel mit beiden Händen über dem Kopf.',
  steps: ['Hantel hinter den Kopf absenken, Ellbogen zeigen nach oben.', 'Wieder nach oben strecken.'],
  mistakes: ['Ellbogen gehen weit auseinander', 'Hohlkreuz'],
  alt: ['trizepsdruecken_kabel', 'skullcrusher'] });
ex({ id: 'skullcrusher', name: 'French Press / Skullcrusher', cat: 'trizeps', primary: ['Trizeps'], secondary: [],
  equip: ['barbell', 'bench'], level: 2, anim: 'skullcrusher', prop: 'barbell', load: 'bb', ratio: 0.2, contra: ['ellbogen'],
  position: 'Rückenlage auf der Bank, Stange über der Brust, enger Griff.',
  steps: ['Nur die Ellbogen beugen und die Stange zur Stirn senken.', 'Wieder strecken.'],
  mistakes: ['Ellbogen öffnen sich', 'Oberarm bewegt sich mit'],
  alt: ['ueberkopf_trizeps', 'trizepsdruecken_kabel'] });
ex({ id: 'dips_bank', name: 'Bank-Dips', cat: 'trizeps', primary: ['Trizeps'], secondary: ['vordere Schulter'],
  equip: [], level: 1, anim: 'bench_dips', load: 'bw', contra: ['schulter', 'handgelenk'],
  position: 'Hände hinter dem Körper auf Bank/Stuhl, Beine ausgestreckt oder gebeugt.',
  steps: ['Ellbogen nach hinten beugen und Gesäss absenken.', 'Bis ca. 90° im Ellbogen.', 'Hochdrücken.'],
  mistakes: ['Zu tief (Schulterbelastung)', 'Ellbogen nach aussen'],
  alt: ['diamond_pushup', 'trizepsdruecken_kabel'] });
ex({ id: 'band_pushdown', name: 'Trizepsdrücken mit Band', cat: 'trizeps', primary: ['Trizeps'], secondary: [],
  equip: ['band'], level: 1, anim: 'pushdown', load: 'band', contra: ['ellbogen'],
  position: 'Band oben befestigen, Ellbogen am Körper.',
  steps: ['Nach unten strecken.', 'Langsam zurück.'],
  mistakes: ['Ellbogen bewegen sich'],
  alt: ['trizepsdruecken_kabel'] });
ex({ id: 'kickback', name: 'Trizeps-Kickbacks', cat: 'trizeps', primary: ['Trizeps'], secondary: [],
  equip: ['dumbbell'], level: 1, anim: 'kickback', prop: 'dumbbell', load: 'db', ratio: 0.05, contra: ['ellbogen'],
  position: 'Vorgebeugt, Oberarm parallel zum Boden, Ellbogen 90°.',
  steps: ['Unterarm nach hinten strecken.', 'Kurz halten.', 'Langsam zurück.'],
  mistakes: ['Oberarm sinkt ab', 'Schwung'],
  alt: ['trizepsdruecken_kabel', 'ueberkopf_trizeps'] });
ex({ id: 'enges_bankdruecken', name: 'Enges Bankdrücken', cat: 'trizeps', primary: ['Trizeps'], secondary: ['Brust'],
  equip: ['barbell', 'bench'], level: 2, anim: 'bench', prop: 'barbell', compound: true, load: 'bb', ratio: 0.38, contra: ['handgelenk', 'ellbogen'],
  position: 'Wie Bankdrücken, Griff schulterbreit.',
  steps: ['Stange zur unteren Brust senken, Ellbogen nah am Körper.', 'Hochdrücken.'],
  mistakes: ['Zu enger Griff (Handgelenkbelastung)'],
  alt: ['diamond_pushup', 'dips'] });

/* ===================== BAUCH ===================== */
ex({ id: 'plank', name: 'Unterarmstütz (Plank)', cat: 'bauch', primary: ['gerader & querer Bauchmuskel'], secondary: ['Schulter', 'Gesäss'],
  equip: ['mat'], level: 1, anim: 'plank', load: 'time', contra: [],
  position: 'Unterarme unter den Schultern, Körper gerade von Kopf bis Ferse.',
  steps: ['Bauch und Gesäss anspannen.', 'Position halten, ruhig weiteratmen.', 'Blick zum Boden.'],
  mistakes: ['Hüfte hängt durch', 'Gesäss zu hoch', 'Luft anhalten'],
  alt: ['seitstuetz', 'deadbug'] });
ex({ id: 'seitstuetz', name: 'Seitstütz', cat: 'bauch', primary: ['seitliche Bauchmuskeln'], secondary: ['Gesäss', 'Schulter'],
  equip: ['mat'], level: 1, anim: 'side_plank', load: 'time', contra: ['schulter'],
  position: 'Seitlich auf dem Unterarm, Beine gestreckt übereinander.',
  steps: ['Hüfte anheben bis der Körper eine Linie bildet.', 'Halten, dann Seite wechseln.'],
  mistakes: ['Hüfte sinkt', 'Schulter hochgezogen'],
  alt: ['plank'] });
ex({ id: 'crunch', name: 'Crunches', cat: 'bauch', primary: ['gerader Bauchmuskel'], secondary: [],
  equip: ['mat'], level: 1, anim: 'crunch', load: 'bw', contra: ['nacken'],
  position: 'Rückenlage, Knie gebeugt, Hände an den Schläfen.',
  steps: ['Schultern einrollen und vom Boden heben.', 'Bauch anspannen, ausatmen.', 'Langsam ablegen.'],
  mistakes: ['Am Nacken ziehen', 'Schwung'],
  alt: ['deadbug', 'plank'] });
ex({ id: 'beinheben', name: 'Beinheben liegend', cat: 'bauch', primary: ['unterer Bauch'], secondary: ['Hüftbeuger'],
  equip: ['mat'], level: 1, anim: 'leg_raise', load: 'bw', contra: ['ruecken'],
  position: 'Rückenlage, Hände neben dem Gesäss, unterer Rücken am Boden.',
  steps: ['Gestreckte Beine bis ca. 90° anheben.', 'Langsam absenken, ohne den Boden zu berühren.'],
  mistakes: ['Hohlkreuz', 'Schwung'],
  alt: ['deadbug', 'crunch'] });
ex({ id: 'haengendes_beinheben', name: 'Hängendes Beinheben', cat: 'bauch', primary: ['unterer Bauch'], secondary: ['Hüftbeuger', 'Griffkraft'],
  equip: ['pullup_bar'], level: 3, anim: 'hanging_leg_raise', prop: 'pullbar', load: 'bw', contra: ['schulter'],
  position: 'An der Klimmzugstange hängen.',
  steps: ['Beine (gestreckt oder gebeugt) nach oben ziehen.', 'Becken leicht einrollen.', 'Kontrolliert absenken.'],
  mistakes: ['Schwingen'],
  alt: ['beinheben'] });
ex({ id: 'deadbug', name: 'Dead Bug', cat: 'bauch', primary: ['querer Bauchmuskel'], secondary: ['Hüftbeuger'],
  equip: ['mat'], level: 1, anim: 'deadbug', load: 'bw', contra: [],
  position: 'Rückenlage, Arme nach oben, Knie 90° gebeugt über der Hüfte.',
  steps: ['Gegengleich Arm und Bein strecken.', 'Unterer Rücken bleibt am Boden.', 'Seite wechseln.'],
  mistakes: ['Hohlkreuz', 'Zu schnell'],
  alt: ['plank', 'crunch'] });
ex({ id: 'russian_twist', name: 'Russian Twist', cat: 'bauch', primary: ['seitliche Bauchmuskeln'], secondary: [],
  equip: ['mat'], level: 2, anim: 'twist', load: 'bw', contra: ['ruecken'],
  position: 'Sitzend, Oberkörper leicht zurückgelehnt, Füsse vom Boden (oder am Boden).',
  steps: ['Oberkörper abwechselnd nach links und rechts drehen.', 'Rücken gerade halten.'],
  mistakes: ['Runder Rücken', 'Nur Arme bewegen'],
  alt: ['seitstuetz'] });
ex({ id: 'mountain_climber', name: 'Mountain Climbers', cat: 'bauch', primary: ['Bauch'], secondary: ['Schulter', 'Hüftbeuger', 'Herz-Kreislauf'],
  equip: [], level: 1, anim: 'mountain', load: 'time', contra: ['handgelenk'],
  position: 'Hohe Plank-Position.',
  steps: ['Abwechselnd die Knie schnell zur Brust ziehen.', 'Hüfte bleibt tief.'],
  mistakes: ['Gesäss zu hoch'],
  alt: ['plank'] });
ex({ id: 'ab_rollout', name: 'Ab-Rollout', cat: 'bauch', primary: ['gerader Bauchmuskel'], secondary: ['Latissimus'],
  equip: ['ab_wheel'], level: 3, anim: 'rollout', load: 'bw', contra: ['ruecken', 'schulter'],
  position: 'Kniend, Hände am Bauchroller.',
  steps: ['Rolle langsam nach vorne rollen, Rumpf fest.', 'Mit Bauchkraft zurückziehen.'],
  mistakes: ['Hohlkreuz'],
  alt: ['plank'] });
ex({ id: 'bauchmaschine', name: 'Bauchmaschine (Crunch)', cat: 'bauch', primary: ['gerader Bauchmuskel'], secondary: [],
  equip: ['machine'], level: 1, anim: 'ab_crunch_machine', load: 'machine', ratio: 0.3, contra: ['ruecken'],
  position: 'Sitz so einstellen, dass die Schulterpolster auf der Brust liegen. Füsse hinter die Fussrolle, Griffe neben den Schultern fassen.',
  steps: ['Bauch anspannen und den Oberkörper einrollen – Brust Richtung Becken.', 'Unten kurz halten und ausatmen.', 'Langsam aufrichten, ohne dass das Gewicht ganz abgelegt wird.'],
  mistakes: ['Mit den Armen ziehen statt mit dem Bauch', 'Ruckartig nach vorne werfen', 'Zu schweres Gewicht'],
  alt: ['kabel_crunch', 'crunch'] });
ex({ id: 'rumpfrotation_maschine', name: 'Rumpfrotation (Maschine)', cat: 'bauch', primary: ['seitliche Bauchmuskeln'], secondary: ['gerader Bauchmuskel'],
  equip: ['machine'], level: 1, anim: 'torso_rotation', load: 'machine', ratio: 0.2, contra: ['ruecken'],
  position: 'Auf die Drehscheibe stellen (oder knien), Brust am Polster, Griffe vorne fassen. Bewegungsbereich am Gerät einstellen.',
  steps: ['Oberkörper bleibt fix, nur das Becken dreht.', 'Mit der Bauchmuskulatur langsam zur einen Seite drehen.', 'Kontrolliert zur Mitte und zur anderen Seite. Beide Seiten gleich oft.'],
  mistakes: ['Schwung holen', 'Zu weit drehen', 'Oberkörper dreht mit'],
  alt: ['russian_twist', 'seitstuetz'] });
ex({ id: 'kabel_crunch', name: 'Kabel-Crunch', cat: 'bauch', primary: ['gerader Bauchmuskel'], secondary: [],
  equip: ['cable'], level: 2, anim: 'cable_crunch', prop: 'cable_top', load: 'cable', ratio: 0.3, contra: ['ruecken'],
  position: 'Kniend vor dem oberen Kabelzug, Seil neben dem Kopf.',
  steps: ['Oberkörper einrollen, Ellbogen zu den Knien.', 'Langsam zurück.'],
  mistakes: ['Aus der Hüfte statt aus dem Bauch beugen'],
  alt: ['crunch'] });

/* ===================== BEINE ===================== */
ex({ id: 'kniebeuge_lh', name: 'Kniebeuge (Langhantel)', cat: 'beine', primary: ['Quadrizeps', 'Gesäss'], secondary: ['hintere Oberschenkel', 'unterer Rücken'],
  equip: ['barbell', 'rack'], level: 2, anim: 'squat', prop: 'barbell_back', compound: true, load: 'bb', ratio: 0.55, contra: ['knie', 'ruecken'],
  position: 'Stange auf dem oberen Rücken, schulterbreiter Stand, Fussspitzen leicht nach aussen.',
  steps: ['Tief einatmen, Bauch anspannen.', 'Hüfte nach hinten, Knie in Richtung Fussspitzen.', 'Mindestens bis Oberschenkel parallel absenken.', 'Über die ganze Fusssohle hochdrücken.'],
  mistakes: ['Knie fallen nach innen', 'Fersen heben ab', 'Runder Rücken', 'Zu geringe Tiefe'],
  alt: ['goblet_squat', 'beinpresse', 'kniebeuge_kg'] });
ex({ id: 'goblet_squat', name: 'Goblet Squat', cat: 'beine', primary: ['Quadrizeps', 'Gesäss'], secondary: ['Rumpf'],
  equip: ['dumbbell'], level: 1, anim: 'squat', prop: 'goblet', compound: true, load: 'db', ratio: 0.2, contra: ['knie'],
  position: 'Hantel vor der Brust, schulterbreiter Stand.',
  steps: ['Zwischen die Knie absenken, Brust aufrecht.', 'Ellbogen innen an den Knien.', 'Hochdrücken.'],
  mistakes: ['Oberkörper fällt nach vorne', 'Fersen heben ab'],
  alt: ['kniebeuge_kg', 'kniebeuge_lh', 'beinpresse'] });
ex({ id: 'kniebeuge_kg', name: 'Kniebeuge (Körpergewicht)', cat: 'beine', primary: ['Quadrizeps', 'Gesäss'], secondary: [],
  equip: [], level: 1, anim: 'squat', compound: true, load: 'bw', contra: ['knie'],
  position: 'Schulterbreiter Stand, Arme nach vorne.',
  steps: ['Hüfte nach hinten und unten.', 'Knie folgen den Fussspitzen.', 'Hochdrücken.'],
  mistakes: ['Knie nach innen', 'Fersen heben ab'],
  alt: ['goblet_squat', 'wandsitzen'] });
ex({ id: 'beinpresse', name: 'Beinpresse', cat: 'beine', primary: ['Quadrizeps', 'Gesäss'], secondary: ['hintere Oberschenkel'],
  equip: ['machine'], level: 1, anim: 'legpress_machine', compound: true, load: 'machine', ratio: 1.0, contra: ['knie'],
  position: 'Rücken fest am Polster, Füsse schulterbreit auf der Platte.',
  steps: ['Sicherung lösen.', 'Knie bis ca. 90° beugen.', 'Hochdrücken, ohne die Knie zu blockieren.'],
  mistakes: ['Knie durchstrecken', 'Gesäss hebt vom Polster ab'],
  alt: ['kniebeuge_lh', 'goblet_squat'] });
ex({ id: 'ausfallschritt', name: 'Ausfallschritte', cat: 'beine', primary: ['Quadrizeps', 'Gesäss'], secondary: ['hintere Oberschenkel'],
  equip: [], level: 1, anim: 'lunge', compound: true, load: 'bw', contra: ['knie'],
  position: 'Aufrecht stehen, Hände an der Hüfte.',
  steps: ['Grossen Schritt nach vorne.', 'Hinteres Knie Richtung Boden senken.', 'Zurückdrücken. Seite wechseln.'],
  mistakes: ['Vorderes Knie über die Zehen hinaus nach innen', 'Oberkörper kippt'],
  alt: ['kh_ausfallschritt', 'bulgarian_split', 'kniebeuge_kg'] });
ex({ id: 'kh_ausfallschritt', name: 'Ausfallschritte mit Kurzhanteln', cat: 'beine', primary: ['Quadrizeps', 'Gesäss'], secondary: [],
  equip: ['dumbbell'], level: 2, anim: 'lunge', prop: 'dumbbell', compound: true, load: 'db', ratio: 0.12, contra: ['knie'],
  position: 'Hanteln seitlich, aufrecht.',
  steps: ['Schritt nach vorne.', 'Absenken.', 'Zurück.'],
  mistakes: ['Instabiler Stand'],
  alt: ['ausfallschritt'] });
ex({ id: 'bulgarian_split', name: 'Bulgarian Split Squat', cat: 'beine', primary: ['Quadrizeps', 'Gesäss'], secondary: [],
  equip: ['bench'], level: 2, anim: 'lunge', compound: true, load: 'bw', contra: ['knie'],
  position: 'Hinterer Fuss auf einer Bank, vorderer Fuss ca. 60 cm davor.',
  steps: ['Senkrecht nach unten absenken.', 'Über die vordere Ferse hochdrücken.'],
  mistakes: ['Stand zu kurz', 'Oberkörper fällt vor'],
  alt: ['ausfallschritt'] });
ex({ id: 'beinstrecker', name: 'Beinstrecker (Maschine)', cat: 'beine', primary: ['Quadrizeps'], secondary: [],
  equip: ['machine'], level: 1, anim: 'leg_ext_machine', load: 'machine', ratio: 0.35, contra: ['knie'],
  position: 'Rücken am Polster, Rolle über dem Sprunggelenk.',
  steps: ['Beine strecken.', 'Oben 1 s halten.', 'Langsam absenken.'],
  mistakes: ['Schwung', 'Gesäss hebt ab'],
  alt: ['kniebeuge_kg', 'wandsitzen'] });
ex({ id: 'beinbeuger', name: 'Beinbeuger (Maschine)', cat: 'beine', primary: ['hintere Oberschenkel'], secondary: ['Waden'],
  equip: ['machine'], level: 1, anim: 'leg_curl_machine', load: 'machine', ratio: 0.3, contra: ['knie'],
  position: 'Bauchlage oder sitzend, Rolle über der Ferse.',
  steps: ['Fersen Richtung Gesäss beugen.', 'Langsam zurück.'],
  mistakes: ['Hüfte hebt ab', 'Schwung'],
  alt: ['rumaenisches_kh', 'glute_bridge'] });
ex({ id: 'rumaenisches_kh', name: 'Rumänisches Kreuzheben (Kurzhantel)', cat: 'beine', primary: ['hintere Oberschenkel', 'Gesäss'], secondary: ['unterer Rücken'],
  equip: ['dumbbell'], level: 1, anim: 'rdl', prop: 'dumbbell', compound: true, load: 'db', ratio: 0.22, contra: ['ruecken'],
  position: 'Hüftbreit, Knie leicht gebeugt, Hanteln vor den Oberschenkeln.',
  steps: ['Hüfte weit nach hinten schieben, Rücken gerade.', 'Hanteln nah an den Beinen bis unter die Knie senken.', 'Hüfte nach vorne strecken.'],
  mistakes: ['Runder Rücken', 'Knie zu stark beugen'],
  alt: ['rumaenisches_lh', 'glute_bridge', 'beinbeuger'] });
ex({ id: 'rumaenisches_lh', name: 'Rumänisches Kreuzheben (Langhantel)', cat: 'beine', primary: ['hintere Oberschenkel', 'Gesäss'], secondary: ['unterer Rücken'],
  equip: ['barbell'], level: 2, anim: 'rdl', prop: 'barbell', compound: true, load: 'bb', ratio: 0.55, contra: ['ruecken'],
  position: 'Stange vor den Oberschenkeln, Knie leicht gebeugt.',
  steps: ['Hüfte nach hinten, Stange nah an den Beinen.', 'Dehnung in den hinteren Oberschenkeln.', 'Hüfte strecken.'],
  mistakes: ['Runder Rücken', 'Stange entfernt sich vom Körper'],
  alt: ['rumaenisches_kh', 'kreuzheben'] });
ex({ id: 'wadenheben', name: 'Wadenheben stehend', cat: 'beine', primary: ['Waden'], secondary: [],
  equip: [], level: 1, anim: 'calf', load: 'bw', contra: [],
  position: 'Fussballen auf einer Stufe, Fersen frei.',
  steps: ['Fersen so hoch wie möglich heben.', 'Oben 1 s halten.', 'Fersen unter Stufenniveau absenken.'],
  mistakes: ['Wippen', 'Zu kleine Bewegung'],
  alt: ['wadenheben_kh'] });
ex({ id: 'wadenheben_kh', name: 'Wadenheben mit Kurzhanteln', cat: 'beine', primary: ['Waden'], secondary: [],
  equip: ['dumbbell'], level: 1, anim: 'calf', prop: 'dumbbell', load: 'db', ratio: 0.2, contra: [],
  position: 'Hanteln seitlich, auf einer Stufe.',
  steps: ['Hoch auf die Zehen.', 'Langsam ablassen.'],
  mistakes: ['Wippen'],
  alt: ['wadenheben'] });
ex({ id: 'wandsitzen', name: 'Wandsitzen', cat: 'beine', primary: ['Quadrizeps'], secondary: ['Gesäss'],
  equip: [], level: 1, anim: 'wallsit', load: 'time', contra: ['knie'],
  position: 'Rücken an der Wand, Knie 90°.',
  steps: ['Position halten.', 'Gewicht auf den Fersen.'],
  mistakes: ['Knie über den Zehen', 'Hände auf den Oberschenkeln abstützen'],
  alt: ['kniebeuge_kg'] });
ex({ id: 'step_up', name: 'Step-Ups', cat: 'beine', primary: ['Quadrizeps', 'Gesäss'], secondary: [],
  equip: ['bench'], level: 1, anim: 'stepup', compound: true, load: 'bw', contra: ['knie'],
  position: 'Vor einer stabilen Bank/Stufe.',
  steps: ['Einen Fuss ganz auf die Bank setzen.', 'Über diesen Fuss hochsteigen.', 'Kontrolliert herunter. Seite wechseln.'],
  mistakes: ['Mit dem hinteren Bein abstossen'],
  alt: ['ausfallschritt'] });

/* ===================== GESÄSS ===================== */
ex({ id: 'hip_thrust', name: 'Hip Thrust (Langhantel)', cat: 'gesaess', primary: ['Gesäss'], secondary: ['hintere Oberschenkel'],
  equip: ['barbell', 'bench'], level: 2, anim: 'hip_thrust', prop: 'barbell_hip', compound: true, load: 'bb', ratio: 0.6, contra: [],
  position: 'Oberer Rücken an der Bank, Stange gepolstert über der Hüfte, Füsse hüftbreit.',
  steps: ['Hüfte nach oben drücken bis der Körper eine Linie bildet.', 'Oben Gesäss fest anspannen.', 'Langsam absenken.'],
  mistakes: ['Hohlkreuz statt Hüftstreckung', 'Füsse zu weit weg'],
  alt: ['glute_bridge', 'kh_hip_thrust'] });
ex({ id: 'kh_hip_thrust', name: 'Hip Thrust (Kurzhantel)', cat: 'gesaess', primary: ['Gesäss'], secondary: [],
  equip: ['dumbbell', 'bench'], level: 1, anim: 'hip_thrust', prop: 'dumbbell_hip', compound: true, load: 'db', ratio: 0.25, contra: [],
  position: 'Oberer Rücken an der Bank, Hantel auf der Hüfte.',
  steps: ['Hüfte hochdrücken.', 'Gesäss anspannen.', 'Absenken.'],
  mistakes: ['Hohlkreuz'],
  alt: ['glute_bridge'] });
ex({ id: 'glute_bridge', name: 'Glute Bridge', cat: 'gesaess', primary: ['Gesäss'], secondary: ['hintere Oberschenkel'],
  equip: ['mat'], level: 1, anim: 'bridge', load: 'bw', contra: [],
  position: 'Rückenlage, Knie gebeugt, Füsse hüftbreit.',
  steps: ['Hüfte anheben bis Schultern–Hüfte–Knie eine Linie bilden.', '2 s halten.', 'Absenken.'],
  mistakes: ['Hohlkreuz', 'Knie fallen auseinander'],
  alt: ['hip_thrust', 'einbeinige_bridge'] });
ex({ id: 'einbeinige_bridge', name: 'Einbeinige Glute Bridge', cat: 'gesaess', primary: ['Gesäss'], secondary: [],
  equip: ['mat'], level: 2, anim: 'bridge', load: 'bw', contra: [],
  position: 'Wie Glute Bridge, ein Bein gestreckt in der Luft.',
  steps: ['Über ein Bein die Hüfte anheben.', 'Becken bleibt gerade.', 'Seite wechseln.'],
  mistakes: ['Becken kippt'],
  alt: ['glute_bridge'] });
ex({ id: 'kickback_kabel', name: 'Glute Kickback (Kabel)', cat: 'gesaess', primary: ['Gesäss'], secondary: [],
  equip: ['cable'], level: 1, anim: 'glute_kickback', prop: 'cable', load: 'cable', ratio: 0.1, contra: [],
  position: 'Manschette am Fuss, leicht nach vorne geneigt.',
  steps: ['Bein gestreckt nach hinten führen.', 'Gesäss anspannen.', 'Langsam zurück.'],
  mistakes: ['Hohlkreuz'],
  alt: ['vierfuessler', 'glute_bridge'] });
ex({ id: 'vierfuessler', name: 'Vierfüssler-Beinheben (Donkey Kicks)', cat: 'gesaess', primary: ['Gesäss'], secondary: ['Rumpf'],
  equip: ['mat'], level: 1, anim: 'donkey', load: 'bw', contra: ['handgelenk'],
  position: 'Vierfüsslerstand, Hände unter den Schultern.',
  steps: ['Ein Bein mit 90° Knie nach oben drücken.', 'Gesäss anspannen.', 'Absenken. Seite wechseln.'],
  mistakes: ['Hohlkreuz', 'Hüfte dreht auf'],
  alt: ['glute_bridge'] });
ex({ id: 'seitliches_beinheben', name: 'Seitliches Beinheben (Abduktion)', cat: 'gesaess', primary: ['mittlerer Gesässmuskel'], secondary: [],
  equip: ['mat'], level: 1, anim: 'side_leg', load: 'bw', contra: [],
  position: 'Seitenlage, Beine gestreckt.',
  steps: ['Oberes Bein gestreckt anheben.', 'Langsam absenken.'],
  mistakes: ['Becken kippt nach hinten'],
  alt: ['band_walk'] });
ex({ id: 'band_walk', name: 'Monster Walk mit Miniband', cat: 'gesaess', primary: ['mittlerer Gesässmuskel'], secondary: [],
  equip: ['band'], level: 1, anim: 'band_walk', load: 'band', contra: [],
  position: 'Band oberhalb der Knie, leichte Kniebeuge.',
  steps: ['Seitliche Schritte machen, Spannung halten.', 'Richtung wechseln.'],
  mistakes: ['Knie fallen nach innen'],
  alt: ['seitliches_beinheben'] });
ex({ id: 'kb_swing', name: 'Kettlebell Swing', cat: 'gesaess', primary: ['Gesäss', 'hintere Oberschenkel'], secondary: ['Rumpf', 'Schulter', 'Herz-Kreislauf'],
  equip: ['kettlebell'], level: 2, anim: 'swing', prop: 'kettlebell', compound: true, load: 'kb', ratio: 0.2, contra: ['ruecken'],
  position: 'Etwas breiter als hüftbreit, Kettlebell vor den Füssen.',
  steps: ['Kettlebell zwischen den Beinen nach hinten schwingen.', 'Explosiv die Hüfte strecken.', 'Kettlebell schwingt bis Brusthöhe.'],
  mistakes: ['Aus den Armen heben', 'Kniebeuge statt Hüftbeuge', 'Runder Rücken'],
  alt: ['rumaenisches_kh', 'glute_bridge'] });

/* ===================== CARDIO ===================== */
ex({ id: 'laufband', name: 'Laufband (Joggen)', cat: 'cardio', primary: ['Herz-Kreislauf'], secondary: ['Beine'],
  equip: ['treadmill'], level: 1, anim: 'run', load: 'time', contra: ['knie'],
  position: 'Aufrecht, Blick nach vorne, lockere Arme.',
  steps: ['Mit 5 Min. zügigem Gehen aufwärmen.', 'Tempo so wählen, dass du dich noch unterhalten kannst (Zone 2).', '5 Min. auslaufen.'],
  mistakes: ['Am Geländer festhalten', 'Zu schnell starten'],
  alt: ['joggen', 'velo', 'zuegiges_gehen'] });
ex({ id: 'joggen', name: 'Joggen draussen', cat: 'cardio', primary: ['Herz-Kreislauf'], secondary: ['Beine'],
  equip: [], level: 1, anim: 'run', load: 'time', contra: ['knie'],
  position: 'Aufrecht, kurze Schritte, Landung unter dem Körper.',
  steps: ['Locker einlaufen.', 'Gleichmässiges Tempo halten.', 'Auslaufen und dehnen.'],
  mistakes: ['Zu lange Schritte', 'Zu hohes Tempo'],
  alt: ['zuegiges_gehen', 'velo'] });
ex({ id: 'zuegiges_gehen', name: 'Zügiges Gehen / Walking', cat: 'cardio', primary: ['Herz-Kreislauf'], secondary: [],
  equip: [], level: 1, anim: 'walk', load: 'time', contra: [],
  position: 'Aufrecht, Arme schwingen aktiv mit.',
  steps: ['Zügiges Tempo (leicht ausser Atem).', 'Steigungen einbauen für mehr Intensität.'],
  mistakes: ['Zu gemütliches Tempo'],
  alt: ['joggen', 'velo'] });
ex({ id: 'velo', name: 'Velo / Ergometer', cat: 'cardio', primary: ['Herz-Kreislauf'], secondary: ['Quadrizeps'],
  equip: ['bike'], level: 1, anim: 'bike', load: 'time', contra: [],
  position: 'Sattelhöhe: Bein unten fast gestreckt.',
  steps: ['5 Min. locker einfahren.', 'Mittlere Intensität halten oder Intervalle fahren.', 'Ausfahren.'],
  mistakes: ['Sattel zu tief', 'Zu hoher Widerstand'],
  alt: ['laufband', 'rudergeraet'] });
ex({ id: 'rudergeraet', name: 'Rudergerät', cat: 'cardio', primary: ['Herz-Kreislauf'], secondary: ['Rücken', 'Beine'],
  equip: ['rower'], level: 1, anim: 'rowing', load: 'time', contra: ['ruecken'],
  position: 'Füsse fixiert, Rücken gerade.',
  steps: ['Zuerst Beine strecken, dann Oberkörper zurück, dann Arme ziehen.', 'In umgekehrter Reihenfolge zurück.'],
  mistakes: ['Zuerst mit den Armen ziehen', 'Runder Rücken'],
  alt: ['velo'] });
ex({ id: 'seilspringen', name: 'Seilspringen', cat: 'cardio', primary: ['Herz-Kreislauf'], secondary: ['Waden'],
  equip: ['jump_rope'], level: 2, anim: 'jump', load: 'time', contra: ['knie'],
  position: 'Aufrecht, Ellbogen nah am Körper.',
  steps: ['Seil aus den Handgelenken drehen.', 'Auf den Fussballen kleine Sprünge.'],
  mistakes: ['Zu hoch springen'],
  alt: ['hampelmann'] });
ex({ id: 'hampelmann', name: 'Hampelmann (Jumping Jacks)', cat: 'cardio', primary: ['Herz-Kreislauf'], secondary: [],
  equip: [], level: 1, anim: 'jack', load: 'time', contra: ['knie'],
  position: 'Aufrecht stehen.',
  steps: ['Springend Beine grätschen und Arme über den Kopf führen.', 'Zurückspringen.'],
  mistakes: ['Landung auf den Fersen'],
  alt: ['zuegiges_gehen', 'high_knees'] });
ex({ id: 'high_knees', name: 'High Knees (Kniehebelauf)', cat: 'cardio', primary: ['Herz-Kreislauf'], secondary: ['Hüftbeuger'],
  equip: [], level: 1, anim: 'high_knees', load: 'time', contra: ['knie'],
  position: 'Aufrecht auf der Stelle.',
  steps: ['Knie abwechselnd auf Hüfthöhe ziehen.', 'Arme aktiv mitschwingen.'],
  mistakes: ['Rücklage'],
  alt: ['hampelmann'] });
ex({ id: 'hiit_intervall', name: 'HIIT-Intervalle (30/30)', cat: 'cardio', primary: ['Herz-Kreislauf'], secondary: ['Ganzkörper'],
  equip: [], level: 2, anim: 'jack', load: 'time', contra: ['knie'],
  position: 'Freie Fläche.',
  steps: ['30 s maximale Intensität (z. B. Hampelmann, High Knees, Burpees).', '30 s Pause.', '8–12 Runden.'],
  mistakes: ['Zu wenig Erholung', 'Technik leidet'],
  alt: ['zuegiges_gehen'] });

/* ===================== GANZKÖRPER ===================== */
ex({ id: 'burpee', name: 'Burpees', cat: 'ganzkoerper', primary: ['Ganzkörper'], secondary: ['Herz-Kreislauf'],
  equip: [], level: 2, anim: 'burpee', compound: true, load: 'bw', contra: ['knie', 'handgelenk'],
  position: 'Aufrecht stehen.',
  steps: ['In die Hocke, Hände auf den Boden.', 'Füsse nach hinten in die Plank springen.', 'Optional Liegestütz.', 'Füsse zurück und nach oben springen.'],
  mistakes: ['Hüfte hängt durch', 'Harte Landung'],
  alt: ['squat_thrust', 'hampelmann'] });
ex({ id: 'squat_thrust', name: 'Squat Thrusts (ohne Sprung)', cat: 'ganzkoerper', primary: ['Ganzkörper'], secondary: [],
  equip: [], level: 1, anim: 'burpee', compound: true, load: 'bw', contra: ['handgelenk'],
  position: 'Aufrecht stehen.',
  steps: ['Hocke, Hände auf den Boden.', 'Beine nacheinander nach hinten.', 'Zurück und aufrichten.'],
  mistakes: ['Hüfte hängt'],
  alt: ['burpee'] });
ex({ id: 'thruster', name: 'Thruster (Kurzhantel)', cat: 'ganzkoerper', primary: ['Beine', 'Schulter'], secondary: ['Trizeps', 'Rumpf'],
  equip: ['dumbbell'], level: 2, anim: 'thruster', prop: 'dumbbell', compound: true, load: 'db', ratio: 0.1, contra: ['knie', 'schulter'],
  position: 'Hanteln auf Schulterhöhe, schulterbreiter Stand.',
  steps: ['Kniebeuge.', 'Explosiv aufstehen und die Hanteln über den Kopf drücken.', 'Zurück auf Schulterhöhe.'],
  mistakes: ['Pause zwischen Beuge und Drücken'],
  alt: ['goblet_squat', 'schulterdruecken_kh'] });
ex({ id: 'kb_goblet_clean', name: 'Kettlebell Clean & Press', cat: 'ganzkoerper', primary: ['Ganzkörper'], secondary: [],
  equip: ['kettlebell'], level: 3, anim: 'thruster', prop: 'kettlebell', compound: true, load: 'kb', ratio: 0.12, contra: ['schulter', 'ruecken'],
  position: 'Kettlebell zwischen den Füssen.',
  steps: ['Kettlebell explosiv zur Schulter (Clean).', 'Über den Kopf drücken.', 'Kontrolliert zurück.'],
  mistakes: ['Kettlebell schlägt auf den Unterarm'],
  alt: ['thruster'] });
ex({ id: 'bear_crawl', name: 'Bear Crawl', cat: 'ganzkoerper', primary: ['Rumpf', 'Schulter'], secondary: ['Beine'],
  equip: [], level: 2, anim: 'bear', load: 'time', contra: ['handgelenk'],
  position: 'Vierfüssler, Knie 2 cm über dem Boden.',
  steps: ['Gegengleich Hand und Fuss nach vorne setzen.', 'Rücken flach halten.'],
  mistakes: ['Gesäss zu hoch'],
  alt: ['mountain_climber'] });
ex({ id: 'farmers_walk', name: 'Farmer\'s Walk', cat: 'ganzkoerper', primary: ['Griffkraft', 'Trapez', 'Rumpf'], secondary: [],
  equip: ['dumbbell'], level: 1, anim: 'walk', prop: 'dumbbell', load: 'db', ratio: 0.3, contra: [],
  position: 'Schwere Hanteln seitlich, aufrecht.',
  steps: ['Mit kurzen, kontrollierten Schritten gehen.', 'Schultern unten, Rumpf fest.'],
  mistakes: ['Schultern hängen nach vorne'],
  alt: ['shrugs'] });
ex({ id: 'turkish_getup', name: 'Turkish Get-Up', cat: 'ganzkoerper', primary: ['Ganzkörper', 'Schulterstabilität'], secondary: [],
  equip: ['kettlebell'], level: 3, anim: 'situp', prop: 'kettlebell', compound: true, load: 'kb', ratio: 0.1, contra: ['schulter'],
  position: 'Rückenlage, Kettlebell mit gestrecktem Arm über der Schulter.',
  steps: ['Über Ellbogen und Hand aufrichten.', 'Hüfte heben, Bein durchziehen.', 'In den Kniestand, dann aufstehen.', 'Schritt für Schritt zurück.'],
  mistakes: ['Arm nicht senkrecht', 'Zu schnell'],
  alt: ['plank'] });

/* ===================== AUFWÄRMEN & DEHNEN ===================== */
const WARMUP = [
  { id: 'wu_armkreisen', name: 'Armkreisen', duration: 45, anim: 'arm_circle', text: '20 s vorwärts, 20 s rückwärts, grosse Kreise.' },
  { id: 'wu_hampelmann', name: 'Hampelmann', duration: 60, anim: 'jack', text: 'Locker, Puls langsam erhöhen.' },
  { id: 'wu_kniebeugen', name: 'Kniebeugen ohne Gewicht', duration: 45, anim: 'squat', text: '10–15 langsame Wiederholungen.' },
  { id: 'wu_hueftkreisen', name: 'Hüftkreisen', duration: 30, anim: 'hip_circle', text: 'Hände an die Hüfte, grosse Kreise in beide Richtungen.' },
  { id: 'wu_ausfallschritt_rot', name: 'Ausfallschritt mit Rotation', duration: 60, anim: 'lunge', text: 'Im Ausfallschritt den Oberkörper zum vorderen Bein drehen.' },
  { id: 'wu_cat_cow', name: 'Katze-Kuh', duration: 45, anim: 'catcow', text: 'Im Vierfüssler Rücken rund und hohl machen.' },
  { id: 'wu_band_pull', name: 'Schulter-Aktivierung', duration: 45, anim: 'pullapart', text: 'Arme seitlich öffnen, Schulterblätter zusammenziehen.' },
  { id: 'wu_high_knees', name: 'Kniehebelauf', duration: 45, anim: 'high_knees', text: 'Locker auf der Stelle.' },
];
const STRETCH = [
  { id: 'st_brust', name: 'Brustdehnung an der Wand', duration: 40, anim: 'stretch_chest', target: ['brust', 'schultern'], text: 'Unterarm an die Wand, Oberkörper wegdrehen. Pro Seite 20 s.' },
  { id: 'st_lat', name: 'Latissimus-Dehnung', duration: 40, anim: 'stretch_side', target: ['ruecken'], text: 'Arm über den Kopf, zur Seite neigen. Pro Seite 20 s.' },
  { id: 'st_kind', name: 'Kindhaltung', duration: 45, anim: 'child', target: ['ruecken', 'bauch'], text: 'Gesäss auf die Fersen, Arme weit nach vorne.' },
  { id: 'st_trizeps', name: 'Trizepsdehnung', duration: 40, anim: 'stretch_triceps', target: ['trizeps', 'schultern'], text: 'Ellbogen hinter den Kopf ziehen. Pro Seite 20 s.' },
  { id: 'st_bizeps', name: 'Bizeps-/Unterarmdehnung', duration: 30, anim: 'stretch_chest', target: ['bizeps'], text: 'Arm gestreckt, Handfläche an die Wand, Körper wegdrehen.' },
  { id: 'st_quad', name: 'Quadrizepsdehnung stehend', duration: 40, anim: 'stretch_quad', target: ['beine'], text: 'Ferse zum Gesäss ziehen, Knie zeigt nach unten. Pro Seite 20 s.' },
  { id: 'st_hamstring', name: 'Dehnung hintere Oberschenkel', duration: 40, anim: 'stretch_ham', target: ['beine', 'gesaess'], text: 'Bein gestreckt, Oberkörper mit geradem Rücken nach vorne neigen.' },
  { id: 'st_hueftbeuger', name: 'Hüftbeuger-Dehnung', duration: 40, anim: 'lunge', target: ['beine', 'gesaess', 'bauch'], text: 'Tiefer Ausfallschritt, Becken nach vorne schieben. Pro Seite 20 s.' },
  { id: 'st_taube', name: 'Taube (Gesässdehnung)', duration: 50, anim: 'child', target: ['gesaess'], text: 'Vorderes Bein angewinkelt vor dem Körper, hinteres Bein gestreckt. Pro Seite 25 s.' },
  { id: 'st_waden', name: 'Wadendehnung', duration: 30, anim: 'stretch_calf', target: ['beine', 'cardio'], text: 'Hände an die Wand, hinteres Bein gestreckt, Ferse am Boden.' },
  { id: 'st_cobra', name: 'Kobra', duration: 30, anim: 'cobra', target: ['bauch'], text: 'Bauchlage, Oberkörper sanft auf die Hände hochdrücken.' },
];

export const EXERCISES = E;
export const EXERCISE_MAP = Object.fromEntries(E.map((e) => [e.id, e]));
export const WARMUPS = WARMUP;
export const STRETCHES = STRETCH;

export const CATEGORIES = [
  { id: 'brust', name: 'Brust' }, { id: 'ruecken', name: 'Rücken' }, { id: 'schultern', name: 'Schultern' },
  { id: 'bizeps', name: 'Bizeps' }, { id: 'trizeps', name: 'Trizeps' }, { id: 'bauch', name: 'Bauch' },
  { id: 'beine', name: 'Beine' }, { id: 'gesaess', name: 'Gesäss' }, { id: 'cardio', name: 'Cardio' },
  { id: 'ganzkoerper', name: 'Ganzkörper' },
];

export const EQUIPMENT = [
  { id: 'dumbbell', name: 'Kurzhanteln' }, { id: 'barbell', name: 'Langhantel' }, { id: 'bench', name: 'Hantelbank' },
  { id: 'rack', name: 'Kniebeugenständer / Rack' }, { id: 'pullup_bar', name: 'Klimmzugstange' }, { id: 'dip_bar', name: 'Dip-Barren' },
  { id: 'cable', name: 'Kabelzug' }, { id: 'machine', name: 'Trainingsmaschinen' }, { id: 'kettlebell', name: 'Kettlebell' },
  { id: 'band', name: 'Widerstandsbänder' }, { id: 'mat', name: 'Trainingsmatte' }, { id: 'ab_wheel', name: 'Bauchroller' },
  { id: 'jump_rope', name: 'Springseil' }, { id: 'treadmill', name: 'Laufband' }, { id: 'bike', name: 'Velo / Ergometer' },
  { id: 'rower', name: 'Rudergerät' },
];

export const GYM_EQUIPMENT = EQUIPMENT.map((e) => e.id);
export const LEVEL_NAMES = { 1: 'Anfänger', 2: 'Fortgeschritten', 3: 'Profi' };
