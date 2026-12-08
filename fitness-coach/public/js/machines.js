// Generische Trainingsgeräte (ohne Marken) für die Übungsanimationen:
// Gewichtsblock mit Steckstift, Sitz- und Rückenpolster, Hebelarme, Brust-, Oberschenkel- und Knöchelpolster, Kabelzüge.
// Jede Zeichenfunktion liefert { back, front }: "back" liegt hinter der Figur, "front" davor.
const G = 165, FL = G + 5;
const P = (x, y) => ({ x, y });
const f = (n) => (+n).toFixed(1);
const add = (a, v, k = 1) => P(a.x + v.x * k, a.y + v.y * k);
const unit = (v) => { const l = Math.hypot(v.x, v.y) || 1; return P(v.x / l, v.y / l); };
const mid = (a, b) => P((a.x + b.x) / 2, (a.y + b.y) / 2);

const ln = (a, b, cls, w) => `<line class="${cls}" x1="${f(a.x)}" y1="${f(a.y)}" x2="${f(b.x)}" y2="${f(b.y)}"${w ? ` style="stroke-width:${w}"` : ''}/>`;
const tube = (a, b, w) => ln(a, b, 'm-frame', w);
const pad = (a, b, w = 9) => ln(a, b, 'm-pad', w) + ln(a, b, 'm-pad-hi', Math.max(1, w - 6));
const wire = (...pts) => `<polyline class="m-wire" points="${pts.map((q) => `${f(q.x)},${f(q.y)}`).join(' ')}"/>`;
const grip = (h, r = 3.6) => `<circle class="m-grip" cx="${f(h.x)}" cy="${f(h.y)}" r="${r}"/>`;
const roller = (c, r = 5.5) => `<circle class="m-roll" cx="${f(c.x)}" cy="${f(c.y)}" r="${r}"/>`;
const axle = (c) => `<circle class="m-pivot" cx="${f(c.x)}" cy="${f(c.y)}" r="3.4"/><circle class="m-pivot-in" cx="${f(c.x)}" cy="${f(c.y)}" r="1.3"/>`;

// Gewichtsblock (Turm) mit Führungsstangen, Steckstift und 2,5-kg-Zusatzgewicht; die gewählten Platten heben sich mit "lift"
export function stack(x, lift = 0, top = 16) {
  const w = 30, n = 10, h = 5, gap = 1.3, moving = 4, rise = (lift || 0) * 26;
  let s = tube(P(x, top), P(x, FL), 4) + tube(P(x + w, top), P(x + w, FL), 4) + tube(P(x - 3, top), P(x + w + 3, top), 5) + tube(P(x - 6, FL), P(x + w + 6, FL), 5);
  s += ln(P(x + 9, top + 8), P(x + 9, FL), 'm-rod') + ln(P(x + 21, top + 8), P(x + 21, FL), 'm-rod');
  let topY = 0, pinY = 0;
  for (let i = 0; i < n; i++) {
    const on = i >= n - moving;
    const y = FL - 2 - (i + 1) * (h + gap) - (on ? rise : 0);
    s += `<rect class="${on ? 'm-plate-on' : 'm-plate'}" x="${x + 3}" y="${f(y)}" width="${w - 6}" height="${h}" rx="1"/>`;
    if (i === n - moving) pinY = y + h / 2;
    if (i === n - 1) topY = y;
  }
  s += `<rect class="m-plate-on" x="${x + 20}" y="${f(topY - 4.5)}" width="7" height="4" rx="1"/>`; // Zusatzgewicht
  s += ln(P(x + 15, topY), P(x + 15, pinY), 'm-rod') + `<circle class="m-pin" cx="${x + w - 2}" cy="${f(pinY)}" r="2.2"/>`;
  const pulley = P(x + 15, top + 6);
  s += wire(pulley, P(x + 15, topY - 1)) + `<circle class="m-pulley" cx="${pulley.x}" cy="${pulley.y}" r="4.5"/>`;
  return { svg: s, pulley, x, w, top };
}

// Drehpunkt eines Hebelarms so wählen, dass Start- und Endposition des Griffs gleich weit entfernt sind
function leverPivot(a, b, side, dist) {
  const m = mid(a, b), n = unit(P(-(b.y - a.y), b.x - a.x));
  return add(m, n, side * dist);
}

// Querträger vom Gewichtsturm zum Drehpunkt, Kabel läuft darüber
function beam(s, piv) {
  const edge = piv.x > s.x ? s.x + s.w : s.x;
  return tube(P(edge, s.top), P(piv.x, s.top), 5) + tube(P(piv.x, s.top), piv, 4) + wire(s.pulley, P(piv.x, s.top + 5), piv);
}

// Sitz (und optional Rückenpolster entlang des Rumpfs) mit Gestell
function seat(J, { back = true, len = 34 } = {}) {
  const hip = J.hip, sh = J.shoulder;
  let s = tube(P(hip.x - 2, hip.y + 13), P(hip.x - 2, FL), 4) + tube(P(hip.x - 24, FL), P(hip.x + 20, FL), 4);
  s += pad(P(hip.x - len / 2 - 2, hip.y + 9), P(hip.x + len / 2 - 2, hip.y + 9), 8);
  if (back) {
    const u = unit(P(sh.x - hip.x, sh.y - hip.y)), b = P(u.y, -u.x);
    const a = add(add(hip, u, 4), b, 9), c = add(add(sh, u, 4), b, 9);
    s += tube(mid(a, c), P(hip.x - 2, hip.y + 14), 4) + pad(a, c, 10);
  }
  return s;
}

export const MACHINE = {
  // Brustpresse sitzend: geneigte Rückenlehne, konvergierende Hebelarme von oben, Gewichtsblock hinten
  chest_press(p, j, J, lift) {
    const s = stack(6, lift), piv = leverPivot(J[0].hand, J[1].hand, -1, 50);
    return { back: s.svg + beam(s, piv) + seat(J[0]), front: tube(piv, j.hand, 5) + grip(j.hand) + axle(piv) };
  },
  // Rudermaschine mit Brustpolster: Griffe vorne, Hebel hängt von oben, Polster stützt die Brust
  row_machine(p, j, J, lift) {
    const s = stack(202, lift), piv = leverPivot(J[0].hand, J[1].hand, 1, 50);
    const sh = J[0].shoulder, pa = P(sh.x + 15, sh.y + 10), pb = P(sh.x + 15, sh.y + 38);
    const support = tube(mid(pa, pb), P(s.x, mid(pa, pb).y), 4) + tube(P(J[0].foot.x + 4, FL - 4), P(s.x, FL - 4), 3);
    return { back: s.svg + beam(s, piv) + seat(J[0], { back: false }) + support, front: pad(pa, pb, 11) + tube(piv, j.hand, 5) + grip(j.hand) + axle(piv) };
  },
  // Latzug-Maschine mit fixen Griffen: Hebelarm, Oberschenkelpolster, Gewichtsblock vorne
  pulldown_machine(p, j, J, lift) {
    const s = stack(202, lift), piv = leverPivot(J[0].hand, J[1].hand, -1, 46);
    const k = J[0].knee, roll = P(k.x - 5, k.y - 10);
    return { back: s.svg + beam(s, piv) + seat(J[0], { back: false }) + tube(roll, P(s.x, roll.y), 3),
      front: roller(roll, 6) + tube(piv, j.hand, 5) + grip(j.hand) + axle(piv) };
  },
  // Bauchmaschine: Schulterpolster/Griffe auf Brusthöhe, Drehachse auf Hüfthöhe, Fussrolle
  ab_crunch(p, j, J, lift) {
    const s = stack(4, lift), piv = P(J[0].hip.x + 6, J[0].hip.y - 18);
    const foot = J[0].foot, ankle = P(foot.x + 8, foot.y - 9);
    const lowBack = (() => { const hip = J[0].hip; return pad(P(hip.x - 11, hip.y - 2), P(hip.x - 13, hip.y - 26), 10); })();
    return { back: s.svg + wire(s.pulley, P(s.x + s.w + 4, piv.y - 30), piv) + seat(J[0], { back: false }) + lowBack + tube(P(foot.x + 8, FL), ankle, 3),
      front: roller(ankle, 5) + tube(piv, j.hand, 5) + roller(j.hand, 5.5) + grip(P(j.hand.x + 3, j.hand.y + 6), 3) + axle(piv) };
  },
  // Rumpfrotation (Frontansicht): Oberkörper fixiert am Brustpolster, Becken dreht auf der Drehscheibe
  torso_rot(p, j) {
    const cx = (j.foot.x + j.foot2.x) / 2, rot = p.rot || 0;
    const rx = 34, ry = 7, cy = G + 3, mk = P(cx + rx * Math.sin((rot * Math.PI) / 180), cy + ry * Math.cos((rot * Math.PI) / 180));
    const sh = j.shoulder;
    let back = tube(P(sh.x, sh.y + 2), P(sh.x, 20), 5) + tube(P(sh.x - 38, 24), P(sh.x + 38, 24), 4) + tube(P(sh.x, 20), P(214, 20), 4) + stack(204, Math.abs(rot) / 40, 20).svg;
    back += `<ellipse class="m-plat" cx="${f(cx)}" cy="${cy}" rx="${rx}" ry="${ry}"/>` + ln(P(cx, cy), mk, 'm-rod') + tube(P(cx, cy + 2), P(cx, FL), 6);
    back += pad(P(sh.x - 14, sh.y + 10), P(sh.x + 14, sh.y + 10), 12);
    const arr = (dir) => { const y = j.hip.y + 4, x0 = cx - 26, x1 = cx + 26, tip = dir > 0 ? x1 : x0; return `<path class="m-arrow" d="M${x0} ${y} Q${cx} ${y + 12} ${x1} ${y}"/><path class="m-arrowhead" d="M${tip} ${y} l${-dir * 6} ${-2} l${dir * 1} ${6} z"/>`; };
    return { back, front: grip(j.hand) + grip(j.hand2) + (p.phase == null ? '' : arr(p.phase ? 1 : -1)) };
  },
  // Rudern am Kabelzug sitzend: lange Sitzbank, Fussplatte, V-Griff, untere Umlenkrolle
  cable_row(p, j, J, lift) {
    const s = stack(204, lift), low = P(s.x - 4, 141), foot = J[0].foot, h = j.hand;
    let back = s.svg + tube(P(J[0].hip.x - 40, J[0].hip.y + 9), P(s.x, J[0].hip.y + 9), 5) + tube(P(J[0].hip.x - 30, J[0].hip.y + 11), P(J[0].hip.x - 30, FL), 4);
    back += pad(P(J[0].hip.x - 18, J[0].hip.y + 8), P(J[0].hip.x + 14, J[0].hip.y + 8), 7);
    back += tube(P(foot.x + 6, foot.y - 20), P(foot.x + 10, foot.y + 6), 6) + `<circle class="m-pulley" cx="${low.x}" cy="${low.y}" r="4"/>`;
    back += wire(low, P(s.x + 2, low.y), P(s.x + 2, s.top + 6), s.pulley);
    const v = `<path class="m-vgrip" d="M${f(h.x)} ${f(h.y - 5)} L${f(h.x + 9)} ${f(h.y)} L${f(h.x)} ${f(h.y + 5)}"/>`;
    return { back, front: wire(P(h.x + 9, h.y), low) + v };
  },
  // Beinstrecker: Drehachse auf Kniehöhe, Polster über dem Sprunggelenk
  leg_ext(p, j, J, lift) {
    const s = stack(4, lift), piv = P(J[0].knee.x + 2, J[0].knee.y + 1);
    const sv = unit(P(j.foot.x - j.knee.x, j.foot.y - j.knee.y)), roll = add(add(j.foot, sv, -4), P(sv.y, -sv.x), 7);
    return { back: s.svg + wire(s.pulley, P(s.x + s.w + 4, FL - 10), P(piv.x, FL - 10), piv) + seat(J[0]) + tube(piv, P(piv.x, FL), 4),
      front: tube(piv, roll, 5) + roller(roll, 6) + axle(piv) };
  },
  // Beinbeuger liegend: Bauchlage, Rolle hinter der Ferse
  leg_curl(p, j, J, lift) {
    const s = stack(208, lift), piv = P(J[0].knee.x, J[0].knee.y + 2);
    const sv = unit(P(j.foot.x - j.knee.x, j.foot.y - j.knee.y)), n = P(sv.y, -sv.x), roll = add(add(j.foot, sv, -4), n, n.y < 0 ? 7 : -7);
    return { back: s.svg + wire(piv, P(piv.x, FL - 9), P(s.x, FL - 9)), front: tube(piv, roll, 5) + roller(roll, 6) + axle(piv) };
  },
  // Beinpresse 45°: Rückenpolster, Schlitten mit Fussplatte und Hantelscheiben auf einer Schiene
  legpress(p, j, J) {
    const dir = unit(P(J[1].foot.x - J[0].foot.x, J[1].foot.y - J[0].foot.y)), n = P(dir.y, -dir.x);
    const below = n.y > 0 ? n : P(-n.x, -n.y);
    const r0 = add(add(J[0].foot, below, 16), dir, -30), r1 = add(add(J[1].foot, below, 16), dir, 60);
    const fp = j.foot, sled = add(fp, below, 10), up = P(-below.x, -below.y);
    let back = tube(r0, r1, 5) + tube(r0, P(r0.x, FL), 4) + tube(r1, P(r1.x, FL), 4) + tube(P(J[0].hip.x - 40, FL), P(r1.x + 6, FL), 5);
    back += seat(J[0], { len: 30 });
    const horn = add(sled, dir, 16);
    back += tube(add(fp, up, 18), add(fp, below, 14), 6) + tube(sled, add(sled, dir, 22), 6);
    back += `<circle class="m-disc" cx="${f(horn.x)}" cy="${f(horn.y)}" r="12"/><circle class="m-disc" cx="${f(horn.x + dir.x * 6)}" cy="${f(horn.y + dir.y * 6)}" r="9"/>`;
    return { back, front: tube(add(fp, up, 18), add(fp, below, 14), 6) };
  },
  // Schulterpresse sitzend: hohe Rückenlehne, Griffe auf Schulterhöhe, Hebelarm hinten
  shoulder_press(p, j, J, lift) {
    const s = stack(4, lift), piv = leverPivot(J[0].hand, J[1].hand, -1, 40);
    return { back: s.svg + beam(s, piv) + seat(J[0]), front: tube(piv, j.hand, 5) + grip(j.hand) + axle(piv) };
  },
  // Butterfly (Pec-Deck): Unterarmpolster, Drehachse über der Schulter
  pec_deck(p, j, J, lift) {
    const s = stack(4, lift), piv = P(J[0].shoulder.x + 2, J[0].shoulder.y - 30);
    const ua = unit(P(j.hand.x - j.elbow.x, j.hand.y - j.elbow.y)), side = P(ua.y, -ua.x);
    const a = add(j.elbow, side, 5), b = add(j.hand, side, 5);
    return { back: s.svg + beam(s, piv) + seat(J[0]), front: tube(piv, b, 4) + pad(a, b, 9) + grip(j.hand) + axle(piv) };
  },
};

// Kabelstation für die Kabelzug-Übungen: Turm mit Umlenkrolle oben oder seitlich
export function cableStation(cable, hand, lift) {
  let s = '';
  if (cable.y < 24) {
    const st = stack(204, lift, 6);
    s += st.svg + tube(P(Math.min(cable.x - 8, 180), 6), P(st.x, 6), 5) + wire(P(cable.x, cable.y + 4), P(st.x + 2, 10), st.pulley);
    s += `<circle class="m-pulley" cx="${cable.x}" cy="${cable.y + 6}" r="4"/>`;
    return s + wire(hand, P(cable.x, cable.y + 6));
  }
  const right = cable.x > 120, st = stack(right ? 208 : 2, lift, 10), col = right ? st.x : st.x + st.w;
  const py = Math.max(st.top + 10, Math.min(FL - 10, cable.y));
  s += st.svg + wire(P(col, py), P(col, st.top + 6), st.pulley) + `<circle class="m-pulley" cx="${col}" cy="${f(py)}" r="4"/>`;
  return s + wire(hand, P(col, py)) + grip(hand, 3);
}

export const MACHINE_STYLE = `.m-frame{stroke:#66717b;stroke-width:4;stroke-linecap:round;fill:none}.m-rod{stroke:#8b959e;stroke-width:1.2}
.m-pad{stroke:#2b3137;stroke-linecap:round}.m-pad-hi{stroke:#3d454d;stroke-linecap:round}
.m-plate{fill:#3a4249;stroke:#4a535b;stroke-width:.6}.m-plate-on{fill:#22c55e;opacity:.85}
.m-pin{fill:#f4b740}.m-pulley{fill:#1b1f23;stroke:#8b959e;stroke-width:1.6}.m-wire{fill:none;stroke:#a3adb5;stroke-width:1.3}
.m-grip{fill:#15181b;stroke:#c8d0d6;stroke-width:1.6}.m-roll{fill:#2b3137;stroke:#5a646d;stroke-width:1.6}
.m-pivot{fill:#1b1f23;stroke:#a3adb5;stroke-width:1.6}.m-pivot-in{fill:#a3adb5}.m-disc{fill:#30363c;stroke:#6b757e;stroke-width:2}
.m-vgrip{fill:none;stroke:#c8d0d6;stroke-width:2.4;stroke-linejoin:round}.m-plat{fill:#23282d;stroke:#66717b;stroke-width:2}
.m-arrow{fill:none;stroke:#22c55e;stroke-width:1.6;stroke-dasharray:3 2;opacity:.8}.m-arrowhead{fill:#22c55e}
.path{fill:none;stroke:#22c55e;stroke-width:1.4;stroke-dasharray:2 3;opacity:.55}.path-head{fill:#22c55e;opacity:.9}
.cue{font:600 8.5px system-ui,-apple-system,sans-serif;fill:#c8d0d6}.cue-n{fill:#22c55e}.cue-bg{fill:#0b0c0d;opacity:.55}`;
