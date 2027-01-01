import express, { type Request, type Response } from 'express';
import dotenv from 'dotenv';
import path from 'path';
import fs from 'fs';
import { GoogleGenAI } from '@google/genai';
import { z } from 'zod';
import { createServer as createViteServer } from 'vite';

dotenv.config();

const app = express();
app.use(express.json({ limit: '1mb' }));

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

function getGeminiApiKey(): string | null {
  const key = process.env.GEMINI_API_KEY?.trim();
  if (!key || key === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return key;
}

const aiRequestSchema = z.object({
  mode: z.enum([
    'practice_questions',
    'worksheet',
    'lesson_plan',
    'learning_activities',
    'quiz_questions',
    'performance_summary',
    'remedial_plan',
  ]),
  subject: z.string().min(1).max(120),
  gradeLevel: z.string().min(1).max(60),
  topic: z.string().min(1).max(200),
  difficulty: z.enum(['easy', 'medium', 'hard']).default('medium'),
  questionType: z.string().max(60).optional(),
  count: z.number().int().min(1).max(20).optional().default(5),
  studentContext: z.string().max(3000).optional(),
});

const MODE_LABELS: Record<string, string> = {
  practice_questions: 'Latihan Soal Terarah',
  worksheet: 'Lembar Kerja Siswa (Worksheet)',
  lesson_plan: 'Rencana Pembelajaran (Lesson Plan)',
  learning_activities: 'Ide Aktivitas Belajar Kreatif',
  quiz_questions: 'Soal Kuis & Kunci Jawaban',
  performance_summary: 'Ringkasan Evaluasi Performa Siswa',
  remedial_plan: 'Rencana Pembelajaran Remedial',
};

const DIFFICULTY_LABELS: Record<string, string> = {
  easy: 'Mudah (Dasar)',
  medium: 'Sedang (Menengah)',
  hard: 'Sulit (Pengayaan / HOTS)',
};

// Check AI service configuration status (does not expose the key)
app.get('/api/ai/status', (_req: Request, res: Response) => {
  res.json({
    configured: Boolean(getGeminiApiKey()),
  });
});

// Secure server-side Gemini Interactions API endpoint
app.post('/api/ai/generate', async (req: Request, res: Response) => {
  const apiKey = getGeminiApiKey();
  if (!apiKey) {
    res.status(503).json({
      error:
        'Asisten AI belum dikonfigurasi karena kredensial GEMINI_API_KEY belum tersedia di server. Silakan atur melalui panel Settings > Secrets.',
    });
    return;
  }

  const parsed = aiRequestSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      error: 'Data permintaan tidak valid.',
      details: parsed.error.flatten().fieldErrors,
    });
    return;
  }

  const { mode, subject, gradeLevel, topic, difficulty, questionType, count, studentContext } = parsed.data;

  const systemInstruction = [
    'Anda adalah asisten pendidik profesional untuk platform les privat "Belajarin" (Tagline: Belajar. Bertumbuh. Bersinar.).',
    'Selalu jawab dalam Bahasa Indonesia yang hangat, rapi, terstruktur, elegan, dan mudah langsung dipakai oleh tutor privat.',
    'Gunakan heading markdown yang bersih, poin bernomor yang jelas, serta sertakan kunci jawaban atau rubrik evaluasi bila relevan.',
    'Sesuaikan kedalaman materi dengan jenjang kelas siswa Indonesia (SD, SMP, SMA).',
  ].join(' ');

  const promptParts = [
    `Tugas: Buat ${MODE_LABELS[mode] || mode}`,
    `Mata Pelajaran: ${subject}`,
    `Jenjang / Kelas: ${gradeLevel}`,
    `Topik: ${topic}`,
    `Tingkat Kesulitan: ${DIFFICULTY_LABELS[difficulty]}`,
  ];

  if (questionType && ['practice_questions', 'quiz_questions', 'worksheet'].includes(mode)) {
    promptParts.push(`Jenis Soal: ${questionType}`);
    promptParts.push(`Jumlah Soal: ${count}`);
  }
  if (studentContext && studentContext.trim()) {
    promptParts.push(`Konteks / Catatan Performa Siswa:\n${studentContext.trim()}`);
  }

  promptParts.push(
    'Susun hasil secara lengkap, praktis, siap disalin ke materi atau kuis Belajarin, tanpa basa-basi pembuka yang panjang.',
  );

  try {
    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input: promptParts.join('\n'),
      system_instruction: systemInstruction,
      store: false,
    });

    const outputText = interaction.output_text?.trim();
    if (!outputText) {
      res.status(502).json({
        error: 'Model tidak mengembalikan teks. Silakan coba ulang dengan topik yang lebih spesifik.',
      });
      return;
    }

    res.json({
      result: outputText,
      mode,
      subject,
      gradeLevel,
      topic,
    });
  } catch (err: unknown) {
    console.error('Gemini API error:', err);
    const msg = err instanceof Error ? err.message : 'Gagal menghubungi layanan AI.';
    if (msg.includes('403') || msg.includes('PERMISSION_DENIED') || msg.includes('API_KEY_INVALID')) {
      res.status(502).json({
        error: 'Kunci API Gemini tidak valid atau belum memiliki akses. Periksa pengaturan di panel Settings > Secrets.',
      });
      return;
    }
    if (msg.includes('429') || msg.includes('RESOURCE_EXHAUSTED')) {
      res.status(429).json({
        error: 'Batas kuota layanan AI sedang penuh. Silakan coba beberapa saat lagi.',
      });
      return;
    }
    res.status(500).json({ error: 'Terjadi kesalahan saat memproses permintaan AI.' });
  }
});

// Health endpoint
app.get('/api/health', (_req: Request, res: Response) => {
  res.json({ ok: true });
});

async function startServer() {
  if (!isProduction) {
    // Serve a clean no-WebSocket /@vite/client shim because HMR is disabled behind the preview proxy.
    app.get('/@vite/client', (_req: Request, res: Response) => {
      res.type('application/javascript').send(`
const sheetsMap = new Map();
export function updateStyle(id, content) {
  let style = sheetsMap.get(id);
  if (!style) {
    style = document.createElement('style');
    style.setAttribute('type', 'text/css');
    style.setAttribute('data-vite-dev-id', id);
    document.head.appendChild(style);
    sheetsMap.set(id, style);
  }
  style.textContent = content;
}
export function removeStyle(id) {
  const style = sheetsMap.get(id);
  if (style) {
    document.head.removeChild(style);
    sheetsMap.delete(id);
  }
}
export function createHotContext() {
  return {
    data: {},
    accept() {},
    acceptExports() {},
    dispose() {},
    prune() {},
    invalidate() {},
    on() {},
    off() {},
    send() {},
    decline() {},
  };
}
export function injectQuery(url, queryToInject) {
  if (!url || (url[0] !== '.' && url[0] !== '/')) return url;
  const pathname = url.replace(/[?#].*$/, '');
  const { search, hash } = new URL(url, 'http://vite.dev');
  return pathname + '?' + queryToInject + (search ? '&' + search.slice(1) : '') + (hash || '');
}
export class ErrorOverlay extends HTMLElement {}
`);
    });

    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
        ws: false,
        watch: process.env.DISABLE_HMR === 'true' ? null : {},
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    if (fs.existsSync(distDir)) {
      app.use(
        express.static(distDir, {
          setHeaders(res, filePath) {
            if (filePath.endsWith('sw.js') || filePath.endsWith('registerSW.js')) {
              res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
              res.setHeader('Service-Worker-Allowed', '/');
            } else if (filePath.endsWith('.webmanifest')) {
              res.setHeader('Content-Type', 'application/manifest+json; charset=utf-8');
              res.setHeader('Cache-Control', 'no-cache');
            }
          },
        }),
      );
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Belajarin server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start Belajarin server:', err);
  process.exit(1);
});
