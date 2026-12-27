/**
 * VISTARAX 2K26 — Google Sheets Backend Webhook (Apps Script)
 * Target Sheet: https://docs.google.com/spreadsheets/d/1IlSOj35WRpj1Y9TK7fHKp5JyLWIsXOKH1JaxOWgmSvs/edit
 * -----------------------------------------------------------
 * 2-MINUTE SETUP:
 * 1. Open the sheet above -> Extensions -> Apps Script, delete existing code, paste this file.
 * 3. Click Project Settings (gear icon) -> Script Properties -> Add:
 *    - Key: WEBHOOK_SECRET
 *    - Value: (exact value of GOOGLE_SHEETS_WEBHOOK_SECRET from your .env)
 * 4. Click Deploy -> New deployment -> Web app:
 *    - Execute as: Me
 *    - Who has access: Anyone
 * 5. Copy the Web App URL into GOOGLE_APPS_SCRIPT_WEBHOOK_URL in your .env.
 * 6. Inside Admin Dashboard -> Event & QR Settings, click "Sync All to Google Sheets"!
 */

var SHEET_NAME = "Registrations";

function getOrCreateSheet(headers) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) {
    sheet = ss.insertSheet(SHEET_NAME);
  }
  if (sheet.getLastRow() === 0 && headers && headers.length > 0) {
    sheet.appendRow(headers);
    sheet.getRange(1, 1, 1, headers.length)
      .setFontWeight("bold")
      .setBackground("#1E1B4B")
      .setFontColor("#FFFFFF");
    sheet.setFrozenRows(1);
  }
  return sheet;
}

function safeCell(val) {
  if (typeof val === "number") return val;
  var s = String(val === null || val === undefined ? "" : val);
  // Extra formula-injection defense inside Apps Script
  if (/^[=+\-@\t\r]/.test(s)) return "'" + s;
  return s;
}

function jsonOut(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function doPost(e) {
  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    var payload = JSON.parse((e && e.postData && e.postData.contents) || "{}");
    var expectedSecret = PropertiesService.getScriptProperties().getProperty("WEBHOOK_SECRET") || "";
    if (!expectedSecret || payload.secret !== expectedSecret) {
      return jsonOut({ ok: false, error: "Unauthorized webhook secret." });
    }

    var headers = payload.headers || [];
    var values = payload.values || [];
    var sheet = getOrCreateSheet(headers);

    if (payload.action === "SYNC_ALL") {
      sheet.clear();
      if (headers.length > 0) {
        sheet.appendRow(headers);
        sheet.getRange(1, 1, 1, headers.length)
          .setFontWeight("bold")
          .setBackground("#1E1B4B")
          .setFontColor("#FFFFFF");
        sheet.setFrozenRows(1);
      }
      if (values.length > 0) {
        var sanitized = values.map(function(row) { return row.map(safeCell); });
        sheet.getRange(2, 1, sanitized.length, sanitized[0].length).setValues(sanitized);
      }
      return jsonOut({ ok: true, mode: "SYNC_ALL", count: values.length });
    }

    if (payload.action === "UPSERT_ROW" && values.length > 0) {
      var row = values[0].map(safeCell);
      var regCode = String(row[0] || "");
      var lastRow = sheet.getLastRow();
      var foundIndex = -1;
      if (lastRow > 1) {
        var codes = sheet.getRange(2, 1, lastRow - 1, 1).getValues();
        for (var i = 0; i < codes.length; i++) {
          if (String(codes[i][0]) === regCode) {
            foundIndex = i + 2;
            break;
          }
        }
      }
      if (foundIndex > 0) {
        sheet.getRange(foundIndex, 1, 1, row.length).setValues([row]);
      } else {
        sheet.appendRow(row);
      }
      return jsonOut({ ok: true, mode: "UPSERT_ROW", registrationCode: regCode });
    }

    return jsonOut({ ok: false, error: "Unknown action." });
  } catch (err) {
    return jsonOut({ ok: false, error: String(err) });
  } finally {
    lock.releaseLock();
  }
}

function doGet() {
  return jsonOut({ ok: true, service: "VISTARAX 2K26 Google Sheets Webhook Active" });
}
