var CALENDAR_ID = 'maccollab25@gmail.com';

/* Community chat: messages are stored in a Google Sheet that the
   script creates on first use ("Maccollab – Community chat" in Drive).
   To hide a message from the site, type "hidden" in its status cell. */
var CHAT_SHEET_NAME   = 'Community chat';
var CHAT_NOTIFY_EMAIL = 'maccollab25@gmail.com';   // '' to turn off e-mails for new messages
var CHAT_MAX_PER_10_MIN = 20;                        // flood protection for the whole chat

function doGet(e) {
  try {
    var data = JSON.parse(decodeURIComponent(e.parameter.data || '{}'));
    var endpoint = data.endpoint;

    if (endpoint === 'chat-list') return json_({ ok: true, messages: chatList_() });
    if (endpoint === 'chat-post') return json_(chatPost_(data));
    if (endpoint === 'event-spots') return json_(eventSpots_(data));
    if (endpoint === 'event-book') return json_(eventBook_(data));
    if (endpoint === 'desk-bookings') return json_(deskBookings_());
    if (endpoint === 'desk' && data.desk !== undefined) return json_(deskBook_(data));

    var calendar = CalendarApp.getCalendarById(CALENDAR_ID);

    if (!calendar) return ok(false, 'Calendar not found');

    if (endpoint === 'tour') {
      var tDate = new Date(data.date + 'T' + (data.time || '10:00') + ':00');
      var tEnd  = new Date(tDate.getTime() + 60 * 60 * 1000);
      calendar.createEvent(
        '🏢 Tour Booking – ' + data.name,
        tDate, tEnd,
        { description:
            'Name: '         + data.name              + '\n' +
            'Email: '        + data.email             + '\n' +
            'Phone: '        + (data.phone     || '—') + '\n' +
            'Interested in: '+ (data.officeType|| '—') + '\n' +
            'Notes: '        + (data.notes     || '—')
        }
      );

    } else if (endpoint === 'desk') {
      var dStart = new Date(data.startDate);
      var dEnd   = new Date(data.endDate || data.startDate);
      dEnd.setDate(dEnd.getDate() + 1);
      calendar.createAllDayEvent(
        '🪑 Desk Booking – ' + data.name + ' (' + (data.deskCount || 1) + ' desk)',
        dStart, dEnd,
        { description:
            'Name: '  + data.name                + '\n' +
            'Email: ' + data.email               + '\n' +
            'Phone: ' + (data.phone    || '—') + '\n' +
            'Notes: ' + (data.message  || '—')
        }
      );

    } else if (endpoint === 'conference') {
      var cDate  = new Date(data.confDate + 'T' + (data.confTime || '09:00') + ':00');
      var hours  = data.duration === 'Full day' ? 8 : (parseInt(data.duration) || 1);
      var cEnd   = new Date(cDate.getTime() + hours * 60 * 60 * 1000);
      calendar.createEvent(
        '🎙 Conference Room – ' + data.name,
        cDate, cEnd,
        { description:
            'Name: '         + data.name                   + '\n' +
            'Email: '        + data.email                  + '\n' +
            'Phone: '        + (data.phone        || '—') + '\n' +
            'Participants: ' + (data.participants  || '—') + '\n' +
            'Duration: '     + (data.duration      || '—') + '\n' +
            'Notes: '        + (data.notes         || '—')
        }
      );
    }

    return ok(true, 'Event created');
  } catch (err) {
    return ok(false, err.toString());
  }
}

/* ─── Community chat ─────────────────────────────────── */

/* Run this once from the Apps Script editor (select "setupChat", press Run)
   so Google asks for the Sheets and Gmail permissions the chat needs. */
function setupChat() {
  var sh = chatSheet_();
  MailApp.getRemainingDailyQuota();
  Logger.log('Chat sheet ready: ' + sh.getParent().getUrl());
}

function chatSheet_() {
  var props = PropertiesService.getScriptProperties();
  var id = props.getProperty('CHAT_SHEET_ID');
  if (id) {
    var existing = SpreadsheetApp.openById(id);
    return existing.getSheetByName(CHAT_SHEET_NAME) || existing.getSheets()[0];
  }
  var ss = SpreadsheetApp.create('Maccollab – Community chat');
  var sh = ss.getSheets()[0];
  sh.setName(CHAT_SHEET_NAME);
  sh.appendRow(['id', 'time', 'name', 'message', 'status']);
  sh.setFrozenRows(1);
  props.setProperty('CHAT_SHEET_ID', ss.getId());
  return sh;
}

function chatList_() {
  var sh = chatSheet_();
  var last = sh.getLastRow();
  if (last < 2) return [];
  var first = Math.max(2, last - 199);
  var rows = sh.getRange(first, 1, last - first + 1, 5).getValues();
  var out = [];
  rows.forEach(function (r) {
    if (String(r[4]).trim().toLowerCase() === 'hidden') return;
    out.push({ id: String(r[0]), ts: new Date(r[1]).toISOString(), name: String(r[2]), text: String(r[3]) });
  });
  return out.slice(-50);
}

function chatClean_(value, max) {
  var s = String(value || '').replace(/\s+/g, ' ').trim().slice(0, max);
  if (/^[=+\-@]/.test(s)) s = "'" + s;   // never let a message run as a spreadsheet formula
  return s;
}

function chatPost_(data) {
  var name = chatClean_(data.name, 40);
  var text = chatClean_(data.text, 500);
  if (!name || !text) return { ok: false, error: 'empty' };
  if (/(https?:\/\/|www\.)/i.test(text)) return { ok: false, error: 'links' };

  var cache = CacheService.getScriptCache();
  var count = Number(cache.get('chat_count') || 0);
  if (count >= CHAT_MAX_PER_10_MIN) return { ok: false, error: 'busy' };
  cache.put('chat_count', String(count + 1), 600);

  var lock = LockService.getScriptLock();
  lock.waitLock(5000);
  try {
    chatSheet_().appendRow([Utilities.getUuid(), new Date(), name, text, 'visible']);
  } finally {
    lock.releaseLock();
  }

  if (CHAT_NOTIFY_EMAIL) {
    try {
      var id = PropertiesService.getScriptProperties().getProperty('CHAT_SHEET_ID');
      MailApp.sendEmail(CHAT_NOTIFY_EMAIL, 'Mesaj nou în chatul comunității – ' + name,
        name + ' a scris:\n\n' + text + '\n\nCa să ascunzi mesajul, scrie "hidden" în coloana status:\nhttps://docs.google.com/spreadsheets/d/' + id);
    } catch (mailErr) {}
  }
  return { ok: true };
}

/* ─── Event bookings ─────────────────────────────────────
   Bookings are stored in the "Event bookings" tab of the chat spreadsheet.
   Each booking takes one place; the page shows capacity minus bookings.
   To cancel a booking, type "cancelled" in its status cell. */
var EVENT_SHEET_NAME = 'Event bookings';

function eventSheet_() {
  var ss = chatSheet_().getParent();
  var sh = ss.getSheetByName(EVENT_SHEET_NAME);
  if (!sh) {
    sh = ss.insertSheet(EVENT_SHEET_NAME);
    sh.appendRow(['time', 'event id', 'event', 'name', 'email', 'phone', 'status']);
    sh.setFrozenRows(1);
  }
  return sh;
}

function eventCapacity_(data) {
  var c = parseInt(data.capacity, 10);
  return isNaN(c) ? 0 : Math.max(0, Math.min(c, 200));
}

function eventTaken_(sh, eventId) {
  var last = sh.getLastRow();
  if (last < 2) return 0;
  var rows = sh.getRange(2, 1, last - 1, 7).getValues();
  var n = 0;
  rows.forEach(function (r) {
    if (String(r[1]) === eventId && String(r[6]).trim().toLowerCase() !== 'cancelled') n++;
  });
  return n;
}

function eventSpots_(data) {
  var eventId = chatClean_(data.eventId, 80);
  if (!eventId) return { ok: false, error: 'event' };
  var left = Math.max(0, eventCapacity_(data) - eventTaken_(eventSheet_(), eventId));
  return { ok: true, left: left };
}

function eventBook_(data) {
  var eventId = chatClean_(data.eventId, 80);
  var eventName = chatClean_(data.eventName, 120);
  var name = chatClean_(data.name, 80);
  var email = chatClean_(data.email, 120);
  var phone = chatClean_(data.phone, 40);
  if (!eventId || !name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { ok: false, error: 'empty' };

  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    var sh = eventSheet_();
    var left = eventCapacity_(data) - eventTaken_(sh, eventId);
    if (left <= 0) return { ok: false, error: 'full', left: 0 };
    sh.appendRow([new Date(), eventId, eventName, name, email, phone, 'confirmed']);
    left -= 1;
    if (CHAT_NOTIFY_EMAIL) {
      try {
        MailApp.sendEmail(CHAT_NOTIFY_EMAIL, 'Rezervare eveniment: ' + eventName + ' – ' + name,
          'Eveniment: ' + eventName + '\nNume: ' + name + '\nEmail: ' + email + '\nTelefon: ' + (phone || '—') +
          '\nLocuri rămase: ' + left + '\n\nToate rezervările: https://docs.google.com/spreadsheets/d/' + sh.getParent().getId());
      } catch (mailErr) {}
    }
    // Partners of an event (e.g. the workshop host) get its bookings too.
    // The addresses are kept out of this public file: in the Apps Script editor,
    // Project Settings → Script Properties, add the event id as the property
    // name and the e-mail(s) as the value (several separated by commas).
    var extra = PropertiesService.getScriptProperties().getProperty(eventId);
    if (extra) {
      try {
        MailApp.sendEmail(extra, 'Rezervare nouă: ' + eventName + ' – ' + name,
          'Eveniment: ' + eventName + '\nNume: ' + name + '\nEmail: ' + email + '\nTelefon: ' + (phone || '—') +
          '\nLocuri rămase: ' + left + '\n\nMaccollab · Strada Horia 22A, Brașov · +40 731 624 845');
      } catch (mailErr) {}
    }
    return { ok: true, left: left };
  } finally {
    lock.releaseLock();
  }
}

/* ─── Desk bookings (coworking room, desks B1–B9) ─────────
   Bookings are stored in the "Desk bookings" tab of the chat spreadsheet.
   The website and the 3D tour read them to show which desk is taken when.
   To cancel a booking, type "cancelled" in its status cell.
   Only desk ids and dates are ever sent back to the website, never names. */
var DESK_SHEET_NAME = 'Desk bookings';
var DESK_IDS = ['B1', 'B2', 'B3', 'B4', 'B5', 'B6', 'B7', 'B8', 'B9'];
var DESK_MAX_PER_10_MIN = 30;   // flood protection for the whole form
var DESK_TZ = 'Europe/Bucharest';

function deskSheet_() {
  var ss = chatSheet_().getParent();
  var sh = ss.getSheetByName(DESK_SHEET_NAME);
  if (!sh) {
    sh = ss.insertSheet(DESK_SHEET_NAME);
    sh.appendRow(['time', 'desk', 'start', 'end', 'name', 'email', 'phone', 'notes', 'status']);
    sh.setFrozenRows(1);
    sh.getRange('C:D').setNumberFormat('@');   // keep dates as plain yyyy-mm-dd text
  }
  return sh;
}

function ymd_(v) {
  if (v instanceof Date) return Utilities.formatDate(v, DESK_TZ, 'yyyy-MM-dd');
  return String(v || '').trim().slice(0, 10);
}

function deskToday_() { return Utilities.formatDate(new Date(), DESK_TZ, 'yyyy-MM-dd'); }

/* Active bookings that have not ended yet: [{ desk, start, end }] */
function deskActive_(sh) {
  var last = sh.getLastRow();
  if (last < 2) return [];
  var today = deskToday_(), out = [];
  sh.getRange(2, 1, last - 1, 9).getValues().forEach(function (r) {
    var desk = String(r[1]).trim(), start = ymd_(r[2]), end = ymd_(r[3]) || start;
    if (!desk || !start || String(r[8]).trim().toLowerCase() === 'cancelled' || end < today) return;
    out.push({ desk: desk, start: start, end: end });
  });
  return out;
}

function deskBookings_() {
  return { ok: true, today: deskToday_(), bookings: deskActive_(deskSheet_()) };
}

function deskBook_(data) {
  var desk = String(data.desk || '').trim();
  var start = String(data.startDate || ''), end = String(data.endDate || data.startDate || '');
  var name = chatClean_(data.name, 80), email = chatClean_(data.email, 120), phone = chatClean_(data.phone, 40), notes = chatClean_(data.message, 500);
  var iso = /^\d{4}-\d{2}-\d{2}$/;
  if (desk && DESK_IDS.indexOf(desk) < 0) return { ok: false, error: 'desk' };
  if (!name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !iso.test(start) || !iso.test(end)) return { ok: false, error: 'empty' };
  var today = deskToday_(), maxDay = new Date(); maxDay.setDate(maxDay.getDate() + 400);
  if (end < start || start < today || start > Utilities.formatDate(maxDay, DESK_TZ, 'yyyy-MM-dd')) return { ok: false, error: 'dates' };

  var cache = CacheService.getScriptCache();
  var count = Number(cache.get('desk_count') || 0);
  if (count >= DESK_MAX_PER_10_MIN) return { ok: false, error: 'busy' };
  cache.put('desk_count', String(count + 1), 600);

  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    var sh = deskSheet_(), active = deskActive_(sh);
    if (desk) {
      var clash = active.filter(function (b) { return b.desk === desk && b.start <= end && start <= b.end; });
      if (clash.length) return { ok: false, error: 'taken', today: today, bookings: active };
    }
    sh.appendRow([new Date(), desk, start, end, name, email, phone, notes, 'confirmed']);
  } finally {
    lock.releaseLock();
  }

  try {
    var calendar = CalendarApp.getCalendarById(CALENDAR_ID);
    var dEnd = new Date(end + 'T00:00:00'); dEnd.setDate(dEnd.getDate() + 1);
    calendar.createAllDayEvent(
      '🪑 ' + (desk ? 'Biroul ' + desk.slice(1) : 'Oricare birou') + ' – ' + name,
      new Date(start + 'T00:00:00'), dEnd,
      { description: 'Birou: ' + (desk || 'oricare liber') + '\nName: ' + name + '\nEmail: ' + email + '\nPhone: ' + (phone || '—') + '\nNotes: ' + (notes || '—') +
          '\n\nToate rezervările (pentru anulare scrie "cancelled" la status): https://docs.google.com/spreadsheets/d/' + chatSheet_().getParent().getId() });
  } catch (calErr) {}
  return { ok: true };
}

/* ─── Test for desk bookings ──────────────────────────────
   In the Apps Script editor, choose "testRezervareBirou" and press Run.
   It books a free desk for TODAY under the name "TEST rezervare" and checks:
   the row in "Desk bookings", the event in Google Calendar, that a second
   booking of the same desk and day is refused, and what the website receives.
   Results: Execution log at the bottom of the editor.
   While the test exists, that desk shows "Rezervat" in the 3D tour and on the form.
   Afterwards choose "stergeTestRezervare" and press Run to remove it. */
var DESK_TEST_NAME = 'TEST rezervare';

function testRezervareBirou() {
  var zi = deskToday_(), rezultat = [], toate = true;
  var verifica = function (ok, text) { rezultat.push((ok ? '✅ ' : '❌ ') + text); if (!ok) toate = false; };
  var luate = deskActive_(deskSheet_()).filter(function (b) { return b.start <= zi && zi <= b.end; }).map(function (b) { return b.desk; });
  var desk = DESK_IDS.slice().reverse().filter(function (d) { return luate.indexOf(d) < 0; })[0];
  if (!desk) { Logger.log('Toate birourile sunt rezervate azi, testul nu are unde să rezerve.'); return; }
  var date = { desk: desk, startDate: zi, endDate: zi, name: DESK_TEST_NAME, email: 'office@maccollab.com', phone: '—', message: 'Test pornit din editorul Apps Script' };

  var r1 = deskBook_(date);
  verifica(r1.ok === true, '1. Rezervarea pentru ' + desk + ' pe ' + zi + ' a fost acceptată' + (r1.ok ? '' : ' (eroare: ' + r1.error + ')'));

  var rand = deskActive_(deskSheet_()).some(function (b) { return b.desk === desk && b.start === zi; });
  verifica(rand, '2. Rândul apare în fila "' + DESK_SHEET_NAME + '"');

  var ev = CalendarApp.getCalendarById(CALENDAR_ID).getEventsForDay(new Date(zi + 'T12:00:00')).filter(function (e) { return e.getTitle().indexOf(DESK_TEST_NAME) >= 0; });
  verifica(ev.length > 0, '3. Evenimentul apare în Google Calendar' + (ev.length ? ': "' + ev[0].getTitle() + '"' : ''));

  var r2 = deskBook_(date);
  verifica(r2.ok === false && r2.error === 'taken', '4. A doua rezervare pe același birou și aceeași zi e refuzată');

  var site = deskBookings_();
  var vazut = site.bookings.some(function (b) { return b.desk === desk && b.start === zi; });
  var fara = JSON.stringify(site).indexOf(DESK_TEST_NAME) < 0 && JSON.stringify(site).indexOf('@') < 0;
  verifica(vazut, '5. Site-ul primește rezervarea (biroul ' + desk + ' va apărea "Rezervat" în turul 3D)');
  verifica(fara, '6. Site-ul NU primește numele sau e-mailul clientului');

  Logger.log(rezultat.join('\n') + '\n\n' + (toate ? 'TOTUL E ÎN REGULĂ.' : 'CEVA NU MERGE, vezi rândurile cu ❌.') +
    '\nVerifică și pe site: https://maccollab.com/tur/ (Biroul ' + desk.slice(1) + ' = Rezervat).' +
    '\nLa final rulează "stergeTestRezervare".');
}

function stergeTestRezervare() {
  var sh = deskSheet_(), last = sh.getLastRow(), n = 0;
  if (last >= 2) sh.getRange(2, 1, last - 1, 9).getValues().forEach(function (r, i) {
    if (String(r[4]) === DESK_TEST_NAME && String(r[8]).toLowerCase() !== 'cancelled') { sh.getRange(i + 2, 9).setValue('cancelled'); n++; }
  });
  var start = new Date(); start.setDate(start.getDate() - 2);
  var end = new Date(); end.setDate(end.getDate() + 2);
  var ev = CalendarApp.getCalendarById(CALENDAR_ID).getEvents(start, end).filter(function (e) { return e.getTitle().indexOf(DESK_TEST_NAME) >= 0; });
  ev.forEach(function (e) { e.deleteEvent(); });
  Logger.log('Test șters: ' + n + ' rând(uri) marcate "cancelled", ' + ev.length + ' eveniment(e) șterse din calendar.');
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

function ok(success, msg) {
  return ContentService
    .createTextOutput(JSON.stringify({ ok: success, message: msg }))
    .setMimeType(ContentService.MimeType.JSON);
}
