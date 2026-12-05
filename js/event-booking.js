/* ══════════════════════════════════════════════════════
   MACCOLLAB — EVENT BOOKING
   An upcoming event card with data-event-id and data-capacity
   shows the places left and a booking form. Bookings are
   counted on the server (Apps Script live, server.js locally),
   so every visitor sees the same number. The team also gets
   the booking by e-mail (EmailJS + Apps Script notification).
   APPS_SCRIPT_URL, IS_LOCAL and sendEmail come from office-detail.js.
   ══════════════════════════════════════════════════════ */
(function () {
  const cards = document.querySelectorAll('[data-event-id][data-capacity]');
  if (!cards.length) return;

  const ro = LANG === 'ro';
  const TXT = ro ? {
    // Romanian adds "de" from 20 on (20 de locuri), but not for 1–19 or e.g. 101–119
    left: n => n === 1 ? '1 loc disponibil' : `${n}${n % 100 >= 20 || (n >= 100 && n % 100 === 0) ? ' de' : ''} locuri disponibile`,
    full: 'Locuri epuizate',
    loading: 'Se verifică locurile…',
    book: 'Rezervă un loc',
    title: 'Rezervă un loc', label: 'Rezervare eveniment',
    sub: 'Completează datele de mai jos și îți confirmăm rezervarea pe email.',
    name: 'Numele tău *', email: 'Adresa de email *', phone: 'Telefon *',
    send: 'Trimite rezervarea', sending: 'Se trimite…',
    ok: 'Rezervarea a fost trimisă! Îți confirmăm locul pe email.',
    errEmpty: 'Completează numele, emailul și telefonul.',
    errFull: 'Ne pare rău, toate locurile au fost ocupate.',
    errBusy: 'Sunt multe rezervări chiar acum. Încearcă din nou peste un minut.',
    errFail: 'Rezervarea nu a putut fi trimisă. Sună-ne la +40 731 624 845 sau scrie-ne la office@maccollab.com.',
  } : {
    left: n => n === 1 ? '1 place left' : `${n} places left`,
    full: 'Fully booked',
    loading: 'Checking places…',
    book: 'Book a place',
    title: 'Book a place', label: 'Event booking',
    sub: 'Fill in your details below and we will confirm your booking by email.',
    name: 'Your name *', email: 'Email address *', phone: 'Phone *',
    send: 'Send booking', sending: 'Sending…',
    ok: 'Your booking has been sent! We will confirm your place by email.',
    errEmpty: 'Please enter your name, email and phone number.',
    errFull: 'Sorry, all places have been taken.',
    errBusy: 'There are a lot of bookings right now. Please try again in a minute.',
    errFail: 'Your booking could not be sent. Call us at +40 731 624 845 or email office@maccollab.com.',
  };

  async function api(endpoint, payload) {
    if (IS_LOCAL) {
      const res = endpoint === 'event-spots'
        ? await fetch(`/api/event-spots?eventId=${encodeURIComponent(payload.eventId)}&capacity=${payload.capacity}`)
        : await fetch('/api/event-book', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
      return res.json();
    }
    const res = await fetch(APPS_SCRIPT_URL + '?data=' + encodeURIComponent(JSON.stringify({ ...payload, endpoint })));
    return res.json();
  }

  /* ── Booking modal (one for the page) ── */
  const modal = document.createElement('div');
  modal.className = 'modal-overlay';
  modal.setAttribute('aria-modal', 'true');
  modal.innerHTML = `
    <div class="modal-box">
      <button class="modal-close" type="button" aria-label="${ro ? 'Închide' : 'Close'}">
        <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
      </button>
      <p class="section-label">${TXT.label}</p>
      <h2>${TXT.title}</h2>
      <p class="modal-sub"><strong class="event-modal-name"></strong><br>${TXT.sub}</p>
      <form class="event-book-form" novalidate>
        <div class="form-group"><input type="text" name="name" placeholder="${TXT.name}" required maxlength="80" /></div>
        <div class="form-row">
          <div class="form-group"><input type="email" name="email" placeholder="${TXT.email}" required maxlength="120" /></div>
          <div class="form-group"><input type="tel" name="phone" placeholder="${TXT.phone}" required maxlength="40" /></div>
        </div>
        <button type="submit" class="btn btn-primary btn-full">${TXT.send}</button>
        <p class="form-msg" role="status"></p>
      </form>
    </div>`;
  document.body.appendChild(modal);
  const form = modal.querySelector('form');
  const msg = modal.querySelector('.form-msg');
  let current = null;

  const close = () => { modal.classList.remove('open'); document.body.style.overflow = ''; };
  modal.querySelector('.modal-close').addEventListener('click', close);
  modal.addEventListener('click', e => { if (e.target === modal) close(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });

  function setSpots(card, left) {
    card.dataset.left = left;
    const badge = card.querySelector('.event-spots');
    const btn = card.querySelector('.event-book-btn');
    badge.textContent = left > 0 ? TXT.left(left) : TXT.full;
    badge.classList.toggle('is-full', left <= 0);
    btn.disabled = left <= 0;
  }

  cards.forEach(card => {
    const capacity = parseInt(card.dataset.capacity, 10);
    const btn = card.querySelector('.event-book-btn');
    setSpots(card, capacity);
    card.querySelector('.event-spots').textContent = TXT.loading;
    api('event-spots', { eventId: card.dataset.eventId, capacity })
      .then(d => setSpots(card, d.ok ? d.left : capacity))
      .catch(() => setSpots(card, capacity));
    btn.addEventListener('click', () => {
      current = card;
      modal.querySelector('.event-modal-name').textContent = card.dataset.eventName || '';
      msg.textContent = ''; msg.className = 'form-msg';
      modal.classList.add('open');
      document.body.style.overflow = 'hidden';
      form.querySelector('[name="name"]').focus();
    });
  });

  form.addEventListener('submit', async e => {
    e.preventDefault();
    if (!current) return;
    const name = form.name.value.trim(), email = form.email.value.trim(), phone = form.phone.value.trim();
    if (!name || !phone || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { msg.textContent = TXT.errEmpty; msg.className = 'form-msg error'; return; }
    const submit = form.querySelector('[type="submit"]');
    submit.disabled = true; submit.textContent = TXT.sending;
    const eventName = current.dataset.eventName || '';
    const payload = { eventId: current.dataset.eventId, eventName, capacity: parseInt(current.dataset.capacity, 10), name, email, phone };
    try {
      const d = await api('event-book', payload);
      if (d.ok) {
        // copy to the team mailbox; the booking already counts even if this fails
        try { await sendEmail({ subject: `Event booking: ${eventName} – ${name}`, message: `<strong>Event:</strong> ${eventName}<br><strong>Name:</strong> ${name}<br><strong>Email:</strong> ${email}<br><strong>Phone:</strong> ${phone}<br><strong>Places left:</strong> ${d.left}`, email }); } catch (_) {}
        setSpots(current, d.left);
        form.reset(); close();
        showSuccessPopup(TXT.ok);
      } else if (d.error === 'full') {
        setSpots(current, 0);
        msg.textContent = TXT.errFull; msg.className = 'form-msg error';
      } else if (d.error === 'busy') {
        msg.textContent = TXT.errBusy; msg.className = 'form-msg error';
      } else {
        msg.textContent = TXT.errFail; msg.className = 'form-msg error';
      }
    } catch (err) {
      msg.textContent = TXT.errFail; msg.className = 'form-msg error';
    } finally {
      submit.disabled = false; submit.textContent = TXT.send;
    }
  });
})();
