import express, { Request, Response } from 'express';
import dotenv from 'dotenv';
import path from 'path';
import fs from 'fs';
import http from 'http';
import { spawn, ChildProcess } from 'child_process';
import { GoogleGenAI, ThinkingLevel } from '@google/genai';

dotenv.config();

const PORT = 3000;
const METRO_PORT = 3001;
const isProd = process.env.NODE_ENV === 'production';

interface AssistantRequestBody {
  language: 'fr' | 'sw';
  stepIndex: number;
  questionKey: string;
  userAnswer: string;
  farmerName?: string;
  collectedContext: Record<string, string | number | undefined>;
}

const app = express();
app.use(express.json({ limit: '1mb' }));

// CORS headers for Expo Go mobile clients calling the backend API
app.use((req, res, next) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') {
    res.sendStatus(204);
    return;
  }
  next();
});

app.get('/api/health', (_req: Request, res: Response) => {
  res.json({ ok: true, service: 'mkulima-pay-api' });
});

app.post('/api/assistant', async (req: Request, res: Response) => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    res.status(503).json({
      error: 'GEMINI_API_KEY non configurée côté serveur.',
      fallback: true,
    });
    return;
  }

  const body = req.body as AssistantRequestBody;
  if (!body || typeof body.userAnswer !== 'string' || typeof body.stepIndex !== 'number') {
    res.status(400).json({ error: 'Requête invalide.' });
    return;
  }

  try {
    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });

    const langLabel = body.language === 'sw' ? 'Kiswahili (RDC/Est-Afrique)' : 'Français simple et direct';
    const systemInstruction =
      `Tu es un conseiller agricole pratique de Mkulima Pay en République Démocratique du Congo. ` +
      `Réponds en ${langLabel}. ` +
      `Style : court (1 à 2 phrases max), concret, utile à un agriculteur. ` +
      `Interdictions strictes : aucun emoji, aucune mention d'intelligence artificielle ou de magie, ` +
      `aucun slogan marketing creux. Confirme brièvement la réponse reçue puis introduis naturellement la prochaine étape si stepIndex < 7, sinon annonce que le dossier est prêt pour l'évaluation.`;

    const prompt = [
      `Agriculteur: ${body.farmerName ?? 'Producteur'}`,
      `Étape complétée: ${body.stepIndex + 1} sur 8 (${body.questionKey})`,
      `Réponse donnée: ${body.userAnswer}`,
      `Données déjà collectées: ${JSON.stringify(body.collectedContext)}`,
    ].join('\n');

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: prompt,
      config: {
        systemInstruction,
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      },
    });

    const replyText = response.text?.trim();
    if (!replyText) {
      res.status(502).json({ error: 'Réponse vide du service.', fallback: true });
      return;
    }

    res.json({ reply: replyText, source: 'gemini' });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Erreur inconnue';
    console.error('Gemini assistant error:', message);
    res.status(500).json({ error: message, fallback: true });
  }
});

const distDir = path.resolve(process.cwd(), 'dist');

if (isProd && fs.existsSync(path.join(distDir, 'index.html'))) {
  app.use(express.static(distDir));
  app.get('*', (_req: Request, res: Response) => {
    res.sendFile(path.join(distDir, 'index.html'));
  });
} else {
  // Development mode: start Expo Metro web bundler on port 3001 and proxy requests
  let metroProcess: ChildProcess | null = null;
  let metroReady = false;

  const startMetro = () => {
    metroProcess = spawn(
      'npx',
      ['expo', 'start', '--web', '--port', String(METRO_PORT)],
      {
        cwd: process.cwd(),
        env: {
          ...process.env,
          CI: '1',
          BROWSER: 'none',
          EXPO_NO_TELEMETRY: '1',
        },
        stdio: ['ignore', 'pipe', 'pipe'],
      }
    );

    metroProcess.stdout?.on('data', (chunk: Buffer) => {
      const text = chunk.toString();
      if (text.includes('Web is waiting on') || text.includes(`localhost:${METRO_PORT}`) || text.includes('Bundled')) {
        metroReady = true;
      }
      process.stdout.write(`[expo] ${text}`);
    });

    metroProcess.stderr?.on('data', (chunk: Buffer) => {
      process.stderr.write(`[expo] ${chunk.toString()}`);
    });

    metroProcess.on('exit', (code) => {
      console.log(`Expo Metro exited with code ${code}`);
      metroReady = false;
    });
  };

  startMetro();

  const cleanup = () => {
    if (metroProcess && !metroProcess.killed) {
      metroProcess.kill('SIGTERM');
    }
    process.exit(0);
  };
  process.on('SIGINT', cleanup);
  process.on('SIGTERM', cleanup);

  app.use((req: Request, res: Response) => {
    const proxyReq = http.request(
      {
        hostname: '127.0.0.1',
        port: METRO_PORT,
        path: req.originalUrl,
        method: req.method,
        headers: {
          ...req.headers,
          host: `127.0.0.1:${METRO_PORT}`,
        },
      },
      (proxyRes) => {
        metroReady = true;
        res.writeHead(proxyRes.statusCode ?? 200, proxyRes.headers);
        proxyRes.pipe(res, { end: true });
      }
    );

    proxyReq.on('error', () => {
      if (fs.existsSync(path.join(distDir, 'index.html'))) {
        const filePath = path.join(distDir, req.path === '/' ? 'index.html' : req.path);
        if (fs.existsSync(filePath) && fs.statSync(filePath).isFile()) {
          res.sendFile(filePath);
          return;
        }
        res.sendFile(path.join(distDir, 'index.html'));
        return;
      }
      res.status(503).setHeader('Content-Type', 'text/html; charset=utf-8').send(
        `<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta http-equiv="refresh" content="2"><title>Mkulima Pay</title><style>body{margin:0;background:#06130D;color:#F4F8F4;font-family:system-ui,sans-serif;display:flex;align-items:center;justify-content:center;height:100vh;flex-direction:column;gap:12px}h1{font-size:20px;margin:0;color:#16C94A}p{font-size:14px;color:#A8B6AE;margin:0}</style></head><body><h1>Mkulima Pay</h1><p>${metroReady ? 'Chargement...' : 'Démarrage du serveur Expo...'}</p></body></html>`
      );
    });

    req.pipe(proxyReq, { end: true });
  });
}

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Mkulima Pay server listening on http://0.0.0.0:${PORT}`);
});
