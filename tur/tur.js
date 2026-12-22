import { TXT } from './texte.js?v=8';

const $ = i => document.getElementById(i);
const rapid = matchMedia('(prefers-reduced-motion: reduce)').matches;
const deget = matchMedia('(pointer: coarse)').matches;
const STATUSURI = ['liber', 'ocupat', 'rezervat'];

/* ---------- mic ajutor pentru DOM (fără innerHTML, ca datele să nu poată injecta cod) ---------- */
function h(tag, props = {}, ...copii) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v == null || v === false) continue;
    if (k === 'class') e.className = v;
    else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (k in e && !k.includes('-')) e[k] = v;
    else e.setAttribute(k, v === true ? '' : v);
  }
  for (const c of copii.flat()) if (c != null && c !== false) e.append(c.nodeType ? c : String(c));
  return e;
}

/* ---------- texte statice ---------- */
document.title = TXT.titluPagina;
$('start-titlu').textContent = TXT.titlu;
$('btn-intra').textContent = TXT.intra; $('btn-lista-start').textContent = TXT.veziLista;
$('btn-usa').textContent = TXT.laUsa; $('btn-lista').textContent = TXT.lista; $('btn-sari').textContent = TXT.sari; $('ecran').setAttribute('aria-label', TXT.ecranComplet); $('ecran').title = TXT.ecranComplet;
$('lista-titlu').textContent = TXT.lista; $('filtre-titlu').textContent = TXT.filtre;
$('f-libere-t').textContent = TXT.doarLibere; $('f-fereastra-t').textContent = TXT.langaFereastra; $('f-pret-t').textContent = TXT.pretMax;
$('scena').setAttribute('aria-label', TXT.scenaEticheta);
for (const id of ['lista-inchide', 'fisa-inchide']) $(id).setAttribute('aria-label', TXT.inchide);

/* ---------- datele ---------- */
let D;
try {
  const r = await fetch('birouri.json', { cache: 'no-cache' });
  if (!r.ok) throw Error(r.status);
  D = await r.json();
} catch (e) {
  console.error(e);
  $('btn-intra').hidden = true; $('btn-lista-start').hidden = true;
  $('fara-webgl').textContent = TXT.eroareDate; $('fara-webgl').hidden = false;
  throw e;
}
/* ---------- rezervările făcute prin formularul de pe site ----------
   Vin de la Apps Script (sau de la serverul local) și conțin doar biroul și zilele.
   Un birou rezervat azi apare „Rezervat”. Dacă serverul nu răspunde, turul merge normal. */
let REZ = null, azi = new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Bucharest' });
try {
  const local = ['localhost', '127.0.0.1'].includes(location.hostname);
  const url = local ? '/api/desk-bookings' : D.rezervariApi && D.rezervariApi + '?data=' + encodeURIComponent(JSON.stringify({ endpoint: 'desk-bookings' }));
  if (url) {
    const ctl = new AbortController(), tm = setTimeout(() => ctl.abort(), 5000);
    const j = await (await fetch(url, { signal: ctl.signal, cache: 'no-store' })).json(); clearTimeout(tm);
    if (Array.isArray(j.bookings)) { REZ = j.bookings.filter(x => x && x.desk && x.start); if (/^\d{4}-\d{2}-\d{2}$/.test(j.today || '')) azi = j.today; }
  }
} catch (e) { console.warn('Rezervările nu au putut fi citite:', e.message); }
const rezervari = id => (REZ || []).filter(x => x.desk === id && (x.end || x.start) >= azi).map(x => ({ start: x.start, end: x.end || x.start })).sort((a, b) => a.start < b.start ? -1 : 1);

D.birouri = D.birouri.filter(b => b && b.id && b.nume).map(b => ({
  ...b,
  rezervari: rezervari(b.id),
  status: !STATUSURI.includes(b.status) ? 'liber' : b.status === 'liber' && rezervari(b.id).some(x => x.start <= azi && azi <= x.end) ? 'rezervat' : b.status,
  pret: b.pret || {},
  dotari: [...(b.dotari || []), ...(b.echipat === false ? [] : D.echipament || []), ...(D.dotariComune || [])],
  poze: b.poze?.length ? b.poze : (D.pozeCamera || []),
  pozeProprii: !!b.poze?.length,
}));
const dataRo = s => { const d = new Date(s); return isNaN(d) ? s : d.toLocaleDateString('ro-RO', { day: 'numeric', month: 'long', year: 'numeric' }); };
// textul care apare pe eticheta din 3D când ții mouse-ul pe birou
{
  const zi1 = s => new Date(s + 'T12:00:00').toLocaleDateString('ro-RO', { day: 'numeric', month: 'short' }).replace(/\.$/, '');
  const urm = s => { const d = new Date(s + 'T12:00:00'); d.setDate(d.getDate() + 1); return d.toLocaleDateString('sv-SE'); };
  for (const b of D.birouri) {
    if (b.status === 'rezervat') {
      let liber = azi; for (let i = 0; i < 400 && b.rezervari.some(r => r.start <= liber && liber <= r.end); i++) liber = urm(liber);
      b.notaHover = TXT.hoverRezervat(zi1(azi), b.rezervari.length && liber !== azi ? zi1(liber) : '');
    } else if (b.status === 'ocupat') b.notaHover = TXT.hoverOcupat(b.disponibilDin ? dataRo(b.disponibilDin) : '');
    else b.notaHover = TXT.hoverLiber;
  }
}
const dupaId = Object.fromEntries(D.birouri.map(b => [b.id, b]));
const dupaLoc = Object.fromEntries(D.birouri.filter(b => b.loc).map(b => [b.loc, b]));
const lei = (n, per) => `${n} ${D.moneda}/${per}`;
const ocupat = b => b.status !== 'liber';
const linkRez = b => b.link || D.linkRezervare.replace('{id}', encodeURIComponent(b.id));
const mailto = b => `mailto:${D.contact.email}?subject=${encodeURIComponent(TXT.anuntaSubiect(b.nume))}&body=${encodeURIComponent(TXT.anuntaCorp(b.nume))}`;
const badge = b => h('span', { class: 'badge ' + b.status }, h('span', { 'aria-hidden': 'true' }, TXT.status[b.status].icon), TXT.status[b.status].text);
const zi = s => new Date(s + 'T12:00:00').toLocaleDateString('ro-RO', { day: 'numeric', month: 'short' });
const perioada = r => r.start === r.end ? zi(r.start) : `${zi(r.start)} – ${zi(r.end)}`;
const textRezervari = b => b.rezervari.length > 0 && `${TXT.rezervatIn} ${b.rezervari.slice(0, 4).map(perioada).join(', ')}${b.rezervari.length > 4 ? ' …' : ''}`;
// target _top: și când turul e în pagina Hot desk, formularul se deschide în pagina întreagă
const butonActiune = (b, cls = 'cta') => b.status === 'ocupat'
  ? h('a', { class: 'btn', href: mailto(b) }, TXT.anunta)
  : h('a', { class: 'btn ' + (b.status === 'liber' ? cls : ''), href: linkRez(b), target: '_top', onclick: e => cerePaginii(e, b) }, b.status === 'rezervat' ? TXT.rezervaAltaData : TXT.rezerva);
// Când turul e inserat într-o pagină cu formularul de rezervare (Hot desk), îl deschidem acolo direct,
// fără reîncărcare. Altfel linkul duce normal la hot-desk.html?birou=…#rezerva.
function cerePaginii(e, b) {
  try {
    if (window.parent === window || !window.parent.document.getElementById('deskModal')) return;
    e.preventDefault(); inchideFisa();
    window.parent.postMessage({ tip: 'rezerva-birou', birou: b.id }, location.origin);
  } catch { /* altă origine: lăsăm linkul să meargă */ }
}

/* ---------- filtre ---------- */
const filtre = { libere: false, fereastra: false, pretMax: 0 };
const trece = b => (!filtre.libere || b.status === 'liber') && (!filtre.fereastra || b.langaFereastra) && (!filtre.pretMax || (b.pret.zi ?? Infinity) <= filtre.pretMax);
{
  const sel = $('f-pret'), preturi = [...new Set(D.birouri.map(b => b.pret.zi).filter(Number.isFinite))].sort((a, b) => a - b);
  sel.append(h('option', { value: '0' }, TXT.oricePret), ...preturi.map(p => h('option', { value: String(p) }, TXT.panaLa(p, D.moneda))));
  $('f-libere').onchange = e => { filtre.libere = e.target.checked; schimbat(); };
  $('f-fereastra').onchange = e => { filtre.fereastra = e.target.checked; schimbat(); };
  sel.onchange = e => { filtre.pretMax = +e.target.value; schimbat(); };
}
function schimbat() { randeazaLista(); scena?.filtre(); }

/* ---------- lista ---------- */
const areWebgl = (() => { try { const c = document.createElement('canvas'); return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl'))); } catch { return false; } })();
function randeazaLista() {
  const ul = $('lista-birouri'), viz = D.birouri.filter(trece);
  $('lista-numar').textContent = TXT.numar(viz.length, D.birouri.length);
  ul.replaceChildren(...viz.map(b => h('li', { class: 'card' },
    h('div', { class: 'card-cap' }, h('h3', {}, b.nume), badge(b)),
    b.descriere && h('p', { class: 'desc' }, b.descriere),
    b.pret.zi != null && h('p', { class: 'pret' }, [lei(b.pret.zi, TXT.zi), b.pret.luna != null && lei(b.pret.luna, TXT.luna)].filter(Boolean).join(' · ')),
    b.langaFereastra && h('p', { class: 'tag' }, '☀ ' + TXT.langaFereastra),
    ocupat(b) && b.disponibilDin && h('p', { class: 'tag' }, TXT.disponibilDin(dataRo(b.disponibilDin))),
    textRezervari(b) && h('p', { class: 'tag' }, '◷ ' + textRezervari(b)),
    h('div', { class: 'butoane' },
      h('button', { type: 'button', onclick: () => deschideFisa(b.id) }, TXT.detalii),
      areWebgl && b.loc && h('button', { type: 'button', onclick: () => veziIn3d(b.id) }, TXT.veziIn3d),
      butonActiune(b)),
  )));
  if (!viz.length) ul.append(h('li', { class: 'tag' }, TXT.niciunul));
}
$('lista-contact').append(TXT.intrebari + ' ', h('a', { href: 'tel:' + D.contact.telefon.replace(/\s/g, '') }, D.contact.telefon), ' · ', h('a', { href: 'mailto:' + D.contact.email }, D.contact.email));
randeazaLista();

function arataLista(da) {
  $('lista').hidden = !da; $('btn-lista').setAttribute('aria-expanded', String(da));
  if (da) $('lista-titlu').focus?.();
}
$('lista-titlu').tabIndex = -1;
$('btn-lista').onclick = () => arataLista($('lista').hidden);
$('lista-inchide').onclick = () => { arataLista(false); if (!scena) $('btn-lista-start').focus(); };
$('btn-lista-start').onclick = () => { $('lista').classList.add('singura'); $('start').hidden = true; arataLista(true); $('lista-inchide').hidden = false; $('lista-inchide').onclick = () => { arataLista(false); $('start').hidden = false; $('lista').classList.remove('singura'); $('btn-lista-start').focus(); }; };

if (!areWebgl) {
  document.body.classList.add('fara3d');
  $('start').hidden = true; $('lista').hidden = false; $('lista-inchide').hidden = true;
  $('lista').prepend(h('p', { class: 'aviz', style: 'margin-bottom:14px' }, TXT.faraWebgl));
}

/* ---------- fișa ---------- */
let deUnde = null;
function deschideFisa(id) {
  const b = dupaId[id]; if (!b) return;
  deUnde = document.activeElement;
  const mare = h('img', { class: 'mare', src: b.poze[0], alt: b.nume, loading: 'eager', decoding: 'async' });
  const mini = b.poze.length > 1 && h('div', { class: 'miniaturi' }, b.poze.map((p, i) => h('button', {
    type: 'button', 'aria-label': `Poza ${i + 1}`, 'aria-pressed': String(i === 0),
    onclick: e => { mare.src = p; e.currentTarget.parentNode.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', String(x === e.currentTarget))); },
  }, h('img', { src: p, alt: '', loading: 'lazy' }))));
  const P = b.pret;
  $('fisa-corp').replaceChildren(
    b.poze.length && h('div', { class: 'galerie' }, mare, mini, !b.pozeProprii && h('p', { class: 'nota-poze' }, TXT.pozeGenerale)),
    h('div', { class: 'fisa-text' },
      h('div', { class: 'card-cap' }, h('h2', { id: 'fisa-nume' }, b.nume), badge(b)),
      b.descriere && h('p', {}, b.descriere),
      b.langaFereastra && h('p', { class: 'tag' }, '☀ ' + TXT.langaFereastra),
      ocupat(b) && b.disponibilDin && h('p', {}, h('strong', {}, TXT.disponibilDin(dataRo(b.disponibilDin)))),
      textRezervari(b) && h('p', {}, h('strong', {}, textRezervari(b))),
      h('ul', { class: 'preturi' },
        P.zi != null && h('li', {}, h('span', {}, 'Day pass'), h('strong', {}, lei(P.zi, TXT.zi))),
        P.saptamana != null && h('li', {}, h('span', {}, 'Săptămânal'), h('strong', {}, lei(P.saptamana, TXT.saptamana))),
        P.luna != null && h('li', {}, h('span', {}, 'Lunar ', h('small', {}, `(${TXT.lunaNota})`)), h('strong', {}, lei(P.luna, TXT.luna)))),
      h('p', { class: 'nota' }, TXT.pretTva),
      b.dotari.length && h('h3', {}, TXT.dotari),
      b.dotari.length && h('ul', { class: 'dotari' }, b.dotari.map(d => h('li', {}, d))),
      butonActiune(b),
      b.status !== 'ocupat' && h('p', { class: 'nota' }, b.status === 'rezervat' ? TXT.rezervatNota : TXT.rezervaNota),
    ));
  $('fisa').hidden = false; $('fundal').hidden = false;
  $('fisa').scrollTop = 0; $('fisa-inchide').focus();
  scena?.evidentiaza(b.loc);
}
function inchideFisa() {
  if ($('fisa').hidden) return;
  $('fisa').hidden = true; $('fundal').hidden = true; scena?.evidentiaza(0);
  if (deUnde && document.contains(deUnde)) deUnde.focus();
}
$('fisa-inchide').onclick = inchideFisa; $('fundal').onclick = inchideFisa;
addEventListener('keydown', e => {
  if (e.key === 'Escape') { if (!$('fisa').hidden) inchideFisa(); else if (!$('lista').hidden && scena) { arataLista(false); $('btn-lista').focus(); } }
  if (e.key === 'Tab' && !$('fisa').hidden) { // focusul rămâne în fișă
    const f = [...$('fisa').querySelectorAll('button,a[href]')].filter(x => x.offsetParent); if (!f.length) return;
    if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f.at(-1).focus(); }
    else if (!e.shiftKey && document.activeElement === f.at(-1)) { e.preventDefault(); f[0].focus(); }
  }
});

/* ---------- 3D: se încarcă abia la cerere ---------- */
let scena = null, seIncarca = null;
async function porneste3D() {
  if (scena) return scena;
  if (seIncarca) return seIncarca;
  seIncarca = (async () => {
    const pr = p => $('progres').textContent = TXT.seIncarca(p);
    $('btn-intra').disabled = true; pr(5);
    try {
      const T = await import('three'); pr(45);
      const cam = await import('./camera.js?v=3'); pr(55);
      const lumina = (await import('./lumina.js?v=3')).default; pr(75);
      const { construiesteScena } = await import('./scena.js?v=8');
      scena = await construiesteScena(T, cam, lumina, pr, { TXT, $, h, dupaLoc, trece, lei, deschideFisa, rapid });
      $('start').hidden = true; $('scena').hidden = false; $('bara').hidden = false; $('lista').classList.remove('singura');
      $('lista-inchide').hidden = false; $('lista-inchide').onclick = () => { arataLista(false); $('btn-lista').focus(); };
      return scena;
    } catch (e) {
      console.error(e); $('progres').textContent = TXT.eroare3d; $('btn-intra').hidden = true; seIncarca = null; throw e;
    }
  })();
  return seIncarca;
}
$('btn-intra').onclick = async () => { (await porneste3D()).intra(); };
async function veziIn3d(id) {
  if (window.matchMedia('(max-width:600px)').matches || !scena) arataLista(false);
  (await porneste3D()).laBirou(dupaId[id].loc, id);
}

// link direct către un birou: tur/#B3
if (location.hash.length > 1 && dupaId[decodeURIComponent(location.hash.slice(1))]) {
  const id = decodeURIComponent(location.hash.slice(1));
  if (areWebgl) veziIn3d(id).catch(() => deschideFisa(id)); else deschideFisa(id);
}
