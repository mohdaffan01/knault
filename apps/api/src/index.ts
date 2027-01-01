import cors from 'cors';
import express from 'express';
import { env } from './config/env.js';
import { errorHandler } from './middleware/errorHandler.js';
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
      // Allow same-origin/CLI requests (no Origin), configured web origin, and
      // "null" origin only when explicitly opted in (e.g. Electron file:// renderer).
      if (
        !origin ||
        origin === env.corsOrigin ||
        (origin === 'null' && env.allowNullOrigin)
      ) {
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
  ollamaBaseUrl: storedSettings.ollamaBaseUrl || env.ollamaBaseUrl,
  ollamaModel: storedSettings.ollamaModel || env.ollamaModel,
  aiProvider: storedSettings.provider || env.aiProvider,
});

app.use('/api', createVaultRouter(vaultStore, ragSystem, pageStore, stickyNoteStore, createdNoteStore));
app.use('/api', createNotesRouter(vaultStore, pageStore, ragSystem, createdNoteStore));
app.use(
  '/api',
  createSettingsRouter(ragSystem, {
    geminiApiKey: env.geminiApiKey,
    groqApiKey: env.groqApiKey,
    ollamaBaseUrl: env.ollamaBaseUrl,
    ollamaModel: env.ollamaModel,
  }),
);

// Centralized error handler
app.use(errorHandler);

app.listen(env.port, env.host, () => {
  const aiLabel = !ragSystem.aiEnabled
    ? 'Heading Parser (set GROQ_API_KEY, GEMINI_API_KEY, or OLLAMA_BASE_URL for AI graph)'
    : ragSystem.activeProvider === 'ollama'
      ? `Ollama (${ragSystem.ollamaModel} @ ${ragSystem.ollamaBaseUrl})`
      : ragSystem.activeProvider === 'groq'
        ? `Groq (${ragSystem.groqModel})`
        : `Gemini (${ragSystem.geminiModel})`;
  console.log(
    `Knowledge Vault API running at http://${env.host}:${env.port} (Vector Store: ${ragSystem.vectorStore.name}, Graph: ${aiLabel})`,
  );
});
