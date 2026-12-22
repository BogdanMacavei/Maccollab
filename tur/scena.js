// Scena 3D a turului. Generată din macheta camerei; vezi README.md.
export async function construiesteScena(T, C, lumina, pr, A) {
  const { construieste, POZITII, GOALE, USA, HOL, tavan } = C;
  const { TXT, $, h, dupaLoc, trece: filtru, lei, deschideFisa, rapid } = A;
  const CULORI = { liber: '#d5db89', ocupat: '#560417', rezervat: '#e8b400' }; // liber, ocupat, rezervat (galben)
  const OPAC = { liber: .8, ocupat: .75, rezervat: .65 }; // podeaua colorată apare doar sub biroul indicat
  const R = new T.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
  R.toneMapping = T.ACESFilmicToneMapping; R.toneMappingExposure = .72; R.setPixelRatio(Math.min(devicePixelRatio, 2)); $('scena').append(R.domElement);
  const S = new T.Scene(), cam = new T.PerspectiveCamera(60, 1, .05, 60); S.background = new T.Color('#5e4034'); cam.rotation.order = 'YXZ';

  /* ---------- imaginea finală: strălucire la lumini, curbă foto, vinietă ---------- */
  const post = (() => {
    const o = { type: T.HalfFloatType, magFilter: T.LinearFilter, minFilter: T.LinearFilter, depthBuffer: false }, scena = new T.WebGLRenderTarget(4, 4, { ...o, depthBuffer: true, samples: 4 }), lant = Array.from({ length: 5 }, () => new T.WebGLRenderTarget(4, 4, o));
    const c2 = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), tri = new T.BufferGeometry(); tri.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); tri.setAttribute('uv', new T.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2));
    const foaie = new T.Mesh(tri), sc2 = new T.Scene(); foaie.frustumCulled = false; sc2.add(foaie);
    const mk = (f, u, x = {}) => new T.ShaderMaterial({ uniforms: u, vertexShader: 'varying vec2 v; void main() { v = uv; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: 'varying vec2 v; uniform sampler2D a; uniform vec2 px;' + f, depthTest: false, depthWrite: false, toneMapped: false, ...x });
    const u = () => ({ a: { value: null }, px: { value: new T.Vector2() } });
    const jos = mk(`uniform float prag; void main() { vec3 c = texture2D(a, v).rgb * 4. + texture2D(a, v + px).rgb + texture2D(a, v - px).rgb + texture2D(a, v + vec2(px.x, -px.y)).rgb + texture2D(a, v - vec2(px.x, -px.y)).rgb; c /= 8.;
      if (prag > 0.) { float l = max(c.r, max(c.g, c.b)); c *= smoothstep(prag, prag + .7, l); c = min(c, vec3(3.)); } gl_FragColor = vec4(c, 1.); }`, { ...u(), prag: { value: 0 } });
    const sus = mk(`void main() { vec3 c = vec3(0.); c += texture2D(a, v + vec2(-px.x * 2., 0.)).rgb + texture2D(a, v + vec2(px.x * 2., 0.)).rgb + texture2D(a, v + vec2(0., px.y * 2.)).rgb + texture2D(a, v + vec2(0., -px.y * 2.)).rgb;
      c += 2. * (texture2D(a, v + px).rgb + texture2D(a, v - px).rgb + texture2D(a, v + vec2(px.x, -px.y)).rgb + texture2D(a, v + vec2(-px.x, px.y)).rgb); gl_FragColor = vec4(c / 12. * .8, 1.); }`, u(), { blending: T.AdditiveBlending, transparent: true });
    const fin = mk(`uniform sampler2D b; uniform float glow, asp; float h(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
      void main() { vec3 c = texture2D(a, v).rgb, n = texture2D(a, v + vec2(px.x, 0.)).rgb + texture2D(a, v - vec2(px.x, 0.)).rgb + texture2D(a, v + vec2(0., px.y)).rgb + texture2D(a, v - vec2(0., px.y)).rgb;
        c = max(c + (c - n * .25) * .1, 0.); c += texture2D(b, v).rgb * glow; vec2 q = (v - .5) * vec2(min(asp, 1.35), 1.); c *= 1. - .3 * smoothstep(.25, 1.05, length(q));
        gl_FragColor = vec4(c, 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        gl_FragColor.rgb = clamp(gl_FragColor.rgb, 0., 1.); gl_FragColor.rgb = mix(gl_FragColor.rgb, gl_FragColor.rgb * gl_FragColor.rgb * (3. - 2. * gl_FragColor.rgb), .12); float l = dot(gl_FragColor.rgb, vec3(.3, .59, .11)); gl_FragColor.rgb = mix(vec3(l), gl_FragColor.rgb, 1.05);
        gl_FragColor.rgb += (h(gl_FragCoord.xy) - .5) * .014; }`, { ...u(), b: { value: null }, glow: { value: .11 }, asp: { value: 1 } }, { toneMapped: true });
    const trece = (m, din, spre) => { m.uniforms.a.value = din.texture; m.uniforms.px.value.set(1 / din.width, 1 / din.height); foaie.material = m; R.setRenderTarget(spre); R.render(sc2, c2); };
    return { stralucire: true, marime(w, h) { scena.setSize(w, h); lant.forEach((t, i) => t.setSize(Math.max(2, w >> (i + 1)), Math.max(2, h >> (i + 1)))); fin.uniforms.asp.value = w / h; },
      deseneaza(S, cam) { const ac = R.autoClear; R.setRenderTarget(scena); R.render(S, cam); R.autoClear = false;
        if (this.stralucire) { let d = scena; lant.forEach((t, i) => { jos.uniforms.prag.value = i ? 0 : 1.7; trece(jos, d, t); d = t; }); for (let i = lant.length - 1; i > 0; i--) trece(sus, lant[i], lant[i - 1]); }
        fin.uniforms.b.value = lant[0].texture; fin.uniforms.glow.value = this.stralucire ? .055 : 0; trece(fin, scena, null); R.autoClear = ac; } };
  })();

  /* texturi desenate */
  let sd = 3; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  function tex(w, h, ru, rv, f) {
    const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h);
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(ru, rv); t.anisotropy = R.capabilities.getMaxAnisotropy(); return t;
  }
  // texturi făcute din fotografiile camerei; al doilea număr = metri acoperiți de o imagine
  const TL = new T.TextureLoader(), img = async (n, m, srgb = true) => { const t = await TL.loadAsync(n + '.jpg'); if (srgb) t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(1 / m, 1 / m); t.anisotropy = R.capabilities.getMaxAnisotropy(); return t; };
  const [mocheta, fir, tencuiala, granit, lemn, parchet, plasa, stofa, afara, lemnGeam, balus, stejar] = await Promise.all([img('mocheta', .93), img('fir', .13, false), img('tencuiala', 1.15), img('granit', .33), img('lemn', 1), img('parchet', 1.3), img('plasa', .19), img('stofa', .17), img('afara', 1), img('tamplarie', 1), img('balustru', 1), img('stejar', 1)]);
  parchet.rotation = Math.PI / 4; for (const [t, l] of [[lemnGeam, .062], [balus, .09], [stejar, .075]]) { t.wrapT = T.MirroredRepeatWrapping; t.repeat.set(1 / 1.44, 1 / l); }
  const ecran = tex(512, 288, 1, 1, (g, w, h) => { const l = g.createLinearGradient(0, h, w, 0); l.addColorStop(0, '#08090a'); l.addColorStop(.55, '#111315'); l.addColorStop(.8, '#23272a'); l.addColorStop(1, '#17191b'); g.fillStyle = l; g.fillRect(0, 0, w, h); });
  const carcasa = tex(1024, 640, 1, 1, (g, w, h) => { g.fillStyle = '#1c1e20'; g.fillRect(0, 0, w, h); g.translate(w / 2, h * .48); for (let i = 0; i < 300; i++) { const a = i / 300 * 6.2832; g.strokeStyle = i % 2 ? 'rgba(66,70,74,.55)' : 'rgba(0,0,0,.45)'; g.lineWidth = 2.6; g.beginPath(); g.moveTo(Math.cos(a) * 150, Math.sin(a) * 150); g.quadraticCurveTo(Math.cos(a + .12) * 380, Math.sin(a + .12) * 330, Math.cos(a + .1) * 760, Math.sin(a + .1) * 620); g.stroke(); } g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#1b1d1f'; g.fillRect(180, 0, w - 360, 62); g.fillRect(180, h - 70, w - 360, 70); });
  const palmier = tex(256, 512, 1, 1, (g, w, h) => { const C = [[38, 84, 34], [52, 104, 40], [70, 122, 46], [88, 138, 54], [60, 112, 48], [44, 92, 40], [104, 148, 62], [56, 108, 42]]; for (let y = 0; y < h; y += 4) { const c = C[(y / 64 | 0) % 8], q = .9 + rnd() * .2, l = g.createLinearGradient(0, 0, w, 0), f = (k, x = 0) => `rgb(${c.map((v, i) => Math.min(255, v * q * k + (i < 2 ? x : 0)) | 0)})`; l.addColorStop(0, f(.8)); l.addColorStop(.3, f(1)); l.addColorStop(.82, f(1.1, 6)); l.addColorStop(1, rnd() < .25 ? '#a39a55' : f(1.15, 16)); g.fillStyle = l; g.fillRect(0, y, w, 4); } for (let i = 0; i < 160; i++) { g.fillStyle = `rgba(${rnd() < .5 ? '200,220,140' : '20,45,20'},.12)`; g.fillRect(rnd() * w, rnd() * h, 60 + rnd() * 160, 1.5); } });
  const pamant = tex(256, 256, 1, 1, (g, w, h) => { g.fillStyle = '#3a2a20'; g.fillRect(0, 0, w, h); for (let i = 0; i < 1900; i++) { const q = 1 + rnd() * 5; g.fillStyle = ['rgba(22,15,11,.6)', 'rgba(92,68,50,.5)', 'rgba(60,43,32,.7)', 'rgba(126,100,76,.3)'][rnd() * 4 | 0]; g.beginPath(); g.ellipse(rnd() * w, rnd() * h, q, q * .7, rnd() * 3, 0, 7); g.fill(); } });
  const grund = tex(256, 256, 8, 8, (g, w, h) => { g.fillStyle = '#fbfbfa'; g.fillRect(0, 0, w, h); for (let i = 0; i < 2600; i++) { const x = rnd() * w, y = rnd() * h, q = 1.5 + rnd() * 3; g.fillStyle = rnd() < .5 ? 'rgba(255,255,255,.35)' : 'rgba(236,236,233,.35)'; g.beginPath(); g.ellipse(x, y, q, q * .6, rnd() * 3, 0, 7); g.fill(); } });
  const sageti = tex(256, 64, 1, 1, (g, w, h) => { g.fillStyle = '#232527'; g.fillRect(0, 0, w, h); g.strokeStyle = '#b9bdc0'; g.lineWidth = 3; g.lineJoin = 'round'; for (const [x, d] of [[64, 1], [192, -1]]) { g.beginPath(); g.moveTo(x - 13, 32 + 9 * d); g.lineTo(x, 32 - 10 * d); g.lineTo(x + 13, 32 + 9 * d); g.closePath(); g.stroke(); } });
  const fataYala = tex(1024, 412, 1, 1, (g, w, h) => { g.fillStyle = '#08090a'; g.fillRect(0, 0, w, h); g.fillStyle = '#101113'; g.beginPath(); g.moveTo(70, 60); g.lineTo(380, 60); g.lineTo(330, 352); g.lineTo(70, 352); g.fill(); g.fillStyle = '#34373a'; for (const x of [105, 130, 155]) { g.beginPath(); g.arc(x, 120, 6, 0, 7); g.fill(); }
    g.strokeStyle = '#8d6a52'; g.lineWidth = 4; g.lineJoin = 'round'; const X = 706; g.beginPath(); g.moveTo(X - 26, 118); g.lineTo(X + 26, 118); g.quadraticCurveTo(X + 20, 152, X, 158); g.quadraticCurveTo(X - 20, 152, X - 26, 118); g.stroke(); g.beginPath(); g.moveTo(X - 9, 106); g.lineTo(X + 9, 106); g.stroke();
    g.beginPath(); g.arc(X, 206, 6, 0, 7); g.stroke(); for (const d of [0, Math.PI]) for (const q of [18, 31]) { g.beginPath(); g.arc(X, 206, q, d - .55, d + .55); g.stroke(); } g.strokeRect(X - 20, 256, 40, 32); g.beginPath(); g.arc(X, 256, 13, Math.PI, 0); g.stroke(); });
  const sticlaWc = tex(256, 804, 1, 1, (g, w, h) => { const l = g.createLinearGradient(0, 0, 0, h); l.addColorStop(0, '#d9d3b4'); l.addColorStop(.35, '#cfcab0'); l.addColorStop(.52, '#a3a696'); l.addColorStop(.66, '#6f7a72'); l.addColorStop(.8, '#8d9287'); l.addColorStop(1, '#a8a797'); g.fillStyle = l; g.fillRect(0, 0, w, h);
    const m = g.createRadialGradient(20, 520, 10, 20, 520, 210); m.addColorStop(0, 'rgba(52,62,58,.75)'); m.addColorStop(1, 'rgba(52,62,58,0)'); g.fillStyle = m; g.fillRect(0, 0, w, h); g.strokeStyle = '#1d1f20'; g.lineWidth = 2.6; g.lineJoin = 'round'; const X = 142, Y = 190;
    for (const d of [-1, 1]) { const x = X + d * 19; g.beginPath(); g.arc(x, Y, 6.5, 0, 7); g.stroke(); g.beginPath(); if (d < 0) { g.moveTo(x - 4, Y + 10); g.lineTo(x + 4, Y + 10); g.lineTo(x + 11, Y + 33); g.lineTo(x + 4, Y + 33); g.lineTo(x + 4, Y + 48); g.lineTo(x - 4, Y + 48); g.lineTo(x - 4, Y + 33); g.lineTo(x - 11, Y + 33); g.closePath(); } else { g.moveTo(x - 9, Y + 11); g.lineTo(x + 9, Y + 11); g.lineTo(x + 9, Y + 30); g.lineTo(x + 5, Y + 30); g.lineTo(x + 5, Y + 48); g.lineTo(x - 5, Y + 48); g.lineTo(x - 5, Y + 30); g.lineTo(x - 9, Y + 30); g.closePath(); } g.stroke(); } g.beginPath(); g.moveTo(X, Y - 8); g.lineTo(X, Y + 50); g.stroke(); });
  const taste = tex(1536, 464, 1, 1, (g, w, h) => {
    g.fillStyle = '#141516'; g.fillRect(0, 0, w, h); const U = w / 23.1, H = h / 7.1;
    const tasta = (x, y, l, t = '', hh = 1) => { const X = x * U, Y = y * H, W = l * U - 5, Q = hh * H - 5; g.fillStyle = '#070808'; g.beginPath(); g.roundRect(X, Y, W, Q, 7); g.fill(); g.fillStyle = '#2c2e30'; g.beginPath(); g.roundRect(X + 4, Y + 2, W - 8, Q - 9, 6); g.fill(); g.fillStyle = '#e4e6e7'; g.font = `600 ${t.length > 1 ? 15 : 22}px sans-serif`; g.textBaseline = 'middle'; g.fillText(t, X + 11, Y + Q * .42); };
    const rand = (y, x, a) => { for (const k of a) { const [t, l] = Array.isArray(k) ? k : [k, 1]; tasta(x, y, l, t); x += l; } };
    g.fillStyle = '#e4e6e7'; for (let i = 0; i < 8; i++) { g.fillStyle = '#3a3d40'; g.fillRect((3 + i * 1.05 + (i > 3 ? .5 : 0)) * U, 12, U * .7, 14); }
    rand(.85, .35, ['Esc']); rand(.85, 2.35, ['F1', 'F2', 'F3', 'F4']); rand(.85, 6.85, ['F5', 'F6', 'F7', 'F8']); rand(.85, 11.35, ['F9', 'F10', 'F11', 'F12']); rand(.85, 15.6, ['Prt', 'Scr', 'Pse']);
    rand(1.95, .35, [...'`1234567890-=', ['←', 2]]); rand(2.95, .35, [['Tab', 1.5], ...'QWERTYUIOPĂÎ', ['Enter', 1.5]]); rand(3.95, .35, [['Caps', 1.75], ...'ASDFGHJKLȘȚ', ['Â', 2.25]]); rand(4.95, .35, [['Shift', 2.25], ...'ZXCVBNM,./', ['Shift', 2.75]]);
    rand(5.95, .35, [['Ctrl', 1.25], ['Start', 1.25], ['Alt', 1.25], ['', 6.25], ['AltGr', 1.25], ['Fn', 1.25], ['Menu', 1.25], ['Ctrl', 1.25]]);
    rand(1.95, 15.6, ['Ins', 'Home', 'PgUp']); rand(2.95, 15.6, ['Del', 'End', 'PgDn']); tasta(16.6, 4.95, 1, '↑'); rand(5.95, 15.6, ['←', '↓', '→']);
    rand(1.95, 18.9, ['Num', '/', '*', '-']); rand(2.95, 18.9, [...'789']); rand(3.95, 18.9, [...'456']); rand(4.95, 18.9, [...'123']); tasta(18.9, 5.95, 2, '0'); tasta(20.9, 5.95, 1, '.'); tasta(21.9, 2.95, 1, '+', 2); tasta(21.9, 4.95, 1, '↵', 2);
  });
  // culoare, textură, r = reflexie (F0), n = cât de neclară e reflexia, b = relief, x = câștig la margine
  const cul = {
    mocheta: { c: '#fff', t: mocheta, det: fir }, tencuiala: { c: '#fff', t: tencuiala, r: .018, n: 4.2, b: 1.6, x: .35, mix: 1 }, alb: { c: '#f5f5f3' }, parchet: { c: '#fff', t: parchet, r: .045, n: 2.6, b: .5, x: .8 },
    lemn: { c: '#fff', t: lemn, r: .03, n: 3.8, b: 1.1, x: .45 }, granit: { c: '#fff', t: granit, r: .05, n: 1.1, b: 0, x: 1 }, vopsea: { c: '#f4f4f2', r: .03, n: 3.6, x: .4 }, gri: { c: '#4a4d50', r: .03, n: 4, x: .4 }, grideschis: { c: '#eef0f0', r: .035, n: 3.4, x: .5 },
    tamplarie: { c: '#dccfc6', t: lemnGeam, r: .03, n: 3.3, b: .5, x: .45 }, balustru: { c: '#fff', t: balus, r: .045, n: 2.2, b: .4, x: .8 }, treapta: { c: '#e9dccb', t: stejar, r: .04, n: 2.6, b: .4, x: .7 }, lucios: { c: '#f3f3f1', r: .045, n: 1.8, x: .9 }, led: { c: '#ff2414', e: 1 }, ledroz: { c: '#ff7f78', e: 1 }, auriu: { c: '#b99a68', r: .25, n: 2.6, x: .4, m: 1 }, wc: { c: '#fff', t: sticlaWc, r: .04, n: 2.6, x: .7 }, usaN: { c: '#17181a', r: .045, n: 3.1, x: .55, u: 1 }, usaL: { c: '#fff', t: fataYala, r: .06, n: 1.2, x: .9, u: 1 }, usaI: { c: '#c9ccce', r: .1, n: 3, x: .4, u: 1 }, sageti: { c: '#fff', t: sageti, r: .02, n: 3.4 }, palmier: { c: '#fff', t: palmier, r: .035, n: 3.2, x: .5, d2: 1 }, petiol: { c: '#7d9a4c', r: .02, n: 3.5 }, pamant: { c: '#fff', t: pamant }, ghiveci: { c: '#3a3c3e', r: .03, n: 3.6, x: .45, d2: 1 }, bec: { c: '#fff3d6' }, carcasa: { c: '#fff', t: carcasa, r: .04, n: 3, x: .5 }, blat: { c: '#e2e2de', t: grund, r: .012, n: 5.2, b: .2, x: .1 }, metal: { c: '#f1f2f1', r: .035, n: 3.2, x: .5 }, negru: { c: '#1d1f21', r: .035, n: 3.2, x: .5 }, rosu: { c: '#b02029', r: .04, n: 2.8, x: .6 }, stofa: { c: '#fff', t: stofa }, plasa: { c: '#fff', t: plasa },
    brat: { c: '#59636a', r: .03, n: 3.6, x: .4 }, bagheta: { c: '#d3bf9c', r: .02, n: 4 }, stejar: { c: '#fff', t: stejar, r: .04, n: 3, x: .5 }, mat: { c: '#5d6b6c', r: .06, n: 2.4, x: .9 }, fier: { c: '#2a2521', r: .12, n: 3, x: .4 }, alama: { c: '#a07a4a', r: .13, n: 4.3, x: .12, m: 1 }, cos: { c: '#232425', r: .05, n: 3, x: .5 }, sac: { c: '#101112', r: .09, n: 1.6, x: 1 },
    ecran: { c: '#0b0c0d', r: .045, n: 1.3, x: .9 }, taste: { c: '#fff', t: taste, r: .03, n: 3.2, x: .4 }, argint: { c: '#b9bbbb', r: .32, n: 3.4, x: .3, m: 1 }, frunza: { c: '#4f8436', r: .04, n: 2.8, x: .5, d2: 1 } };
  // sonde de reflexie: imaginea camerei văzută din trei puncte
  const sonda = (x, y, z) => { const t = new T.WebGLCubeRenderTarget(256, { type: T.HalfFloatType, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter }), c = new T.CubeCamera(.05, 30, t); c.position.set(x, y, z); return { t, c }; };
  const sonde = [sonda(2.2, 1.35, 2.9), sonda(1.95, 1.35, 7.0), sonda(-1.8, 1.35, 3.6)], uni = { eA: { value: sonde[0].t.texture }, eB: { value: sonde[1].t.texture }, eC: { value: sonde[2].t.texture }, refl: { value: 0 } };
  function material(n, extra) {
    const k = cul[n], m = new T.MeshBasicMaterial({ color: k.c, map: k.t ?? null, dithering: true, ...extra, ...(k.e ? { vertexColors: false } : {}), ...(k.tr ? { transparent: true, opacity: k.tr, depthWrite: false } : {}), ...(k.d2 ? { side: T.DoubleSide } : {}) }), uz = { F0: { value: k.r ?? 0 }, neclar: { value: k.n ?? 4 }, relief: { value: k.b ?? 0 }, margine: { value: k.x ?? 0 }, metalic: { value: k.m ?? 0 }, det: { value: k.det ?? null } };
    m.customProgramCacheKey = () => [k.u ? 1 : 0, k.r ? 1 : 0, k.det ? 1 : 0, k.mix ? 1 : 0].join();
    m.onBeforeCompile = s => { Object.assign(s.uniforms, uni, uz);
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP; varying vec3 vWN;').replace('#include <project_vertex>', '#include <project_vertex>\nvWP = (modelMatrix * vec4(transformed, 1.)).xyz; vWN = mat3(modelMatrix) * normal;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
        varying vec3 vWP; varying vec3 vWN; uniform samplerCube eA, eB, eC; uniform sampler2D det; uniform float refl, F0, neclar, relief, margine, metalic;
        vec3 cutie(vec3 p, vec3 r, vec3 a, vec3 b, vec3 c) { vec3 t = max((a - p) / r, (b - p) / r); return p + r * min(min(t.x, t.y), t.z) - c; }
        vec3 mediu(vec3 r, float l) { vec3 p = vWP; r += vec3(1e-5); vec3 q;
          if (p.x < -.02) { q = cutie(p, r, vec3(-3.31, -.01, -1.), vec3(0., 2.72, 4.71), vec3(-1.8, 1.35, 3.6)); return textureLod(eC, vec3(-q.x, q.yz), l).rgb; }
          q = cutie(p, r, vec3(-.01, -.01, -.01), vec3(5.61, 2.72, 9.11), vec3(2.2, 1.35, 2.9)); vec3 A = textureLod(eA, vec3(-q.x, q.yz), l).rgb;
          q = cutie(p, r, vec3(-.01, -.01, -.01), vec3(3.81, 2.72, 9.11), vec3(1.95, 1.35, 7.)); vec3 B = textureLod(eB, vec3(-q.x, q.yz), l).rgb; return mix(A, B, smoothstep(4.6, 5.6, p.z)); }`)
        .replace('#include <map_fragment>', `#include <map_fragment>
        ${k.mix ? 'diffuseColor.rgb *= cit(vMapUv) / max(texture2D(map, vMapUv).rgb, vec3(.01));' : ''}
        ${k.det ? 'diffuseColor.rgb *= mix(vec3(1.), texture2D(det, vMapUv * 7.15).rgb * 1.37, .75);' : ''}
        `)
        .replace('void main() {', `#ifdef USE_MAP
        vec3 cit(vec2 u) { ${k.mix ? `vec2 g = u * 1.9; float a = sin(g.x + 1.7 * sin(g.y * .7)) + sin(g.y * 1.3 + 1.3 * sin(g.x * .6 + 2.)), b = sin(g.x * .8 - g.y * .9 + 4.); return mix(mix(texture2D(map, u).rgb, texture2D(map, mat2(.94, .34, -.34, .94) * u * .87 + .37).rgb, smoothstep(-.35, .35, a)), texture2D(map, vec2(-u.x, u.y) * 1.08 + .63).rgb, smoothstep(.1, .7, b));` : 'return texture2D(map, u).rgb;'} }
        #endif
        void main() {`)
        .replace('vec3 outgoingLight = reflectedLight.indirectDiffuse;', `vec3 outgoingLight = reflectedLight.indirectDiffuse;${k.u ? ' { vec3 nu = normalize(vWN); outgoingLight *= .8 + .45 * nu.y + .12 * nu.z; }' : ''}
        ${k.r ? `vec3 lum = vec3(${k.u ? '1.6' : '0.'});
        #ifdef USE_LIGHTMAP
          lum = texture2D(lightMap, vLightMapUv).rgb * 3.;
        #elif defined(USE_COLOR)
          lum = vColor;
        #endif
        vec3 Nn = normalize(vWN) * (gl_FrontFacing ? 1. : -1.), Vv = normalize(cameraPosition - vWP);
        #ifdef USE_MAP
        if (relief > 0.) { vec3 sx = dFdx(vWP), sy = dFdy(vWP), r1 = cross(sy, Nn), r2 = cross(Nn, sx); float dt = dot(sx, r1), d = length(vWP - cameraPosition), h0 = dot(cit(vMapUv), vec3(.333));
          float hx = dot(cit(vMapUv + dFdx(vMapUv)), vec3(.333)) - h0, hy = dot(cit(vMapUv + dFdy(vMapUv)), vec3(.333)) - h0; vec3 g = sign(dt) * (hx * r1 + hy * r2), N0 = Nn; Nn = normalize(abs(dt) * Nn - g * relief * .022 / (1. + d * .35));
          vec3 L = normalize(vec3(4., 2., 3.8) - vWP); outgoingLight *= clamp(1. + (dot(Nn, L) - dot(N0, L)) * .9, .6, 1.45); }
        #endif
        float nv = clamp(dot(Nn, Vv), 0., 1.), Fr = F0 + (1. - F0) * margine * pow(1. - nv, 5.);
        vec3 rf = mediu(reflect(-Vv, Nn), neclar) * Fr * clamp(dot(lum, vec3(.45)), .12, 1.) * refl;
        outgoingLight = outgoingLight * (1. - metalic * .45) + rf * mix(vec3(1.), diffuseColor.rgb * 1.6, metalic);` : ''}`);
    }; return m;
  }

  const M = construieste(T), acoperis = new T.Group(), rest = new T.Group(), hol = new T.Group(); S.add(acoperis, rest, hol);
  const harta = await new T.TextureLoader().loadAsync('lumina.png?v=3'); harta.colorSpace = T.SRGBColorSpace; harta.channel = 1; harta.generateMipmaps = false; harta.minFilter = T.LinearFilter;
  const ziduri = [], matS = {};
  for (const s of M.supr) {
    const m = matS[s.mat] ??= material(s.mat, { lightMap: harta, lightMapIntensity: 3 * Math.PI });
    const o = new T.Mesh(s.g, m); (s.tag === 'hol' ? hol : s.tag ? acoperis : rest).add(o); if (!s.tag || s.tag === 'hol') ziduri.push(o);
  }
  const oct = Uint8Array.from(atob(lumina), c => c.charCodeAt(0)), matO = {}; let k = 0;
  for (const o of M.obiecte) {
    const n = o.g.attributes.position.count * 3, c = new Float32Array(n); for (let i = 0; i < n; i++) c[i] = (oct[k++] / 255) ** 2 * 3;
    o.g.setAttribute('color', new T.BufferAttribute(c, 3));
    const m = matO[o.mat] ??= material(o.mat, { vertexColors: true, side: o.mat === 'frunza' ? T.DoubleSide : T.FrontSide });
    const e = new T.Mesh(o.g, m); (o.cine === 'acoperis' ? acoperis : o.cine === 'hol' ? hol : rest).add(e);
  }
  // priveliștea din fotografii; se deplasează ușor când te miști, ca și cum ar fi departe
  for (const g of M.geam) {
    const sh = new T.Shape(g.poli.map(p => new T.Vector2(...p))), q = new T.ShapeGeometry(sh), p = q.attributes.position, uv = q.attributes.uv, us = g.poli.map(a => a[0]), vs = g.poli.map(a => a[1]), a0 = Math.min(...us), a1 = Math.max(...us), b0 = Math.min(...vs), b1 = Math.max(...vs);
    for (let i = 0; i < p.count; i++) { const u = p.getX(i), v = p.getY(i), P = g.la(u, v); uv.setXY(i, (u - a0) / (a1 - a0), (v - b0) / (b1 - b0)); p.setXYZ(i, P.x, P.y, P.z); }
    const mt = new T.MeshBasicMaterial({ map: g.sus ? null : afara, color: g.sus ? new T.Color(.86, .97, 1.12).multiplyScalar(1.35) : new T.Color(1.03, 1.03, 1.06).multiplyScalar(1.55), side: T.DoubleSide });
    if (!g.sus) mt.onBeforeCompile = s => { Object.assign(s.uniforms, { cel: { value: new T.Vector2(g.cel % 4, g.cel < 4 ? 1 : 0) }, mar: { value: new T.Vector2(a1 - a0, b1 - b0) }, inX: { value: g.cel < 4 ? 1 : 0 } });
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vP;').replace('#include <project_vertex>', '#include <project_vertex>\nvP = (modelMatrix * vec4(transformed, 1.)).xyz;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vP; uniform vec2 cel, mar; uniform float inX;').replace('#include <map_fragment>', `vec3 d = vP - cameraPosition; vec2 pr = inX > .5 ? vec2(d.z, d.y) / max(abs(d.x), .05) : vec2(-d.x, d.y) / max(abs(d.z), .05);
        vec2 q = clamp(.5 + (vMapUv - .5) * .8 + clamp(pr * .09 / mar, -.1, .1), .004, .996); diffuseColor *= textureGrad(map, (cel + q) / vec2(4., 2.), dFdx(vMapUv) / vec2(4., 2.), dFdy(vMapUv) / vec2(4., 2.));`); };
    (g.sus ? acoperis : rest).add(new T.Mesh(q, mt));
  }
  // hol, toc și ușă de sticlă
  const zm = (USA.z0 + USA.z1) / 2;
  // spatele alb al caloriferelor, vizibil doar în vederea de sus, prin peretele scos
  for (const [l, h, x, y, z, r] of [[1.24, .685, 1.985, .457, 9.09, 0], [1.4, .865, 5.59, .547, 2, Math.PI / 2]]) { const m = new T.Mesh(new T.PlaneGeometry(l, h), new T.MeshBasicMaterial({ color: '#a9a7a3' })); m.position.set(x, y, z); m.rotation.y = r; rest.add(m); }
  const usa = new T.Group(); usa.position.set(.015, 0, USA.z0 + .01); S.add(usa);
  { const sticla = new T.Mesh(new T.BoxGeometry(.01, 2.07, .87), new T.MeshBasicMaterial({ color: '#d5e6e8', transparent: true, opacity: .055, depthWrite: false })); sticla.position.set(0, 1.045, .435); usa.add(sticla);
    const cant = new T.Mesh(new T.BoxGeometry(.012, 2.07, .006), new T.MeshBasicMaterial({ color: '#4d6a6c' })); cant.position.set(0, 1.045, .87); usa.add(cant);
    // yală electronică pe sticlă: corp negru pe ambele fețe, cititor de amprentă spre hol, clanță dreaptă
    const rot = (w, h, d, q, bv = .0015) => { const f = new T.Shape(), a = w / 2 - q, b = h / 2 - q; f.absarc(a, b, q, 0, Math.PI / 2); f.absarc(-a, b, q, Math.PI / 2, Math.PI); f.absarc(-a, -b, q, Math.PI, Math.PI * 1.5); f.absarc(a, -b, q, Math.PI * 1.5, Math.PI * 2); return new T.ExtrudeGeometry(f, { depth: d - 2 * bv, bevelThickness: bv, bevelSize: bv, bevelOffset: -bv, bevelSegments: 3, curveSegments: 8 }).translate(0, 0, bv); };
    const mN = material('usaN', {}), mL = material('usaL', {}), mI = material('usaI', {});
    for (const e of [-1, 1]) { // -1 = spre hol, 1 = spre cameră
      const y = new T.Group(); y.rotation.y = e * Math.PI / 2; y.position.set(e * .005, 1.02, .768); usa.add(y); const pu = (g, m, x, h, z) => { const o = new T.Mesh(g, m); o.position.set(x, h, z); y.add(o); return o; }, d = -e; // d = semnul spre marginea liberă
      pu(rot(.178, .074, .005, .006), mN, d * .004, 0, 0); pu(rot(.165, .066, .024, .004), mN, 0, 0, .005);
      if (e < 0) { pu(new T.PlaneGeometry(.16, .061), mL, 0, 0, .0293); pu(new T.RingGeometry(.0076, .0092, 40), mI, .063, -.002, .0297); pu(new T.CircleGeometry(.0074, 32), mN, .063, -.002, .0296); }
      else { pu(new T.CylinderGeometry(.011, .011, .008, 28).rotateX(Math.PI / 2), mN, d * .058, 0, .032); pu(rot(.006, .02, .012, .0025), mN, d * .058, 0, .035); }
      const xp = -d * .008; pu(rot(.03, .03, .006, .006), mN, xp, -.004, .029); pu(rot(.023, .023, .034, .005), mN, xp, -.004, .032); // gâtul clanței
      pu(rot(.142, .0225, .0145, .0055, .002), mN, xp - d * .0595, -.004, .0565); // brațul, drept, spre balama
    } }
  // covor colorat sub birou: arată statusul și alegerea
  const placi = {}, geoPlaca = new T.PlaneGeometry(1.56, 1.35), etBirou = {};
  for (const loc in dupaLoc) {
    const p = POZITII[loc]; if (!p) continue; const b = dupaLoc[loc], st = TXT.status[b.status];
    const m = new T.Mesh(geoPlaca, new T.MeshBasicMaterial({ color: CULORI[b.status], transparent: true, opacity: OPAC[b.status], depthWrite: false, toneMapped: false }));
    m.rotation.set(-Math.PI / 2, 0, p.rot); m.position.set(p.x + Math.sin(p.rot) * .3, .006, p.z + Math.cos(p.rot) * .3); S.add(m); placi[loc] = m;
    const e = h('button', { type: 'button', class: 'et-birou ' + b.status, 'aria-label': `${b.nume}, ${b.pret.zi != null ? lei(b.pret.zi, TXT.zi) + ', ' : ''}${b.notaHover || st.text}`, onclick: () => mergi(+loc) },
      h('b', {}, b.nume), b.pret.zi != null && h('span', {}, lei(b.pret.zi, TXT.zi)), h('span', { class: 'st' }, `${st.icon} ${st.text}`), b.notaHover && h('span', { class: 'nota-hover' }, b.notaHover));
    $('et').append(e); etBirou[loc] = { e, p: new T.Vector3(p.x, 1.25, p.z) };
  }

  const cerc = (r0, r1, o) => { const m = new T.Mesh(new T.RingGeometry(r0, r1, 48).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: '#fff', transparent: true, opacity: o, depthWrite: false })); m.position.y = .008; m.visible = false; S.add(m); return m; };
  const inel = cerc(.13, .155, .75), semn = cerc(.05, .15, .55);

  /* cote */
  const cote = new T.Group(); S.add(cote); const texte = [];
  { const pts = [], l = (a, b, c, d, t) => { pts.push(a, 0, b, c, 0, d); const ox = a === c ? .1 : 0, oz = a === c ? 0 : .1; for (const [x, z] of [[a, b], [c, d]]) pts.push(x - ox, 0, z - oz, x + ox, 0, z + oz); const e = document.createElement('span'); e.className = 'cota'; e.textContent = t; $('et').append(e); texte.push({ e, p: new T.Vector3((a + c) / 2 + (a === c ? Math.sign(a - 2) * .42 : 0), 0, (b + d) / 2 + (a === c ? 0 : Math.sign(b - 4) * .35)) }); };
    l(-.35, 0, -.35, 9.1, '9,10 m'); l(0, -.35, 5.6, -.35, '5,60 m'); l(5.95, 0, 5.95, 5, '5 m'); l(4.15, 5.3, 4.15, 9.1, '3,80 m'); l(0, 9.45, 3.8, 9.45, '3,80 m');
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pts, 3)); cote.add(new T.LineSegments(g, new T.LineBasicMaterial({ color: '#fff' }))); }

  /* ---------- unde se poate merge ---------- */
  const PAS = .08, XG = -3.36, GX = Math.ceil((5.6 - XG) / PAS), GZ = Math.ceil(9.1 / PAS), raza = .19, plin = new Uint8Array(GX * GZ), blocaje = [[-1, .57, -1, 1.08], [.8, 5.6, 5, 5.3], [3.8, 6, 5, 9.2], [2.67, 2.93, 0, .8], [2.6, 3, 8.4, 9.1], [0, .9, 3.4, 3.5], [4.82, 5.25, .28, .72], [.05, .35, 2.93, 3.23], [3.45, 3.75, 8.68, 8.98]];
  for (const id in POZITII) { const p = POZITII[id], fx = Math.sin(p.rot), fz = Math.cos(p.rot), a = Math.abs(fx) > .5 ? [.4, .8] : [.8, .4]; blocaje.push([p.x - a[0], p.x + a[0], p.z - a[1], p.z + a[1]], [p.x + fx * .68 - .2, p.x + fx * .68 + .2, p.z + fz * .68 - .2, p.z + fz * .68 + .2]); }
  const inHol = (x, z) => x > HOL.x + raza && x < -.15 - raza && z > HOL.z0 + .28 && z < HOL.z1 - raza, inUsa = (x, z) => x > -.4 && x < .25 && z > USA.z0 + .2 && z < USA.z1 - .17;
  const opreste = (x, z) => x < raza ? !(inHol(x, z) || inUsa(x, z)) : z < raza || z > 9.1 - raza || tavan(x) < 1.5 || blocaje.some(b => x > b[0] - raza && x < b[1] + raza && z > b[2] - raza && z < b[3] + raza);
  for (let j = 0; j < GZ; j++) for (let i = 0; i < GX; i++) plin[j * GX + i] = opreste(XG + (i + .5) * PAS, (j + .5) * PAS) ? 1 : 0;
  { // păstrează doar zona legată de ușă
    const v = new Uint8Array(GX * GZ), q = [(3.9 / PAS | 0) * GX + ((1.2 - XG) / PAS | 0)]; v[q[0]] = 1; while (q.length) { const c = q.pop(); for (const d of [1, -1, GX, -GX]) { const n = c + d; if (n >= 0 && n < v.length && !v[n] && !plin[n]) { v[n] = 1; q.push(n); } } } for (let i = 0; i < v.length; i++) if (!v[i]) plin[i] = 1; }
  const cel = (x, z) => Math.min(GZ - 1, Math.max(0, z / PAS | 0)) * GX + Math.min(GX - 1, Math.max(0, (x - XG) / PAS | 0)), cx = c => XG + (c % GX + .5) * PAS, cz = c => ((c / GX | 0) + .5) * PAS;
  const aproape = (x, z) => { let b = -1, m = 1e9; for (let c = 0; c < plin.length; c++) if (!plin[c]) { const d = (cx(c) - x) ** 2 + (cz(c) - z) ** 2; if (d < m) { m = d; b = c; } } return b; };
  const drept = (a, b) => { const d = Math.hypot(b.x - a.x, b.z - a.z), n = Math.ceil(d / .04); for (let i = 1; i < n; i++) if (plin[cel(a.x + (b.x - a.x) * i / n, a.z + (b.z - a.z) * i / n)]) return false; return true; };
  function drum(x0, z0, x1, z1) {
    const s = aproape(x0, z0), t = aproape(x1, z1), din = new Int32Array(plin.length).fill(-1), q = [s]; din[s] = s;
    for (let h = 0; h < q.length && din[t] < 0; h++) { const c = q[h], i = c % GX; for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) { const n = c + dx + dz * GX; if (i + dx < 0 || i + dx >= GX || n < 0 || n >= plin.length || plin[n] || din[n] >= 0 || (dx && dz && (plin[c + dx] || plin[c + dz * GX]))) continue; din[n] = c; q.push(n); } }
    const p = []; for (let c = t; ; c = din[c]) { p.unshift({ x: cx(c), z: cz(c) }); if (c === s || din[c] < 0) break; }
    const r = []; let a = { x: x0, z: z0 }, i = 0; while (i < p.length) { let j = p.length - 1; while (j > i && !drept(a, p[j])) j--; a = p[j]; r.push(a); i = j + 1; } return r;
  }

  /* ---------- cameră de filmat ---------- */
  const OCHI = 1.65, ochi = x => Math.min(OCHI, tavan(x) - .22);
  let intrat = false, mod = 'sus', el = { x: 1.5, z: 3.1, yaw: -2.75, pit: -.08 }, orb = { az: .62, po: .82 }, ruta = [], tinta = null, anim = null, murdar = true, apasate = {}, vit = 0, vYaw = 0, vPit = 0, inalt = OCHI, tur = null, deschideDupa = null, ghidVazut = false, urmareste = false, privire = null, vx = 0, vz = 0;
  const fata = (yaw, pit) => new T.Vector3(-Math.sin(yaw) * Math.cos(pit), Math.sin(pit), -Math.cos(yaw) * Math.cos(pit));
  const spre = (x, z, tx, ty, tz) => ({ yaw: Math.atan2(x - tx, z - tz), pit: Math.atan2(ty - ochi(x), Math.hypot(tx - x, tz - z)) });
  const unghi = (a, b) => { let d = (b - a) % (2 * Math.PI); if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; return d; };
  function pozaSus() { const W = innerWidth, Hh = innerHeight, asp = W / Hh, mic = W < 601, f = 34, tn = Math.tan(f * Math.PI / 360), dist = Math.max(5.3 / tn, (mic ? 5.5 : 4.7) / (tn * asp));
    const c = new T.Vector3(2.7, .3, 4.5), p = c.clone().add(new T.Vector3(Math.sin(orb.az) * Math.sin(orb.po), Math.cos(orb.po), Math.cos(orb.az) * Math.sin(orb.po)).multiplyScalar(dist));
    return { p, q: new T.Quaternion().setFromRotationMatrix(new T.Matrix4().lookAt(p, c, new T.Vector3(0, 1, 0))), f }; }
  const fovMers = () => cam.aspect < .8 ? 82 : 69;
  const pozaMers = () => ({ p: new T.Vector3(el.x, inalt, el.z), q: new T.Quaternion().setFromEuler(new T.Euler(el.pit, el.yaw, 0, 'YXZ')), f: fovMers() });
  function pune(a) { cam.position.copy(a.p); cam.quaternion.copy(a.q); if (cam.fov !== a.f) { cam.fov = a.f; cam.updateProjectionMatrix(); } }
  function vizibil() { const s = mod !== 'mers'; acoperis.visible = !s; hol.visible = !s; cote.visible = mod === 'sus'; texte.forEach(t => t.e.hidden = mod !== 'sus'); $('btn-mod').textContent = mod === 'sus' ? TXT.intra : TXT.veziSus; $('titlu').textContent = TXT.titlu; $('titlu').hidden = !s; $('btn-usa').hidden = s; murdar = true; }
  let peste = 0; const evidentiaza = (loc = peste) => { peste = loc; for (const l in placi) { const ok = filtru(dupaLoc[l]); placi[l].visible = ok && +l === peste; etBirou[l].e.classList.toggle('estompat', !ok); etBirou[l].e.classList.toggle('peste', +l === peste); } murdar = true; };
  function aMiscat() { if (!ghidVazut && !$('ghid').hidden && !anim) { ghidVazut = true; $('ghid').hidden = true; } }
  const lin = t => t * t * (3 - 2 * t);
  function trece(nou, ms, laFinal) { const a = { p: cam.position.clone(), q: cam.quaternion.clone(), f: cam.fov }; anim = { t: 0, ms: rapid ? 1 : ms, a, b: nou, laFinal }; murdar = true; }
  function laBirou(id) { const p = POZITII[id], s = Math.sin(p.rot), c = Math.cos(p.rot), lt = id % 2 && id > 1 ? .75 : -.75, w = aproape(p.x + s * 1.5 + c * lt, p.z + c * 1.5 - s * lt), x = cx(w), z = cz(w); return { x, z, ...spre(x, z, p.x + s * .2, .8, p.z + c * -.05) }; }
  // rotunjește colțurile drumului, fără să atingă mobila
  function neted(p0, pts) {
    const d = [{ ...p0 }]; for (const q of pts) { const a = d[d.length - 1], n = Math.ceil(Math.hypot(q.x - a.x, q.z - a.z) / .05); for (let i = 1; i <= n; i++) d.push({ x: a.x + (q.x - a.x) * i / n, z: a.z + (q.z - a.z) * i / n }); }
    let o = d; for (let k = 0; k < 3; k++) o = o.map((q, i) => { const w = Math.min(8, i, o.length - 1 - i); let x = 0, z = 0; for (let j = -w; j <= w; j++) { x += o[i + j].x; z += o[i + j].z; } x /= 2 * w + 1; z /= 2 * w + 1; return plin[cel(x, z)] ? q : { x, z }; }); return o;
  }
  const mergeLa = (x, z) => { ruta = neted({ x: el.x, z: el.z }, drum(el.x, el.z, x, z)).slice(1); const u = ruta[ruta.length - 1]; if (u) { semn.position.set(u.x, .009, u.z); semn.visible = true; } };
  function ghid(t, ms = 9000) { $('ghid').textContent = t; $('ghid').hidden = false; clearTimeout(ghid.t); ghid.t = setTimeout(() => $('ghid').hidden = true, ms); }
  const deget = matchMedia('(pointer:coarse)').matches;
  function inMers(dest) {
    if (mod === 'mers') return; const dinStart = !intrat; intrat = true; peste = 0; mod = 'mers'; vizibil(); evidentiaza();
    if (dest) Object.assign(el, dest); inalt = ochi(el.x); vYaw = vPit = 0;
    if (dinStart && !dest && !rapid && !anim) { // intrarea pe ușă
      const final = { ...el }; usa.rotation.y = 0; pune({ p: new T.Vector3(-2.3, OCHI, zm - .1), q: new T.Quaternion().setFromEuler(new T.Euler(-.04, -Math.PI / 2, 0, 'YXZ')), f: fovMers() });
      const mij = { p: new T.Vector3(.75, OCHI, zm), q: cam.quaternion.clone(), f: fovMers() };
      anim = { t: 0, ms: 3000, a: { p: cam.position.clone(), q: cam.quaternion.clone(), f: cam.fov }, b: mij, usa: true, laFinal: () => { usa.rotation.y = Math.PI / 2; Object.assign(el, final); trece(pozaMers(), 1300); $('btn-sari').hidden = true; } }; $('btn-sari').hidden = false;
    } else { usa.rotation.y = Math.PI / 2; trece(pozaMers(), 1100); }
    if (!ghidVazut) ghid(deget ? TXT.ghidDeget : TXT.ghidMouse, 15000);
  }
  function sari() { for (let i = 0; i < 4 && anim; i++) { anim.t = 1; pas(0); } $('btn-sari').hidden = true; murdar = true; }
  function inSus() { opresteTur(); semn.visible = inel.visible = false; deschideDupa = null; $('btn-sari').hidden = true; peste = 0; mod = 'sus'; ruta = []; tinta = null; orb = { az: .62, po: .82 }; vizibil(); evidentiaza(); trece(pozaSus(), 1100); $('ghid').hidden = true; }
  /* ---------- turul ghidat ---------- */
  const OPRIRI = [ // x, z pe podea; apoi punctul spre care privește camera
    [-2.7, 3.9, 3.5, 1.45, 4.0], [.95, 3.9, 4.4, 1.35, 4.2], [2.3, 3.0, 5.4, 1.35, 2.3], [3.9, 2.5, 5.6, 1.35, 2.0], [3.2, 2.2, 3.0, .95, .3], [1.9, 2.7, .3, 1.0, 1.6], [1.25, 3.3, 2.6, 1.3, 7.2],
    [.5, 5.15, 2.8, 1.25, 8.2], [1.7, 6.3, .9, 1.45, 9.1], [1.75, 7.3, 1.3, 1.45, 9.1], [1.9, 7.9, 3.35, 1.05, 9.1], [1.85, 8.35, 3.3, 1.2, 6.6], [1.8, 8.3, 2.3, 1.45, 3.0]];
  function pregatesteTur() {
    let P = [{ x: OPRIRI[0][0], z: OPRIRI[0][1] }], idx = [0]; for (let i = 1; i < OPRIRI.length; i++) { const a = P[P.length - 1], [x, z] = OPRIRI[i], leg = i === 1 ? [{ x, z }] : drum(a.x, a.z, x, z); for (const q of neted(a, leg).slice(1)) P.push(q); idx.push(P.length - 1); }
    for (let k = 0; k < 2; k++) P = P.map((q, i) => { const w = Math.min(9, i, P.length - 1 - i); let x = 0, z = 0; for (let j = -w; j <= w; j++) { x += P[i + j].x; z += P[i + j].z; } x /= 2 * w + 1; z /= 2 * w + 1; return plin[cel(x, z)] ? q : { x, z }; });
    const L = [0]; for (let i = 1; i < P.length; i++) L.push(L[i - 1] + Math.hypot(P[i].x - P[i - 1].x, P[i].z - P[i - 1].z)); return { P, L, st: idx.map(i => L[i]), s: 0, v: 0, i: 0, k: 0, gata: 0 };
  }
  function pornesteTur() {
    $('ghid').hidden = true; $('btn-sari').hidden = true; deschideDupa = null; anim = null; ruta = []; tinta = privire = null; urmareste = false; inel.visible = semn.visible = false; peste = 0; mod = 'mers'; intrat = true; vizibil(); evidentiaza(); usa.rotation.y = 0;
    tur = pregatesteTur(); el.x = OPRIRI[0][0]; el.z = OPRIRI[0][1]; Object.assign(el, spre(el.x, el.z, ...OPRIRI[0].slice(2))); inalt = OCHI; vYaw = vPit = 0; $('turg').textContent = TXT.opresteTur; murdar = true;
  }
  function opresteTur() { if (!tur) return; tur = null; privire = null; vYaw = vPit = 0; usa.rotation.y = Math.PI / 2; $('turg').textContent = TXT.turGhidat; }
  function pasTur(dt) {
    const t = tur, tot = t.L[t.L.length - 1]; while (t.i < t.st.length - 2 && t.s >= t.st[t.i + 1]) t.i++;
    let ap = 9; for (let i = 1; i < t.st.length; i++) ap = Math.min(ap, Math.abs(t.s - t.st[i])); const vr = Math.min(.24 + .36 * lin(Math.min(1, ap / .7)), .05 + (tot - t.s) * 1.2); t.v += (vr - t.v) * (1 - Math.exp(-dt * 1.6)); t.s = Math.min(tot, t.s + t.v * dt);
    while (t.k < t.L.length - 2 && t.L[t.k + 1] < t.s) t.k++; const a = t.P[t.k], b = t.P[t.k + 1], q = Math.min(1, (t.s - t.L[t.k]) / ((t.L[t.k + 1] - t.L[t.k]) || 1)); el.x = a.x + (b.x - a.x) * q; el.z = a.z + (b.z - a.z) * q;
    const A = OPRIRI[t.i], B = OPRIRI[t.i + 1], w = lin(Math.max(0, Math.min(1, (t.s - t.st[t.i]) / ((t.st[t.i + 1] - t.st[t.i]) || 1)))), pt = [2, 3, 4].map(i => A[i] + (B[i] - A[i]) * w);
    const h = ochi(el.x); inalt += (h - inalt) * (1 - Math.exp(-dt * 2)); const yaw = Math.atan2(el.x - pt[0], el.z - pt[2]), pit = Math.atan2(pt[1] - inalt, Math.hypot(pt[0] - el.x, pt[2] - el.z)), W = 1.9;
    vYaw += (unghi(el.yaw, yaw) * W * W - 2 * W * vYaw) * dt; vPit += ((pit - el.pit) * W * W - 2 * W * vPit) * dt; vYaw = Math.max(-.6, Math.min(.6, vYaw)); el.yaw += vYaw * dt; el.pit += vPit * dt;
    usa.rotation.y = lin(Math.max(0, Math.min(1, (el.x + 2.3) / 1.4))) * Math.PI / 2; if (t.s >= tot - .02) { t.gata += dt; if (t.gata > 1.5) { opresteTur(); ghid(deget ? TXT.turGataDeget : TXT.turGataMouse, 6000); } } murdar = true; pune(pozaMers());
  }
  $('turg').onclick = () => tur ? opresteTur() : pornesteTur();
  if (document.fullscreenEnabled) { $('ecran').hidden = false; $('ecran').onclick = () => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(() => { $('ecran').hidden = true; }); }

  const mergi = (id, bid) => { if (!dupaLoc[id] && !bid) return; deschideDupa = bid || dupaLoc[id].id; $('ghid').hidden = true; const d = laBirou(id); if (mod !== 'mers') return inMers(d); if (anim) sari(); opresteTur(); mergeLa(d.x, d.z); tinta = d; if (rapid) { Object.assign(el, d); ruta = []; tinta = null; } murdar = true; };
  $('btn-mod').onclick = () => { if (mod === 'sus') { inMers(); } else inSus(); }; $('btn-sari').onclick = sari;
  $('btn-usa').onclick = () => { deschideDupa = null; const d = { x: 1.15, z: 3.9, yaw: -2.6, pit: -.08 }; if (mod !== 'mers') return inMers(d); opresteTur(); mergeLa(d.x, d.z); tinta = d; murdar = true; };

  /* ---------- etichete ---------- */
  const raz = new T.Raycaster(), v = new T.Vector3();
  function etichete() {
    const W = innerWidth, Hh = innerHeight, put = (e, p, on) => { v.copy(p).project(cam); on = on && v.z < 1 && Math.abs(v.x) < 1.05 && Math.abs(v.y) < 1.05; e.style.visibility = on ? '' : 'hidden'; if (on) e.style.transform = `translate(${((v.x + 1) * W / 2).toFixed(1)}px,${((1 - v.y) * Hh / 2).toFixed(1)}px) translate(-50%,-50%)`; };
    for (const t of texte) if (mod === 'sus') put(t.e, t.p, true);
    for (const l in etBirou) { const { e, p } = etBirou[l]; put(e, p, !anim?.usa && (mod === 'sus' || cam.position.distanceTo(p) < 8)); }
  }

  /* ---------- comenzi ---------- */
  const cutii = Object.entries(POZITII).filter(([id]) => dupaLoc[id]).map(([id, p]) => { const s = Math.sin(p.rot), c = Math.cos(p.rot), a = Math.abs(s) > .5, x = p.x + s * .27, z = p.z + c * .27; return { id: +id, b: new T.Box3(new T.Vector3(x - (a ? .5 : .62), 0, z - (a ? .62 : .5)), new T.Vector3(x + (a ? .5 : .62), 1.15, z + (a ? .62 : .5))) }; }), dom = $('scena'), pct = new T.Vector2();
  function subMouse(e) { pct.set(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2); raz.setFromCamera(pct, cam); raz.near = 0; raz.far = 50; let b = 0, m = 1e9; const h = new T.Vector3(); for (const c of cutii) if (raz.ray.intersectBox(c.b, h)) { const d = h.distanceTo(raz.ray.origin); if (d < m) { m = d; b = c.id; } } const z = mod === 'mers' && raz.intersectObjects(ziduri, false)[0]; return z && z.distance < m ? { birou: 0, z } : { birou: b, z }; }
  let jos = null;
  dom.onpointerdown = e => { if (jos) return; jos = { x: e.clientX, y: e.clientY, d: 0, id: e.pointerId, t: 0, a: 0, b: 0 }; vYaw = vPit = 0; dom.setPointerCapture(e.pointerId); };
  dom.onpointermove = e => {
    if (!jos) { if (e.pointerType === 'mouse' && !anim) { const h = subMouse(e), p = h.birou, q = h.z?.point, on = mod === 'mers' && !tur && !p && q && q.y < .02; if (on) { const c = cel(q.x, q.z), k = plin[c] ? aproape(q.x, q.z) : -1; inel.position.set(k < 0 ? q.x : cx(k), .008, k < 0 ? q.z : cz(k)); } if (on || inel.visible) { inel.visible = !!on; murdar = true; } if (p !== peste && $('fisa').hidden) { dom.classList.toggle('tinta', !!p); evidentiaza(p); } } return; }
    if (e.pointerId !== jos.id) return; const dx = e.clientX - jos.x, dy = e.clientY - jos.y; jos.x = e.clientX; jos.y = e.clientY; jos.d += Math.abs(dx) + Math.abs(dy); if (jos.d < 7 || anim) return; dom.classList.add('trage');
    if (mod === 'mers') { if (tur) opresteTur(); aMiscat(); inel.visible = false; urmareste = false; const k = cam.fov / innerHeight * Math.PI / 180 * 1.2, t = performance.now(), dt = Math.max(8, t - (jos.t || t - 16)) / 1000; jos.t = t; jos.a = jos.a * .6 + dx * k / dt * .4; jos.b = jos.b * .6 + dy * k / dt * .4; el.yaw += dx * k; el.pit = Math.max(-1.1, Math.min(1.1, el.pit + dy * k)); if (tinta) tinta = null; } else { orb.az -= dx * .006; orb.po = Math.max(.02, Math.min(1.25, orb.po - dy * .005)); } murdar = true;
  };
  dom.onpointerup = dom.onpointercancel = e => {
    if (!jos || e.pointerId !== jos.id) return; const click = e.type === 'pointerup' && jos.d < 7; if (!click && mod === 'mers' && !rapid && performance.now() - jos.t < 60) { vYaw = Math.max(-3, Math.min(3, jos.a)); vPit = Math.max(-2, Math.min(2, jos.b)); privire = 'inertie'; murdar = true; } jos = null; dom.classList.remove('trage'); if (!click) return; if (anim) { if (anim.usa) sari(); return; }
    const h = subMouse(e); if (h.birou) return mergi(h.birou); if (mod === 'mers' && h.z && h.z.point.y < .02) { deschideDupa = null; aMiscat(); opresteTur(); mergeLa(h.z.point.x, h.z.point.z); tinta = null; urmareste = Math.hypot(h.z.point.x - el.x, h.z.point.z - el.z) > .9; murdar = true; }
  };
  const harti = { KeyW: 'f', ArrowUp: 'f', KeyS: 'b', ArrowDown: 'b', KeyA: 'l', KeyD: 'r', ArrowLeft: 'tl', ArrowRight: 'tr' };
  addEventListener('keydown', e => { if (anim?.usa && !['Tab', 'Shift'].includes(e.key)) { sari(); return; } const a = harti[e.code]; if (!a || mod !== 'mers' || e.ctrlKey || e.metaKey || e.altKey || !$('fisa').hidden || e.target.closest?.('input,select,#lista')) return; e.preventDefault(); deschideDupa = null; aMiscat(); if (!apasate[a]) opresteTur(); apasate[a] = 1; ruta = []; tinta = null; urmareste = false; semn.visible = false; murdar = true; });
  addEventListener('keyup', e => { delete apasate[harti[e.code]]; }); addEventListener('blur', () => apasate = {});

  /* ---------- buclă: desenează doar când se schimbă ceva ---------- */
  function pas(dt) {
    if (anim) { anim.t = Math.min(1, anim.t + dt * 1000 / anim.ms); const t = lin(anim.t), { a, b } = anim; cam.position.lerpVectors(a.p, b.p, t); cam.quaternion.slerpQuaternions(a.q, b.q, t); cam.fov = a.f + (b.f - a.f) * t; cam.updateProjectionMatrix(); if (anim.usa) usa.rotation.y = lin(Math.min(1, anim.t * 1.5)) * Math.PI / 2; murdar = true; if (anim.t >= 1) { const f = anim.laFinal; anim = null; f?.(); } return; }
    if (mod === 'sus') { if (murdar) pune(pozaSus()); return; }
    if (tur) { pasTur(dt); return; }
    const t = apasate, sf = (t.f || 0) - (t.b || 0), sl = (t.r || 0) - (t.l || 0), rot = (t.tl || 0) - (t.tr || 0), f = -Math.sin(el.yaw), g = -Math.cos(el.yaw);
    if (rot) { vYaw += (rot * 1.5 - vYaw) * (1 - Math.exp(-dt * 7)); privire = 'inertie'; }
    // tastele: viteză care crește și scade lin
    const n = Math.hypot(sf, sl) || 1, tx = (f * sf - g * sl) / n * 1.7, tz = (g * sf + f * sl) / n * 1.7, kv = 1 - Math.exp(-dt * (sf || sl ? 5 : 8)); vx += (tx - vx) * kv; vz += (tz - vz) * kv;
    if (Math.hypot(vx, vz) > .01) { const lib = (x, z) => !plin[cel(x, z)] || plin[cel(el.x, el.z)]; if (lib(el.x + vx * dt, el.z)) el.x += vx * dt; else vx = 0; if (lib(el.x, el.z + vz * dt)) el.z += vz * dt; else vz = 0; murdar = true; } else vx = vz = 0;
    if (ruta.length) {
      let rm = Math.hypot(ruta[0].x - el.x, ruta[0].z - el.z); for (let i = 1; i < ruta.length; i++) rm += Math.hypot(ruta[i].x - ruta[i - 1].x, ruta[i].z - ruta[i - 1].z);
      vit = Math.min(vit + dt * 2.6, tinta ? 2.3 : 1.9, .12 + rm * 2.1); let d = vit * dt; while (ruta.length && d > 0) { const q = ruta[0], l = Math.hypot(q.x - el.x, q.z - el.z); if (l <= d) { el.x = q.x; el.z = q.z; d -= l; ruta.shift(); } else { el.x += (q.x - el.x) / l * d; el.z += (q.z - el.z) / l * d; d = 0; } }
      if (urmareste && ruta.length > 6) { const q = ruta[Math.min(ruta.length - 1, 20)]; privire = { yaw: Math.atan2(el.x - q.x, el.z - q.z), pit: -.06 }; }
      semn.material.opacity = .4 + .2 * Math.sin(performance.now() / 180); if (!ruta.length) { semn.visible = false; urmareste = false; } murdar = true;
    } else vit = 0;
    if (tinta) privire = tinta;
    if (jos && jos.d >= 7) privire = null;
    if (privire === 'inertie') { const k = Math.exp(-dt * 5); el.yaw += vYaw * dt; el.pit = Math.max(-1.1, Math.min(1.1, el.pit + vPit * dt)); if (!rot) vYaw *= k; vPit *= k; murdar = true; if (Math.abs(vYaw) + Math.abs(vPit) < .01 && !rot) privire = null; }
    else if (privire) { const w = tinta ? 3.4 : 2.6, dy = unghi(el.yaw, privire.yaw), dp = privire.pit - el.pit; vYaw += (dy * w * w - 2 * w * vYaw) * dt; vPit += (dp * w * w - 2 * w * vPit) * dt; el.yaw += vYaw * dt; el.pit += vPit * dt; murdar = true; if (!ruta.length && Math.abs(dy) + Math.abs(dp) + Math.abs(vYaw) < .004) { privire = tinta = null; vYaw = vPit = 0; } }
    { const h = ochi(el.x), d = h - inalt; if (Math.abs(d) > .001) { inalt += d * (1 - Math.exp(-dt * 5)); murdar = true; } }
    if (deschideDupa && !ruta.length && !tinta && !privire && !anim) { const id = deschideDupa; deschideDupa = null; deschideFisa(id); }
    if (murdar) pune(pozaMers());
  }
  function deseneaza() { post.deseneaza(S, cam); etichete(); murdar = false; }
  // dacă dispozitivul nu ține pasul, scade singur rezoluția, apoi strălucirea
  let ultim = performance.now(), calit = Math.min(2, Math.max(1.5, devicePixelRatio)), lente = 0, misc = false; const bucla = t => { const br = t - ultim, dt = Math.min(.05, br / 1000); ultim = t; pas(dt); if (misc && murdar && br < 400) { lente = Math.max(0, lente + (br > 30 ? 1 : -.6)); if (lente > 25) { lente = 0; if (calit > 1.01) { calit = Math.max(1, calit * .75); masura(); } else if (post.stralucire) post.stralucire = false; else if (calit > .7) { calit = .7; masura(); } } } misc = murdar; if (murdar) deseneaza(); };
  const masura = () => { const W = innerWidth, Hh = innerHeight; R.setPixelRatio(calit); R.setSize(W, Hh); post.marime(Math.round(W * calit), Math.round(Hh * calit)); cam.aspect = W / Hh; cam.updateProjectionMatrix(); murdar = true; }; addEventListener('resize', masura); masura();
  R.domElement.addEventListener('webglcontextrestored', () => murdar = true);
  document.addEventListener('visibilitychange', () => { ultim = performance.now(); R.setAnimationLoop(document.hidden ? null : bucla); });
  usa.visible = false; for (const o of Object.values(placi)) o.visible = false; cote.visible = false; pr(97); for (const s of sonde) s.c.update(R, S); usa.visible = true; uni.refl.value = 1;
  pune(pozaSus()); vizibil(); evidentiaza(0); $('turg').textContent = TXT.turGhidat; pr(100);
  window.tur = { el, pas, deseneaza, stare: () => ({ mod, x: el.x, z: el.z, ruta: ruta.length, anim: !!anim, fisa: !$('fisa').hidden, tur: !!tur }) };
  R.setAnimationLoop(bucla);
  return {
    intra: () => inMers(),
    laBirou: (loc, id) => { if (!loc) return deschideFisa(id); mergi(loc, id); },
    filtre: () => evidentiaza(peste),
    evidentiaza: loc => evidentiaza(loc || 0),
  };
}
