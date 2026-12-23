import express from 'express';
import { fileURLToPath } from 'url';
import path from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = 3000;
const HOST = '0.0.0.0';

// Parse JSON request bodies up to 12KB
app.use(express.json({ limit: '12kb' }));

// In-memory rate limiting map for contact submissions (IP -> array of timestamps)
const rateLimitMap = new Map();

function cleanInput(val, maxLen) {
  if (typeof val !== 'string') return '';
  // Remove non-printable control characters except standard whitespace
  const sanitized = val.replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '');
  return sanitized.trim().slice(0, maxLen);
}

const ALLOWED_TOPICS = new Set([
  'General inquiry',
  'Technical support / bug report',
  'Feature request',
  'Partnership / collaboration',
  'Feedback about Edsizer'
]);

// Contact form handler matching contact.php behavior
function handleContactSubmission(req, res) {
  const ip = req.ip || req.socket.remoteAddress || 'unknown';
  const now = Date.now();
  const oneHour = 60 * 60 * 1000;

  // Rate limit cleanup and check: max 5 submissions per hour
  const timestamps = (rateLimitMap.get(ip) || []).filter(t => now - t < oneHour);
  if (timestamps.length >= 5) {
    return res.status(429).json({
      ok: false,
      message: 'Too many messages were sent from this connection. Please wait before trying again.'
    });
  }

  const body = req.body || {};
  const name = cleanInput(body.name, 100);
  const email = cleanInput(body.email, 160);
  let topic = cleanInput(body.topic, 80);
  const message = cleanInput(body.message, 3000);
  const website = cleanInput(body.website, 200);

  // Honeypot check
  if (website !== '') {
    return res.status(422).json({
      ok: false,
      message: 'The form could not be accepted. Please review it and try again.'
    });
  }

  // Email format & required fields check
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!name || !message || !emailRegex.test(email)) {
    return res.status(422).json({
      ok: false,
      message: 'Please provide a valid name, email address and message.'
    });
  }

  if (!ALLOWED_TOPICS.has(topic)) {
    topic = 'General inquiry';
  }

  // This Node server has no configured mail transport. Never report success
  // or log personal message contents when no delivery provider is available.
  timestamps.push(now);
  rateLimitMap.set(ip, timestamps);

  return res.status(503).json({
    ok: false,
    message: 'Email delivery is not configured on this server. Please use your email application or contact edsizer23tech@gmail.com directly.'
  });
}

app.post('/contact.php', handleContactSubmission);
app.post('/api/contact', handleContactSubmission);

// Serve static assets from project root
app.use(express.static(__dirname, {
  setHeaders: (res, filePath) => {
    // Avoid blocking iframe previews in AI Studio
    res.removeHeader('X-Frame-Options');
    if (filePath.endsWith('.html') || filePath.endsWith('sw.js') || filePath.endsWith('manifest.json')) {
      res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
    }
  }
}));

// Fallback to index.html for SPA navigation
app.use((req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

app.listen(PORT, HOST, () => {
  console.log(`Edsizer server running at http://${HOST}:${PORT}`);
});
