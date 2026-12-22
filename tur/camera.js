// Geometria camerei, în metri. x = distanța de la peretele cu ușa, z = de sus în jos pe schiță, y = înălțimea.
// Măsurat: 2,10 m sub grinda lungă; 1,20 m unde tavanul înclinat atinge peretele. De aici rezultă panta și tavanul drept la 2,71 m.
export const H = 2.71, PANTA = 0.4441, X0 = 2.2;               // tavan drept până la x=2.2, apoi pantă
export const tavan = x => x < X0 ? H : H - PANTA * (x - X0);
// rot = direcția în care stă scaunul față de birou (radiani)
export const POZITII = {
  1: { x: 0.42, z: 1.95, rot: Math.PI / 2 },
  2: { x: 1.85, z: 0.42, rot: 0 },
  3: { x: 3.75, z: 0.42, rot: 0 },
  4: { x: 2.25, z: 4.57, rot: Math.PI },
  5: { x: 3.86, z: 4.57, rot: Math.PI },
  6: { x: 0.42, z: 6.65, rot: Math.PI / 2 },
  7: { x: 0.42, z: 8.26, rot: Math.PI / 2 },
  8: { x: 3.38, z: 6.18, rot: -Math.PI / 2 },
  9: { x: 3.38, z: 7.79, rot: -Math.PI / 2 },
};
export const GOALE = [4, 5]; // birourile de la zidul scund, fără echipamente
export const USA = { z0: 3.45, z1: 4.35, h: 2.1 };
export const TEXEL = 40, ATLAS = 1024;
export const HOL = { x: -3.3, z0: 2.0, z1: 4.7, casa: -1.0, perete: -.95 }; // casa = capătul casei scării
export const SOARE = [.55, .75, .35]; // direcția spre soare; intră prin luminator și lucarnă

export function construieste(T) {
  const V = (x, y, z) => new T.Vector3(x, y, z);
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const supr = [], parti = new Map();

  /* ---------- suprafețe plane, cu hartă de lumină ---------- */
  function plan(mat, O, U, W, pts, holes = [], tag = '', tx = TEXEL) {
    const sh = new T.Shape(pts.map(p => new T.Vector2(p[0], p[1])));
    holes.forEach(h => sh.holes.push(new T.Path(h.map(p => new T.Vector2(p[0], p[1])))));
    const g = new T.ShapeGeometry(sh), p = g.attributes.position, n = U.clone().cross(W);
    const us = pts.map(p => p[0]), vs = pts.map(p => p[1]);
    const b = { u0: Math.min(...us), v0: Math.min(...vs), u1: Math.max(...us), v1: Math.max(...vs) };
    const uv = new Float32Array(p.count * 2);
    for (let i = 0; i < p.count; i++) {
      const u = p.getX(i), v = p.getY(i); uv[2 * i] = u; uv[2 * i + 1] = v;
      p.setXYZ(i, O.x + U.x * u + W.x * v, O.y + U.y * u + W.y * v, O.z + U.z * u + W.z * v);
      g.attributes.normal.setXYZ(i, n.x, n.y, n.z);
    }
    g.setAttribute('uv', new T.BufferAttribute(uv, 2));
    supr.push({ mat, g, O, U, W, n, pts, holes, b, tag, tx });
  }
  const X = V(1, 0, 0), Y = V(0, 1, 0), Z = V(0, 0, 1), nX = V(-1, 0, 0), nZ = V(0, 0, -1), O = V(0, 0, 0);
  const dr = (a, b, c, d) => [[a, b], [c, b], [c, d], [a, d]];
  // podea
  plan('mocheta', O, X, nZ, [[.57, 0], [.57, -1.08], [0, -1.08], [0, -9.1], [3.8, -9.1], [3.8, -5], [5.6, -5], [5.6, 0]], [], "", 60);
  // peretele cu ușa
  plan('tencuiala', V(0, 0, 9.1), nZ, Y, [[0, 0], [9.1 - USA.z1, 0], [9.1 - USA.z1, USA.h], [9.1 - USA.z0, USA.h], [9.1 - USA.z0, 0], [8.02, 0], [8.02, H], [0, H]]);
  plan('tencuiala', V(0, 0, 1.08), X, Y, dr(0, 0, .57, H));
  plan('tencuiala', V(.57, 0, 1.08), nZ, Y, dr(0, 0, 1.08, H));
  // peretele de 5,60
  plan('tencuiala', O, X, Y, [[.57, 0], [5.6, 0], [5.6, tavan(5.6)], [X0, H], [.57, H]]);
  // peretele de sub streașină, cu lucarnă
  const LZ0 = 1.2, LZ1 = 2.8, CO = 2.54, PO = 1.9, xl = y => X0 + (H - y) / PANTA, jos = tavan(5.6); // CO = coama lucarnei, PO = marginea ei
  const ogl = P => P.map(([z, y]) => [4 - z, y]).reverse(); // fereastra din dreapta e în oglindă
  const F1 = [[1.23, 1.2], [1.83, 1.2], [1.83, 2.385], [1.23, 1.905]], g1 = [[1.368, 1.28], [1.72, 1.28], [1.72, 1.835], [1.368, 1.835]], g2 = [[1.429, 1.955], [1.775, 1.955], [1.775, 2.232]];
  const F4 = ogl(F1), g3 = ogl(g1), g4 = ogl(g2);
  plan('alb', V(5.6, 0, 0), Z, Y, [[0, 0], [5, 0], [5, jos], [LZ1, jos], [LZ1, PO], [2, CO], [LZ0, PO], [LZ0, jos], [0, jos]], [F1, F4]);
  plan('tamplarie', V(5.606, 0, 0), Z, Y, F1, [g1, g2]); plan('tamplarie', V(5.606, 0, 0), Z, Y, F4, [g3, g4]);
  // perete plin între cele două zone, peretele scund, peretele de 3,80 din capăt
  plan('tencuiala', V(5.6, 0, 5), nX, Y, [[0, 0], [1.8, 0], [1.8, tavan(3.8)], [0, jos]]);
  plan('tencuiala', V(3.8, 0, 5), Z, Y, dr(0, 0, 4.1, tavan(3.8)));
  const fer2 = dr(2.62, .85, 3.68, 2.25), fer3 = [[.2, .55], [.85, .55], [.85, 1.6], [.2, 1.2]], g5 = [[.265, 1.02], [.785, 1.02], [.785, 1.487], [.265, 1.167]], g6 = dr(.3, .65, .745, .885), g7 = dr(2.705, 1.3, 3.595, 2.165), g8 = dr(2.705, .925, 3.595, 1.175);
  plan('tamplarie', V(3.8, 0, 9.106), nX, Y, fer2, [g7, g8]); plan('tamplarie', V(3.8, 0, 9.106), nX, Y, fer3, [g5, g6]);
  plan('alb', V(3.8, 0, 9.1), nX, Y, [[0, 0], [3.8, 0], [3.8, H], [1.6, H], [0, tavan(3.8)]], [fer2, fer3]);
  // zidul scund
  plan('tencuiala', V(3.8, 0, 5), nX, Y, dr(0, 0, 3, .66));
  plan('tencuiala', V(.8, 0, 5.3), X, Y, dr(0, 0, 3, .66));
  plan('tencuiala', V(.8, 0, 5), Z, Y, dr(0, 0, .3, .66));
  // tavan drept, tavan înclinat, lucarnă, luminator
  // scafa: poliță la 19,5 cm sub tavan, retrasă, cu bandă led ascunsă
  const YS = H - .195, YB = H - .16, xt = y => X0 + (H - y) / PANTA, xs = xt(YS), xb0 = xt(YB), ac = (m, O, U, W, P) => plan(m, O, U, W, P, [], 'acoperis');
  ac('alb', V(0, H, 0), X, Z, [[.87, .3], [X0, .3], [X0, 5], [.3, 5], [.3, 1.38], [.87, 1.38]]); ac('alb', V(0, H, 0), X, Z, dr(.3, 5.3, X0, 9.1));
  ac('alb', V(0, YS, 0), X, Z, [[.57, 0], [xs, 0], [xs, .4], [.97, .4], [.97, 1.48], [.4, 1.48], [.4, 4.9], [xs, 4.9], [xs, 5.4], [.4, 5.4], [.4, 9.1], [0, 9.1], [0, 1.08], [.57, 1.08]]);
  for (const [o, y0, y1] of [[0, YS, YB], [.1, YB, H]]) { const a = xt(y0), b = xt(y1), inX = (z, sgn, x0) => sgn > 0 ? ac('alb', V(0, 0, z), X, Y, [[x0, y0], [a, y0], [b, y1], [x0, y1]]) : ac('alb', V(0, 0, z), nX, Y, [[-a, y0], [-x0, y0], [-x0, y1], [-b, y1]]), inZ = (x, z0, z1) => ac('alb', V(x, 0, z1), nZ, Y, dr(0, y0, z1 - z0, y1));
    inX(.4 - o, 1, .97 - o); inZ(.97 - o, .4 - o, 1.48 - o); ac('alb', V(0, 0, 1.48 - o), X, Y, dr(.4 - o, y0, .97 - o, y1)); inZ(.4 - o, 1.48 - o, 4.9 + o); inX(4.9 + o, -1, .4 - o); inX(5.4 - o, 1, .4 - o); inZ(.4 - o, 5.4 - o, 9.1); }
  const pol = P => ac('alb', V(0, YB, 0), X, nZ, P.map(([x, z]) => [x, -z])); pol([[xb0, .3], [.87, .3], [.87, 1.38], [.3, 1.38], [.3, 5], [xb0, 5], [xb0, 4.9], [.4, 4.9], [.4, 1.48], [.97, 1.48], [.97, .4], [xb0, .4]]); pol([[.3, 5.3], [xb0, 5.3], [xb0, 5.4], [.4, 5.4], [.4, 9.1], [.3, 9.1]]);
  const LED = [[.905, .335, 2.36, .335], [.905, .335, .905, 1.415], [.335, 1.415, .905, 1.415], [.335, 1.415, .335, 4.965], [.335, 4.965, 2.36, 4.965], [.335, 5.335, 2.36, 5.335], [.335, 5.335, .335, 9.08]].map(([a, b, c, d]) => [V(a, YB + .012, b), V(c, YB + .012, d)]);
  const c = 1 / Math.hypot(1, PANTA), s = PANTA * c, S = V(c, -s, 0), L = x => (x - X0) / c, SO = V(X0, H, 0);
  const sk = { a: L(3.5), b: L(4.45), z0: 3.66, z1: 4.4 };
  plan('alb', SO, S, Z, [[0, 0], [L(5.6), 0], [L(5.6), LZ0], [L(xl(PO)), LZ0], [L(xl(CO)), 2], [L(xl(PO)), LZ1], [L(5.6), LZ1], [L(5.6), 5], [L(3.8), 5], [L(3.8), 9.1], [0, 9.1]], [dr(sk.a, sk.z0, sk.b, sk.z1)], 'acoperis');
  { const k = Math.hypot(1, .8), a = xl(PO), b = xl(CO), w = .8 * k; // cele două ape și obrajii lucarnei
    plan('alb', V(0, PO, LZ0), X, V(0, .8 / k, 1 / k), [[a, 0], [5.6, 0], [5.6, w], [b, w]], [], 'acoperis'); plan('alb', V(0, CO, 2), X, V(0, -.8 / k, 1 / k), [[b, 0], [5.6, 0], [5.6, w], [a, w]], [], 'acoperis');
    plan('alb', V(0, 0, LZ0), X, Y, [[a, PO], [5.6, jos], [5.6, PO]], [], 'acoperis'); plan('alb', V(5.6, 0, LZ1), nX, Y, [[0, jos], [5.6 - a, PO], [0, PO]], [], 'acoperis'); }
  const N = V(s, c, 0), at = (a, z, h = 0) => SO.clone().addScaledVector(S, a).addScaledVector(N, h).setZ(z), D = .28;
  plan('alb', at(sk.a, sk.z0), S, N, dr(0, 0, sk.b - sk.a, D), [], 'acoperis');            // z0, privește spre +z
  supr.at(-1).flip = S.clone().cross(N).z < 0;
  plan('alb', at(sk.b, sk.z1), S.clone().negate(), N, dr(0, 0, sk.b - sk.a, D), [], 'acoperis');
  plan('alb', at(sk.a, sk.z1), nZ, N, dr(0, 0, sk.z1 - sk.z0, D), [], 'acoperis');
  plan('alb', at(sk.b, sk.z0), Z, N, dr(0, 0, sk.z1 - sk.z0, D), [], 'acoperis');

  // holul cu parchet și casa scării, de cealaltă parte a ușii
  { const h = 'hol', { x: a, z0, z1, casa: zc, perete: pe } = HOL, g = .15, { z0: u0, z1: u1, h: uh } = USA, jos = -1.5, sus = 4.2, t = 28, pl = (m, O, U, W, P) => plan(m, O, U, W, P, [], h, t);
    plan('parchet', V(a, 0, 0), X, nZ, [[0, -z1], [-a - g, -z1], [-a - g, -u1], [-a, -u1], [-a, -u0], [-a - g, -u0], [-a - g, -z0], [0, -z0]], [], h);
    pl('alb', V(a, H, z0), X, Z, dr(0, 0, -a - g, z1 - z0)); pl('tencuiala', V(a, 0, z1), nZ, Y, [[0, 0], [z1 - z0, 0], [z1 - z0, jos], [z1 - zc, jos], [z1 - zc, sus], [z1 - z0, sus], [z1 - z0, H], [0, H]]);
    pl('tencuiala', V(-g, 0, z1), nX, Y, dr(0, 0, -a - g, H)); pl('tencuiala', V(pe, 0, z0), X, Y, dr(0, 0, -g - pe, H));
    pl('tencuiala', V(-g, 0, z0), Z, Y, [[0, 0], [u0 - z0, 0], [u0 - z0, uh], [u1 - z0, uh], [u1 - z0, 0], [z1 - z0, 0], [z1 - z0, H], [0, H]]);
    pl('tencuiala', V(-g, 0, u0), X, Y, dr(0, 0, g, uh)); pl('tencuiala', V(0, 0, u1), nX, Y, dr(0, 0, g, uh)); pl('tencuiala', V(-g, uh, u0), X, Z, dr(0, 0, g, u1 - u0));
    pl('tencuiala', V(a, 0, zc), X, Y, dr(0, jos, pe - a, sus)); pl('tencuiala', V(pe, 0, zc), Z, Y, dr(0, jos, z0 - zc, sus)); pl('tencuiala', V(pe, 0, z0), nX, Y, dr(0, H, pe - a, sus)); pl('tencuiala', V(pe, 0, z0), nX, Y, dr(0, jos, pe - a, 0));
    pl('parchet', V(a, -1.36, 0), X, nZ, dr(0, -z0, pe - a, -zc)); pl('alb', V(a, sus, zc), X, Z, dr(0, 0, pe - a, z0 - zc)); }

  /* ---------- obiecte, cu lumină pe vârfuri ---------- */
  function adauga(cine, mat, g, m) {
    if (m) g.applyMatrix4(m);
    const k = cine + '|' + mat; if (!parti.has(k)) parti.set(k, []); parti.get(k).push(g);
  }
  // cutie împărțită în segmente; coordonatele de textură sunt în metri, pe lungimea x
  function cutie(l, h, w, seg = .14, rot = 0) {
    const n = v => Math.max(1, Math.round(v / seg));
    const g = new T.BoxGeometry(l, h, w, n(l), n(h), n(w)), p = g.attributes.position, q = g.attributes.normal, uv = g.attributes.uv;
    const a = rnd() * 7, b = rnd() * 7;
    for (let i = 0; i < p.count; i++) {
      const nx = Math.abs(q.getX(i)) > .5, ny = Math.abs(q.getY(i)) > .5;
      uv.setXY(i, a + (nx ? p.getZ(i) * .3 : p.getX(i)), b + (nx ? p.getY(i) : ny ? p.getZ(i) : p.getY(i)) + (ny ? .5 : 0));
    }
    return g;
  }
  const M = () => new T.Matrix4();
  const bloc = (cine, mat, x0, x1, y0, y1, z0, z1, seg) => adauga(cine, mat, cutie(x1 - x0, y1 - y0, z1 - z0, seg), M().makeTranslation((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2));
  function grinda(cine, a, b, lat, inalt, sus = Y, mat = 'lemn', fasii = [0, 1]) {
    const d = b.clone().sub(a), len = d.length(); d.normalize();
    const w = d.clone().cross(sus).normalize(), u = w.clone().cross(d);
    adauga(cine, mat, mat === 'lemn' ? barna(len, inalt, lat, fasii) : cutie(len, inalt, lat), M().makeBasis(d, u, w).setPosition(a.clone().add(b).multiplyScalar(.5)));
  }
  // bârnă de lemn: muchii teșite, ușor strâmbă, fiecare față cu altă fâșie din pozele cu lemn
  function barna(l, h, w, fasii) {
    const n = Math.max(2, Math.round(l / .1)), c = .009, P = [], Q = [], U = [], I = [], f1 = rnd() * 9, f2 = rnd() * 9, uo = rnd(), A = .0035;
    const ab = (x, y, z) => { const k = 1 + .018 * Math.sin(x * 5.3 + f1); return [x, y * k + A * (Math.sin(x * 2.7 + f1) + .5 * Math.sin(x * 9 + f2)), z * k + A * (Math.sin(x * 3.3 + f2) + .5 * Math.sin(x * 11 + f1))]; };
    const F = [[0, 1], [1, 0], [0, -1], [-1, 0]].map(([ny, nz], f) => { const a = ny ? w / 2 - c : h / 2 - c, d = ny ? h / 2 : w / 2; return [-1, -.33, .33, 1].map((t, i) => ({ y: ny ? ny * d : t * a, z: nz ? nz * d : t * a, ny, nz, v: (fasii[f % 2] + .03 + .94 * (t + 1) / 2) / 4 })); });
    const fas = (R) => { const b = P.length / 3, m = R.length; for (let i = 0; i <= n; i++) { const x = (i / n - .5) * l; for (const q of R) { P.push(...ab(x, q.y, q.z)); Q.push(0, q.ny, q.nz); U.push(uo + x / 2.6, 1 - q.v); } } for (let i = 0; i < n; i++) for (let j = 0; j < m - 1; j++) { const a = b + i * m + j; I.push(a, a + 1, a + m, a + 1, a + m + 1, a + m); } };
    F.forEach(fas); const col = (a, b) => fas([a, { ...b, v: a.v }]); // teșituri
    for (const A1 of [F[1], F[3]]) for (const B1 of [F[0], F[2]]) { const a = A1.reduce((p, q) => Math.sign(q.z) === B1[0].nz && Math.abs(q.z) > Math.abs(p.z || 0) ? q : p, { z: 0 }), b = B1.reduce((p, q) => Math.sign(q.y) === A1[0].ny && Math.abs(q.y) > Math.abs(p.y || 0) ? q : p, { y: 0 }); col(a, b); }
    for (const e of [-1, 1]) { const b = P.length / 3; for (const [y, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { P.push(...ab(e * l / 2, y * (h / 2 - c / 2), z * (w / 2 - c / 2))); Q.push(e, 0, 0); U.push(uo + y * .02, 1 - (fasii[0] + .5 + z * .3) / 4); } I.push(b, b + 1, b + 2, b, b + 2, b + 3); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(Q, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setIndex(I); return indreapta(g);
  }
  function indreapta(g) { // orientează triunghiurile după normale
    const p = g.attributes.position, q = g.attributes.normal, I = g.index.array, a = V(), b = V(), c = V(), n = V();
    for (let i = 0; i < I.length; i += 3) { a.fromBufferAttribute(p, I[i]); b.fromBufferAttribute(p, I[i + 1]).sub(a); c.fromBufferAttribute(p, I[i + 2]).sub(a); n.fromBufferAttribute(q, I[i]); if (b.cross(c).dot(n) < 0) [I[i], I[i + 1]] = [I[i + 1], I[i]]; } return g;
  }
  // căpriori
  for (const z of [.35, 1.02, 2.862, 3.5, 4.56, 5.75, 6.65, 7.55, 8.45]) {
    const x1 = z < 5 ? 5.5 : 3.76;
    grinda('acoperis', at(L(2.42), z, -.062), at(L(x1), z, -.062), .11, .12, N, 'lemn', [2, 3]);
  }
  // pană, stâlpi, contrafișe
  grinda('acoperis', V(2.8, 2.205, .01), V(2.8, 2.205, 9.09), .2, .21, Y, 'lemn', [1, 3]);
  grinda('stalpi', V(2.8, .69, 5.15), V(2.8, 2.1, 5.15), .17, .17, X);
  grinda('stalpi', V(2.8, 0, .09), V(2.8, 2.1, .09), .16, .16, X);
  grinda('stalpi', V(2.8, 1.12, .15), V(2.8, 2.15, .86), .1, .13, X);
  grinda('stalpi', V(2.8, .1, 9.01), V(2.8, 1.77, 9.01), .16, .15, X);
  grinda('stalpi', V(2.8, 1.94, 8.5), V(2.8, 1.94, 9.09), .19, .32);
  for (const x of [2.67, 2.93]) grinda('stalpi', V(x, .35, 8.94), V(x, 2.27, 8.3), .15, .05, X);
  grinda('stalpi', V(2.1, .07, 9.045), V(3.45, .07, 9.045), .08, .14);
  // scoabe de fier la capul stâlpului și urma de îmbinare
  for (const d of [-1, 1]) for (const e of [-1, 1]) adauga('acoperis', 'fier', tub([V(2.8 + d * .088, 1.87, 5.15 + e * .02), V(2.8 + d * .1, 1.89, 5.15 + e * .025), V(2.8 + d * .106, 2.07, 5.15 + e * .09), V(2.8 + d * .108, 2.23, 5.15 + e * .15), V(2.8 + d * .09, 2.25, 5.15 + e * .155)], .007, 14, false, 6));
  for (const d of [-1, 1]) adauga('acoperis', 'fier', tub([V(2.8 + d * .085, 1.72, .6), V(2.8 + d * .1, 1.75, .605), V(2.8 + d * .108, 2.0, .665), V(2.8 + d * .11, 2.24, .73), V(2.8 + d * .09, 2.26, .735)], .0065, 14, false, 6));
  bloc('stalpi', 'negru', 2.87, 2.8865, .8, .92, 5.13, 5.16);
  // glaful de granit
  { const g = cutie(3.03, .03, .36, .07), p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, Math.abs(n.getX(i)) > .5 ? p.getZ(i) : p.getX(i), Math.abs(n.getY(i)) > .5 ? p.getZ(i) : p.getY(i)); adauga('fix', 'granit', g, M().makeTranslation(2.285, .675, 5.15)); }
  // scafe, aer condiționat, calorifere, spoturi
  { // aer condiționat: corp curbat, dungă aurie, clapetă, led de pornire
    const c = new T.CatmullRomCurve3([[.0, .02], [0, .255], [.02, .275], [.1, .28], [.165, .27], [.198, .235], [.207, .16], [.2, .1], [.176, .052], [.125, .016], [.05, 0]].map(p => V(p[0], p[1], 0)), true, 'catmullrom', .35), sh = new T.Shape(c.getPoints(64).map(p => new T.Vector2(p.x, p.y)));
    const B = M().makeBasis(nZ, Y, X).setPosition(1.32, 2.335, 9.098), corp = new T.ExtrudeGeometry(sh, { depth: .79, steps: 8, bevelThickness: .012, bevelSize: .01, bevelOffset: -.01, bevelSegments: 3 }), pz = (mat, g, d, y, x, rx = 0) => adauga('acoperis', mat, g, M().makeTranslation(1.32 + x, 2.335 + y, 9.098 - d).multiply(M().makeRotationX(rx)));
    adauga('acoperis', 'lucios', lipeste(corp), B); pz('auriu', cutie(.812, .0045, .006, .1), .2035, .102, .395);
    const ux = .62; pz('negru', cutie(.69, .058, .004, .1), .188, .0625, .395, ux * .62); pz('lucios', cutie(.68, .047, .006, .1), .1895, .063, .395, ux * .62);
    pz('negru', cutie(.66, .003, .006, .1), .14, .022, .395, .9); pz('ledroz', new T.TorusGeometry(.0085, .0022, 8, 24, Math.PI * 1.55).rotateZ(Math.PI * .72), .2085, .195, .43); pz('ledroz', cutie(.0035, .012, .002), .2085, .2015, .43); }
  const corn = (x0, x1, z0, z1, y, dx, dz) => { for (const [g, h0, h1] of [[.075, .0, .028], [.045, .028, .06], [.02, .06, .1]]) bloc('acoperis', 'vopsea', dx < 0 ? x1 - g : x0, dx > 0 ? x0 + g : x1, y - h1, y - h0, dz < 0 ? z1 - g : z0, dz > 0 ? z0 + g : z1, .25); };
corn(0, 1, 1.08, 9.1, YS, 1, 0); corn(0, .57, 1.08, 2, YS, 0, 1); corn(.57, 1, 0, 1.08, YS, 1, 0); corn(.57, xs - .02, 0, 1, YS, 0, 1); corn(.3, X0, 8, 9.1, H, 0, -1);
  for (const [z, e, x0, x1] of [[0, 1, xs, 5.57], [9.1, -1, X0, 3.79]]) for (const [g, h0, h1] of [[.075, 0, .028], [.045, .028, .06], [.02, .06, .1]]) grinda('acoperis', at(L(x0), z + e * g / 2, -(h0 + h1) / 2), at(L(x1), z + e * g / 2, -(h0 + h1) / 2), g, h1 - h0, N, 'vopsea');
  // sine cu spoturi pe fata dinspre streasina a grinzii
  const spoturi = [];
  for (const [z0, z1, zs, zc] of [[.55, 4.55, [.68, 1.75, 3.1, 4.42], 2.35], [5.7, 8.4, [5.83, 6.7, 7.55, 8.27], 7.15]]) {
    bloc('acoperis', 'vopsea', 2.9, 2.922, 2.205, 2.242, z0, z1, .2); bloc('acoperis', 'vopsea', 2.9, 2.955, 2.19, 2.257, zc - .09, zc + .09, .06);
    zs.forEach((z, i) => { const e = i < 2 ? 1 : -1, d = V(.6, -.22, e * .75).normalize(), p = V(2.965, 2.22, z), Q = new T.Quaternion().setFromUnitVectors(Y, d), m = M().makeRotationFromQuaternion(Q).setPosition(p.clone().addScaledVector(d, .05));
      bloc('acoperis', 'vopsea', 2.92, 2.94, 2.208, 2.238, z - .05, z + .05, .05); adauga('acoperis', 'vopsea', cutie(.03, .014, .014), M().makeTranslation(2.95, 2.222, z));
      const pr = [[0, -.055], [.03, -.055], [.034, -.05], [.04, .055], [.036, .056], [.033, .03], [.0, .03]].map(a => new T.Vector2(...a)); adauga('acoperis', 'vopsea', new T.LatheGeometry(pr, 22), m.clone());
      adauga('acoperis', 'bec', new T.CircleGeometry(.026, 20).rotateX(-Math.PI / 2), m.clone().multiply(M().makeTranslation(0, .032, 0))); spoturi.push({ p: p.clone().addScaledVector(d, .115), d }); }); }
  // calorifer cu față plată: grilă deasupra, elemenți întunecați înăuntru, cap termostatic, țevi cu rozete
  function calorifer(P, out, l, y0, y1) {
    const A1 = .105, sp0 = .028, B = M().makeBasis(Y.clone().cross(out), Y, out).setPosition(P), pu = (mat, g, x, y, z) => adauga('fix', mat, g, B.clone().multiply(M().makeTranslation(x, y, z))), h = y1 - y0, ym = (y0 + y1) / 2, zc = sp0 + A1 / 2, cz = (mat, a, b, c, x, y, z, sg = .1) => pu(mat, cutie(a, b, c, sg), x, y, z);
    pu('lucios', prisma(l, h - .004, .012, .004).rotateX(Math.PI / 2), 0, ym - .003, sp0 + A1 - .012); // fața
    for (const e of [-1, 1]) cz('lucios', .0025, h - .004, A1 - .012, e * (l / 2 - .0013), ym, zc - .006); cz('gri', l - .01, h - .05, .012, 0, ym - .02, sp0 + .008); cz('gri', l - .01, .004, A1 - .02, 0, y1 - .05, zc);
    cz('lucios', l, .003, .011, 0, y1, sp0 + .0055); cz('lucios', l, .003, .013, 0, y1, sp0 + A1 - .0065); for (const e of [-1, 1]) cz('lucios', .012, .003, A1, e * (l / 2 - .006), y1, zc); cz('lucios', .02, .003, A1, 0, y1, zc);
    const n = Math.round((l - .03) / .0142); for (let i = 1; i < n; i++) { const x = -l / 2 + .012 + (l - .024) * i / n; if (Math.abs(x) > .012) cz('lucios', .0052, .003, A1 - .022, x, y1 - .0002, zc - .001, 1); if (i % 2) cz('metal', .0015, .03, .06, x, y1 - .032, zc, 1); }
    const rz = g => g.rotateZ(Math.PI / 2), x0 = l / 2, yv = y1 - .035, zv = zc - .005; pu('argint', rz(new T.CylinderGeometry(.009, .009, .02, 14)), x0 + .008, yv, zv); pu('argint', rz(new T.CylinderGeometry(.0165, .0165, .014, 24)), x0 + .021, yv, zv);
    const cap = rz(new T.LatheGeometry([[0, .0], [.021, 0], [.0235, -.004], [.0235, -.042], [.0215, -.046], [.0215, -.049], [.0225, -.05], [.0205, -.077], [.018, -.081], [0, -.082]].map(q => new T.Vector2(q[0], q[1])).reverse(), 30)); pu('lucios', cap, x0 + .028, yv, zv);
    for (let k = 0; k < 3; k++) cz('gri', .014, .0012, .001, x0 + .09, yv + (k - 1) * .005, zv + .0218, 1);
    for (const d of [.055, .105]) { pu('lucios', new T.CylinderGeometry(.0095, .0095, y0 + .01, 14), x0 - d, y0 / 2, zc); pu('lucios', new T.CylinderGeometry(.013, .027, .014, 26), x0 - d, .008, zc); }
  }
  calorifer(V(1.985, 0, 9.1), nZ, 1.24, .115, .8); calorifer(V(5.6, 0, 2), nX, 1.4, .115, .98);
  // aparataj electric: ramă lucioasă, clape sau priză; 'd' = clapă dublă cu led, 's' = simplă, 'p' = priză
  function aparat(cine, P, out, tipuri) {
    const n = tipuri.length, w = .071, B = M().makeBasis(Y.clone().cross(out), Y, out).setPosition(P), pu = (mat, g, x, y, z) => adauga(cine, mat, g, B.clone().multiply(M().makeTranslation(x, y, z)));
    const rama = prisma(n * w + .012, .083, .009, .004).rotateX(Math.PI / 2); pu('lucios', rama, 0, 0, 0);
    [...tipuri].forEach((t, i) => { const x = (i - (n - 1) / 2) * w; pu(t === 'p' ? 'vopsea' : 'gri', cutie(.0475, .0475, .001), x, 0, .0092);
      if (t === 'p') { pu('lucios', new T.CylinderGeometry(.0225, .0225, .004, 28, 1, true).rotateX(Math.PI / 2), x, 0, .011); pu('vopsea', new T.CircleGeometry(.0195, 28), x, 0, .0099); pu('lucios', new T.RingGeometry(.0195, .0225, 28), x, 0, .013); for (const d of [-1, 1]) pu('negru', new T.CircleGeometry(.0026, 10), x + d * .0095, 0, .0101); return; }
      const k = t === 'd' ? 2 : 1, l = .046 / k; for (let j = 0; j < k; j++) { const X1 = x + (j - (k - 1) / 2) * l; pu('lucios', cutie(l - .0008, .046, .005).rotateX(-.035), X1, 0, .0118); if (t === 'd') pu('led', cutie(.0085, .0014, .001), X1, -.0175, .0152); } });
  }
  aparat('fix', V(.001, 1.12, 4.68), X, 'dd'); aparat('fix', V(3.799, .5, 7.02), nX, 'pp'); aparat('fix', V(.001, .32, 2.86), X, 'p');
  // ferestre: tocuri, traverse, pervazuri
  function toc(pts, la, dn, traverse = [], ad = .1, lt = .075, mat = 'tamplarie') {
    const P = pts.map(p => la(p[0], p[1]));
    P.forEach((a, i) => { const b = P[(i + 1) % P.length], e = b.clone().sub(a).normalize().multiplyScalar(lt * .45); grinda('fix', a.clone().sub(e), b.clone().add(e), ad, lt, V(0, 0, 0).copy(dn).cross(b.clone().sub(a)).normalize(), mat); });
    traverse.forEach(([a, b]) => grinda('fix', la(...a), la(...b), .08, .07, Y, 'tamplarie'));
  }
  const la1 = x => (u, v) => V(x, v, u), la2 = z => (u, v) => V(3.8 - u, v, z);
  for (const g of [g1, g2, g3, g4]) { toc(g, la1(5.635), nX, [], .05, .014, 'negru'); }
  for (const g of [g5, g6, g7, g8]) { toc(g, la2(9.135), nZ, [], .05, .014, 'negru'); }
  function rama(gol, w, la, out) { // cercevea: fibra lemnului merge pe lungimea fiecărei laturi
    const n = gol.length, U = gol.map((p, i) => { const q = gol[(i + 1) % n], l = Math.hypot(q[0] - p[0], q[1] - p[1]); return [(q[0] - p[0]) / l, (q[1] - p[1]) / l, l]; });
    const col = gol.map((p, i) => { const a = U[(i + n - 1) % n], b = U[i], na = [a[1], -a[0]], nb = [b[1], -b[0]], k = w / (1 + na[0] * nb[0] + na[1] * nb[1]); return [p[0] + (na[0] + nb[0]) * k, p[1] + (na[1] + nb[1]) * k]; });
    gol.forEach((p, i) => { const q = gol[(i + 1) % n], a = col[i], b = col[(i + 1) % n], N = Math.max(2, Math.ceil(U[i][2] / .06)), P = [], Q = [], T2 = [], I = [], uo = rnd() * 1.4, vo = rnd();
      const pr = [[1, .0, 0], [1, .011, 0], [.93, .016, 1], [.5, .016, 1], [.2, .016, 1], [.08, .012, 1], [0, .002, 1]]; // de la margine spre geam
      const nl = la(a[0], a[1]).sub(la(p[0], p[1])).normalize(), lat = la(p[0] + U[i][1], p[1] - U[i][0]).sub(la(p[0], p[1])).normalize();
      for (let k = 0; k <= N; k++) for (const [t, h, fl] of pr) { const f = k / N, x0 = p[0] + (q[0] - p[0]) * f, y0 = p[1] + (q[1] - p[1]) * f, x1 = a[0] + (b[0] - a[0]) * f, y1 = a[1] + (b[1] - a[1]) * f, X1 = x0 + (x1 - x0) * t, Y1 = y0 + (y1 - y0) * t, R = la(X1, Y1).addScaledVector(out, h), m = fl ? (t > .15 ? out.clone() : out.clone().addScaledVector(lat, -.8).normalize()) : lat.clone(); P.push(R.x, R.y, R.z); Q.push(m.x, m.y, m.z); T2.push(uo + (X1 - p[0]) * U[i][0] + (Y1 - p[1]) * U[i][1], vo + t * w); }
      const m = pr.length; for (let k = 0; k < N; k++) for (let j = 0; j < m - 1; j++) { const e = k * m + j; I.push(e, e + 1, e + m, e + 1, e + m + 1, e + m); }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(Q, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(T2, 2)); g.setIndex(I); adauga('fix', 'tamplarie', indreapta(g)); });
  }
  const f1 = la1(5.605), f2 = la2(9.105); [[g1, .062], [g3, .062], [g2, .022], [g4, .022]].forEach(([g, w]) => rama(g, w, f1, nX)); [[g5, .025], [g6, .05], [g7, .055], [g8, .034]].forEach(([g, w]) => rama(g, w, f2, nZ));
  toc(F1, la1(5.6), nX, [], .012, .014, 'vopsea'); toc(F4, la1(5.6), nX, [], .012, .014, 'vopsea'); toc(fer2, la2(9.1), nZ, [], .012, .014, 'vopsea'); toc(fer3, la2(9.1), nZ, [], .012, .014, 'vopsea');
  // mâner drept, auriu mat: rozetă ovală, gât scurt, braț ușor arcuit
  function maner(P, dir, out) {
    const lat = dir.clone().cross(out).normalize(), B = M().makeBasis(lat, dir.clone().cross(lat).dot(out) > 0 ? dir : dir.clone().negate(), out), poz = B.clone().setPosition(P);
    adauga('fix', 'alama', prisma(.03, .068, .011, .0149).rotateX(Math.PI / 2), poz); adauga('fix', 'negru', new T.CylinderGeometry(.0118, .0118, .002, 24).rotateX(Math.PI / 2), M().makeTranslation(...P.clone().addScaledVector(out, .0118).toArray()).multiply(M().makeRotationFromQuaternion(new T.Quaternion().setFromUnitVectors(Z, out))));
    // traseu: iese din rozetă, cot rotunjit, apoi coboară drept; secțiune ovală
    const c = new T.CatmullRomCurve3([[0, .01], [0, .024], [.0015, .036], [.008, .0445], [.02, .048], [.05, .0495], [.085, .047], [.118, .041], [.137, .036]].map(([a, b]) => P.clone().addScaledVector(dir, a).addScaledVector(out, b)), false, 'centripetal'), N1 = 40, K = 16, Pp = [], Q = [], I = [], U = [];
    for (let i = 0; i <= N1; i++) { const t = i / N1, o = c.getPointAt(t), tg = c.getTangentAt(t), n = lat.clone().cross(tg).normalize(), g = Math.min(1, t / .28), a = .0105 + (.0108 - .0105) * g - .0016 * Math.max(0, t - .5), b = .0105 - .0038 * g - .0012 * Math.max(0, t - .5); for (let k = 0; k < K; k++) { const f = k / K * 6.28318, cs = Math.cos(f), sn = Math.sin(f), q = Math.pow(Math.abs(cs) ** 2.6 + Math.abs(sn) ** 2.6, -1 / 2.6); const v = o.clone().addScaledVector(lat, a * cs * q).addScaledVector(n, b * sn * q), m = lat.clone().multiplyScalar(cs / a).addScaledVector(n, sn / b).normalize(); Pp.push(v.x, v.y, v.z); Q.push(m.x, m.y, m.z); U.push(t, k / K); } }
    for (let i = 0; i < N1; i++) for (let k = 0; k < K; k++) { const a = i * K + k, b = i * K + (k + 1) % K; I.push(a, b, a + K, b, b + K, a + K); }
    { const e = c.getPointAt(1), tg = c.getTangentAt(1), b = Pp.length / 3; Pp.push(...e.clone().addScaledVector(tg, .0012).toArray()); Q.push(tg.x, tg.y, tg.z); U.push(1, 0); for (let k = 0; k < K; k++) { const a = N1 * K + k; Pp.push(Pp[a * 3], Pp[a * 3 + 1], Pp[a * 3 + 2]); Q.push(tg.x, tg.y, tg.z); U.push(1, 0); } for (let k = 0; k < K; k++) I.push(b, b + 1 + k, b + 1 + (k + 1) % K); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(Pp, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(Q, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setIndex(I); adauga('fix', 'alama', indreapta(g));
  }
  const jd = V(0, -1, 0); maner(V(5.589, 1.6, 1.285), jd, nX); maner(V(5.589, 1.6, 2.715), jd, nX); maner(V(3.8 - 2.662, 1.6, 9.089), jd, nZ); maner(V(3.8 - .5, .95, 9.089), nX, nZ);
  for (const z of [1.822, 2.178]) for (const y of [1.32, 1.79]) bloc('fix', 'alama', 5.588, 5.602, y - .035, y + .035, z - .006, z + .006); for (const x of [3.42, 3.12]) bloc('fix', 'alama', x - .035, x + .035, .59, .602, 9.09, 9.102);
  bloc('fix', 'granit', 5.46, 5.606, 1.172, 1.198, 1.2, 2.8); bloc('fix', 'granit', .04, 1.26, .8, .825, 8.98, 9.1); bloc('fix', 'granit', 2.9, 3.66, .5, .525, 8.98, 9.1);
  // rama luminatorului
  const k = D - .03, q = [[sk.a, sk.z0], [sk.b, sk.z0], [sk.b, sk.z1], [sk.a, sk.z1]].map(p => at(p[0], p[1], k));
  q.forEach((a, i) => grinda('acoperis', a, q[(i + 1) % 4], .09, .05, N, 'vopsea'));

  // bagheta subțire de la baza pereților și plinta de stejar din hol
  const bag = (x0, x1, z0, z1) => bloc('fix', 'bagheta', x0, x1, 0, .022, z0, z1, .3);
  bag(0, .009, 1.08, USA.z0); bag(0, .009, USA.z1, 9.1); bag(0, .57, 1.08, 1.089); bag(.57, .579, 0, 1.08); bag(.57, 5.6, 0, .009); bag(5.591, 5.6, 0, 5); bag(.8, 5.6, 4.991, 5); bag(.791, .8, 5, 5.3); bag(.8, 3.8, 5.3, 5.309); bag(3.791, 3.8, 5.3, 9.1); bag(0, 3.8, 9.091, 9.1);
  { const { x, z0, z1, casa: zc, perete: pe } = HOL, st = (a, b, c, d) => bloc('hol', 'stejar', a, b, 0, .075, c, d, .2); st(x, x + .016, z0, 3.77); st(x, x + .016, 4.52, z1); st(x, -2.35, z1 - .016, z1); st(-1.5, -.15, z1 - .016, z1); st(-.166, -.15, z0, USA.z0); st(-.166, -.15, USA.z1, z1); st(pe, -.15, z0, z0 + .016);
    const ng = (a, b, c, d, e, f) => bloc('hol', 'negru', a, b, c, d, e, f, .3);
    // toaleta: sticlă mată, balamale, mâner
    ng(x, x + .05, 0, 2.1, 3.77, 3.82); ng(x, x + .05, 0, 2.1, 4.47, 4.52); ng(x, x + .05, 2.05, 2.1, 3.77, 4.52); adauga('hol', 'wc', new T.PlaneGeometry(.65, 2.04, 6, 14).rotateY(Math.PI / 2), M().makeTranslation(x + .022, 1.03, 4.145)); ng(x, x + .04, 0, .012, 3.82, 4.47);
    for (const y of [.32, 1.72]) ng(x + .02, x + .045, y - .045, y + .045, 4.41, 4.475); adauga('hol', 'negru', prisma(.13, .062, .026, .014).rotateX(Math.PI / 2).rotateY(Math.PI / 2), M().makeTranslation(x + .022, 1.03, 3.885)); adauga('hol', 'negru', tub([V(x + .04, 1.03, 3.92), V(x + .075, 1.03, 3.92), V(x + .078, 1.03, 3.95), V(x + .078, 1.03, 4.06)], .0085, 14)); adauga('hol', 'argint', new T.CylinderGeometry(.007, .007, .004, 12).rotateZ(Math.PI / 2), M().makeTranslation(x + .049, 1.03, 3.85));
    ng(-2.35, -2.31, 0, 2.1, z1 - .05, z1); ng(-1.54, -1.5, 0, 2.1, z1 - .05, z1); ng(-2.35, -1.5, 2.06, 2.1, z1 - .05, z1); bloc('hol', 'mat', -2.31, -1.54, .01, 2.06, z1 - .02, z1, .15); ng(-1.66, -1.54, 1.0, 1.06, z1 - .045, z1 - .018); adauga('hol', 'negru', tub([V(-1.62, 1.03, z1 - .04), V(-1.62, 1.03, z1 - .085), V(-1.65, 1.03, z1 - .09), V(-1.76, 1.03, z1 - .09)], .0085, 14)); for (const y of [.32, 1.72]) ng(-2.32, -2.25, y - .045, y + .045, z1 - .045, z1 - .018);
    ng(-.075, -.02, 0, USA.h, USA.z0, USA.z0 + .025); ng(-.075, -.02, 0, USA.h, USA.z1 - .025, USA.z1); ng(-.075, -.02, USA.h - .025, USA.h, USA.z0, USA.z1);
    const wx = x + .001; aparat('hol', V(wx, 1.12, 3.56), X, 'd'); aparat('hol', V(wx, 1.36, 2.62), X, 's'); aparat('hol', V(wx, 1.12, 2.67), X, 'p'); aparat('hol', V(wx, 1.2, 2.24), X, 's');
    // scara: 8 trepte pe rampă, sub ea rampa care coboară, deasupra cea care continuă
    const NT = 8, hT = .17, zJ = -.3, run = (z0 - zJ) / NT, xa = x, xb = -2.11, xc = -1.99, xd = pe, xm = -2.05; bloc('hol', 'stejar', x, pe, -.02, .004, z0 - .01, z0 + .11, .2);
    const trepte = (x0, x1, y0, dir, zS, dz) => { for (let i = 0; i < NT; i++) { const y = y0 + dir * hT * (dir > 0 ? i + 1 : i + 1), za = zS + dz * run * i, zb = za + dz * run; bloc('hol', 'treapta', x0, x1, y - .035, y, Math.min(za, zb) - .012, Math.max(za, zb) + .012, .18); const zr = dir > 0 ? za : zb; bloc('hol', 'treapta', x0, x1, dir > 0 ? y - hT : y - hT, y - .03, zr - .011, zr + .011, .18); } };
    trepte(xa, xb, 0, -1, z0, -1); trepte(xc, xd, 0, 1, z0, -1); trepte(xa, xb, 1.36, 1, zJ, 1);
    bloc('hol', 'treapta', xa, xd, 1.32, 1.36, zc, zJ, .25); bloc('hol', 'vopsea', xa, xd, 1.2, 1.32, zc, zJ, .2);
    grinda('hol', V((xa + xb) / 2, 1.2, zJ), V((xa + xb) / 2, 2.52, z0 - .02), xb - xa, .1, Y, 'vopsea'); grinda('hol', V((xc + xd) / 2, -.12, z0 - .06), V((xc + xd) / 2, 1.2, zJ), xd - xc, .08, Y, 'vopsea');
    const LB = 'balustru', vang = (X1, y0, zA, y1, zB) => grinda('hol', V(X1, y0, zA), V(X1, y1, zB), .045, .27, Y, LB); vang(xc, .06, z0, 1.42, zJ); vang(xb, -.06, z0, -1.42, zJ); vang(xb, 1.4, zJ, 2.76, z0);
    // balustru strunjit, stâlp cu bilă, mână curentă
    const vert = (h, w) => cutie(h, w, w, .1).rotateZ(Math.PI / 2);
    const strung = (pr, m) => adauga('hol', LB, ((g) => { const u = g.attributes.uv, p = g.attributes.position; for (let i = 0; i < p.count; i++) u.setXY(i, p.getY(i), u.getX(i) * .16); return g; })(new T.LatheGeometry(pr.map(q => new T.Vector2(...q)), 12)), m);
    const bal = (X1, y, z, h = .84) => { const m = M().makeTranslation(X1, y, z), k = h - .27; adauga('hol', LB, vert(.1, .046), M().makeTranslation(X1, y + .05, z)); adauga('hol', LB, vert(.17, .046), M().makeTranslation(X1, y + h - .085, z));
      strung([[.02, 0], [.013, .03], [.021, .07], [.025, .14], [.02, .2], [.014, .24], [.021, .27], [.014, .3], [.022, .36], [.026, .43], [.019, .5], [.014, .54], [.022, .57], [.014, .6], [.023, .67], [.026, .75], [.018, .84], [.013, .92], [.021, .96], [.02, 1]].map(([a, t]) => [a, .1 + t * k]), m); };
    const mana = (X1, yA, zA, yB, zB) => { grinda('hol', V(X1, yA, zA), V(X1, yB, zB), .05, .045, Y, LB); grinda('hol', V(X1, yA + .037, zA), V(X1, yB + .037, zB), .074, .034, Y, LB); };
    const stalp = (X1, y, z) => { const m = M().makeTranslation(X1, y, z); adauga('hol', LB, vert(.2, .105), M().makeTranslation(X1, y + .1, z)); strung([[.045, .2], [.03, .23], [.043, .27], [.048, .34], [.036, .41], [.028, .44], [.045, .47]], m); adauga('hol', LB, vert(.46, .105), M().makeTranslation(X1, y + .7, z)); strung([[.047, .93], [.052, .94], [.03, .96], [.026, .975], [.045, .99], [.06, 1.02], [.066, 1.055], [.062, 1.09], [.045, 1.12], [.02, 1.132], [0, 1.134]], m); };
    stalp(xm, 0, z0 - .06); mana(xc, .88, z0 - .1, .88 + 1.36 * .985, zJ); mana(xb, .86, z0 - .1, .86 - 1.36 * .985, zJ); stalp(xm, 1.36, zJ - .05); mana(xb, 2.24, zJ, 2.24 + 1.36, z0); 
    for (let i = 0; i < 15; i++) { const f = (i + .9) / 15.4, z = z0 - .06 - (z0 - zJ) * f; bal(xc, .17 + 1.36 * f, z, .72); bal(xb, .05 - 1.36 * f, z, .8); bal(xb, 1.5 + 1.36 * (1 - f), z + .06, .76); }
  }
  // coșuri de gunoi din plasă metalică, cu sac
  for (const [x, z] of [[.2, 3.08], [3.6, 8.83]]) {
    const st = M().makeTranslation(x, 0, z), pr = q => q.map(a => new T.Vector2(...a));
    adauga('fix', 'stejar', new T.CylinderGeometry(.112, .112, .012, 28), M().makeTranslation(x, .006, z)); adauga('fix', 'cos', new T.LatheGeometry(pr([[.105, .012], [.12, .13], [.135, .29]]), 32), st);
    const sac = new T.LatheGeometry(pr([[.12, .2], [.142, .15], [.146, .2], [.15, .26], [.149, .295], [.14, .303], [.131, .295], [.122, .22], [.1, .1], [.0, .06]].slice(1)), 64), p = sac.attributes.position;
    for (let i = 0; i < p.count; i++) { const X1 = p.getX(i), Z1 = p.getZ(i), a = Math.atan2(Z1, X1), k = 1 + .02 * Math.sin(a * 13 + p.getY(i) * 20) + .014 * Math.sin(a * 29 + 2); p.setXYZ(i, X1 * k, p.getY(i) + .004 * Math.sin(a * 17), Z1 * k); } sac.computeVertexNormals(); adauga('fix', 'sac', sac, st);
  }

  /* ---------- birou + scaun ---------- */
  function tub(pts, r, n = 14, inchis = false, rs = 7) { return new T.TubeGeometry(new T.CatmullRomCurve3(pts, inchis), n, r, rs, inchis); }
  function perna(l, h, w) { // pernă rotunjită
    const g = new T.SphereGeometry(1, 20, 12), p = g.attributes.position, f = (v, e) => Math.sign(v) * Math.abs(v) ** e;
    for (let i = 0; i < p.count; i++) p.setXYZ(i, f(p.getX(i), .5) * l / 2, f(p.getY(i), .75) * h / 2, f(p.getZ(i), .5) * w / 2);
    g.computeVertexNormals(); return g;
  }
  /* ---------- monitor, mini PC, tastatură, mouse (cote în metri) ---------- */
  const EC = { monitor: { l: .6146, h: .3828, sus: .4774 }, pc: { l: .1124, h: .037 }, tastatura: { l: .445, w: .138 }, mouse: { l: .062, h: .036, w: .105 } };
  function prisma(l, w, h, r) { // cutie cu colțuri rotunjite, culcată
    const s = new T.Shape(), a = l / 2 - r, b = w / 2 - r; s.absarc(a, b, r, 0, Math.PI / 2); s.absarc(-a, b, r, Math.PI / 2, Math.PI); s.absarc(-a, -b, r, Math.PI, Math.PI * 1.5); s.absarc(a, -b, r, Math.PI * 1.5, Math.PI * 2);
    const t = .0025, g = new T.ExtrudeGeometry(s, { depth: h - 2 * t, bevelThickness: t, bevelSize: t, bevelOffset: -t, bevelSegments: 2, curveSegments: 7 }); return lipeste(g.applyMatrix4(M().makeTranslation(0, 0, t)).rotateX(-Math.PI / 2));
  }
  function lipeste(g) { // unește vârfurile identice
    const p = g.attributes.position, q = g.attributes.normal, u = g.attributes.uv, m = new Map(), I = [], P = [], Q = [], U = [];
    for (let i = 0; i < p.count; i++) { const k = [p.getX(i), p.getY(i), p.getZ(i)].map(v => Math.round(v * 2e4)) + '|' + [q.getX(i), q.getY(i), q.getZ(i)].map(v => Math.round(v * 20)); if (!m.has(k)) { m.set(k, P.length / 3); P.push(p.getX(i), p.getY(i), p.getZ(i)); Q.push(q.getX(i), q.getY(i), q.getZ(i)); U.push(u.getX(i), u.getY(i)); } I.push(m.get(k)); }
    const r = new T.BufferGeometry(); r.setAttribute('position', new T.Float32BufferAttribute(P, 3)); r.setAttribute('normal', new T.Float32BufferAttribute(Q, 3)); r.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); r.setIndex(I); return r;
  }
  function echipament(B, cine) {
    const tr = (x, y, z) => M().makeTranslation(x, y, z), Q = B.clone().multiply(tr(-.33, 0, -.17)).multiply(M().makeRotationY(.4));
    const pe = (P, mat, g, m) => adauga(cine, mat, g, m ? P.clone().multiply(m) : P), cu = (P, mat, l, h, w, x, y, z) => pe(P, mat, new T.BoxGeometry(l, h, w), tr(x, y, z));
    // monitor curbat 1000R: marginile vin spre privitor
    const { l, h, sus } = EC.monitor, yc = sus - h / 2, arc = x => 1 - Math.sqrt(1 - x * x), incl = tr(0, yc, .03).multiply(M().makeRotationX(-.05));
    const corp = new T.BoxGeometry(l, h, .022, 22, 8, 1), p = corp.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), f = p.getZ(i) > 0; p.setZ(i, arc(x) + (f ? 0 : -.018 - .045 * Math.max(0, 1 - (x / .26) ** 2) * Math.max(0, 1 - (y / .17) ** 2))); }
    corp.computeVertexNormals(); pe(Q, 'negru', corp, incl);
    const ec = new T.PlaneGeometry(l - .014, h - .034, 22, 6), e = ec.attributes.position; for (let i = 0; i < e.count; i++) { e.setY(i, e.getY(i) + .01); e.setZ(i, arc(e.getX(i)) + .0012); } ec.computeVertexNormals(); pe(Q, 'ecran', ec, incl);
    { const N1 = 26, N2 = 14, g = new T.PlaneGeometry(l - .004, h - .004, N1, N2), q = g.attributes.position, u = g.attributes.uv; // carcasa din spate, cu locaș rotund
      const fz = (x, y) => arc(x) - .0305 - .045 * Math.max(0, 1 - (x / .26) ** 2) * Math.max(0, 1 - (y / .17) ** 2); for (let i = 0; i < q.count; i++) q.setZ(i, fz(q.getX(i), q.getY(i)));
      const I = g.index.array; for (let i = 0; i < I.length; i += 3) [I[i], I[i + 1]] = [I[i + 1], I[i]]; g.computeVertexNormals(); pe(Q, 'carcasa', g, incl);
      const spz = fz(0, 0) - .004; pe(Q, 'negru', new T.TorusGeometry(.083, .006, 8, 40), incl.clone().multiply(tr(0, .005, spz + .003))); pe(Q, 'sac', new T.CircleGeometry(.082, 36).rotateY(Math.PI), incl.clone().multiply(tr(0, .005, spz + .001)));
      pe(Q, 'negru', cutie(.12, .062, .006), incl.clone().multiply(tr(0, .034, spz))); for (const a of [-1, 1]) for (const b of [0, 1]) pe(Q, 'gri', new T.CylinderGeometry(.003, .003, .004, 8).rotateX(Math.PI / 2), incl.clone().multiply(tr(a * .0375, .014 + b * .04, spz - .004)));
      pe(Q, 'negru', cutie(.36, .008, .006), incl.clone().multiply(tr(0, .135, fz(0, .135) - .001)));
      pe(Q, 'negru', tub([V(.02, .29, -.085), V(.025, .24, -.115), V(.05, .12, -.13), V(.09, .02, -.12), V(.17, .006, -.1)], .003, 20, false, 5)); }
    // picior în V și gât
    for (const d of [-1, 1]) { const a = V(0, .009, -.075), b = V(d * .27, .009, .15), dir = b.clone().sub(a), n = dir.length(); pe(Q, 'negru', prisma(n, .034, .018, .012), tr((a.x + b.x) / 2, 0, (a.z + b.z) / 2).multiply(M().makeRotationY(-Math.atan2(dir.z, dir.x)))); }
    pe(Q, 'negru', prisma(.052, .034, .2, .012), tr(0, .012, -.058).multiply(M().makeRotationX(.13)));
    // mini PC
    const G = B.clone().multiply(tr(.12, 0, -.29)), { l: s, h: hp } = EC.pc, fz = s / 2;
    pe(G, 'argint', prisma(s, s, hp - .003, .017), tr(0, .003, 0)); cu(G, 'negru', .09, .004, .09, 0, .002, 0);
    cu(G, 'negru', .0135, .0055, .001, .006, .016, fz); cu(G, 'negru', .014, .009, .013, -.014, .016, fz + .006); // USB liber și receptorul fără fir
    for (const [x, r] of [[.0225, .002], [.039, .0035]]) pe(G, r > .003 ? 'metal' : 'negru', new T.CylinderGeometry(r, r, .001, 14), tr(x, .016, fz).multiply(M().makeRotationX(Math.PI / 2)));
    pe(B, 'negru', tub([V(.12, .015, -.345), V(.1, .03, -.372), V(-.05, .006, -.37), V(-.2, .008, -.33), V(-.29, .14, -.235), V(-.31, .25, -.2)], .003, 22, false, 5));
    // tastatură și mouse
    const { l: tl, w: tw } = EC.tastatura, K = B.clone().multiply(tr(.03, 0, .1)).multiply(M().makeRotationX(.05));
    pe(K, 'negru', prisma(tl, tw, .016, .006), tr(0, .004, 0)); const kt = new T.PlaneGeometry(tl - .006, tw - .006, 10, 3); kt.rotateX(-Math.PI / 2); pe(K, 'taste', kt, tr(0, .0206, 0));
    const m = EC.mouse, S2 = B.clone().multiply(tr(.37, 0, .11)).multiply(M().makeRotationY(.12)), mg = perna(m.l, m.h * 1.5, m.w), mp = mg.attributes.position;
    for (let i = 0; i < mp.count; i++) { mp.setY(i, Math.max(0, mp.getY(i) + m.h * .25)); mp.setX(i, mp.getX(i) * (1 - .1 * Math.cos(mp.getZ(i) / m.w * 6))); } mg.computeVertexNormals(); pe(S2, 'negru', mg);
    pe(S2, 'gri', new T.CylinderGeometry(.008, .008, .006, 14), tr(0, m.h * .86, -.03).multiply(M().makeRotationZ(Math.PI / 2)));
  }
  function birou(id, { x, z, rot }) {
    const B = M().makeRotationY(rot).setPosition(x, 0, z), pune = (mat, g, l) => adauga('mob', mat, g, l ? B.clone().multiply(l) : B);
    const cut = (mat, l, h, w, px, py, pz, seg) => pune(mat, cutie(l, h, w, seg), M().makeTranslation(px, py, pz));
    cut('blat', 1.595, .025, .8, 0, .7275, 0, .1);
    const ux = V(Math.cos(rot), 0, -Math.sin(rot)), uz = V(Math.sin(rot), 0, Math.cos(rot));
    plan('blat', V(x, .741, z), ux, uz.clone().negate(), dr(-.7975, -.4, .7975, .4), [], '', 60); // fața blatului, cu umbrele obiectelor de pe ea
    if (!GOALE.includes(+id)) echipament(B.clone().multiply(M().makeTranslation(0, .741, 0)), 'mob');
    for (const sx of [-.6, .6]) {
      cut('metal', .06, .4, .06, sx, .5, -.02, .1); cut('metal', .075, .34, .075, sx, .18, -.02, .1); pune('metal', prisma(.078, .7, .016, .038), M().makeTranslation(sx, 0, 0)); cut('metal', .05, .03, .62, sx, .7, 0, .15);
    }
    // corp cu sertare, pe roți
    pune('metal', prisma(.39, .52, .54, .006), M().makeTranslation(.33, .06, -.02)); for (let i = 0; i < 3; i++) { const y = [.07, .245, .42][i], hh = .168; cut('blat', .374, hh, .014, .33, y + hh / 2, .245, .06); cut('blat', .075, .022, .016, .33, y + hh - .02, .256); }
    pune('argint', new T.CylinderGeometry(.008, .008, .006, 12), M().makeTranslation(.48, .555, .253).multiply(M().makeRotationX(Math.PI / 2)));
    for (const a of [-1, 1]) for (const b of [-1, 1]) pune('negru', new T.CylinderGeometry(.026, .026, .03, 14), M().makeTranslation(.33 + a * .15, .027, -.02 + b * .2).multiply(M().makeRotationZ(Math.PI / 2)));
    cut('metal', 1.2, .05, .03, 0, .69, -.02, .15); // comanda pentru ridicat și coborât masa
    cut('negru', .102, .01, .07, -.42, .71, .36); pune('negru', prisma(.102, .034, .012, .009).rotateX(Math.PI / 2), M().makeTranslation(-.42, .6985, .386)); for (const [d, n] of [[-1, 0], [1, 1]]) { cut('gri', .0475, .0215, .004, -.42 + d * .0245, .6935, .3995); const g = new T.PlaneGeometry(.0465, .0205), u = g.attributes.uv; for (let i = 0; i < 4; i++) u.setX(i, (u.getX(i) + n) / 2); pune('sageti', g, M().makeTranslation(-.42 + d * .0245, .6935, .4018)); }
    // scaun
    const C = B.clone().multiply(M().makeTranslation((rnd() - .5) * .16, 0, .66 + rnd() * .06)).multiply(M().makeRotationY((rnd() - .5) * .5));
    const sc = (mat, g, l) => adauga('mob', mat, g, l ? C.clone().multiply(l) : C);
    const tr = (x, y, z) => M().makeTranslation(x, y, z);
    // șezut: stofă, coajă albă, mecanism
    const sez = (l, h, w, y, jos) => { const g = new T.SphereGeometry(1, 36, 18), p = g.attributes.position, u = g.attributes.uv, f = (v, e) => Math.sign(v) * Math.abs(v) ** e;
      for (let i = 0; i < p.count; i++) { const a = f(p.getX(i), .62), b = f(p.getZ(i), .62), c = f(p.getY(i), .7), fata = Math.max(0, -b); p.setXYZ(i, a * l / 2 * (1 - .07 * Math.max(0, b)), y + c * h / 2 - .022 * fata * fata + (jos ? 0 : .012 * a * a), b * w / 2); u.setXY(i, a * l / 2, b * w / 2 + c * h / 2); } g.computeVertexNormals(); return g; };
    sc('stofa', sez(.5, .085, .49, .478)); sc('grideschis', sez(.475, .06, .465, .44, true)); sc('negru', sez(.24, .11, .27, .395, true));
    sc('negru', new T.CylinderGeometry(.026, .026, .2, 16), tr(0, .27, .02)); sc('grideschis', new T.CylinderGeometry(.036, .05, .07, 20), tr(0, .15, .02));
    for (let i = 0; i < 5; i++) {
      const R = tr(0, 0, .02).multiply(M().makeRotationY(i * Math.PI * .4 + .3)), br = new T.BoxGeometry(1, 1, 1, 3, 2, 8), p = br.attributes.position;
      for (let j = 0; j < p.count; j++) { const t = p.getZ(j) + .5, lw = .05 - .022 * t, lh = .055 - .026 * t, rot = 1 - .35 * Math.abs(p.getY(j) * 2) ** 3; p.setXYZ(j, p.getX(j) * lw * rot, .152 - .052 * t ** 1.3 + p.getY(j) * lh, .02 + t * .295); } br.computeVertexNormals(); sc('grideschis', br, R);
      sc('negru', new T.CylinderGeometry(.012, .012, .04, 10), R.clone().multiply(tr(0, .075, .3))); sc('negru', new T.CylinderGeometry(.024, .024, .02, 14), R.clone().multiply(tr(0, .034, .31)).multiply(M().makeRotationZ(Math.PI / 2)));
      for (const d of [-.018, .018]) { sc('gri', new T.CylinderGeometry(.031, .031, .016, 20), R.clone().multiply(tr(d, .031, .312)).multiply(M().makeRotationZ(Math.PI / 2))); sc('negru', new T.CylinderGeometry(.022, .022, .0175, 16), R.clone().multiply(tr(d, .031, .312)).multiply(M().makeRotationZ(Math.PI / 2))); }
    }
    // spătar: plasă în față, lamele și suport lombar roșii în spate, ramă albă
    const lat = v => .222 * (1 - .06 * v) * (v > .84 ? 1 - .3 * (1 - Math.sqrt(Math.max(0, 1 - ((v - .84) / .16) ** 2))) : v < .07 ? 1 - .1 * (1 - Math.sqrt(Math.max(0, 1 - ((.07 - v) / .07) ** 2))) : 1);
    const sp = (u, v, o = 0) => V(u * lat(Math.min(1, Math.max(0, v))), .545 + v * .485, .225 + .1 * v * v + .022 * Math.sin(v * 3) - .05 * u * u + o);
    const panou = (o, inv, u1 = 1, v0 = 0, v1 = 1, nu = 12, nv = 22) => {
      const g = new T.PlaneGeometry(2, 1, nu, nv), p = g.attributes.position, uv = g.attributes.uv;
      for (let i = 0; i < p.count; i++) { const a = sp(p.getX(i) * u1, v0 + (p.getY(i) + .5) * (v1 - v0), o); p.setXYZ(i, a.x, a.y, a.z); uv.setXY(i, a.x, a.y); }
      if (inv) { const ix = g.index.array; for (let i = 0; i < ix.length; i += 3) [ix[i], ix[i + 1]] = [ix[i + 1], ix[i]]; } g.computeVertexNormals(); return g; };
    sc('plasa', panou(-.012, true)); sc('plasa', panou(-.004, false));
    const contur = (k, o) => { const c = []; for (let i = 0; i < 40; i++) { const t = i / 40; let u, v; if (t < .2) { u = -1 + t * 10; v = 0; } else if (t < .5) { u = 1; v = (t - .2) / .3; } else if (t < .7) { u = 1 - (t - .5) * 10; v = 1; } else { u = -1; v = 1 - (t - .7) / .3; } c.push(sp(u * k, .5 + (v - .5) * k * 1.0, o)); } return c; };
    sc('grideschis', tub(contur(1, .006), .0175, 90, true, 9)); sc('rosu', tub(contur(.9, .014), .0065, 80, true, 6));
    for (let i = 0; i < 8; i++) { const v = .895 - i * .067; sc('rosu', tub([-.9, -.6, -.3, 0, .3, .6, .9].map(u => sp(u, v - .012 * (1 - u * u), .013)), .0058, 14, false, 6)); }
    for (const [o, inv] of [[.03, false], [.018, true]]) sc('rosu', panou(o, inv, .74, .13, .3, 12, 4)); for (const v of [.13, .3]) sc('rosu', tub([-.74, -.37, 0, .37, .74].map(u => sp(u, v, .024)), .0062, 14, false, 6));
    for (const d of [-1, 1]) { const a = sp(d * .84, .215, .026); sc('rosu', cutie(.036, .06, .018, .03), tr(a.x, a.y, a.z).multiply(M().makeRotationY(-d * .38))); }
    for (const d of [-1, 1]) {
      const a = sp(d, .1, .006), b = sp(d, .3, .006);
      sc('grideschis', tub([b, V(a.x + d * .012, .56, a.z - .012), V(d * .245, .49, .17), V(d * .225, .43, .1), V(d * .15, .41, .03)], .024, 22, false, 10)); sc('grideschis', perna(.045, .11, .075), tr(d * .243, .53, .185));
      sc('brat', tub([V(d * .25, .53, .19), V(d * .272, .6, .165), V(d * .286, .652, .1), V(d * .288, .662, .03)], .0205, 18, false, 10));
      sc('brat', prisma(.088, .26, .022, .043), tr(d * .29, .665, -.02)); sc('brat', prisma(.066, .225, .004, .032), tr(d * .29, .686, -.02));
    }
    // cablu
    pune('negru', tub([V(.5, .7, -.3), V(.56, .52, -.33), V(.66, .5, -.36), V(.7, .56, -.4)], .004, 10, false, 4));
  }
  for (const id in POZITII) birou(id, POZITII[id]);

  // palmier în ghiveci, sub panta acoperișului
  { const px = 5.03, pz = .5, st = M().makeTranslation(px, 0, pz), rn = (a, b) => a + (b - a) * rnd(), tavanLiber = (x, z) => tavan(x) - (Math.abs(z - .35) < .1 || Math.abs(z - 1.02) < .1 ? .165 : .035);
    adauga('fix', 'ghiveci', new T.LatheGeometry([[0, .0], [.092, 0], [.098, .006], [.128, .222], [.134, .226], [.136, .25], [.132, .254], [.124, .252], [.12, .225], [.1, .2]].map(a => new T.Vector2(...a)), 40), st);
    { const r = new T.RingGeometry(.001, .122, 36, 7).rotateX(-Math.PI / 2), p = r.attributes.position, u = r.attributes.uv; for (let k = 0; k < p.count; k++) { const x = p.getX(k), z = p.getZ(k); p.setY(k, .222 + .006 * Math.sin(x * 90 + z * 40) * Math.sin(z * 110) + .012 * (1 - Math.hypot(x, z) / .122)); u.setXY(k, x * 6, z * 6); } r.computeVertexNormals(); adauga('fix', 'pamant', r, st); }
    const NF = 15;
    for (let f = 0; f < NF; f++) {
      const tanar = f > NF - 4, a = f * 2.39996 + rn(-.25, .25), inal = tanar ? rn(.62, .76) : rn(.46, .68), desch = tanar ? rn(.05, .12) : rn(.24, .42), cade = tanar ? .02 : rn(.1, .26), rot = rn(-.35, .35), b0 = rn(.01, .04);
      const pct = t => { const r = b0 + desch * t ** 1.7, h = .228 + inal * Math.sin(Math.min(1, t * .98) * 1.75) / Math.sin(1.571) - cade * Math.max(0, t - .45) ** 1.6 * 2.2, q = V(px + Math.cos(a + rot * t) * r, h, pz + Math.sin(a + rot * t) * r); q.x = Math.max(4.65, Math.min(5.52, q.x)); q.z = Math.max(.07, q.z); q.y = Math.min(q.y, tavanLiber(q.x, q.z)); return q; };
      const ax = [0, .12, .25, .38, .5, .62, .74, .86, 1].map(pct), curba = new T.CatmullRomCurve3(ax); adauga('fix', 'petiol', new T.TubeGeometry(curba, 26, .0032, 5)); adauga('fix', 'petiol', new T.TubeGeometry(new T.CatmullRomCurve3(ax.slice(0, 4)), 8, .0048, 6));
      const n = tanar ? 11 : 17, P = [], U = [], I = [], ton = rnd();
      for (let k = 0; k < n; k++) { const t = .36 + .635 * (k + .3) / n, c = curba.getPoint(t), d = curba.getTangent(t), lat = d.clone().cross(Y).normalize(), sus = lat.clone().cross(d).normalize(), pr = Math.sin(Math.min(1, (k + 1.6) / (n + 1.2)) * Math.PI * .93), L0 = (tanar ? .085 : .165) * (.35 + .65 * pr);
        for (const e of [-1, 1]) { const L = L0 * rn(.88, 1.1), unghi = .95 - .55 * k / n + rn(-.08, .08), dir = lat.clone().multiplyScalar(e * Math.sin(unghi)).addScaledVector(d, Math.cos(unghi)).addScaledVector(sus, rn(.12, .3)).normalize(), pl = dir.clone().cross(sus).normalize(), nr = pl.clone().cross(dir).normalize(), w = rn(.0062, .0082), cad = rn(.25, .5) * L, b = P.length / 3, v = Math.min(.97, Math.max(.03, ton * .7 + rnd() * .3)), S1 = 6;
          for (let m = 0; m <= S1; m++) { const q = m / S1, lw = w * (q < .18 ? .45 + q * 3.05 : 1 - ((q - .18) / .82) ** 1.9) + .0002, o = c.clone().addScaledVector(dir, L * q); o.y -= cad * q * q; for (const g of [-1, 0, 1]) { const z = o.clone().addScaledVector(pl, g * lw).addScaledVector(nr, Math.abs(g) * lw * .55); z.y = Math.min(z.y, tavanLiber(z.x, z.z) + .02); z.x = Math.max(4.575, Math.min(5.585, z.x)); z.z = Math.max(.015, z.z); P.push(z.x, z.y, z.z); U.push(q, v + g * .012); } }
          for (let m = 0; m < S1; m++) for (const g of [0, 1]) { const h = b + m * 3 + g; I.push(h, h + 1, h + 3, h + 1, h + 4, h + 3); } } }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); const N = g.attributes.normal; for (let k = 0; k < N.count; k++) if (N.getY(k) < 0) N.setXYZ(k, -N.getX(k), -N.getY(k), -N.getZ(k)); adauga('fix', 'palmier', g);
    } }

  /* ---------- unește piesele ---------- */
  const obiecte = [...parti].map(([k, gs]) => {
    const [cine, mat] = k.split('|'); let nv = 0, ni = 0; gs.forEach(g => { nv += g.attributes.position.count; ni += g.index.count; });
    const P = new Float32Array(nv * 3), Q = new Float32Array(nv * 3), U = new Float32Array(nv * 2), I = new Uint32Array(ni); let v = 0, i = 0;
    for (const g of gs) { P.set(g.attributes.position.array, v * 3); Q.set(g.attributes.normal.array, v * 3); U.set(g.attributes.uv.array, v * 2); for (const a of g.index.array) I[i++] = a + v; v += g.attributes.position.count; }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('normal', new T.BufferAttribute(Q, 3)); g.setAttribute('uv', new T.BufferAttribute(U, 2)); g.setIndex(new T.BufferAttribute(I, 1));
    return { cine, mat, g };
  });

  /* ---------- așază suprafețele în harta de lumină ---------- */
  const ord = supr.map(s => ({ s, w: Math.ceil((s.b.u1 - s.b.u0) * s.tx) + 4, h: Math.ceil((s.b.v1 - s.b.v0) * s.tx) + 4 })).sort((a, b) => b.h - a.h);
  let ax = 0, ay = 0, rand = 0;
  for (const o of ord) {
    if (ax + o.w > ATLAS) { ax = 0; ay += rand; rand = 0; } rand = Math.max(rand, o.h);
    o.s.loc = { x: ax, y: ay, w: o.w, h: o.h }; ax += o.w; if (ay + o.h > ATLAS) throw Error('atlas');
    const uv = o.s.g.attributes.uv, a = new Float32Array(uv.count * 2);
    for (let i = 0; i < uv.count; i++) { a[2 * i] = (o.s.loc.x + 2 + (uv.getX(i) - o.s.b.u0) * o.s.tx) / ATLAS; a[2 * i + 1] = (o.s.loc.y + 2 + (uv.getY(i) - o.s.b.v0) * o.s.tx) / ATLAS; }
    o.s.g.setAttribute('uv1', new T.BufferAttribute(a, 2));
  }
  for (const q of supr) if (q.mat === 'tamplarie') { const u = q.g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getY(i), u.getX(i)); } // fibra pe verticală
  // geamurile: colț + două laturi, folosite și ca surse de lumină
  const geam = [
    ...[[g1, 0], [g2, 1], [g3, 2], [g4, 3], [g5, 4], [g6, 5], [g7, 6], [g8, 7]].map(([poli, cel]) => { const us = poli.map(q => q[0]), vs = poli.map(q => q[1]), u0 = Math.min(...us), u1 = Math.max(...us), v0 = Math.min(...vs), v1 = Math.max(...vs), la = cel < 4 ? la1(5.665) : la2(9.165); return { p: la(u0, v0), a: la(u1, v0).sub(la(u0, v0)), b: la(u0, v1).sub(la(u0, v0)), poli, la, cel, n: cel < 4 ? nX : nZ }; }),
    { p: at(sk.a, sk.z0, D), a: S.clone().multiplyScalar(sk.b - sk.a), b: V(0, 0, sk.z1 - sk.z0), poli: dr(sk.a, sk.z0, sk.b, sk.z1), la: (u, v) => at(u, v, D), n: N.clone().negate(), sus: true },
  ];
  return { supr, obiecte, geam, spoturi, LED };
}
