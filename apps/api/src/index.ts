import cors from 'cors';
import express from 'express';
import type { NextFunction, Request, Response } from 'express';
import { env } from './config/env.js';
import { createVaultRouter } from './modules/documents/routes.js';
import { PageStore } from './modules/graph/pageStore.js';
import { StickyNoteStore } from './modules/graph/stickyNoteStore.js';
import { VaultStore } from './modules/graph/vaultStore.js';
import { CreatedNoteStore } from './modules/notes/noteStore.js';
import { createNotesRouter } from './modules/notes/routes.js';
import {
  createSettingsRouter,
  loadStoredSettings,
} from './modules/settings/routes.js';
import { RagSystem } from './rag/index.js';

const app = express();

app.use(
  cors({
    origin: (origin, callback) => {
      // Allow Electron file:// requests (no Origin or "null") and configured web origin
      if (!origin || origin === 'null' || origin === env.corsOrigin) {
        callback(null, true);
        return;
      }
      callback(null, false);
    },
  }),
);
app.use(express.json({ limit: '5mb' }));

const vaultStore = new VaultStore();
const pageStore = new PageStore();
const stickyNoteStore = new StickyNoteStore();
const createdNoteStore = new CreatedNoteStore();
const storedSettings = loadStoredSettings();
const ragSystem = new RagSystem({
  mode: env.vectorStore,
  chromaUrl: env.chromaUrl,
  collectionName: env.chromaCollection,
  geminiApiKey: storedSettings.geminiApiKey || env.geminiApiKey,
  geminiModel: env.geminiModel,
  groqApiKey: storedSettings.groqApiKey || env.groqApiKey,
  groqModel: env.groqModel,
  aiProvider: storedSettings.provider || env.aiProvider,
});

app.use('/api', createVaultRouter(vaultStore, ragSystem, pageStore, stickyNoteStore));
app.use('/api', createNotesRouter(vaultStore, pageStore, ragSystem, createdNoteStore));
app.use(
  '/api',
  createSettingsRouter(ragSystem, {
    geminiApiKey: env.geminiApiKey,
    groqApiKey: env.groqApiKey,
  }),
);

// Centralized error handler
app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
  console.error('[API Error]', err.message);
  res.status(400).json({ error: err.message || 'Internal server error' });
});

app.listen(env.port, () => {
  const aiLabel = !ragSystem.aiEnabled
    ? 'Heading Parser (set GROQ_API_KEY or GEMINI_API_KEY for AI graph)'
    : ragSystem.activeProvider === 'groq'
      ? `Groq (${ragSystem.groqModel})`
      : `Gemini (${ragSystem.geminiModel})`;
  console.log(
    `Knowledge Vault API running at http://localhost:${env.port} (Vector Store: ${ragSystem.vectorStore.name}, Graph: ${aiLabel})`,
  );
});
