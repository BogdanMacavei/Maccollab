require('dotenv').config();

const express    = require('express');
const cors       = require('cors');
const path       = require('path');
const fs         = require('fs');
const nodemailer = require('nodemailer');
const rateLimit  = require('express-rate-limit');
const { google } = require('googleapis');

const app  = express();
const PORT = process.env.PORT || 3000;

/* ─── DATA FILE (submissions stored locally) ─────────── */
const DATA_FILE = path.join(__dirname, 'data', 'submissions.json');

function ensureDataDir() {
  const dir = path.join(__dirname, 'data');
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  if (!fs.existsSync(DATA_FILE)) fs.writeFileSync(DATA_FILE, JSON.stringify([]));
}

function readSubmissions() {
  ensureDataDir();
  return JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
}

function saveSubmission(entry) {
  ensureDataDir();
  const list = readSubmissions();
  list.push(entry);
  fs.writeFileSync(DATA_FILE, JSON.stringify(list, null, 2));
}

/* ─── EMAIL TRANSPORTER ──────────────────────────────── */
const transporter = nodemailer.createTransport({
  host:   process.env.SMTP_HOST  || 'smtp.gmail.com',
  port:   parseInt(process.env.SMTP_PORT || '587'),
  secure: false,
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
});

async function sendEmail(subject, html) {
  if (process.env.SEND_EMAIL !== 'true') {
    console.log('\n📧  [EMAIL MOCK — set SEND_EMAIL=true to really send]');
    console.log('   Subject:', subject);
    return;
  }
  const info = await transporter.sendMail({
    from: `"Maccollab Website" <${process.env.SMTP_USER}>`,
    to:   process.env.EMAIL_TO,
    subject,
    html,
  });
  console.log(`\n✉️   Email sent → ${process.env.EMAIL_TO} | ID: ${info.messageId}`);
}

/* ─── GOOGLE CALENDAR ────────────────────────────────── */
function getCalendarClient() {
  let creds;
  if (process.env.GOOGLE_CREDENTIALS_JSON) {
    creds = JSON.parse(process.env.GOOGLE_CREDENTIALS_JSON);
  } else {
    const credFile = path.join(__dirname, process.env.GOOGLE_CREDENTIALS_FILE || 'google-credentials.json');
    if (!fs.existsSync(credFile)) return null;
    creds = JSON.parse(fs.readFileSync(credFile, 'utf8'));
  }
  const auth = new google.auth.GoogleAuth({
    credentials: creds,
    scopes: ['https://www.googleapis.com/auth/calendar'],
  });
  return google.calendar({ version: 'v3', auth });
}

async function addCalendarEvent({ summary, description, startDateTime, endDateTime, startDate, endDate }) {
  const calendar = getCalendarClient();
  if (!calendar) {
    console.log('⚠️  Google credentials not found — skipping calendar event.');
    return null;
  }
  const calendarId = process.env.GOOGLE_CALENDAR_ID || 'primary';
  const event = { summary, description };

  if (startDateTime) {
    event.start = { dateTime: startDateTime, timeZone: 'Europe/Bucharest' };
    event.end   = { dateTime: endDateTime,   timeZone: 'Europe/Bucharest' };
  } else {
    event.start = { date: startDate };
    event.end   = { date: endDate };
  }

  const res = await calendar.events.insert({ calendarId, resource: event });
  console.log(`📅  Calendar event created: ${res.data.htmlLink}`);
  return res.data;
}

/* ─── MIDDLEWARE ─────────────────────────────────────── */
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname)));   // serve HTML/CSS/JS/images

// Rate limiting for API endpoints
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,  // 15 minutes
  max: 100,
  standardHeaders: true,
  legacyHeaders: false,
  message: { ok: false, message: 'Too many requests. Please try again later.' },
});

/* ─── VALIDATION HELPERS ────────────────────────────── */
function isValidEmail(e) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e);
}

function sanitize(str) {
  return String(str || '').trim().slice(0, 1000);
}

/* ══════════════════════════════════════════════════════
   ROUTES
   ══════════════════════════════════════════════════════ */

/* ─── POST /api/contact ─────────────────────────────── */
app.post('/api/contact', apiLimiter, async (req, res) => {
  const { name, email, phone, message } = req.body;

  const n = sanitize(name);
  const e = sanitize(email);
  const p = sanitize(phone);
  const m = sanitize(message);

  if (!n || !e || !m) {
    return res.status(400).json({ ok: false, message: 'Name, email, and message are required.' });
  }
  if (!isValidEmail(e)) {
    return res.status(400).json({ ok: false, message: 'Invalid email address.' });
  }

  const entry = {
    type: 'contact',
    name: n, email: e, phone: p, message: m,
    createdAt: new Date().toISOString(),
  };

  saveSubmission(entry);
  console.log(`\n📩  New contact from: ${n} <${e}>`);

  try {
    await sendEmail(
      `New Contact from ${n} – Maccollab`,
      `<h2>New Contact Message</h2>
       <p><strong>Name:</strong> ${n}</p>
       <p><strong>Email:</strong> ${e}</p>
       <p><strong>Phone:</strong> ${p || '—'}</p>
       <hr/>
       <p><strong>Message:</strong></p>
       <p>${m.replace(/\n/g, '<br/>')}</p>
       <hr/>
       <small>Received: ${entry.createdAt}</small>`
    );
  } catch (err) {
    console.error('Email error:', err.message);
  }

  res.json({ ok: true, message: 'Thank you! We will get back to you shortly.' });
});

/* ─── POST /api/book-tour ────────────────────────────── */
app.post('/api/book-tour', apiLimiter, async (req, res) => {
  const { name, email, phone, date, time, officeType, notes } = req.body;

  const n  = sanitize(name);
  const e  = sanitize(email);
  const p  = sanitize(phone);
  const d  = sanitize(date);
  const t  = sanitize(time);
  const ot = sanitize(officeType);
  const no = sanitize(notes);

  if (!n || !e || !d || !t) {
    return res.status(400).json({ ok: false, message: 'Name, email, date, and time are required.' });
  }
  if (!isValidEmail(e)) {
    return res.status(400).json({ ok: false, message: 'Invalid email address.' });
  }

  const entry = {
    type: 'tour', name: n, email: e, phone: p,
    date: d, time: t, officeType: ot, notes: no,
    createdAt: new Date().toISOString(),
  };

  saveSubmission(entry);
  console.log(`\n🏢  Tour booking from: ${n} <${e}> on ${d} at ${t}`);

  try {
    await sendEmail(
      `New Tour Booking from ${n} – Maccollab`,
      `<h2>New Tour Booking</h2>
       <p><strong>Name:</strong> ${n}</p>
       <p><strong>Email:</strong> ${e}</p>
       <p><strong>Phone:</strong> ${p || '—'}</p>
       <p><strong>Preferred Date:</strong> ${d}</p>
       <p><strong>Preferred Time:</strong> ${t}</p>
       <p><strong>Office Interest:</strong> ${ot || '—'}</p>
       <p><strong>Notes:</strong> ${no || '—'}</p>
       <hr/>
       <small>Received: ${entry.createdAt}</small>`
    );
  } catch (err) {
    console.error('Email error:', err.message);
  }

  try {
    const [hour, min] = (t || '10:00').split(':').map(Number);
    const start = new Date(`${d}T${t || '10:00'}:00`);
    const end   = new Date(start.getTime() + 60 * 60 * 1000);
    await addCalendarEvent({
      summary: `🏢 Tour – ${n}${ot ? ' (' + ot + ')' : ''}`,
      description: `Client: ${n}\nEmail: ${e}\nPhone: ${p || '—'}\nInterested in: ${ot || '—'}\nNotes: ${no || '—'}`,
      startDateTime: start.toISOString(),
      endDateTime:   end.toISOString(),
    });
  } catch (err) { console.error('Calendar error:', err.message); }

  res.json({ ok: true, message: 'Tour booked! We will confirm your visit by email.' });
});

/* ─── POST /api/request-offer ────────────────────────── */
app.post('/api/request-offer', apiLimiter, async (req, res) => {
  const { name, email, phone, officeType, teamSize, message } = req.body;

  const n  = sanitize(name);
  const e  = sanitize(email);
  const p  = sanitize(phone);
  const ot = sanitize(officeType);
  const ts = sanitize(teamSize);
  const m  = sanitize(message);

  if (!n || !e) {
    return res.status(400).json({ ok: false, message: 'Name and email are required.' });
  }
  if (!isValidEmail(e)) {
    return res.status(400).json({ ok: false, message: 'Invalid email address.' });
  }

  const entry = {
    type: 'offer', name: n, email: e, phone: p,
    officeType: ot, teamSize: ts, message: m,
    createdAt: new Date().toISOString(),
  };

  saveSubmission(entry);
  console.log(`\n💼  Offer request from: ${n} <${e}>`);

  try {
    await sendEmail(
      `New Offer Request from ${n} – Maccollab`,
      `<h2>New Offer Request</h2>
       <p><strong>Name:</strong> ${n}</p>
       <p><strong>Email:</strong> ${e}</p>
       <p><strong>Phone:</strong> ${p || '—'}</p>
       <p><strong>Office Type:</strong> ${ot || '—'}</p>
       <p><strong>Team Size:</strong> ${ts || '—'}</p>
       <p><strong>Notes:</strong> ${m || '—'}</p>
       <hr/>
       <small>Received: ${entry.createdAt}</small>`
    );
  } catch (err) {
    console.error('Email error:', err.message);
  }

  res.json({ ok: true, message: 'Thank you! We will prepare a custom offer for you.' });
});

/* ─── Desk bookings (same rules as apps-script/Code.gs) ─ */
const DESK_IDS = ['B1', 'B2', 'B3', 'B4', 'B5', 'B6', 'B7', 'B8', 'B9'];
const deskToday = () => new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Bucharest' });
function deskActive() {
  const today = deskToday();
  return readSubmissions()
    .filter(x => x.type === 'desk' && x.desk && x.status !== 'cancelled' && (x.endDate || x.startDate) >= today)
    .map(x => ({ desk: x.desk, start: x.startDate, end: x.endDate || x.startDate }));
}
app.get('/api/desk-bookings', (req, res) => res.json({ ok: true, today: deskToday(), bookings: deskActive() }));

/* ─── POST /api/book-desk ────────────────────────────── */
app.post('/api/book-desk', apiLimiter, async (req, res) => {
  const { name, email, phone, deskCount, startDate, endDate, message } = req.body;
  const n  = sanitize(name);
  const e  = sanitize(email);
  const p  = sanitize(phone);
  const dc = sanitize(deskCount);
  const sd = sanitize(startDate);
  const ed = sanitize(endDate);
  const m  = sanitize(message);

  if (!n || !e || !sd || !ed) {
    return res.status(400).json({ ok: false, message: 'Name, email, start and end date are required.' });
  }
  if (!isValidEmail(e)) {
    return res.status(400).json({ ok: false, message: 'Invalid email address.' });
  }
  const desk = sanitize(req.body.desk || '');
  if (desk && !DESK_IDS.includes(desk)) return res.status(400).json({ ok: false, error: 'desk' });
  if (desk) {
    const active = deskActive();
    if (ed < sd || sd < deskToday()) return res.status(400).json({ ok: false, error: 'dates' });
    if (active.some(b => b.desk === desk && b.start <= ed && sd <= b.end)) return res.status(409).json({ ok: false, error: 'taken', today: deskToday(), bookings: active });
  }

  const entry = { type: 'desk', desk, name: n, email: e, phone: p, deskCount: dc, startDate: sd, endDate: ed, message: m, createdAt: new Date().toISOString() };
  saveSubmission(entry);
  console.log(`\n🪑  Desk booking from: ${n} <${e}> ${sd} → ${ed}`);

  try {
    await sendEmail(
      `New Desk Booking from ${n} – Maccollab`,
      `<h2>New Desk Booking</h2>
       <p><strong>Name:</strong> ${n}</p><p><strong>Email:</strong> ${e}</p>
       <p><strong>Phone:</strong> ${p || '—'}</p><p><strong>Desk:</strong> ${desk || 'any free desk'}</p>
       <p><strong>From:</strong> ${sd}</p><p><strong>To:</strong> ${ed}</p>
       <p><strong>Notes:</strong> ${m || '—'}</p>
       <hr/><small>Received: ${entry.createdAt}</small>`
    );
  } catch (err) { console.error('Email error:', err.message); }

  try {
    const endDatePlusOne = new Date(ed);
    endDatePlusOne.setDate(endDatePlusOne.getDate() + 1);
    await addCalendarEvent({
      summary: `🪑 Desk Booking – ${n} (${dc} desk${dc > 1 ? 's' : ''})`,
      description: `Client: ${n}\nEmail: ${e}\nPhone: ${p || '—'}\nDesks: ${dc}\nNotes: ${m || '—'}`,
      startDate: sd,
      endDate: endDatePlusOne.toISOString().split('T')[0],
    });
  } catch (err) { console.error('Calendar error:', err.message); }

  res.json({ ok: true, message: 'Desk booked! We will confirm your reservation by email.' });
});

/* ─── POST /api/book-conference ──────────────────────── */
app.post('/api/book-conference', apiLimiter, async (req, res) => {
  const { name, email, phone, confDate, confTime, duration, notes } = req.body;
  const n  = sanitize(name);
  const e  = sanitize(email);
  const p  = sanitize(phone);
  const d  = sanitize(confDate);
  const t  = sanitize(confTime);
  const du = sanitize(duration);
  const no = sanitize(notes);

  if (!n || !e || !d || !t || !du) {
    return res.status(400).json({ ok: false, message: 'All fields are required.' });
  }
  if (!isValidEmail(e)) {
    return res.status(400).json({ ok: false, message: 'Invalid email address.' });
  }

  const entry = { type: 'conference', name: n, email: e, phone: p, date: d, time: t, duration: du, notes: no, createdAt: new Date().toISOString() };
  saveSubmission(entry);
  console.log(`\n🎤  Conference booking from: ${n} <${e}> on ${d} at ${t}`);

  try {
    await sendEmail(
      `Conference Room Booking from ${n} – Maccollab`,
      `<h2>Conference Room Booking</h2>
       <p><strong>Name:</strong> ${n}</p><p><strong>Email:</strong> ${e}</p>
       <p><strong>Phone:</strong> ${p || '—'}</p><p><strong>Date:</strong> ${d}</p>
       <p><strong>Time:</strong> ${t}</p><p><strong>Duration:</strong> ${du}</p>
       <p><strong>Notes:</strong> ${no || '—'}</p>
       <hr/><small>Received: ${entry.createdAt}</small>`
    );
  } catch (err) { console.error('Email error:', err.message); }

  try {
    const durationHours = du === 'Full day' ? 8 : parseInt(du) || 1;
    const [hour, min] = t.split(':').map(Number);
    const start = new Date(`${d}T${t}:00`);
    const end   = new Date(start.getTime() + durationHours * 60 * 60 * 1000);
    await addCalendarEvent({
      summary: `🎤 Conference Room – ${n}`,
      description: `Client: ${n}\nEmail: ${e}\nPhone: ${p || '—'}\nDuration: ${du}\nNotes: ${no || '—'}`,
      startDateTime: start.toISOString(),
      endDateTime:   end.toISOString(),
    });
  } catch (err) { console.error('Calendar error:', err.message); }

  res.json({ ok: true, message: 'Booking received! We will confirm by email.' });
});

/* ─── COMMUNITY CHAT (local copy of the Apps Script chat) ─
   Messages live in data/chat.json. Set "hidden": true on a
   message to remove it from the page. */
const CHAT_FILE = path.join(__dirname, 'data', 'chat.json');

function readChat() {
  ensureDataDir();
  if (!fs.existsSync(CHAT_FILE)) return [];
  return JSON.parse(fs.readFileSync(CHAT_FILE, 'utf8'));
}

function cleanChat(str, max) {
  return String(str || '').replace(/\s+/g, ' ').trim().slice(0, max);
}

const chatLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 3,
  standardHeaders: true,
  legacyHeaders: false,
  message: { ok: false, error: 'busy' },
});

app.get('/api/chat', (req, res) => {
  const list = readChat().filter(m => !m.hidden).slice(-50)
    .map(({ id, ts, name, text }) => ({ id, ts, name, text }));
  res.json({ ok: true, messages: list });
});

app.post('/api/chat', chatLimiter, (req, res) => {
  const name = cleanChat(req.body.name, 40);
  const text = cleanChat(req.body.text, 500);
  if (!name || !text) return res.status(400).json({ ok: false, error: 'empty' });
  if (/(https?:\/\/|www\.)/i.test(text)) return res.status(400).json({ ok: false, error: 'links' });
  const list = readChat();
  list.push({ id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), ts: new Date().toISOString(), name, text, hidden: false });
  fs.writeFileSync(CHAT_FILE, JSON.stringify(list, null, 2));
  res.json({ ok: true });
});

/* ─── EVENT BOOKINGS (local copy of the Apps Script version) ─
   Stored in data/event-bookings.json; set "status": "cancelled" to free a place. */
const EVENT_FILE = path.join(__dirname, 'data', 'event-bookings.json');
const readEventBookings = () => { ensureDataDir(); return fs.existsSync(EVENT_FILE) ? JSON.parse(fs.readFileSync(EVENT_FILE, 'utf8')) : []; };
const eventCapacity = c => { const n = parseInt(c, 10); return isNaN(n) ? 0 : Math.max(0, Math.min(n, 200)); };
const eventTaken = (list, id) => list.filter(b => b.eventId === id && b.status !== 'cancelled').length;

app.get('/api/event-spots', (req, res) => {
  const eventId = cleanChat(req.query.eventId, 80);
  if (!eventId) return res.status(400).json({ ok: false, error: 'event' });
  res.json({ ok: true, left: Math.max(0, eventCapacity(req.query.capacity) - eventTaken(readEventBookings(), eventId)) });
});

app.post('/api/event-book', chatLimiter, (req, res) => {
  const eventId = cleanChat(req.body.eventId, 80);
  const name = cleanChat(req.body.name, 80);
  const email = cleanChat(req.body.email, 120);
  const phone = cleanChat(req.body.phone, 40);
  if (!eventId || !name || !isValidEmail(email)) return res.status(400).json({ ok: false, error: 'empty' });
  const list = readEventBookings();
  const left = eventCapacity(req.body.capacity) - eventTaken(list, eventId);
  if (left <= 0) return res.json({ ok: false, error: 'full', left: 0 });
  list.push({ time: new Date().toISOString(), eventId, event: cleanChat(req.body.eventName, 120), name, email, phone, status: 'confirmed' });
  fs.writeFileSync(EVENT_FILE, JSON.stringify(list, null, 2));
  res.json({ ok: true, left: left - 1 });
});

/* ─── GET /api/submissions (simple admin read) ────────── */
app.get('/api/submissions', (req, res) => {
  const list = readSubmissions();
  res.json({ ok: true, count: list.length, data: list });
});

/* ─── Catch-all → serve index.html ───────────────────── */
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

/* ─── START ──────────────────────────────────────────── */
ensureDataDir();
app.listen(PORT, () => {
  console.log(`\n✅  Maccollab server running at http://localhost:${PORT}`);
  console.log(`   → Contact form:  POST /api/contact`);
  console.log(`   → Book a tour:   POST /api/book-tour`);
  console.log(`   → Request offer: POST /api/request-offer`);
  console.log(`   → Submissions:   GET  /api/submissions`);
  console.log(`   → Community chat: GET/POST /api/chat`);
  console.log(`\n   Press Ctrl+C to stop.\n`);
});
