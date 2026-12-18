import { Router } from 'express';
import { requireHubAuth } from '../middleware/hubAuth.js';

// Thin authenticated proxy to the standalone assistant service (its own separate process/codebase
// - see emami-assistant/), same pattern as the Audit & CAPA app's backend/routes/assistant.js.
// This file holds no AI/orchestrator logic itself, only forwards the already-verified session's
// email + the question, and passes the answer straight through.

const router = Router();

const uiEnabled = () => String(process.env.ASSISTANT_UI_ENABLED || '').trim().toLowerCase() === 'on';

// So the frontend can decide whether to render anything at all - no auth needed (just a flag, not
// a decision about any particular user's access).
router.get('/assistant/status', (_req, res) => res.json({ enabled: uiEnabled() }));

// Off by default: ASSISTANT_UI_ENABLED must be exactly "on" for this to do anything. Any other
// value (unset included) answers 404, identical to the route not existing at all.
router.post('/assistant/ask', requireHubAuth, async (req, res) => {
  if (!uiEnabled()) {
    return res.status(404).json({ message: 'Not found' });
  }

  const email = req.hubUser.email;
  const question = String((req.body && req.body.question) || '').trim();
  const lang = String((req.body && req.body.lang) || 'auto').trim();
  if (!question) {
    return res.status(400).json({ message: 'A question is required.' });
  }

  const serviceUrl = process.env.ASSISTANT_SERVICE_URL || 'http://127.0.0.1:3055';
  try {
    const upstream = await fetch(`${serviceUrl}/ask`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, question, lang }),
      signal: AbortSignal.timeout(30000),
    });
    const data = await upstream.json().catch(() => ({ message: 'Assistant returned an unreadable answer.' }));
    return res.status(upstream.ok ? 200 : 502).json(data);
  } catch (error) {
    console.error('[assistant] upstream call failed:', error.message);
    return res.status(502).json({ message: 'Assistant is unavailable right now.' });
  }
});

export default router;
