/* EmailJS can be blocked (ad-blockers, company firewalls). That must never stop
   the booking buttons, so the rest of this file runs either way. */
if (window.emailjs) emailjs.init('pCeuUl7FpFgAbdqZO');
function sendEmail(params) {
  if (!window.emailjs) return Promise.reject(new Error('EmailJS not loaded'));
  return emailjs.send('service_160291d', 'template_dkgb3vs', params);
}

const APPS_SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbxbkp4-D2LFR2e8d9sGgA7HJQZA89xFALagbMX7Gd2u1un270tUESZBEc20LDzpjw/exec';
const IS_LOCAL = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';

async function postToServer(endpoint, data) {
  const type = endpoint.replace('/api/book-', '').replace('/api/', '');
  const payload = { ...data, endpoint: type };

  if (IS_LOCAL) {
    try {
      const res = await fetch('http://localhost:3000' + endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      return res.ok;
    } catch (_) { return false; }
  }

  if (!APPS_SCRIPT_URL || APPS_SCRIPT_URL === 'REPLACE_WITH_APPS_SCRIPT_URL') return false;
  try {
    // Apps Script answers with readable JSON, so we know whether the booking reached the calendar
    const url = APPS_SCRIPT_URL + '?data=' + encodeURIComponent(JSON.stringify(payload));
    const res = await fetch(url);
    const json = await res.json();
    return json.ok === true;
  } catch (_) { return false; }
}

/* A booking counts as received if the e-mail OR the calendar entry got through. */
async function deliverBooking(emailParams, endpoint, data) {
  const saved = postToServer(endpoint, data);
  let mailed = false;
  try { await sendEmail(emailParams); mailed = true; } catch (err) { console.error('EmailJS error:', err); }
  return mailed || await saved;
}

/* ── Gallery photo switcher ── */
const _thumbs = Array.from(document.querySelectorAll('.thumb'));
let _galleryIdx = 0;

function setMain(thumb) {
  _galleryIdx = _thumbs.indexOf(thumb);
  const main = document.getElementById('mainPhoto');
  main.src = thumb.src;
  main.classList.toggle('fit-contain', thumb.dataset.fit === 'contain');
  _thumbs.forEach(t => t.classList.remove('active'));
  thumb.classList.add('active');
}

function _galleryNav(dir) {
  _galleryIdx = (_galleryIdx + dir + _thumbs.length) % _thumbs.length;
  setMain(_thumbs[_galleryIdx]);
}

(function () {
  const galleryMain = document.querySelector('.gallery-main');
  if (!galleryMain || _thumbs.length < 2) return;

  const arrowSvg = (d) => `<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#1a1a1a" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="${d === -1 ? '15 18 9 12 15 6' : '9 18 15 12 9 6'}"/></svg>`;

  const prev = document.createElement('button');
  prev.className = 'gallery-arrow gallery-prev';
  prev.setAttribute('aria-label', t('Previous photo'));
  prev.innerHTML = arrowSvg(-1);
  prev.addEventListener('click', () => _galleryNav(-1));

  const next = document.createElement('button');
  next.className = 'gallery-arrow gallery-next';
  next.setAttribute('aria-label', t('Next photo'));
  next.innerHTML = arrowSvg(1);
  next.addEventListener('click', () => _galleryNav(1));

  galleryMain.appendChild(prev);
  galleryMain.appendChild(next);
})();

/* ── Navbar scroll (always scrolled on detail pages) ── */
document.getElementById('navbar').classList.add('scrolled');

/* ── Hamburger menu ── */
(function () {
  const hamburger = document.getElementById('hamburger');
  const navLinks  = document.getElementById('navLinks');
  if (!hamburger) return;
  hamburger.addEventListener('click', function () {
    navLinks.classList.toggle('open');
  });
  navLinks.querySelectorAll('a').forEach(a => {
    a.addEventListener('click', () => navLinks.classList.remove('open'));
  });
})();

/* ── Book a Tour modal (re-use from main.js logic inline) ── */
(function () {
  const modal = document.createElement('div');
  modal.id = 'tourModal';
  modal.className = 'modal-overlay';
  modal.setAttribute('aria-modal', 'true');
  modal.innerHTML = `
    <div class="modal-box">
      <button class="modal-close" id="tourModalClose" aria-label="Close">
        <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
        </svg>
      </button>
      <p class="section-label">Schedule a Visit</p>
      <h2>Book a Tour</h2>
      <p class="modal-sub">Come and see maccollab in person. Pick a date and time.</p>
      <form id="tourForm" novalidate>
        <div class="form-row">
          <div class="form-group"><input type="text" name="name" placeholder="Your Name *" required /></div>
          <div class="form-group"><input type="email" name="email" placeholder="Email Address *" required /></div>
        </div>
        <div class="form-row">
          <div class="form-group"><input type="tel" name="phone" placeholder="Phone (optional)" /></div>
          <div class="form-group">
            <select name="officeType" id="tourOfficeTypeSelect">
              <option value="">Interested in…</option>
              <option value="Dedicated Desk – 6 desks">Dedicated Desk – 6 desks</option>
              <option value="Private Office – 1–2 desks">Private Office – 1–2 desks</option>
              <option value="Small Office – 4–5 desks">Small Office – 4–5 desks</option>
              <option value="Large Office – 9–14 desks">Large Office – 9–14 desks</option>
            </select>
          </div>
        </div>
        <div class="form-row">
          <div class="form-group"><input type="date" name="date" required id="tourDateInput" aria-label="Preferred date" /></div>
          <div class="form-group">
            <select name="time" required>
              <option value="">Preferred Time *</option>
              <option value="10:00">10:00 AM</option>
              <option value="11:00">11:00 AM</option>
              <option value="12:00">12:00 PM</option>
              <option value="13:00">01:00 PM</option>
              <option value="14:00">02:00 PM</option>
              <option value="15:00">03:00 PM</option>
              <option value="16:00">04:00 PM</option>
            </select>
          </div>
        </div>
        <div class="form-group"><textarea name="notes" rows="3" placeholder="Any questions or notes…"></textarea></div>
        <button type="submit" class="btn btn-primary btn-full">Confirm Booking</button>
        <p class="form-msg" id="tourFormMsg"></p>
      </form>
    </div>`;
  document.body.appendChild(modal);
  translateTree(modal);

  const tourDateInput = document.getElementById('tourDateInput');
  const tourOfficeTypeSelect = document.getElementById('tourOfficeTypeSelect');

  function openModal(preselect) {
    tourDateInput.min   = new Date().toISOString().split('T')[0];
    tourDateInput.value = new Date().toISOString().split('T')[0];
    if (preselect) tourOfficeTypeSelect.value = preselect;
    modal.classList.add('open');
    document.body.style.overflow = 'hidden';
  }
  function closeModal() { modal.classList.remove('open'); document.body.style.overflow = ''; }

  document.getElementById('tourModalClose').addEventListener('click', closeModal);
  modal.addEventListener('click', e => { if (e.target === modal) closeModal(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') closeModal(); });

  document.querySelectorAll('[data-action="book-tour"]').forEach(btn => {
    btn.addEventListener('click', e => {
      e.preventDefault();
      openModal(btn.getAttribute('data-tour-type') || '');
    });
  });

  document.getElementById('tourForm').addEventListener('submit', async function (e) {
    e.preventDefault();
    const msgEl = document.getElementById('tourFormMsg');
    const body = {
      name:  this.querySelector('[name="name"]').value.trim(),
      email: this.querySelector('[name="email"]').value.trim(),
      date:  this.querySelector('[name="date"]').value,
      time:  this.querySelector('[name="time"]').value,
      phone: this.querySelector('[name="phone"]').value.trim(),
      officeType: this.querySelector('[name="officeType"]').value,
      notes: this.querySelector('[name="notes"]').value.trim(),
    };
    if (!body.name || !body.email || !body.date || !body.time) {
      msgEl.textContent = t('Please fill in all required fields.');
      msgEl.className = 'form-msg error';
      return;
    }
    const btn = this.querySelector('[type="submit"]');
    btn.disabled = true; btn.textContent = t('Sending…');
    const subject = `New Tour Booking from ${body.name} – Maccollab`;
    const message = `<strong>Name:</strong> ${body.name}<br><strong>Email:</strong> ${body.email}<br><strong>Phone:</strong> ${body.phone || '—'}<br><strong>Interested In:</strong> ${body.officeType || '—'}<br><strong>Date:</strong> ${body.date}<br><strong>Time:</strong> ${body.time}<br><strong>Notes:</strong> ${body.notes || '—'}`;
    const tourData = { name: body.name, email: body.email, phone: body.phone, date: body.date, time: body.time, officeType: body.officeType, notes: body.notes };
    try {
      if (await deliverBooking({ subject, message, email: body.email }, '/api/book-tour', tourData)) {
        this.reset(); closeModal();
        showSuccessPopup(t('Tour booked! We will confirm your visit by email.'));
      } else { msgEl.textContent = t('Something went wrong. Please call us at +40 731 624 845 or email office@maccollab.com.'); msgEl.className = 'form-msg error'; }
    } finally { btn.disabled = false; btn.textContent = t('Confirm Booking'); }
  });
})();

/* ══════════════════════════════════════════════════════
   REQUEST AN OFFER MODAL (office detail pages)
   ══════════════════════════════════════════════════════ */
(function () {
  const modal = document.createElement('div');
  modal.id = 'offerModal';
  modal.className = 'modal-overlay';
  modal.setAttribute('aria-modal', 'true');
  modal.innerHTML = `
    <div class="modal-box">
      <button class="modal-close" id="offerModalClose" aria-label="Close">
        <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24"
             fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
        </svg>
      </button>
      <p class="section-label">Custom Pricing</p>
      <h2>Request an Offer</h2>
      <p class="modal-sub">Tell us about your needs and we'll prepare a personalised offer for you.</p>
      <form id="offerForm" novalidate>
        <div class="offer-office-type-display" id="offerOfficeTypeDisplay"></div>
        <input type="hidden" name="officeType" id="offerOfficeTypeInput" />
        <div class="form-row">
          <div class="form-group"><input type="text"  name="name"  placeholder="Your Name *"    required /></div>
          <div class="form-group"><input type="email" name="email" placeholder="Email Address *" required /></div>
        </div>
        <div class="form-row">
          <div class="form-group"><input type="tel" name="phone" placeholder="Phone *" required /></div>
        </div>
        <div class="form-group">
          <textarea name="message" rows="3" placeholder="Any specific requirements or questions…"></textarea>
        </div>
        <button type="submit" class="btn btn-primary btn-full">Send Offer Request</button>
        <p class="form-msg" id="offerFormMsg"></p>
      </form>
    </div>`;
  document.body.appendChild(modal);
  translateTree(modal);

  function openOfferModal()  { modal.classList.add('open');    document.body.style.overflow = 'hidden'; }
  function closeOfferModal() { modal.classList.remove('open'); document.body.style.overflow = ''; }

  document.getElementById('offerModalClose').addEventListener('click', closeOfferModal);
  modal.addEventListener('click', e => { if (e.target === modal) closeOfferModal(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') closeOfferModal(); });

  document.querySelectorAll('[data-action="request-offer"]').forEach(btn => {
    btn.addEventListener('click', e => {
      e.preventDefault();
      const officeType = btn.getAttribute('data-office-type') || '';
      document.getElementById('offerOfficeTypeInput').value = officeType;
      const display = document.getElementById('offerOfficeTypeDisplay');
      if (officeType) {
        display.innerHTML = `<span class="offer-office-badge">${t(officeType)}</span>`;
        display.style.display = 'block';
      } else {
        display.style.display = 'none';
      }
      openOfferModal();
    });
  });

  document.getElementById('offerForm').addEventListener('submit', async function (e) {
    e.preventDefault();
    const msgEl = document.getElementById('offerFormMsg');
    const body = {
      name:       this.querySelector('[name="name"]').value.trim(),
      email:      this.querySelector('[name="email"]').value.trim(),
      phone:      this.querySelector('[name="phone"]').value.trim(),
      officeType: this.querySelector('[name="officeType"]').value,
      message:    this.querySelector('[name="message"]').value.trim(),
    };
    if (!body.name || !body.email || !body.phone) {
      msgEl.textContent = t('Name, email and phone are required.');
      msgEl.className = 'form-msg error';
      return;
    }
    const btn = this.querySelector('[type="submit"]');
    btn.disabled = true; btn.textContent = t('Sending…');
    const subject = `New Offer Request from ${body.name} – Maccollab`;
    const message = `<strong>Name:</strong> ${body.name}<br><strong>Email:</strong> ${body.email}<br><strong>Phone:</strong> ${body.phone}<br><strong>Office Type:</strong> ${body.officeType || '—'}<br><strong>Notes:</strong> ${body.message || '—'}`;
    try {
      await sendEmail({ subject, message, email: body.email });
      this.reset(); closeOfferModal();
      showSuccessPopup(t('Thank you! We will prepare a custom offer for you.'));
    } catch (err) { console.error(err); msgEl.textContent = t('Something went wrong. Please call us at +40 731 624 845 or email office@maccollab.com.'); msgEl.className = 'form-msg error'; }
    finally { btn.disabled = false; btn.textContent = t('Send Offer Request'); }
  });
})();

/* ── Book Desk modal ── */
(function () {
  const modal = document.createElement('div');
  modal.id = 'deskModal';
  modal.className = 'modal-overlay';
  modal.setAttribute('aria-modal', 'true');
  modal.innerHTML = `
    <div class="modal-box">
      <button class="modal-close" id="deskModalClose" aria-label="Close">
        <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
        </svg>
      </button>
      <p class="section-label">Dedicated Desk</p>
      <h2>Book Your Desk</h2>
      <p class="modal-sub">Reserve your dedicated desk in our coworking space. We'll confirm your booking by email.</p>
      <div class="desk-alert" id="deskAvail" role="status" aria-live="polite" hidden></div>
      <form id="deskForm" novalidate>
        <div class="form-row">
          <div class="form-group"><input type="text" name="name" placeholder="Your Name *" required /></div>
          <div class="form-group"><input type="email" name="email" placeholder="Email Address *" required /></div>
        </div>
        <div class="form-row">
          <div class="form-group"><input type="tel" name="phone" placeholder="Phone *" required /></div>
          <div class="form-group">
            <select name="desk" id="deskSelect" aria-label="Desk">
              <option value="">Any free desk</option>
            </select>
          </div>
        </div>
        <div class="form-row">
          <div class="form-group">
            <label class="date-label">Start Date *</label>
            <input type="date" name="startDate" required id="deskStartDate" />
          </div>
          <div class="form-group">
            <label class="date-label">End Date *</label>
            <input type="date" name="endDate" required id="deskEndDate" />
          </div>
        </div>
        <div class="form-group">
          <textarea name="message" rows="3" placeholder="Any questions or notes…"></textarea>
        </div>
        <button type="submit" class="btn btn-primary btn-full">Book Desk</button>
        <p class="form-msg" id="deskFormMsg"></p>
      </form>
    </div>`;
  document.body.appendChild(modal);
  translateTree(modal);

  const startDateInput = document.getElementById('deskStartDate');
  const endDateInput   = document.getElementById('deskEndDate');

  function getTodayStr() { return new Date().toLocaleDateString('sv-SE'); }   // local yyyy-mm-dd
  function getTomorrowStr() {
    const d = new Date(); d.setDate(d.getDate() + 1);
    return d.toISOString().split('T')[0];
  }

  startDateInput.addEventListener('change', function () {
    endDateInput.min = this.value;
    if (endDateInput.value && endDateInput.value < this.value) endDateInput.value = this.value;
    updateDesks();
  });
  endDateInput.addEventListener('change', updateDesks);

  /* ── Which desk: list from the 3D tour data, bookings from the server ── */
  const deskSelect = document.getElementById('deskSelect');
  const availEl    = document.getElementById('deskAvail');
  let desks = [], bookings = null;
  const fmtDay = d => new Date(d + 'T12:00:00').toLocaleDateString(LANG === 'en' ? 'en-GB' : 'ro-RO', { day: 'numeric', month: 'short' });
  const period = b => b.start === b.end ? fmtDay(b.start) : fmtDay(b.start) + ' – ' + fmtDay(b.end);
  const clashes = (id, from, to) => (bookings || []).filter(b => b.desk === id && b.start <= to && from <= b.end);

  async function loadDeskBookings() {
    try {
      const res = IS_LOCAL
        ? await fetch('/api/desk-bookings', { cache: 'no-store' })
        : await fetch(APPS_SCRIPT_URL + '?data=' + encodeURIComponent(JSON.stringify({ endpoint: 'desk-bookings' })));
      const json = await res.json();
      bookings = Array.isArray(json.bookings) ? json.bookings : null;   // null = server does not track desks yet
    } catch (_) { bookings = null; }
    updateDesks();
  }
  const desksReady = fetch('/tur/birouri.json', { cache: 'no-cache' }).then(r => r.json()).then(d => {
    desks = (d.birouri || []).filter(b => b && b.id);
    deskSelect.append(...desks.map(b => { const o = document.createElement('option'); o.value = b.id; return o; }));
    updateDesks();
  }).catch(() => {});

  /* Big notice at the top of the form: booked today, booked on the chosen dates, or free. */
  if (!document.getElementById('deskAlertCss')) {
    const css = document.createElement('style'); css.id = 'deskAlertCss';
    css.textContent = '.desk-alert{display:flex;flex-direction:column;gap:4px;margin:0 0 20px;padding:14px 16px 14px 54px;border-radius:12px;position:relative;font-size:15px;line-height:1.45;text-align:left}'
      + '.desk-alert[hidden]{display:none}.desk-alert::before{position:absolute;left:16px;top:12px;width:26px;height:26px;border-radius:50%;display:grid;place-items:center;font-size:15px;font-weight:700;color:#fff}'
      + '.desk-alert strong{font-size:18px;line-height:1.3}'
      + '.desk-alert.warn{background:#fff4d6;border:2px solid #e8b400;color:#4a3500}.desk-alert.warn::before{content:"!";background:#c99a00}'
      + '.desk-alert.error{background:#fdecee;border:2px solid #b3261e;color:#5c0d0d}.desk-alert.error::before{content:"✕";background:#b3261e}'
      + '.desk-alert.info{background:#f3f6de;border:2px solid #c3ca6a;color:#3a3f0e}.desk-alert.info::before{content:"✓";background:#7d8a1e}'
      + '.desk-alert-btn{align-self:flex-start;margin-top:8px;padding:9px 16px;border-radius:8px;border:0;background:#640017;color:#fff;font:inherit;font-weight:600;cursor:pointer}.desk-alert-btn:hover{background:#4a0011}'
      + '.desk-alert.pop{animation:deskPop .5s ease}@keyframes deskPop{0%{transform:scale(.95);opacity:.2}60%{transform:scale(1.02)}100%{transform:none;opacity:1}}'
      + '@media (prefers-reduced-motion:reduce){.desk-alert.pop{animation:none}}';
    document.head.append(css);
  }
  const deskName = b => t('Desk') + ' ' + (b.loc || b.id.slice(1));
  const dot = s => s.replace(/\.?$/, '.');
  const nextDay = s => { const d = new Date(s + 'T12:00:00'); d.setDate(d.getDate() + 1); return d.toLocaleDateString('sv-SE'); };
  const firstFree = (id, from) => { let day = from; for (let i = 0; i < 400; i++, day = nextDay(day)) if (!clashes(id, day, day).length) return day; return null; };
  let lastNotice = '';
  function notice(kind, title, text, action) {
    const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; e.textContent = txt; return e; };
    const parts = [el('strong', '', title)];
    if (text) parts.push(el('span', '', text));
    if (action) { const b = el('button', 'desk-alert-btn', action.label); b.type = 'button'; b.onclick = action.run; parts.push(b); }
    availEl.replaceChildren(...parts); availEl.hidden = false;
    const key = kind + title + text;
    availEl.className = 'desk-alert ' + kind;
    if (key !== lastNotice && modal.classList.contains('open')) { void availEl.offsetWidth; availEl.classList.add('pop'); availEl.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }
    lastNotice = key;
  }
  function clearNotice() { availEl.hidden = true; availEl.replaceChildren(); lastNotice = ''; }

  function updateDesks() {
    const from = startDateInput.value, to = endDateInput.value || from;
    desks.forEach(b => {
      const o = deskSelect.querySelector('option[value="' + b.id + '"]');
      const busy = b.status === 'ocupat' ? t('occupied') : clashes(b.id, from, to).length ? t('booked on these dates') : '';
      o.textContent = t('Desk') + ' ' + (b.loc || b.id.slice(1)) + (b.echipat === false ? ' – ' + t('laptop only') : '') + (busy ? ' (' + busy + ')' : '');
      o.disabled = !!busy && o.value !== deskSelect.value;
    });
    const b = desks.find(x => x.id === deskSelect.value);
    if (!b) return clearNotice();
    const own = (bookings || []).filter(x => x.desk === b.id), list = dot(own.map(period).join(', '));
    const today = getTodayStr(), bookedToday = clashes(b.id, today, today).length > 0, chosen = period({ start: from, end: to });
    if (b.status === 'ocupat') notice('error', deskName(b) + ' ' + t('is rented long-term'), t('Please choose another desk.'));
    else if (clashes(b.id, from, to).length) {
      const free = firstFree(b.id, from);
      notice('error', deskName(b) + ' ' + (from === today && to === today ? t('is booked today') + ' (' + fmtDay(today) + ')' : t('is booked on the dates you chose')),
        t('Booked:') + ' ' + list + ' ' + t('Pick another date or another desk.'),
        free && { label: t('Book it on') + ' ' + fmtDay(free), run: () => { startDateInput.value = endDateInput.value = free; endDateInput.min = free; updateDesks(); } });
    }
    else if (bookedToday) notice('warn', deskName(b) + ' ' + t('is booked today') + ' (' + fmtDay(today) + ')', t('It is free on the dates you chose:') + ' ' + dot(chosen) + ' ' + t('You can also pick any other date or another desk.'));
    else if (own.length) notice('info', deskName(b) + ' ' + t('is free on your dates'), t('Other bookings:') + ' ' + list);
    else clearNotice();
  }
  deskSelect.addEventListener('change', updateDesks);
  const deskBlocked = () => { const b = desks.find(x => x.id === deskSelect.value); return !!b && (b.status === 'ocupat' || clashes(b.id, startDateInput.value, endDateInput.value || startDateInput.value).length > 0); };

  /* Saves the booking. Returns { ok } from the server, { error: 'taken' } if the desk
     went in the meantime, or null if the server could not be reached. */
  async function saveDeskBooking(data) {
    try {
      const res = IS_LOCAL
        ? await fetch('/api/book-desk', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) })
        : await fetch(APPS_SCRIPT_URL + '?data=' + encodeURIComponent(JSON.stringify({ ...data, endpoint: 'desk' })));
      return await res.json();
    } catch (_) { return null; }
  }

  function openDeskModal() {
    const today    = getTodayStr();
    startDateInput.min   = today;
    startDateInput.value = today;
    endDateInput.min     = today;
    endDateInput.value   = today;
    clearNotice();
    const loaded = loadDeskBookings();
    modal.classList.add('open');
    document.body.style.overflow = 'hidden';
    return loaded;
  }
  function closeDeskModal() { modal.classList.remove('open'); document.body.style.overflow = ''; }

  document.getElementById('deskModalClose').addEventListener('click', closeDeskModal);
  modal.addEventListener('click', e => { if (e.target === modal) closeDeskModal(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') closeDeskModal(); });

  document.querySelectorAll('[data-action="book-desk"]').forEach(btn => {
    btn.addEventListener('click', e => { e.preventDefault(); openDeskModal(); });
  });

  /* Opens the form with a desk from the 3D tour already chosen. If the desk is taken
     today, the dates move to its first free day, so the visitor can book another date. */
  async function openWithDesk(id) {
    const loaded = openDeskModal();
    await Promise.all([desksReady, loaded]);
    const b = desks.find(x => x.id === id);
    if (!b) return;
    deskSelect.value = id;
    if (b.status !== 'ocupat' && clashes(id, startDateInput.value, endDateInput.value).length) {
      const free = firstFree(id, startDateInput.value);
      if (free) startDateInput.value = endDateInput.value = free;
    }
    endDateInput.min = startDateInput.value;
    updateDesks();
    modal.querySelector('[name="name"]').focus({ preventScroll: true });
  }

  // Link direct din turul 3D: hot-desk.html?birou=B3#rezerva deschide formularul cu biroul ales
  const fromLink = () => { if (location.hash !== '#rezerva') return; const birou = new URLSearchParams(location.search).get('birou'); birou ? openWithDesk(birou) : openDeskModal(); };
  fromLink();
  addEventListener('hashchange', fromLink);
  // Turul 3D inserat în pagină (iframe) cere direct formularul, fără să reîncarce pagina
  addEventListener('message', e => {
    if (e.origin !== location.origin || !e.data || e.data.tip !== 'rezerva-birou') return;
    openWithDesk(String(e.data.birou || '').slice(0, 10));
  });

  document.getElementById('deskForm').addEventListener('submit', async function (e) {
    e.preventDefault();
    const msgEl = document.getElementById('deskFormMsg');
    const body = {
      name:      this.querySelector('[name="name"]').value.trim(),
      email:     this.querySelector('[name="email"]').value.trim(),
      phone:     this.querySelector('[name="phone"]').value.trim(),
      officeType: 'Dedicated Desk',
      teamSize:   '1',
      message:   `Desk: ${deskSelect.value || 'any'} | Start: ${this.querySelector('[name="startDate"]').value} | End: ${this.querySelector('[name="endDate"]').value}. ${this.querySelector('[name="message"]').value.trim()}`,
    };
    if (!body.name || !body.email || !body.phone || !this.querySelector('[name="startDate"]').value || !this.querySelector('[name="endDate"]').value) {
      msgEl.textContent = t('Please fill in all required fields.');
      msgEl.className = 'form-msg error';
      return;
    }
    if (deskBlocked()) {
      msgEl.textContent = t('This desk is already booked on the dates you chose. Pick other dates or another desk.');
      msgEl.className = 'form-msg error';
      availEl.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      return;
    }
    msgEl.textContent = ''; msgEl.className = 'form-msg';
    const btn = this.querySelector('[type="submit"]');
    btn.disabled = true; btn.textContent = t('Sending…');
    const subject = `New Desk Booking from ${body.name} – Maccollab`;
    const deskStart = this.querySelector('[name="startDate"]').value;
    const deskEnd   = this.querySelector('[name="endDate"]').value;
    const message = `<strong>Name:</strong> ${body.name}<br><strong>Email:</strong> ${body.email}<br><strong>Phone:</strong> ${body.phone}<br><strong>Desk:</strong> ${deskSelect.value ? deskSelect.selectedOptions[0].textContent : 'any free desk'}<br><strong>Start Date:</strong> ${deskStart}<br><strong>End Date:</strong> ${deskEnd}<br><strong>Notes:</strong> ${this.querySelector('[name="message"]').value.trim() || '—'}`;
    const deskData = { name: body.name, email: body.email, phone: body.phone, desk: deskSelect.value, deskCount: '1', startDate: deskStart, endDate: deskEnd, message: this.querySelector('[name="message"]').value.trim() };
    try {
      const saved = await saveDeskBooking(deskData);
      if (saved && saved.error === 'taken') {
        if (Array.isArray(saved.bookings)) bookings = saved.bookings;
        updateDesks();
        msgEl.textContent = t('Someone has just booked this desk for these dates. Pick other dates or another desk.');
        msgEl.className = 'form-msg error';
        return;
      }
      let mailed = false;
      try { await sendEmail({ subject, message, email: body.email }); mailed = true; } catch (err) { console.error('EmailJS error:', err); }
      if (mailed || (saved && saved.ok)) {
        this.reset(); closeDeskModal();
        showSuccessPopup(t('Desk booked! We will confirm your reservation by email.'));
      } else { msgEl.textContent = t('Something went wrong. Please call us at +40 731 624 845 or email office@maccollab.com.'); msgEl.className = 'form-msg error'; }
    } finally { btn.disabled = false; btn.textContent = t('Book Desk'); }
  });
})();

/* ── Book Conference Room modal ── */
(function () {
  const modal = document.createElement('div');
  modal.id = 'conferenceModal';
  modal.className = 'modal-overlay';
  modal.setAttribute('aria-modal', 'true');

  const hours = Array.from({length: 24}, (_, i) => {
    const h = String(i).padStart(2, '0');
    return `<option value="${h}:00">${h}:00</option>`;
  }).join('');

  modal.innerHTML = `
    <div class="modal-box">
      <button class="modal-close" id="confModalClose" aria-label="Close">
        <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
        </svg>
      </button>
      <p class="section-label">Conference Room</p>
      <h2>Book the Conference Room</h2>
      <p class="modal-sub">Reserve the conference room for your meeting or event. We'll confirm by email.</p>
      <form id="confForm" novalidate>
        <div class="form-row">
          <div class="form-group"><input type="text" name="name" placeholder="Your Name *" required /></div>
          <div class="form-group"><input type="email" name="email" placeholder="Email Address *" required /></div>
        </div>
        <div class="form-row">
          <div class="form-group"><input type="tel" name="phone" placeholder="Phone *" required /></div>
        </div>
        <div class="form-row">
          <div class="form-group">
            <label class="date-label">Date *</label>
            <input type="date" name="confDate" required id="confDate" />
          </div>
          <div class="form-group">
            <label class="date-label">Start Time *</label>
            <select name="confTime" required>
              <option value="">Select time…</option>
              ${hours}
            </select>
          </div>
        </div>
        <div class="form-group">
          <select name="duration" required>
            <option value="">Duration *</option>
            <option value="1 hour">1 hour</option>
            <option value="2 hours">2 hours</option>
            <option value="3 hours">3 hours</option>
            <option value="4 hours">4 hours</option>
            <option value="Full day">Full Day</option>
          </select>
        </div>
        <div class="form-group">
          <textarea name="notes" rows="3" placeholder="Any questions or requirements…"></textarea>
        </div>
        <button type="submit" class="btn btn-primary btn-full">Book Conference Room</button>
        <p class="form-msg" id="confFormMsg"></p>
      </form>
    </div>`;
  document.body.appendChild(modal);
  translateTree(modal);

  const confDateInput = document.getElementById('confDate');

  function openConfModal() {
    confDateInput.min   = new Date().toISOString().split('T')[0];
    confDateInput.value = new Date().toISOString().split('T')[0];
    modal.classList.add('open');
    document.body.style.overflow = 'hidden';
  }
  function closeConfModal() { modal.classList.remove('open'); document.body.style.overflow = ''; }

  document.getElementById('confModalClose').addEventListener('click', closeConfModal);
  modal.addEventListener('click', e => { if (e.target === modal) closeConfModal(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') closeConfModal(); });

  document.querySelectorAll('[data-action="book-conference"]').forEach(btn => {
    btn.addEventListener('click', e => { e.preventDefault(); openConfModal(); });
  });

  document.getElementById('confForm').addEventListener('submit', async function (e) {
    e.preventDefault();
    const msgEl = document.getElementById('confFormMsg');
    const body = {
      name:       this.querySelector('[name="name"]').value.trim(),
      email:      this.querySelector('[name="email"]').value.trim(),
      phone:      this.querySelector('[name="phone"]').value.trim(),
      officeType: 'Conference Room',
      teamSize:   '',
      message:    `Date: ${this.querySelector('[name="confDate"]').value} | Start: ${this.querySelector('[name="confTime"]').value} | Duration: ${this.querySelector('[name="duration"]').value}. ${this.querySelector('[name="notes"]').value.trim()}`,
    };
    if (!body.name || !body.email || !body.phone || !this.querySelector('[name="confDate"]').value || !this.querySelector('[name="confTime"]').value || !this.querySelector('[name="duration"]').value) {
      msgEl.textContent = t('Please fill in all required fields.');
      msgEl.className = 'form-msg error';
      return;
    }
    const btn = this.querySelector('[type="submit"]');
    btn.disabled = true; btn.textContent = t('Sending…');
    const subject = `Conference Room Booking from ${body.name} – Maccollab`;
    const confDate = this.querySelector('[name="confDate"]').value;
    const confTime = this.querySelector('[name="confTime"]').value;
    const duration = this.querySelector('[name="duration"]').value;
    const notes    = this.querySelector('[name="notes"]').value.trim();
    const message = `<strong>Name:</strong> ${body.name}<br><strong>Email:</strong> ${body.email}<br><strong>Phone:</strong> ${body.phone}<br><strong>Date:</strong> ${confDate}<br><strong>Start Time:</strong> ${confTime}<br><strong>Duration:</strong> ${duration}<br><strong>Notes:</strong> ${notes || '—'}`;
    const confData = { name: body.name, email: body.email, phone: body.phone, confDate, confTime, duration, notes };
    try {
      if (await deliverBooking({ subject, message, email: body.email }, '/api/book-conference', confData)) {
        this.reset(); closeConfModal();
        showSuccessPopup(t('Booking received! We will confirm by email.'));
      } else { msgEl.textContent = t('Something went wrong. Please call us at +40 731 624 845 or email office@maccollab.com.'); msgEl.className = 'form-msg error'; }
    } finally { btn.disabled = false; btn.textContent = t('Book Conference Room'); }
  });
})();

/* ── Success popup (same as main.js; detail pages don't load main.js) ── */
function showSuccessPopup(text) {
  let popup = document.getElementById('successPopup');
  if (!popup) {
    popup = document.createElement('div');
    popup.id = 'successPopup';
    popup.className = 'success-popup-overlay';
    popup.innerHTML = `
      <div class="success-popup-box">
        <div class="success-popup-icon">
          <svg xmlns="http://www.w3.org/2000/svg" width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
            <circle cx="12" cy="12" r="10"/>
            <polyline points="9 12 11 14 15 10"/>
          </svg>
        </div>
        <p class="success-popup-text"></p>
        <button class="btn btn-primary success-popup-btn">OK</button>
      </div>`;
    document.body.appendChild(popup);
    popup.querySelector('.success-popup-btn').addEventListener('click', closeSuccessPopup);
    popup.addEventListener('click', e => { if (e.target === popup) closeSuccessPopup(); });
  }
  popup.querySelector('.success-popup-text').textContent = t(text);
  popup.classList.add('open');
  document.body.style.overflow = 'hidden';
  clearTimeout(popup._timer);
  popup._timer = setTimeout(closeSuccessPopup, 4000);
}

function closeSuccessPopup() {
  const popup = document.getElementById('successPopup');
  if (popup) { popup.classList.remove('open'); document.body.style.overflow = ''; }
}
