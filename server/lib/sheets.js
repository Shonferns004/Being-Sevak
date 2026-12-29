/**
 * Forwards a validated form submission to a Google Apps Script Web App bound
 * to the Being Sevak Google Sheet. Credentials stay server-side only.
 *
 * How Google Apps Script Web Apps handle POST /exec:
 * Google executes doPost(e) on the initial POST and returns HTTP 302 with a
 * `script.googleusercontent.com/macros/echo?user_content_key=...` Location.
 * That URL only serves the already-computed doPost response over GET (re-POSTing
 * to it returns HTTP 405). Standard fetch redirect-following (POST -> GET on
 * 302) therefore retrieves the exact doPost JSON result.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const TIMEOUT_MS = 25000;
const REQUIRED_SCRIPT_VERSION = 3;
const VERSION_CACHE_MS = 60 * 1000;

let scriptVersionCache = { scriptUrl: '', version: null, checkedAt: 0 };

/**
 * Prevents silently writing misaligned volunteer rows if the Apps Script Web App
 * is still running an older deployment version (e.g. v2 before Age/Timings).
 * Cached briefly per instance so normal submissions do not pay extra latency.
 */
async function assertScriptVersion(scriptUrl) {
  const now = Date.now();
  if (
    scriptVersionCache.scriptUrl === scriptUrl &&
    now - scriptVersionCache.checkedAt < VERSION_CACHE_MS
  ) {
    if (
      scriptVersionCache.version !== null &&
      scriptVersionCache.version < REQUIRED_SCRIPT_VERSION
    ) {
      throw new Error(
        `Apps Script deployment is running version ${scriptVersionCache.version}; version ${REQUIRED_SCRIPT_VERSION} is required for Age and Timings. Redeploy the latest scripts/google-sheets-apps-script.gs as a New version.`
      );
    }
    return;
  }

  try {
    const res = await fetch(scriptUrl, {
      method: 'GET',
      redirect: 'follow',
      signal: AbortSignal.timeout(10000),
    });
    const text = await res.text();
    const parsed = JSON.parse(text);
    if (parsed && parsed.service === 'being-sevak-sheets' && Number.isInteger(parsed.version)) {
      scriptVersionCache = { scriptUrl, version: parsed.version, checkedAt: now };
      if (parsed.version < REQUIRED_SCRIPT_VERSION) {
        throw new Error(
          `Apps Script deployment is running version ${parsed.version}; version ${REQUIRED_SCRIPT_VERSION} is required for Age and Timings. Redeploy the latest scripts/google-sheets-apps-script.gs as a New version.`
        );
      }
      return;
    }
  } catch (err) {
    if (err instanceof SyntaxError) return; // non-JSON health response: let POST handle/report
    if (err instanceof Error && err.message.startsWith('Apps Script deployment is running')) {
      throw err;
    }
    // Network hiccup on health check: do not block submission, let POST attempt proceed.
  }
}
const LOCAL_ENV_PATH = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '../../.env.local'
);

/**
 * On local Node dev servers (not Vercel serverless), read GOOGLE_SHEETS_* straight
 * from .env.local on each submission so editing .env.local never requires
 * restarting port 3001. On Vercel / production, process.env is used as-is.
 */
function getSheetsCredentials() {
  let scriptUrl = process.env.GOOGLE_SHEETS_SCRIPT_URL || '';
  let secret = process.env.GOOGLE_SHEETS_SECRET || '';

  const isLocal = !process.env.VERCEL && process.env.NODE_ENV !== 'production';
  if (isLocal) {
    try {
      const raw = fs.readFileSync(LOCAL_ENV_PATH, 'utf8');
      const pick = (key) => {
        const m = raw.match(new RegExp(`^\\s*${key}\\s*=\\s*(.*)\\s*$`, 'm'));
        return m ? m[1].trim().replace(/^['"]|['"]$/g, '') : '';
      };
      scriptUrl = pick('GOOGLE_SHEETS_SCRIPT_URL') || scriptUrl;
      secret = pick('GOOGLE_SHEETS_SECRET') || secret;
    } catch {
      // Fall back to process.env when .env.local isn't present.
    }
  }

  return { scriptUrl: scriptUrl.trim(), secret: secret.trim() };
}

export async function appendFormSubmission({ formType, data }) {
  const { scriptUrl, secret } = getSheetsCredentials();

  if (!scriptUrl || !secret) {
    throw new Error(
      'Google Sheets integration is not configured. Set GOOGLE_SHEETS_SCRIPT_URL and GOOGLE_SHEETS_SECRET.'
    );
  }

  let url;
  try {
    url = new URL(scriptUrl);
  } catch {
    throw new Error('GOOGLE_SHEETS_SCRIPT_URL is not a valid URL.');
  }

  if (url.protocol !== 'https:') {
    throw new Error('GOOGLE_SHEETS_SCRIPT_URL must use https://');
  }

  await assertScriptVersion(scriptUrl);

  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ token: secret, formType, data }),
    redirect: 'follow',
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });

  const text = await response.text();
  let parsed = null;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new Error(
      `Unexpected response from Google Sheets (HTTP ${response.status}): ${text.slice(0, 200)}`
    );
  }

  if (!response.ok || !parsed || parsed.ok !== true) {
    throw new Error(parsed?.error || `Google Sheets returned HTTP ${response.status}`);
  }

  return parsed;
}
