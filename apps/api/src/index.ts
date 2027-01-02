import cors from 'cors';
import express from 'express';
import { env } from './config/env.js';
import { errorHandler } from './middleware/errorHandler.js';
import { AuthStore } from './modules/auth/authStore.js';
import { createAuthMiddleware } from './modules/auth/middleware.js';
import { createAuthRouter } from './modules/auth/routes.js';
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
    credentials: true,
  }),
);
app.use(express.json({ limit: '5mb' }));

const authStore = new AuthStore();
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
  aiProvider:
    storedSettings.provider === 'groq' || storedSettings.provider === 'gemini'
      ? storedSettings.provider
      : env.aiProvider,
});

app.use(
  '/api',
  createAuthRouter(authStore, {
    enabled: env.enableAuth,
    sessionTtlMs: env.sessionTtlHours * 60 * 60 * 1000,
    secureCookie: env.authCookieSecure,
  }),
);
app.use('/api', createAuthMiddleware(authStore, { enabled: env.enableAuth }));
app.use('/api', createVaultRouter(vaultStore, ragSystem, pageStore, stickyNoteStore, createdNoteStore));
app.use('/api', createNotesRouter(vaultStore, pageStore, ragSystem, createdNoteStore));
app.use(
  '/api',
  createSettingsRouter(ragSystem, {
    geminiApiKey: env.geminiApiKey,
    groqApiKey: env.groqApiKey,
  }),
);

// Centralized error handler
app.use(errorHandler);

app.listen(env.port, env.host, () => {
  const aiLabel = !ragSystem.aiEnabled
    ? 'Heading Parser (set GROQ_API_KEY or GEMINI_API_KEY for AI graph)'
    : ragSystem.activeProvider === 'groq'
      ? `Groq (${ragSystem.groqModel})`
      : `Gemini (${ragSystem.geminiModel})`;
  console.log(
    `Knowledge Vault API running at http://${env.host}:${env.port} (Vector Store: ${ragSystem.vectorStore.name}, Graph: ${aiLabel})`,
  );
});
