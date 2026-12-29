import { ApiError, clientIp, readJson, route, send } from '../lib/http.js';
import { contactSubmissionInput, volunteerSubmissionInput } from '../lib/schemas.js';
import { appendFormSubmission } from '../lib/sheets.js';

const WINDOW_MS = 10 * 60 * 1000;
const MAX_REQUESTS = 5;

/**
 * Best-effort per-instance rate limit (resets on serverless cold starts). Works
 * alongside the honeypot and server-side secret token to keep spam low without
 * requiring a database.
 */
const attemptsByIp = new Map();

function isRateLimited(ip) {
  const now = Date.now();

  if (attemptsByIp.size > 5000) {
    for (const [key, times] of attemptsByIp) {
      const recent = times.filter((t) => now - t < WINDOW_MS);
      if (recent.length) attemptsByIp.set(key, recent);
      else attemptsByIp.delete(key);
    }
  }

  const recent = (attemptsByIp.get(ip) || []).filter((t) => now - t < WINDOW_MS);
  if (recent.length >= MAX_REQUESTS) return true;

  recent.push(now);
  attemptsByIp.set(ip, recent);
  return false;
}

export default route(async (req, res) => {
  if ((req.method || 'GET').toUpperCase() !== 'POST') {
    res.setHeader('Allow', 'POST');
    return send(res, 405, { error: 'Method not allowed.' });
  }

  const body = await readJson(req);

  // Honeypot field ("website") is hidden from humans. Bots that fill it get a
  // fake success response, and nothing is written to Google Sheets.
  if (typeof body?.website === 'string' && body.website.trim() !== '') {
    return send(res, 200, { ok: true });
  }

  const ip = clientIp(req).slice(0, 100) || 'unknown';
  if (isRateLimited(ip)) {
    res.setHeader('Retry-After', String(Math.round(WINDOW_MS / 1000)));
    throw new ApiError(429, 'Too many submissions from this network. Please try again in 10 minutes.');
  }

  const formType = body?.formType;
  const rawData = body?.data && typeof body.data === 'object' ? body.data : {};

  let data;
  if (formType === 'contact') {
    data = contactSubmissionInput.parse(rawData);
  } else if (formType === 'volunteer') {
    data = volunteerSubmissionInput.parse(rawData);
  } else {
    throw new ApiError(400, 'Unknown form type.');
  }

  try {
    await appendFormSubmission({ formType, data });
  } catch (error) {
    console.error('[submissions] Failed to write to Google Sheets:', error?.message || error);
    return send(res, 502, {
      error:
        'We could not save your details right now. Please try again in a moment, or email being.sevak@gmail.com.',
    });
  }

  return send(res, 200, { ok: true });
});
