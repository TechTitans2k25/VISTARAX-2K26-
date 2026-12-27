// Bound Apps Script. Set WEBHOOK_SECRET and SPREADSHEET_ID in Script Properties.
// Use a dedicated private tab. Only signed messages from the server can write.
var TAB = "Registrations";
var WIDTH = 23;
var WINDOW_MS = 120000;

function jsonOut(value) {
  return ContentService.createTextOutput(JSON.stringify(value)).setMimeType(ContentService.MimeType.JSON);
}

function signed(message, signature, secret) {
  if (typeof message !== "string" || typeof signature !== "string" ||
      !/^[a-f0-9]{64}$/.test(signature) || !/^[a-f0-9]{64}$/i.test(secret || "")) return false;
  var digest = Utilities.computeHmacSha256Signature(message, secret, Utilities.Charset.UTF_8);
  var diff = 0;
  for (var i = 0; i < digest.length; i++) {
    diff |= (digest[i] & 255) ^ parseInt(signature.slice(i * 2, i * 2 + 2), 16);
  }
  return diff === 0;
}

function safeCell(value) {
  if (typeof value === "number") return value;
  // Force literal text for references, phones, leading zeroes and formula-like input.
  return value === "" ? "" : "'" + String(value);
}

function doPost(e) {
  var locked = false, lock;
  var denied = { ok: false };
  try {
    var raw = e && e.postData && e.postData.contents;
    if (!raw || raw.length > 4000000) return jsonOut(denied);
    var envelope = JSON.parse(raw);
    var props = PropertiesService.getScriptProperties();
    if (!signed(envelope.message, envelope.signature, props.getProperty("WEBHOOK_SECRET"))) return jsonOut(denied);
    var data = JSON.parse(envelope.message);
    var full = data.action === "SYNC_ALL";
    if (!Number.isSafeInteger(data.timestamp) || Math.abs(Date.now() - data.timestamp) > WINDOW_MS ||
        !/^[a-f0-9-]{36}$/.test(data.nonce) || !Array.isArray(data.headers) || data.headers.length !== WIDTH ||
        !Array.isArray(data.values) || (!full && (data.action !== "UPSERT_ROW" || data.values.length !== 1)) ||
        !data.values.every(function(row) { return Array.isArray(row) && row.length === WIDTH && /^[A-Z0-9-]{5,40}$/.test(row[0]); })) {
      return jsonOut(denied);
    }

    lock = LockService.getScriptLock();
    locked = lock.tryLock(10000);
    if (!locked || Math.abs(Date.now() - data.timestamp) > WINDOW_MS) return jsonOut(denied);
    // Script properties survive cache eviction. Expire entries only after the acceptance window.
    var key = "seen_" + data.nonce;
    var stored = props.getProperties();
    if (!stored.SPREADSHEET_ID || data.spreadsheetId !== stored.SPREADSHEET_ID || stored[key]) return jsonOut(denied);
    Object.keys(stored).forEach(function(k) {
      if (k.indexOf("seen_") === 0 && Number(stored[k]) < Date.now()) props.deleteProperty(k);
    });
    props.setProperty(key, String(data.timestamp + WINDOW_MS));
    var ss = SpreadsheetApp.openById(stored.SPREADSHEET_ID);
    var sheet = ss.getSheetByName(TAB) || ss.insertSheet(TAB);
    var last = sheet.getLastRow();
    var rows = data.values.map(function(row) { return row.map(safeCell); });
    if (full || !last) {
      rows.unshift(data.headers.map(safeCell));
      if (rows.length > sheet.getMaxRows()) sheet.insertRowsAfter(sheet.getMaxRows(), rows.length - sheet.getMaxRows());
      sheet.getRange(1, 1, rows.length, WIDTH).setValues(rows);
      sheet.setFrozenRows(1);
      sheet.getRange(1, 1, 1, WIDTH).setFontWeight("bold").setBackground("#1E1B4B").setFontColor("#FFFFFF");
      SpreadsheetApp.flush();
      if (last > rows.length) sheet.getRange(rows.length + 1, 1, last - rows.length, WIDTH).clearContent();
    } else {
      var ids = last > 1 ? sheet.getRange(2, 1, last - 1, 1).getValues() : [];
      var index = ids.findIndex(function(row) { return String(row[0]) === data.values[0][0]; });
      var target = index < 0 ? last + 1 : index + 2;
      if (target > sheet.getMaxRows()) sheet.insertRowsAfter(sheet.getMaxRows(), 1);
      sheet.getRange(target, 1, 1, WIDTH).setValues(rows);
    }
    SpreadsheetApp.flush();
    return jsonOut({ ok: true, nonce: data.nonce, mode: data.action, count: data.values.length });
  } catch (_) {
    return jsonOut(denied);
  } finally {
    if (locked) lock.releaseLock();
  }
}
