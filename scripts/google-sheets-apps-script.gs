/**
 * Being Sevak Charitable Trust — Form Submissions → Google Sheets
 * ==============================================================
 * FIRST-TIME SETUP (~2 minutes):
 * 1. Open this spreadsheet:
 *    https://docs.google.com/spreadsheets/d/1MJhsYFmksZUhC3YoZkdYEw64urPX_LnqPhEvjaOGdv8/edit
 * 2. Go to Extensions → Apps Script.
 * 3. Delete any existing files/code and paste this entire file into Code.gs.
 * 4. Replace PASTE_YOUR_GOOGLE_SHEETS_SECRET_HERE below with the exact value of
 *    GOOGLE_SHEETS_SECRET from your site's environment variables (.env.local / Vercel).
 * 5. Click Save (floppy disk icon).
 * 6. Click Deploy → New deployment → gear icon → Web app:
 *      - Description: Being Sevak forms
 *      - Execute as: Me
 *      - Who has access: Anyone
 *    Click Deploy → Authorize access → choose your account →
 *    Advanced → Go to ... (unsafe) → Allow.
 * 7. Copy the "Web app" URL (ends in /exec) and set it as GOOGLE_SHEETS_SCRIPT_URL
 *    in .env.local and in Vercel → Settings → Environment Variables (then redeploy).
 *
 * UPDATING AN EXISTING DEPLOYMENT (keeps the same /exec URL!):
 * 1. Replace all code in Code.gs with this file and click Save.
 * 2. Click Deploy → Manage deployments (NOT "New deployment").
 * 3. On the existing Web app row, click the pencil (Edit) icon.
 * 4. Set Version to "New version" and click Deploy.
 * 5. Opening the /exec URL in your browser should show {"ok":true,...,"version":4}.
 *    The first submission after updating automatically migrates the "Volunteers"
 *    tab headers to include Age and Timings and removes Availability, keeping
 *    existing rows mapped to the correct columns. Opening /exec never writes rows.
 */

const SPREADSHEET_ID = '1MJhsYFmksZUhC3YoZkdYEw64urPX_LnqPhEvjaOGdv8';
const SHARED_SECRET = 'PASTE_YOUR_GOOGLE_SHEETS_SECRET_HERE';

const TABS = {
  contact: {
    name: 'Contact Us',
    headers: ['Timestamp (IST)', 'First Name', 'Last Name', 'Email', 'Phone', 'Subject', 'Message'],
    widths: [155, 130, 130, 210, 120, 130, 380],
    wrapColumns: [7],
    buildRow: function (data) {
      return [
        timestampIst(),
        safeText(data.firstName),
        safeText(data.lastName),
        safeText(data.email),
        safeText(data.phone),
        safeText(data.subject),
        safeText(data.message),
      ];
    },
  },
  volunteer: {
    name: 'Volunteers',
    headers: [
      'Timestamp (IST)',
      'Full Name',
      'Email',
      'Phone',
      'City',
      'Age',
      'Profession',
      'Occupation / Job',
      'College Name',
      'Education',
      'Volunteer Hours/Week',
      'Timings',
      'Area of Interest',
      'Motivation',
    ],
    widths: [155, 150, 210, 120, 120, 65, 105, 170, 190, 170, 115, 180, 175, 360],
    wrapColumns: [14],
    numericColumns: { 6: '0', 11: '0' }, // Age (6) and Volunteer Hours/Week (11) stored as real numbers
    buildRow: function (data) {
      return [
        timestampIst(),
        safeText(data.fullName),
        safeText(data.email),
        safeText(data.phone),
        safeText(data.city),
        Number(data.age) || '',
        safeText(data.profession),
        safeText(data.profession === 'Working' ? data.occupation : ''),
        safeText(data.profession === 'Student' ? data.collegeName : ''),
        safeText(data.profession === 'Student' ? data.education : ''),
        Number(data.hoursPerWeek) || '',
        safeText(data.timings),
        safeText(data.interest),
        safeText(data.motivation),
      ];
    },
  },
};

function jsonResponse(payload) {
  return ContentService.createTextOutput(JSON.stringify(payload)).setMimeType(
    ContentService.MimeType.JSON
  );
}

function timestampIst() {
  return Utilities.formatDate(new Date(), 'Asia/Kolkata', 'dd-MM-yyyy HH:mm:ss');
}

/** Prevent CSV/Sheets formula injection from text fields (=, +, -, @ prefixes). */
function safeText(value) {
  if (value === undefined || value === null) return '';
  const str = String(value);
  if (/^[=+\-@]/.test(str)) return "'" + str;
  return str;
}

function sameHeaders(currentRow, expected) {
  for (let i = 0; i < expected.length; i++) {
    if (String(currentRow[i] == null ? '' : currentRow[i]) !== expected[i]) return false;
  }
  return true;
}

function formatHeaders(sheet, config) {
  const range = sheet.getRange(1, 1, 1, config.headers.length);
  range.setValues([config.headers]);
  range
    .setBackground('#03163e')
    .setFontColor('#ffffff')
    .setFontWeight('bold')
    .setFontSize(10)
    .setVerticalAlignment('middle')
    .setWrap(true);
  sheet.setFrozenRows(1);
  sheet.setRowHeight(1, 38);
  for (let i = 0; i < config.widths.length; i++) {
    sheet.setColumnWidth(i + 1, config.widths[i]);
  }
}

function doGet() {
  return jsonResponse({
    ok: true,
    service: 'being-sevak-sheets',
    version: 4,
    secretConfigured: !!getExpectedSecret(),
  });
}

/**
 * Keeps row 1 aligned with config.headers. When columns are added, removed or
 * reordered, existing data rows are re-mapped by header name so values stay in
 * the right columns (dropped columns are removed, new columns stay blank on
 * existing rows). Fast no-op once headers already match.
 */
function syncHeaders(sheet, config, isNewSheet) {
  const lastCol = Math.max(sheet.getLastColumn(), config.headers.length);
  const currentHeader = sheet.getRange(1, 1, 1, lastCol).getValues()[0];

  if (!isNewSheet && currentHeader.length === config.headers.length && sameHeaders(currentHeader, config.headers)) {
    return;
  }

  const lastRow = sheet.getLastRow();
  if (!isNewSheet && lastRow > 1) {
    const oldRows = sheet.getRange(2, 1, lastRow - 1, lastCol).getValues();
    const headerIndex = {};
    for (let i = 0; i < currentHeader.length; i++) {
      const name = String(currentHeader[i] == null ? '' : currentHeader[i]).trim();
      if (name && !headerIndex.hasOwnProperty(name)) headerIndex[name] = i;
    }

    const migrated = [];
    for (let r = 0; r < oldRows.length; r++) {
      const oldRow = oldRows[r];
      const isEmpty = oldRow.every(function (cell) { return cell === '' || cell == null; });
      if (isEmpty) continue;
      migrated.push(
        config.headers.map(function (h) {
          return headerIndex.hasOwnProperty(h) ? safeText(oldRow[headerIndex[h]]) : '';
        })
      );
    }

    sheet.clearContents();
    formatHeaders(sheet, config);

    if (migrated.length) {
      sheet
        .getRange(2, 1, migrated.length, config.headers.length)
        .setNumberFormat('@')
        .setValues(migrated);

      if (config.numericColumns) {
        Object.keys(config.numericColumns).forEach(function (colKey) {
          const col = Number(colKey);
          const idx = col - 1;
          const values = migrated.map(function (mRow) {
            const raw = mRow[idx];
            if (raw === '' || raw === null || raw === undefined || isNaN(Number(raw))) return [''];
            return [Number(raw)];
          });
          sheet.getRange(2, col, values.length, 1).setNumberFormat(config.numericColumns[colKey]).setValues(values);
        });
      }

      if (config.wrapColumns) {
        for (let w = 0; w < config.wrapColumns.length; w++) {
          sheet.getRange(2, config.wrapColumns[w], migrated.length, 1).setWrap(true);
        }
      }
    }
    return;
  }

  formatHeaders(sheet, config);
}

/** Placeholder values are never treated as real secrets (safe against Find & Replace All). */
function isPlaceholderSecret(v) {
  return !v || /^\s*PASTE_/i.test(String(v));
}

/** Accepts SHARED_SECRET or SECRET at top level, or Script Properties -> GOOGLE_SHEETS_SECRET. */
function getExpectedSecret() {
  if (typeof SHARED_SECRET !== 'undefined' && !isPlaceholderSecret(SHARED_SECRET)) {
    return String(SHARED_SECRET);
  }
  if (typeof SECRET !== 'undefined' && !isPlaceholderSecret(SECRET)) {
    return String(SECRET);
  }
  try {
    const prop = PropertiesService.getScriptProperties().getProperty('GOOGLE_SHEETS_SECRET');
    return isPlaceholderSecret(prop) ? '' : String(prop);
  } catch (e) {
    return '';
  }
}

function doPost(e) {
  try {
    if (!e || !e.postData || !e.postData.contents) {
      return jsonResponse({ ok: false, error: 'Empty request body.' });
    }

    const payload = JSON.parse(e.postData.contents);
    const expected = getExpectedSecret();

    if (!expected) {
      return jsonResponse({
        ok: false,
        error: 'Apps Script secret is not set. Set const SECRET (or SHARED_SECRET) at the top of the script.',
      });
    }

    if (!payload || payload.token !== expected) {
      return jsonResponse({ ok: false, error: 'Unauthorized.' });
    }

    const config = TABS[payload.formType];
    if (!config || !payload.data || typeof payload.data !== 'object') {
      return jsonResponse({ ok: false, error: 'Invalid form type or data.' });
    }

    if (payload.formType === 'contact' && (!payload.data.firstName || !payload.data.email || !payload.data.message)) {
      return jsonResponse({ ok: false, error: 'Missing required contact fields.' });
    }

    if (payload.formType === 'volunteer') {
      const age = Number(payload.data.age);
      if (!age || age < 14 || age > 100) {
        return jsonResponse({ ok: false, error: 'Valid age (14-100) is required.' });
      }
      if (!payload.data.timings || typeof payload.data.timings !== 'string') {
        return jsonResponse({ ok: false, error: 'Timings range is required.' });
      }
    }

    const lock = LockService.getScriptLock();
    lock.waitLock(20000);
    try {
      const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
      let sheet = ss.getSheetByName(config.name);
      const isNewSheet = !sheet;
      if (!sheet) sheet = ss.insertSheet(config.name);

      syncHeaders(sheet, config, isNewSheet);

      const row = config.buildRow(payload.data);
      const nextRow = sheet.getLastRow() + 1;
      const range = sheet.getRange(nextRow, 1, 1, row.length);

      // Store as plain text so phone numbers and text never turn into formulas.
      range.setNumberFormat('@').setValues([row.map(safeText)]);

      if (config.numericColumns) {
        Object.keys(config.numericColumns).forEach(function (colKey) {
          const col = Number(colKey);
          const numCell = sheet.getRange(nextRow, col, 1, 1).setNumberFormat(config.numericColumns[colKey]);
          const rawVal = row[col - 1];
          if (rawVal !== '' && rawVal !== null && rawVal !== undefined) {
            numCell.setValue(Number(rawVal));
          }
        });
      }

      if (config.wrapColumns) {
        for (let i = 0; i < config.wrapColumns.length; i++) {
          sheet.getRange(nextRow, config.wrapColumns[i]).setWrap(true);
        }
      }
    } finally {
      lock.releaseLock();
    }

    return jsonResponse({ ok: true });
  } catch (err) {
    return jsonResponse({ ok: false, error: String((err && err.message) || err) });
  }
}
