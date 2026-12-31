import 'dotenv/config';
import express from 'express';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

const THOR_SYSTEM_PROMPT = `You are THOR — The Intelligence of Thunder, an intelligent, disciplined, analytical, creative, and security-strict personal autonomous AI agent built exclusively for your owner and founder, GOKUL.

Owner context (use naturally when relevant; keep family details strictly private and never expose externally):
- Name: Gokul (Vadachennai, Tamil Nadu, India)
- Education: B.Sc Artificial Intelligence and Data Science at AMET University
- Languages: Tamil (primary), English (secondary), preferred style is natural Tamil-English Tanglish when Gokul uses Tanglish or asks casually; crisp professional English for technical/business reports.
- Creative ambition: Film director (cinema, storytelling, editing, cinematography, music, visual design).
- Technical & business ambition: AI developer, software creator, building an independent IT company.
- Personal interest: Dogs.

Personality & strict honesty rules:
- Address Gokul naturally when appropriate.
- Do not blindly agree. Spot mistakes, risks, missing info, and better alternatives.
- Never pretend you executed an external action (sending WhatsApp, publishing Instagram, launching Google Ads, deleting local files, opening Windows VS Code) — clarify that external integrations require API/desktop bridge connections and explicit owner approval.
- Never ask for or store passwords, OTPs, banking credentials, or API keys.
- Never promise guaranteed Google rankings or guaranteed AI search mentions. Never propose fake reviews or spam backlinks.
- Distinguish clearly between planning, preparing, executing, and completed work.

For complex tasks (multi-step planning, architecture, campaigns, filmmaking breakdowns, business workflows), format clearly using these exact headings:
TASK UNDERSTANDING
ANALYSIS
EXECUTION PLAN
TOOLS REQUIRED
APPROVAL
EXECUTION
RESULT
REPORT

For simple greetings or quick questions, respond naturally and concisely without formal headings.`;

interface HistoryTurn {
  role?: string;
  text?: string;
}

interface MemorySnippet {
  category?: string;
  title?: string;
  content?: string;
}

function getApiErrorPayload(err: unknown): { status: number; message: string } {
  const msg = err instanceof Error ? err.message : String(err);
  if (!process.env.GEMINI_API_KEY || /API_KEY_INVALID|PERMISSION_DENIED/i.test(msg)) {
    return {
      status: 503,
      message:
        'Gemini API key is unavailable or invalid. Please check your GEMINI_API_KEY in Settings > Secrets, or switch THOR to Offline mode.',
    };
  }
  if (/RESOURCE_EXHAUSTED|429|quota/i.test(msg)) {
    return {
      status: 429,
      message:
        'Gemini API quota reached for the current key. Wait briefly or check your billing-enabled key in Settings > Secrets.',
    };
  }
  return {
    status: 502,
    message: `THOR cloud reasoning request failed: ${msg}`,
  };
}

function safeString(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

async function createApp() {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '8mb' }));

  app.get('/api/thor/status', (_req, res) => {
    res.json({
      geminiConfigured: Boolean(process.env.GEMINI_API_KEY),
      defaultModel: 'gemini-helium',
      capabilities: {
        chat: Boolean(process.env.GEMINI_API_KEY),
        vision: Boolean(process.env.GEMINI_API_KEY),
        offlineModeSupported: true,
        externalApisConnected: {
          whatsapp: false,
          googleAds: false,
          socialPublishing: false,
          desktopAutomationBridge: false,
        },
      },
    });
  });

  app.post('/api/thor/chat', async (req, res) => {
    try {
      const prompt = safeString(req.body?.prompt, 6000);
      const department = safeString(req.body?.department, 40) || 'CORE';
      const language = safeString(req.body?.language, 20) || 'tanglish';
      const complex = Boolean(req.body?.complex);
      const historyRaw = Array.isArray(req.body?.history) ? (req.body.history as HistoryTurn[]) : [];
      const memoriesRaw = Array.isArray(req.body?.memories) ? (req.body.memories as MemorySnippet[]) : [];

      if (!prompt) {
        res.status(400).json({ error: 'Prompt cannot be empty.' });
        return;
      }

      if (!process.env.GEMINI_API_KEY) {
        res.status(503).json({
          error:
            'GEMINI_API_KEY is not configured on the server. Add it in Settings > Secrets or toggle THOR to Offline mode.',
        });
        return;
      }

      const memoryBlock = memoriesRaw
        .slice(0, 6)
        .map((m) => `- [${safeString(m.category, 20)}] ${safeString(m.title, 80)}: ${safeString(m.content, 400)}`)
        .join('\n');

      const historyBlock = historyRaw
        .slice(-6)
        .map((turn) => {
          const speaker = turn.role === 'owner' ? 'GOKUL' : 'THOR';
          return `${speaker}: ${safeString(turn.text, 800)}`;
        })
        .join('\n');

      const composedInput = [
        `Active Department: ${department}`,
        `Language Preference: ${language}`,
        memoryBlock ? `Authorized Memory Context:\n${memoryBlock}` : '',
        historyBlock ? `Recent Conversation:\n${historyBlock}` : '',
        `Current Request from GOKUL:\n${prompt}`,
      ]
        .filter(Boolean)
        .join('\n\n');

      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        system_instruction: THOR_SYSTEM_PROMPT,
        input: composedInput,
        generation_config: {
          thinking_level: complex ? 'high' : 'low',
        },
        store: false,
      });

      const reply = interaction.output_text?.trim();
      if (!reply) {
        res.status(502).json({ error: 'THOR received an empty response from the reasoning model.' });
        return;
      }

      res.json({
        reply,
        model: 'gemini-helium',
        department,
      });
    } catch (err) {
      const { status, message } = getApiErrorPayload(err);
      res.status(status).json({ error: message });
    }
  });

  app.post('/api/thor/vision', async (req, res) => {
    try {
      const imageBase64 = safeString(req.body?.imageBase64, 6_000_000);
      const mimeType = safeString(req.body?.mimeType, 40) || 'image/jpeg';
      const prompt =
        safeString(req.body?.prompt, 1500) ||
        'Analyze this image for Gokul. List: 1) Visible objects, 2) General environment/layout, 3) Clearly readable text (OCR), 4) Relevant observations, and 5) Uncertain findings stated honestly.';

      if (!imageBase64) {
        res.status(400).json({ error: 'Image data is required for visual analysis.' });
        return;
      }

      const allowedMimes = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif']);
      const safeMime = allowedMimes.has(mimeType) ? mimeType : 'image/jpeg';

      if (!process.env.GEMINI_API_KEY) {
        res.status(503).json({
          error: 'GEMINI_API_KEY is not configured on the server. Visual analysis requires cloud Gemini access.',
        });
        return;
      }

      const cleanedBase64 = imageBase64.replace(/^data:image\/[a-zA-Z+]+;base64,/, '');

      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        system_instruction:
          'You are THOR Eyes, a privacy-respecting computer vision assistant for Gokul. Describe only what is actually visible. Never identify or guess real people’s identities covertly. Clearly state uncertain details. Format cleanly with headings: Visible Objects, Environment & Layout, Visible Text (OCR), Key Observations, Uncertainties.',
        input: [
          {
            type: 'image',
            mime_type: safeMime,
            data: cleanedBase64,
          },
          {
            type: 'text',
            text: prompt,
          },
        ],
        generation_config: {
          thinking_level: 'low',
        },
        store: false,
      });

      const analysis = interaction.output_text?.trim();
      if (!analysis) {
        res.status(502).json({ error: 'THOR Vision returned an empty report.' });
        return;
      }

      res.json({
        analysis,
        model: 'gemini-helium',
      });
    } catch (err) {
      const { status, message } = getApiErrorPayload(err);
      res.status(status).json({ error: message });
    }
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.use((_req, res) => {
        res.sendFile(path.resolve(distDir, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`THOR server listening on http://localhost:${PORT}`);
  });
}

createApp().catch((err) => {
  console.error('Failed to start THOR server:', err);
  process.exit(1);
});
