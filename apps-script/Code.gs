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

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

function ok(success, msg) {
  return ContentService
    .createTextOutput(JSON.stringify({ ok: success, message: msg }))
    .setMimeType(ContentService.MimeType.JSON);
}
