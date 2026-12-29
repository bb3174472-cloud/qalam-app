import 'dotenv/config';
import express from 'express';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProduction = process.env.NODE_ENV === 'production';

// Shared Gemini client initialized strictly server-side
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

const ACTION_PROMPTS: Record<string, string> = {
  proofread:
    'Proofread the text below. Fix grammar, spelling, punctuation, and spacing errors while keeping the original language (Arabic or English), tone, and meaning. Return ONLY the corrected text with no commentary or markdown fences.',
  rewrite_formal:
    'Rewrite the text below in a clear, polished, formal professional tone suitable for a business or academic document. Keep the same language (Arabic or English). Return ONLY the rewritten text.',
  summarize:
    'Provide a concise, well-structured summary of the text below in the same language (Arabic or English). Use short bullet points if helpful. Return ONLY the summary.',
  translate_ar:
    'Translate the text below into natural, fluent Modern Standard Arabic (فصحى). Preserve paragraph breaks and tone. Return ONLY the Arabic translation.',
  translate_en:
    'Translate the text below into clear, natural, professional English. Preserve paragraph breaks and tone. Return ONLY the English translation.',
  tashkeel:
    'Add accurate Arabic diacritics (التشكيل الكامل الصحيح) to the Arabic text below while keeping all words unchanged. If the text contains English, leave English words untouched. Return ONLY the diacritized text.',
  expand:
    'Continue and thoughtfully expand upon the text below by adding supporting detail and smooth transitions, keeping the same language (Arabic or English), style, and voice. Return ONLY the expanded text.',
  custom:
    'Follow the user instruction carefully for the provided document text. Keep your response ready to insert directly into a word processor document (no conversational preamble).',
};

async function createServer() {
  const app = express();
  app.use(express.json({ limit: '10mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      aiConfigured: Boolean(process.env.GEMINI_API_KEY),
    });
  });

  app.post('/api/ai/assist', async (req, res) => {
    try {
      if (!process.env.GEMINI_API_KEY) {
        return res.status(503).json({
          error:
            'The writing assistant is not configured on this server. Offline editing continues to work normally.',
        });
      }

      const { action, text, instruction, language } = req.body ?? {};
      if (typeof action !== 'string' || !ACTION_PROMPTS[action]) {
        return res.status(400).json({ error: 'Invalid assistant action.' });
      }
      if (typeof text !== 'string' || text.trim().length === 0) {
        return res.status(400).json({ error: 'Please provide or select text first.' });
      }
      if (text.length > 24000) {
        return res.status(400).json({ error: 'Text exceeds the 24,000 character limit.' });
      }

      const cleanInstruction =
        typeof instruction === 'string' ? instruction.trim().slice(0, 1000) : '';
      const langHint =
        language === 'ar'
          ? 'The user interface is in Arabic.'
          : 'The user interface is in English.';

      const prompt =
        action === 'custom'
          ? `Instruction: ${cleanInstruction || 'Improve clarity and flow.'}\n\nDocument text:\n${text}`
          : `${ACTION_PROMPTS[action]}\n\nText:\n${text}`;

      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        input: prompt,
        system_instruction: `You are a precise bilingual (Arabic & English) editorial writing assistant inside a word processor. ${langHint} Output clean plain prose or simple paragraphs without surrounding quotes, code blocks, or introductory chatter.`,
        store: false,
      });

      const result = interaction.output_text?.trim();
      if (!result) {
        return res.status(502).json({
          error: 'The assistant returned an empty response. Please try again.',
        });
      }

      return res.json({ result });
    } catch (err: unknown) {
      console.error('[/api/ai/assist] Error:', err);
      const message =
        err instanceof Error ? err.message : 'Unable to reach the writing assistant.';
      const status =
        message.includes('429') || message.includes('RESOURCE_EXHAUSTED')
          ? 429
          : message.includes('403') || message.includes('API_KEY_INVALID')
            ? 403
            : 502;
      return res.status(status).json({ error: message });
    }
  });

  app.post('/api/ai/ocr', async (req, res) => {
    try {
      if (!process.env.GEMINI_API_KEY) {
        return res.status(503).json({
          error:
            'OCR service is not configured on this server. Connect online or enter text manually.',
          code: 'NOT_CONFIGURED',
        });
      }

      const { imageData, mimeType, language } = req.body ?? {};
      if (typeof imageData !== 'string' || imageData.trim().length < 20) {
        return res.status(400).json({ error: 'Valid image data is required.' });
      }

      const allowedMimes = ['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif'];
      const cleanMime =
        typeof mimeType === 'string' && allowedMimes.includes(mimeType.toLowerCase())
          ? mimeType.toLowerCase()
          : 'image/jpeg';

      // Strip optional data URL prefix
      const base64Data = imageData.includes(',')
        ? imageData.slice(imageData.indexOf(',') + 1)
        : imageData;

      const langInstruction =
        language === 'ar'
          ? 'The document is likely in Arabic and/or English. Preserve exact Arabic spelling, RTL wording, numbers, and line breaks.'
          : 'Preserve exact English and/or Arabic spelling, punctuation, numbers, and paragraph breaks.';

      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        input: [
          {
            type: 'image',
            mime_type: cleanMime,
            data: base64Data,
          },
          {
            type: 'text',
            text: `Extract all visible text from this image accurately and verbatim. ${langInstruction} Do not add commentary, descriptions, headers, or markdown code fences. Return ONLY the extracted text.`,
          },
        ],
        system_instruction:
          'You are a high-accuracy bilingual (Arabic & English) OCR engine. Output only the literal text transcribed from the image preserving paragraphs and lists.',
        store: false,
      });

      const extracted = interaction.output_text?.trim() || '';
      if (!extracted) {
        return res.status(200).json({
          text: '',
          message: 'No readable text was found in this image.',
        });
      }

      return res.json({ text: extracted });
    } catch (err: unknown) {
      console.error('[/api/ai/ocr] Error:', err);
      const message = err instanceof Error ? err.message : 'Unable to process image OCR.';
      const status =
        message.includes('429') || message.includes('RESOURCE_EXHAUSTED')
          ? 429
          : message.includes('403') || message.includes('API_KEY_INVALID')
            ? 403
            : 502;
      return res.status(status).json({ error: message });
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
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found. Run npm run build first.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Qalam server listening on http://localhost:${PORT}`);
  });
}

createServer().catch((err) => {
  console.error('Failed to start Qalam server:', err);
  process.exit(1);
});
