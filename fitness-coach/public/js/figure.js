// Animierte Übungsdemonstration: Skelett-Figur mit Vorwärtskinematik (SVG), läuft direkt in der App.
// Winkel: Gliedmassen absolut (0 = nach unten, 90 = nach vorne, 180 = nach oben); Rumpf: 0 = aufrecht, 90 = nach vorne geneigt.
// Geräteübungen (Schlüssel "m") zeichnen eine generische Maschine aus machines.js, zeigen die Bewegungsbahn und die Phase (Kraftphase/zurück).
import { MACHINE, MACHINE_STYLE, cableStation } from './machines.js';
const L = { torso: 48, upper: 27, fore: 25, thigh: 38, shin: 37, head: 9 };
const G = 165; // Bodenlinie
const rad = (d) => (d * Math.PI) / 180;
const limb = (p, a, len) => ({ x: p.x + len * Math.sin(rad(a)), y: p.y + len * Math.cos(rad(a)) });

const STAND = { anchor: 'foot', fx: 120, fy: G, torso: 0, sh: 4, el: 4, th: 0, kn: 0 };
const st = (o) => ({ ...STAND, ...o });
const LIE = (o) => ({ anchor: 'hip', hx: 125, hy: 150, torso: -90, ...o });
const QUAD = (o) => ({ anchor: 'hip', hx: 100, hy: 118, torso: 92, sh: 0, el: 0, th: 0, kn: -90, ...o });
const PLANK_HI = { anchor: 'foot', fx: 60, fy: G, torso: 66, th: -66, kn: -66, sh: 0, el: 0 };

export const POSES = {
  squat: [st({ sh: 90, el: 90 }), st({ torso: 40, th: 85, kn: -30, sh: 90, el: 90 })],
  lunge: [st({ th: 15, kn: 5, th2: -15, kn2: -20, sh: 0, el: 0 }), st({ fx: 140, th: 85, kn: 0, th2: -15, kn2: -80, sh: 0, el: 0 })],
  deadlift: [st({ torso: 72, th: 60, kn: -15, sh: 0, el: 0 }), st({ sh: 0, el: 0 })],
  rdl: [st({ sh: 0, el: 0 }), st({ torso: 80, th: 15, kn: -8, sh: 0, el: 0 })],
  row: [st({ torso: 70, th: 22, kn: -15, sh: 0, el: 0 }), st({ torso: 70, th: 22, kn: -15, sh: -75, el: -5 })],
  row_seated: [{ anchor: 'hip', hx: 100, hy: 150, torso: 10, th: 88, kn: 75, sh: 90, el: 90, cable: { x: 232, y: 140 } },
    { anchor: 'hip', hx: 100, hy: 150, torso: -12, th: 88, kn: 75, sh: -40, el: 85, cable: { x: 232, y: 140 } }],
  bench: [LIE({ hx: 140, hy: 118, th: 75, kn: 0, sh: 180, el: 180, bench: [62, 125, 95] }), LIE({ hx: 140, hy: 118, th: 75, kn: 0, sh: 50, el: 170, bench: [62, 125, 95] })],
  incline: [{ anchor: 'hip', hx: 140, hy: 128, torso: -55, th: 80, kn: 0, sh: 150, el: 155, incline: true }, { anchor: 'hip', hx: 140, hy: 128, torso: -55, th: 80, kn: 0, sh: 70, el: 160, incline: true }],
  pushup: [PLANK_HI, { anchor: 'foot', fx: 60, fy: G, torso: 80, th: -80, kn: -80, sh: -60, el: 60 }],
  fly: [LIE({ hx: 140, hy: 118, th: 75, kn: 0, sh: 180, el: 180, bench: [62, 125, 95] }), LIE({ hx: 140, hy: 118, th: 75, kn: 0, sh: 55, el: 70, bench: [62, 125, 95] })],
  fly_stand: [st({ torso: 10, sh: 40, el: 55, th2: -12, kn2: -12 }), st({ torso: 10, sh: 95, el: 92, th2: -12, kn2: -12 })],
  press_seated: [{ anchor: 'hip', hx: 105, hy: 128, torso: -5, th: 90, kn: 0, sh: -50, el: 90, seat: true }, { anchor: 'hip', hx: 105, hy: 128, torso: -5, th: 90, kn: 0, sh: 90, el: 90, seat: true }],
  ohp: [st({ sh: 25, el: 165 }), st({ sh: 180, el: 180 })],
  lateral: [st({ sh: 5, el: 8 }), st({ sh: 88, el: 92 })],
  front_raise: [st({ sh: 0, el: 0 }), st({ sh: 95, el: 95 })],
  reverse_fly: [st({ torso: 72, th: 15, kn: -10, sh: 0, el: 5 }), st({ torso: 72, th: 15, kn: -10, sh: -65, el: -55 })],
  shrug: [st({ sh: 0, el: 0 }), st({ sh: 0, el: 0, tl: 5 })],
  curl: [st({ sh: 4, el: 4 }), st({ sh: 12, el: 160 })],
  pushdown: [st({ torso: 10, sh: -12, el: 110, cable: { x: 150, y: 8 } }), st({ torso: 10, sh: -12, el: 2, cable: { x: 150, y: 8 } })],
  overhead_ext: [st({ sh: 172, el: -20 }), st({ sh: 175, el: 178 })],
  skullcrusher: [LIE({ hx: 140, hy: 118, th: 75, kn: 0, sh: 165, el: 170, bench: [62, 125, 95] }), LIE({ hx: 140, hy: 118, th: 75, kn: 0, sh: 160, el: -55, bench: [62, 125, 95] })],
  bench_dips: [{ anchor: 'hip', hx: 110, hy: 125, torso: 0, th: 82, kn: 5, sh: -25, el: -25, box: [55, 128, 45] }, { anchor: 'hip', hx: 110, hy: 145, torso: 5, th: 70, kn: 15, sh: -75, el: -5, box: [55, 128, 45] }],
  dips: [{ anchor: 'hip', hx: 120, hy: 105, torso: 8, th: -5, kn: -45, sh: 0, el: 0, dipbar: true }, { anchor: 'hip', hx: 120, hy: 128, torso: 25, th: -5, kn: -45, sh: -65, el: 12, dipbar: true }],
  pullup: [{ anchor: 'hand', ax: 118, ay: 6, torso: 0, sh: 178, el: 180, th: 10, kn: -70, pullbar: true }, { anchor: 'hand', ax: 118, ay: 6, torso: 5, sh: -25, el: 172, th: 15, kn: -75, pullbar: true }],
  pulldown: [{ anchor: 'hip', hx: 112, hy: 132, torso: -8, th: 90, kn: 0, sh: 172, el: 176, cable: { x: 125, y: 0 }, seat: true, thighpad: true }, { anchor: 'hip', hx: 112, hy: 132, torso: -14, th: 90, kn: 0, sh: -15, el: 165, cable: { x: 125, y: 0 }, seat: true, thighpad: true }],
  facepull: [st({ torso: -5, sh: 90, el: 90, cable: { x: 232, y: 46 } }), st({ torso: -8, sh: -110, el: 150, cable: { x: 232, y: 46 } })],
  pullapart: [st({ sh: 90, el: 90 }), st({ sh: -50, el: -50 })],
  inverted_row: [{ anchor: 'hand', ax: 178, ay: 78, torso: 72, th: -72, kn: -72, sh: 163, el: 165, table: true }, { anchor: 'hand', ax: 178, ay: 78, torso: 72, th: -72, kn: -72, sh: 20, el: 150, table: true }],
  hyperext: [{ anchor: 'hip', hx: 120, hy: 110, torso: 150, th: -60, kn: -60, sh: 140, el: 40, rel: true, pad: true }, { anchor: 'hip', hx: 120, hy: 110, torso: 62, th: -60, kn: -60, sh: 140, el: 40, rel: true, pad: true }],
  superman: [LIE({ hy: 156, torso: 90, th: -90, kn: -90, sh: 180, el: 180, rel: true }), LIE({ hy: 156, torso: 78, th: -82, kn: -82, sh: 180, el: 180, rel: true })],
  plank: [{ anchor: 'foot', fx: 50, fy: G, torso: 82, th: -82, kn: -82, sh: 0, el: 90 }, { anchor: 'foot', fx: 50, fy: G, torso: 80, th: -80, kn: -80, sh: 0, el: 90 }],
  side_plank: [{ anchor: 'foot', fx: 50, fy: G, torso: 76, th: -76, kn: -76, sh: 0, el: 90, sh2: 180, el2: 180 }, { anchor: 'foot', fx: 50, fy: G, torso: 72, th: -72, kn: -72, sh: 0, el: 90, sh2: 180, el2: 180 }],
  crunch: [LIE({ hy: 156, th: 140, kn: 20, sh: 165, el: 205, rel: true }), LIE({ hy: 156, torso: -58, th: 140, kn: 20, sh: 165, el: 205, rel: true })],
  leg_raise: [LIE({ hy: 156, th: 92, kn: 92, sh: 0, el: 0, rel: true }), LIE({ hy: 156, th: 175, kn: 175, sh: 0, el: 0, rel: true })],
  hanging_leg_raise: [{ anchor: 'hand', ax: 118, ay: 6, torso: 0, sh: 178, el: 180, th: 5, kn: -30, pullbar: true }, { anchor: 'hand', ax: 118, ay: 6, torso: -10, sh: 178, el: 180, th: 100, kn: 100, pullbar: true }],
  deadbug: [LIE({ hy: 156, sh: 180, el: 180, th: 180, kn: 90 }), LIE({ hy: 156, sh: -95, el: -95, th: 100, kn: 100, sh2: 180, el2: 180, th2: 180, kn2: 90 })],
  twist: [{ anchor: 'hip', hx: 120, hy: 155, torso: -30, th: 125, kn: 55, sh: 120, el: 60 }, { anchor: 'hip', hx: 120, hy: 155, torso: -30, th: 125, kn: 55, sh: 60, el: 120 }],
  mountain: [{ ...PLANK_HI, th2: 55, kn2: -40 }, { ...PLANK_HI, th: 55, kn: -40, th2: -66, kn2: -66 }],
  rollout: [{ anchor: 'hip', hx: 95, hy: 122, torso: 35, th: 0, kn: -90, sh: 20, el: 20 }, { anchor: 'hip', hx: 110, hy: 140, torso: 85, th: -40, kn: -90, sh: 95, el: 95 }],
  cable_crunch: [{ anchor: 'hip', hx: 120, hy: 124, torso: -5, th: 0, kn: -90, sh: 170, el: -20, rel: true, cable: { x: 135, y: 0 } }, { anchor: 'hip', hx: 120, hy: 124, torso: 75, th: 0, kn: -90, sh: 170, el: -20, rel: true, cable: { x: 135, y: 0 } }],
  legpress: [{ anchor: 'hip', hx: 80, hy: 135, torso: -62, th: 128, kn: 50, sh: 30, el: 30, plate: true }, { anchor: 'hip', hx: 80, hy: 135, torso: -62, th: 122, kn: 118, sh: 30, el: 30, plate: true }],
  leg_ext: [{ anchor: 'hip', hx: 110, hy: 118, torso: -5, th: 90, kn: 0, sh: 10, el: 30, seat: true }, { anchor: 'hip', hx: 110, hy: 118, torso: -5, th: 90, kn: 88, sh: 10, el: 30, seat: true }],
  leg_curl: [LIE({ hy: 140, torso: 90, th: -90, kn: -90, sh: 0, el: 90, bench: [60, 147, 120] }), LIE({ hy: 140, torso: 90, th: -90, kn: -195, sh: 0, el: 90, bench: [60, 147, 120] })],
  calf: [st({ sh: 0, el: 0 }), st({ fy: G - 8, sh: 0, el: 0 })],
  wallsit: [{ anchor: 'hip', hx: 100, hy: 128, torso: 0, th: 90, kn: 0, sh: 90, el: 90, wall: 92 }, { anchor: 'hip', hx: 100, hy: 128, torso: 0, th: 90, kn: 0, sh: 92, el: 92, wall: 92 }],
  stepup: [{ anchor: 'hip', hx: 120, hy: 92, torso: 10, th: 60, kn: -15, th2: 0, kn2: 0, sh: 0, el: 0, box: [130, 135, 60] }, { anchor: 'hip', hx: 152, hy: 60, torso: 0, th: 0, kn: 0, th2: -10, kn2: -35, sh: 0, el: 0, box: [130, 135, 60] }],
  hip_thrust: [{ anchor: 'hip', hx: 130, hy: 155, torso: -59, th: 130, kn: 0, sh: 70, el: 90, box: [50, 128, 45] }, { anchor: 'hip', hx: 130, hy: 128, torso: -85, th: 95, kn: 0, sh: 70, el: 90, box: [50, 128, 45] }],
  bridge: [LIE({ hy: 158, th: 130, kn: 0, sh: 75, el: 80 }), LIE({ hy: 135, torso: -115, th: 95, kn: 0, sh: 75, el: 80 })],
  glute_kickback: [st({ torso: 30, sh: 60, el: 70, cable: { x: 30, y: 160 } }), st({ torso: 30, th: -55, kn: -60, th2: 0, kn2: 0, sh: 60, el: 70, cable: { x: 30, y: 160 }, footAnchor2: true })],
  donkey: [QUAD({}), QUAD({ th: -105, kn: 175, th2: 0, kn2: -90 })],
  side_leg: [LIE({ hy: 156, th: 92, kn: 92, sh: 175, el: 175 }), LIE({ hy: 156, th: 125, kn: 125, th2: 92, kn2: 92, sh: 175, el: 175 })],
  band_walk: [st({ torso: 15, th: 30, kn: -10, th2: 10, kn2: -25, sh: 10, el: 10 }), st({ torso: 15, th: 10, kn: -25, th2: 30, kn2: -10, sh: 10, el: 10 })],
  swing: [st({ torso: 70, th: 25, kn: -15, sh: -30, el: -30 }), st({ sh: 92, el: 92 })],
  run: [{ anchor: 'hip', hx: 120, hy: 92, torso: 12, th: 45, kn: 5, th2: -30, kn2: -100, sh: -45, el: 45, sh2: 40, el2: 120 },
    { anchor: 'hip', hx: 120, hy: 88, torso: 12, th: -30, kn: -100, th2: 45, kn2: 5, sh: 40, el: 120, sh2: -45, el2: 45 }],
  walk: [{ anchor: 'hip', hx: 120, hy: 91, torso: 3, th: 22, kn: 5, th2: -20, kn2: -35, sh: -20, el: 10, sh2: 20, el2: 35 },
    { anchor: 'hip', hx: 120, hy: 91, torso: 3, th: -20, kn: -35, th2: 22, kn2: 5, sh: 20, el: 35, sh2: -20, el2: 10 }],
  bike: [{ anchor: 'hip', hx: 105, hy: 88, torso: 45, th: 80, kn: 15, th2: 35, kn2: -25, sh: 70, el: 85, bike: true },
    { anchor: 'hip', hx: 105, hy: 88, torso: 45, th: 35, kn: -25, th2: 80, kn2: 15, sh: 70, el: 85, bike: true }],
  rowing: [{ anchor: 'foot', fx: 185, fy: 150, torso: 30, th: 140, kn: 15, sh: 95, el: 95, rower: true }, { anchor: 'foot', fx: 185, fy: 150, torso: -25, th: 95, kn: 88, sh: -45, el: 85, rower: true }],
  jump: [st({ sh: 25, el: 70 }), st({ fy: G - 12, sh: 25, el: 70 })],
  jack: [st({ sh: 6, el: 6, sh2: -6, el2: -6 }), st({ fy: G - 4, th: 22, kn: 22, th2: -22, kn2: -22, sh: 165, el: 165, sh2: -165, el2: -165, spread: true })],
  high_knees: [{ anchor: 'hip', hx: 120, hy: 90, torso: 0, th: 95, kn: 0, th2: 0, kn2: 0, sh: -30, el: 60, sh2: 40, el2: 120 }, { anchor: 'hip', hx: 120, hy: 90, torso: 0, th2: 95, kn2: 0, th: 0, kn: 0, sh: 40, el: 120, sh2: -30, el2: 60 }],
  burpee: [st({ sh: 170, el: 175 }), { ...PLANK_HI }],
  thruster: [st({ torso: 25, th: 85, kn: -30, sh: 25, el: 165 }), st({ sh: 180, el: 180 })],
  bear: [QUAD({ hy: 108, th: 30, kn: -70, th2: 5, kn2: -95 }), QUAD({ hy: 108, th: 5, kn: -95, th2: 30, kn2: -70 })],
  situp: [LIE({ hy: 156, th: 140, kn: 20, sh: 180, el: 180, sh2: 60, el2: 60 }), { anchor: 'hip', hx: 125, hy: 156, torso: -15, th: 120, kn: 20, sh: 180, el: 180, sh2: 0, el2: 0 }],
  arm_circle: [st({ sh: 0, el: 0, loop: true }), st({ sh: 360, el: 360, loop: true })],
  hip_circle: [st({ torso: -12, sh: 30, el: 60 }), st({ torso: 12, sh: 30, el: 60 })],
  catcow: [QUAD({ torso: 86 }), QUAD({ torso: 98 })],
  stretch_chest: [st({ sh: -55, el: -55, wall: 70 }), st({ torso: 5, sh: -62, el: -62, wall: 70 })],
  stretch_side: [st({ sh: 180, el: 180, torso: -6 }), st({ sh: 160, el: 150, torso: -16 })],
  child: [{ anchor: 'hip', hx: 100, hy: 148, torso: 118, th: 100, kn: -82, sh: 90, el: 90 }, { anchor: 'hip', hx: 100, hy: 148, torso: 122, th: 100, kn: -82, sh: 92, el: 92 }],
  stretch_triceps: [st({ sh: 172, el: -15 }), st({ sh: 178, el: -10 })],
  stretch_quad: [st({ th: -10, kn: 172, th2: 0, kn2: 0, sh: -30, el: 10, footAnchor2: true }), st({ th: -14, kn: 176, th2: 0, kn2: 0, sh: -34, el: 12, footAnchor2: true })],
  stretch_ham: [st({ torso: 40, th: 30, kn: 30, th2: -5, kn2: -5, sh: 60, el: 60, footAnchor2: true }), st({ torso: 60, th: 30, kn: 30, th2: -5, kn2: -5, sh: 70, el: 70, footAnchor2: true })],
  stretch_calf: [st({ torso: 25, th: 25, kn: -10, th2: -25, kn2: -25, sh: 80, el: 80, wall: 205 }), st({ torso: 28, th: 30, kn: -14, th2: -27, kn2: -27, sh: 82, el: 82, wall: 205 })],
  cobra: [LIE({ hy: 158, torso: 90, th: -90, kn: -90, sh: -40, el: 60 }), LIE({ hy: 158, torso: 55, th: -90, kn: -90, sh: -5, el: -5 })],
};

// Geräte-Posen: [Ausgangsposition, Endposition der Kraftphase]; cue = [Kraftphase, Rückweg], track = Gelenk für die Bewegungsbahn
const M = (m, a, b, cue, track = 'hand') => [{ ...a, m, lift: 0, cue, track }, { ...b, m, lift: 1, cue, track }];
const SIT = (o) => ({ anchor: 'hip', hx: 100, hy: 122, torso: -14, th: 88, kn: 5, ...o });
Object.assign(POSES, {
  chest_press: M('chest_press', SIT({ sh: -30, el: 100 }), SIT({ sh: 75, el: 82 }), ['Nach vorne drücken', 'Langsam zurück']),
  row_machine: M('row_machine', { anchor: 'hip', hx: 92, hy: 124, torso: 4, th: 90, kn: 0, sh: 95, el: 95 }, { anchor: 'hip', hx: 92, hy: 124, torso: 2, th: 90, kn: 0, sh: -60, el: 90 },
    ['Ellbogen nach hinten ziehen', 'Arme langsam strecken']),
  pulldown_machine: M('pulldown_machine', { anchor: 'hip', hx: 108, hy: 132, torso: -8, th: 90, kn: 0, sh: 172, el: 176 }, { anchor: 'hip', hx: 108, hy: 132, torso: -14, th: 90, kn: 0, sh: -15, el: 165 },
    ['Griffe zur Brust ziehen', 'Arme langsam nach oben']),
  ab_crunch_machine: M('ab_crunch', { anchor: 'hip', hx: 112, hy: 128, torso: -6, th: 88, kn: 0, sh: 150, el: -30, rel: true }, { anchor: 'hip', hx: 112, hy: 128, torso: 38, th: 88, kn: 0, sh: 150, el: -30, rel: true },
    ['Oberkörper einrollen', 'Langsam aufrichten'], 'shoulder'),
  torso_rotation: [
    { anchor: 'hip', hx: 116, hy: 90, torso: 0, th: 10, kn: 6, th2: -4, kn2: -10, sh: 35, el: -135, sh2: -35, el2: 135, m: 'torso_rot', rot: -40, rotv: 1, cue: ['Becken nach rechts drehen', 'Becken nach links drehen'] },
    { anchor: 'hip', hx: 124, hy: 90, torso: 0, th: 4, kn: 10, th2: -10, kn2: -6, sh: 35, el: -135, sh2: -35, el2: 135, m: 'torso_rot', rot: 40, rotv: -1, cue: ['Becken nach rechts drehen', 'Becken nach links drehen'] }],
  cable_row: M('cable_row', { anchor: 'hip', hx: 96, hy: 150, torso: 12, th: 86, kn: 75, sh: 90, el: 90 }, { anchor: 'hip', hx: 96, hy: 150, torso: -6, th: 86, kn: 75, sh: -40, el: 85 },
    ['Griff zum Bauch ziehen', 'Arme langsam nach vorne']),
  leg_ext_machine: M('leg_ext', { anchor: 'hip', hx: 112, hy: 118, torso: -10, th: 90, kn: 0, sh: 10, el: 30 }, { anchor: 'hip', hx: 112, hy: 118, torso: -10, th: 90, kn: 88, sh: 10, el: 30 },
    ['Beine strecken', 'Langsam absenken'], 'foot'),
  leg_curl_machine: M('leg_curl', LIE({ hx: 132, hy: 138, torso: 90, th: -90, kn: -92, sh: 0, el: 90, bench: [60, 145, 118] }), LIE({ hx: 132, hy: 138, torso: 90, th: -90, kn: -200, sh: 0, el: 90, bench: [60, 145, 118] }),
    ['Fersen zum Gesäss', 'Langsam strecken'], 'foot'),
  legpress_machine: M('legpress', { anchor: 'hip', hx: 78, hy: 140, torso: -62, th: 160, kn: 75, sh: 30, el: 30 }, { anchor: 'hip', hx: 78, hy: 140, torso: -62, th: 118, kn: 116, sh: 30, el: 30 },
    ['Platte wegdrücken', 'Langsam beugen'], 'foot'),
  shoulder_press_machine: M('shoulder_press', { anchor: 'hip', hx: 112, hy: 126, torso: -6, th: 88, kn: 5, sh: 20, el: 170 }, { anchor: 'hip', hx: 112, hy: 126, torso: -6, th: 88, kn: 5, sh: 172, el: 176 },
    ['Nach oben drücken', 'Langsam ablassen']),
  pec_deck: M('pec_deck', { anchor: 'hip', hx: 110, hy: 124, torso: -6, th: 88, kn: 5, sh: -80, el: 178 }, { anchor: 'hip', hx: 110, hy: 124, torso: -6, th: 88, kn: 5, sh: 80, el: 178 },
    ['Arme vor der Brust schliessen', 'Langsam öffnen']),
});
// Kabelzug-Übungen: Endposition = Kraftphase
const CABLE_CUE = { pushdown: ['Arme strecken', 'Langsam beugen'], facepull: ['Seil zum Gesicht ziehen', 'Langsam zurück'], fly_stand: ['Hände zusammenführen', 'Langsam öffnen'],
  pulldown: ['Stange zur Brust ziehen', 'Langsam nach oben'], row_seated: ['Griff zum Bauch ziehen', 'Langsam nach vorne'], cable_crunch: ['Einrollen', 'Langsam aufrichten'],
  glute_kickback: ['Bein nach hinten drücken', 'Langsam zurück'], curl: ['Hoch beugen', 'Langsam senken'], lateral: ['Seitlich heben', 'Langsam senken'] };
const ALIAS = { pushup_knee: 'pushup', pike: 'pushup' };
POSES.pike = [{ anchor: 'foot', fx: 70, fy: G, torso: 140, th: -35, kn: -35, sh: 175, el: 175 }, { anchor: 'foot', fx: 70, fy: G, torso: 150, th: -35, kn: -35, sh: 150, el: 200 }];
delete ALIAS.pike;
POSES.pushup_knee = [{ anchor: 'hip', hx: 120, hy: 128, torso: 68, th: -45, kn: -100, sh: 0, el: 0 }, { anchor: 'hip', hx: 125, hy: 145, torso: 80, th: -70, kn: -100, sh: -55, el: 55 }];
delete ALIAS.pushup_knee;

function solve(p) {
  const tl = L.torso + (p.tl || 0);
  const arm = (sh, el) => (p.rel ? { sh: sh - p.torso, el: el - p.torso } : { sh, el });
  const a1 = arm(p.sh ?? 0, p.el ?? 0);
  const a2 = arm(p.sh2 ?? p.sh ?? 0, p.el2 ?? p.el ?? 0);
  const up = (pt, a, len) => ({ x: pt.x + len * Math.sin(rad(a)), y: pt.y - len * Math.cos(rad(a)) });
  let hip;
  const th = p.th ?? 0, kn = p.kn ?? 0, th2 = p.th2 ?? th, kn2 = p.kn2 ?? kn;
  if (p.anchor === 'hip') hip = { x: p.hx, y: p.hy };
  else if (p.anchor === 'hand') {
    // Hand fix -> zurück zum Hüftpunkt rechnen
    const elbow = limb({ x: p.ax, y: p.ay }, a1.el + 180, L.fore);
    const sh = limb(elbow, a1.sh + 180, L.upper);
    hip = up(sh, p.torso + 180, tl);
  } else {
    const useSecond = p.footAnchor2;
    const t = useSecond ? th2 : th, k = useSecond ? kn2 : kn;
    const knee = limb({ x: p.fx, y: p.fy }, k + 180, L.shin);
    hip = limb(knee, t + 180, L.thigh);
  }
  const shoulder = up(hip, p.torso, tl);
  const head = up(shoulder, p.torso, 14);
  const elbow = limb(shoulder, a1.sh, L.upper), hand = limb(elbow, a1.el, L.fore);
  const elbow2 = limb(shoulder, a2.sh, L.upper), hand2 = limb(elbow2, a2.el, L.fore);
  const knee = limb(hip, th, L.thigh), foot = limb(knee, kn, L.shin);
  const knee2 = limb(hip, th2, L.thigh), foot2 = limb(knee2, kn2, L.shin);
  return { hip, shoulder, head, elbow, hand, elbow2, hand2, knee, foot, knee2, foot2 };
}

const lerp = (a, b, t) => a + (b - a) * t;
function interp(A, B, t) {
  const o = { ...A };
  for (const k of Object.keys(B)) if (typeof B[k] === 'number' && typeof A[k] === 'number') o[k] = lerp(A[k], B[k], t);
  for (const k of ['sh2', 'el2', 'th2', 'kn2']) {
    if (A[k] == null && B[k] != null) o[k] = lerp(A[k.slice(0, 2)] ?? 0, B[k], t);
    if (A[k] != null && B[k] == null) o[k] = lerp(A[k], B[k.slice(0, 2)] ?? 0, t);
  }
  return o;
}

const line = (a, b, cls) => `<line class="${cls}" x1="${a.x.toFixed(1)}" y1="${a.y.toFixed(1)}" x2="${b.x.toFixed(1)}" y2="${b.y.toFixed(1)}"/>`;

function drawProps(p, j, prop, t = 0, track = 'hand') {
  let s = '';
  if (p.bench) { const [x, y, w] = p.bench; s += `<rect class="prop-fill" x="${x}" y="${y}" width="${w}" height="7" rx="3"/><line class="prop" x1="${x + 10}" y1="${y + 7}" x2="${x + 10}" y2="${G}"/><line class="prop" x1="${x + w - 10}" y1="${y + 7}" x2="${x + w - 10}" y2="${G}"/>`; }
  if (p.box) { const [x, y, w] = p.box; s += `<rect class="prop-fill" x="${x}" y="${y}" width="${w}" height="${G - y}" rx="4"/>`; }
  if (p.incline) { const a = { x: j.hip.x + 8, y: j.hip.y + 8 }, b = { x: j.shoulder.x - 4, y: j.shoulder.y + 10 }; s += `<line class="prop thick" x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}"/><line class="prop" x1="${a.x}" y1="${a.y}" x2="${a.x}" y2="${G}"/>`; }
  if (p.seat) s += `<rect class="prop-fill" x="${j.hip.x - 22}" y="${j.hip.y + 6}" width="40" height="6" rx="3"/><line class="prop" x1="${j.hip.x - 2}" y1="${j.hip.y + 12}" x2="${j.hip.x - 2}" y2="${G}"/><line class="prop thick" x1="${j.hip.x - 16}" y1="${j.hip.y + 4}" x2="${j.shoulder.x - 14}" y2="${j.shoulder.y}"/>`;
  if (p.thighpad) s += `<circle class="m-roll" cx="${(j.knee.x - 5).toFixed(1)}" cy="${(j.knee.y - 10).toFixed(1)}" r="6"/>`;
  if (p.pullbar) s += `<line class="prop thick" x1="70" y1="${p.ay}" x2="170" y2="${p.ay}"/>`;
  if (p.dipbar) s += `<line class="prop thick" x1="${j.hand.x - 30}" y1="${j.hand.y + 2}" x2="${j.hand.x + 30}" y2="${j.hand.y + 2}"/><line class="prop" x1="${j.hand.x + 25}" y1="${j.hand.y + 2}" x2="${j.hand.x + 25}" y2="${G}"/>`;
  if (p.table) s += `<rect class="prop-fill" x="${p.ax - 30}" y="${p.ay - 6}" width="70" height="6" rx="2"/><line class="prop" x1="${p.ax + 34}" y1="${p.ay}" x2="${p.ax + 34}" y2="${G}"/>`;
  if (p.wall) s += `<line class="prop thick" x1="${p.wall}" y1="10" x2="${p.wall}" y2="${G}"/>`;
  if (p.pad) s += `<rect class="prop-fill" x="${j.hip.x - 10}" y="${j.hip.y + 4}" width="22" height="8" rx="4"/><line class="prop" x1="${j.hip.x}" y1="${j.hip.y + 12}" x2="${j.hip.x - 30}" y2="${G}"/>`;
  if (p.plate) { const f = j.foot; s += `<line class="prop thick" x1="${f.x + 6}" y1="${f.y - 22}" x2="${f.x + 6}" y2="${f.y + 22}"/><line class="prop" x1="${f.x + 6}" y1="${f.y}" x2="230" y2="${f.y - 40}"/>`; s += `<rect class="prop-fill" x="${j.hip.x - 26}" y="${j.hip.y + 4}" width="34" height="6" rx="3"/>`; }
  if (p.bike) s += `<circle class="prop" cx="${j.hip.x - 5}" cy="150" r="14"/><circle class="prop" cx="${j.hip.x + 85}" cy="150" r="14"/><line class="prop" x1="${j.hip.x}" y1="${j.hip.y + 4}" x2="${j.hip.x + 18}" y2="140"/><line class="prop" x1="${j.hip.x + 18}" y1="140" x2="${j.hip.x + 70}" y2="${j.hip.y - 15}"/>`;
  if (p.rower) s += `<line class="prop thick" x1="40" y1="${j.hip.y + 6}" x2="200" y2="${j.hip.y + 6}"/><line class="prop" x1="195" y1="${p.fy - 15}" x2="195" y2="${p.fy + 10}"/><line class="cable" x1="${j.hand.x}" y1="${j.hand.y}" x2="215" y2="${p.fy - 6}"/><circle class="prop" cx="215" cy="${p.fy - 6}" r="8"/>`;
  const onCable = typeof prop === 'string' && prop.startsWith('cable');
  const hook = track === 'foot' ? j.foot : j.hand;
  if (p.cable && onCable) s += cableStation(p.cable, hook, t);
  else if (p.cable) s += `<line class="cable" x1="${j.hand.x.toFixed(1)}" y1="${j.hand.y.toFixed(1)}" x2="${p.cable.x}" y2="${p.cable.y}"/><circle class="prop-fill" cx="${p.cable.x}" cy="${p.cable.y}" r="5"/>`;
  else if (onCable && !p.m) s += cableStation({ x: 212, y: 156 }, j.hand, t);
  // Gewichte
  const h = j.hand;
  if (prop === 'barbell') s += `<circle class="plate" cx="${h.x.toFixed(1)}" cy="${h.y.toFixed(1)}" r="11"/><circle class="plate-in" cx="${h.x.toFixed(1)}" cy="${h.y.toFixed(1)}" r="3"/>`;
  if (prop === 'barbell_back') s += `<circle class="plate" cx="${(j.shoulder.x - 3).toFixed(1)}" cy="${(j.shoulder.y + 2).toFixed(1)}" r="11"/><circle class="plate-in" cx="${(j.shoulder.x - 3).toFixed(1)}" cy="${(j.shoulder.y + 2).toFixed(1)}" r="3"/>`;
  if (prop === 'barbell_hip') s += `<circle class="plate" cx="${j.hip.x.toFixed(1)}" cy="${(j.hip.y - 9).toFixed(1)}" r="11"/>`;
  if (prop === 'dumbbell_hip') s += `<rect class="db" x="${(j.hip.x - 9).toFixed(1)}" y="${(j.hip.y - 12).toFixed(1)}" width="18" height="7" rx="2"/>`;
  if (prop === 'dumbbell') s += `<rect class="db" x="${(h.x - 9).toFixed(1)}" y="${(h.y - 3.5).toFixed(1)}" width="18" height="7" rx="2"/>` + `<rect class="db" x="${(j.hand2.x - 9).toFixed(1)}" y="${(j.hand2.y - 3.5).toFixed(1)}" width="18" height="7" rx="2" opacity=".5"/>`;
  if (prop === 'goblet') s += `<rect class="db" x="${(h.x - 6).toFixed(1)}" y="${(h.y - 10).toFixed(1)}" width="10" height="20" rx="2"/>`;
  if (prop === 'kettlebell') s += `<circle class="db" cx="${h.x.toFixed(1)}" cy="${(h.y + 9).toFixed(1)}" r="8"/>`;
  return s;
}

const poseOf = (anim) => POSES[anim] || POSES[ALIAS[anim]] || POSES.squat;
const CABLE_TRACK = { glute_kickback: 'foot', cable_crunch: 'shoulder' };
// Hinweise zur Ausführung (nur Geräte- und Kabelzugübungen): [Kraftphase, Rückweg] und das Gelenk für die Bewegungsbahn
function guide(anim, prop) {
  const a = poseOf(anim)[0];
  if (a.cue) return { cue: a.cue, track: a.track || 'hand' };
  if (typeof prop === 'string' && prop.startsWith('cable') && CABLE_CUE[anim]) return { cue: CABLE_CUE[anim], track: CABLE_TRACK[anim] || 'hand' };
  return null;
}
const cache = new Map();
function keyframes(anim, track) {
  const k = anim + '|' + track;
  if (!cache.has(k)) {
    const pair = poseOf(anim);
    const pts = [];
    for (let i = 0; i <= 14; i++) pts.push(solve(interp(pair[0], pair[1], i / 14))[track]);
    cache.set(k, { J: [solve(pair[0]), solve(pair[1])], pts });
  }
  return cache.get(k);
}

// Bewegungsbahn (gestrichelt) mit Pfeil in die aktuelle Richtung
function pathArrow(pts, toEnd) {
  const d = pts.map((q, i) => `${i ? 'L' : 'M'}${q.x.toFixed(1)} ${q.y.toFixed(1)}`).join(' ');
  const [a, b] = toEnd ? [pts[pts.length - 2], pts[pts.length - 1]] : [pts[1], pts[0]];
  const ang = Math.atan2(b.y - a.y, b.x - a.x), c = Math.cos(ang), sn = Math.sin(ang);
  const pt = (dx, dy) => `${(b.x + dx * c - dy * sn).toFixed(1)},${(b.y + dx * sn + dy * c).toFixed(1)}`;
  return `<path class="path" d="${d}"/><polygon class="path-head" points="${pt(4, 0)} ${pt(-4, -3.5)} ${pt(-4, 3.5)}"/>`;
}

function cueText(cue, concentric) {
  const n = concentric ? 1 : 2, txt = `${cue[concentric ? 0 : 1]} · ${concentric ? 'ausatmen' : 'einatmen'}`;
  const w = 20 + txt.length * 4.4;
  return `<rect class="cue-bg" x="4" y="4" width="${w.toFixed(0)}" height="15" rx="7.5"/><circle class="cue-n" cx="12" cy="11.5" r="5"/><text class="cue" x="10" y="14.5" style="fill:#0b0c0d">${n}</text><text class="cue" x="21" y="14.5">${txt}</text>`;
}

// phase: null (Standbild) oder true/false (Kraftphase / Rückweg)
function frame(anim, prop, t, phase = null) {
  const pair = poseOf(anim);
  const p = interp(pair[0], pair[1], t);
  p.phase = phase;
  const j = solve(p);
  const gd = guide(anim, prop);
  const kf = p.m || gd ? keyframes(anim, gd?.track || 'hand') : null;
  const mach = p.m && MACHINE[p.m] ? MACHINE[p.m](p, j, kf.J, p.lift ?? t) : { back: '', front: '' };
  const back = line(j.shoulder, j.elbow2, 'limb back') + line(j.elbow2, j.hand2, 'limb back') + line(j.hip, j.knee2, 'limb back') + line(j.knee2, j.foot2, 'limb back');
  const front = line(j.hip, j.knee, 'limb') + line(j.knee, j.foot, 'limb') + line(j.hip, j.shoulder, 'limb torso') + line(j.shoulder, j.elbow, 'limb') + line(j.elbow, j.hand, 'limb');
  const head = `<circle class="head" cx="${j.head.x.toFixed(1)}" cy="${j.head.y.toFixed(1)}" r="${L.head}"/>`;
  const joints = [j.knee, j.elbow, j.hip, j.shoulder].map((q) => `<circle class="joint" cx="${q.x.toFixed(1)}" cy="${q.y.toFixed(1)}" r="2.6"/>`).join('');
  const guideSvg = phase != null && gd ? (p.m === 'torso_rot' ? '' : pathArrow(kf.pts, phase)) + cueText(gd.cue, phase) : '';
  return mach.back + drawProps(p, j, prop, t, gd?.track) + back + front + head + joints + mach.front + guideSvg;
}

const STYLE = `<style>
.limb{stroke:#e9ecef;stroke-width:9;stroke-linecap:round}.limb.torso{stroke-width:12}.limb.back{stroke:#7b858d}
.head{fill:#e9ecef}.joint{fill:#22c55e}.prop{stroke:#4b535b;stroke-width:3;fill:none;stroke-linecap:round}.prop.thick{stroke-width:6}
.prop-fill{fill:#3a4148}.cable{stroke:#5d6b75;stroke-width:1.5;stroke-dasharray:3 3}.plate{fill:#22c55e;opacity:.95}.plate-in{fill:#0b0c0d}.db{fill:#22c55e}
.ground{stroke:#2a2e33;stroke-width:2}${MACHINE_STYLE}</style>`;

// Rendert eine animierte Figur in ein Element. Gibt eine Steuerung zurück.
export function exerciseFigure(el, anim, prop, { autoplay = true, speed = 1, still = false } = {}) {
  const loop = !!(POSES[anim]?.[0]?.loop);
  el.innerHTML = `<svg viewBox="0 0 240 180" role="img" aria-label="Animierte Übungsdemonstration">${STYLE}<line class="ground" x1="0" y1="${G + 6}" x2="240" y2="${G + 6}"/><g class="fig"></g></svg>`;
  const g = el.querySelector('.fig');
  let raf = 0, start = performance.now(), playing = autoplay && !still && !matchMedia('(prefers-reduced-motion: reduce)').matches, pausedAt = 0;
  const period = (guide(anim, prop) ? 3400 : 2600) / speed;
  // Geräteübungen: Kraftphase zügig (40 %), Rückweg langsam und kontrolliert (60 %)
  const tempo = !!guide(anim, prop);
  const ease = (x) => 0.5 - 0.5 * Math.cos(Math.PI * x);
  const draw = (now) => {
    const ph = ((now - start) % period) / period;
    if (loop) g.innerHTML = frame(anim, prop, ph);
    else if (tempo) g.innerHTML = ph < 0.4 ? frame(anim, prop, ease(ph / 0.4), true) : frame(anim, prop, ease(1 - (ph - 0.4) / 0.6), false);
    else g.innerHTML = frame(anim, prop, 0.5 - 0.5 * Math.cos(ph * 2 * Math.PI));
    if (playing) raf = requestAnimationFrame(draw);
  };
  if (still) g.innerHTML = frame(anim, prop, 0.75);
  else if (playing) raf = requestAnimationFrame(draw);
  else g.innerHTML = frame(anim, prop, 0, guide(anim, prop) ? true : null);
  // Animation stoppen, wenn Element aus dem DOM entfernt wurde
  const mo = new MutationObserver(() => { if (!el.isConnected) { cancelAnimationFrame(raf); mo.disconnect(); } });
  mo.observe(document.body, { childList: true, subtree: true });
  return {
    play() { if (playing) return; playing = true; start = performance.now() - pausedAt; raf = requestAnimationFrame(draw); },
    pause() { playing = false; pausedAt = (performance.now() - start) % period; cancelAnimationFrame(raf); },
    toggle() { playing ? this.pause() : this.play(); return playing; },
    get playing() { return playing; },
  };
}

// Statisches Vorschaubild (für Listen)
export function figureThumb(anim, prop) {
  return `<svg viewBox="0 0 240 180" aria-hidden="true">${STYLE}<line class="ground" x1="0" y1="${G + 6}" x2="240" y2="${G + 6}"/>${frame(anim, prop, 0.8)}</svg>`;
}

export function videoEmbed(url) {
  if (!url) return '';
  const yt = url.match(/(?:youtube(?:-nocookie)?\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/)|youtu\.be\/)([\w-]{11})/);
  if (yt) return `<div class="video-frame"><iframe src="https://www.youtube-nocookie.com/embed/${yt[1]}?rel=0&playsinline=1" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen title="Übungsvideo"></iframe></div>`;
  const vm = url.match(/vimeo\.com\/(\d+)/);
  if (vm) return `<div class="video-frame"><iframe src="https://player.vimeo.com/video/${vm[1]}" allow="autoplay; fullscreen; picture-in-picture" allowfullscreen title="Übungsvideo"></iframe></div>`;
  if (/^https:\/\/[^"'<>\s]+\.(mp4|webm|mov)(\?[^"'<>\s]*)?$/i.test(url)) return `<div class="video-frame"><video src="${url.replace(/"/g, '')}" controls playsinline loop muted></video></div>`;
  return '';
}
