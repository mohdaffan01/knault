import { Router } from 'express';
import type { Request, Response } from 'express';
import multer from 'multer';
import type {
  KnowledgeGraph,
  KnowledgeNode,
  StickyNoteColor,
  VaultDocument,
} from '@knowledge-vault/shared';
import {
  buildGeminiHierarchy,
  buildHeadingGraph,
  consolidateExistingOutline,
  finalizeTree,
  isSupportedDocumentExtension,
  mergeNewBatchIntoExistingGraph,
} from '../../rag/index.js';
import type { ExtractedPage, RagSystem } from '../../rag/index.js';
import { buildNodeContentResponse } from '../graph/contentService.js';
import type { PageStore } from '../graph/pageStore.js';
import type { StickyNoteStore } from '../graph/stickyNoteStore.js';
import type { VaultStore } from '../graph/vaultStore.js';

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 25 * 1024 * 1024, // 25 MB per PDF
    files: 15,
  },
  fileFilter: (_req, file, cb) => {
    const lower = file.originalname.toLowerCase();
    if (lower.endsWith('.ppt')) {
      cb(
        new Error(
          'Legacy .ppt files are not supported directly. Please convert to .pptx or .pdf.',
        ),
      );
      return;
    }
    if (!isSupportedDocumentExtension(file.originalname)) {
      cb(
        new Error(
          'Unsupported file type. Allowed: .pdf, .md, .txt, .docx, .pptx',
        ),
      );
      return;
    }
    cb(null, true);
  },
});

export function createVaultRouter(
  store: VaultStore,
  ragSystem: RagSystem,
  pageStore: PageStore,
  stickyNoteStore: StickyNoteStore,
): Router {
  const router = Router();

  router.get('/health', (_req: Request, res: Response) => {
    res.json({
      status: 'ok',
      embedder: ragSystem.embedder.name,
      vectorStore: ragSystem.vectorStore.name,
      aiEnabled: ragSystem.aiEnabled,
      graphSource: ragSystem.aiEnabled ? 'gemini' : 'heading-parser',
    });
  });

  router.get('/folders', (_req: Request, res: Response) => {
    res.json({ folders: store.listFolders() });
  });

  router.post('/folders', (req: Request, res: Response) => {
    const { name, description } = req.body as { name?: string; description?: string };
    if (!name || !name.trim()) {
      res.status(400).json({ error: 'Folder name is required.' });
      return;
    }
    const folder = store.createFolder({ name, description });
    res.status(201).json({ folder });
  });

  router.delete('/folders/:folderId', async (req: Request, res: Response) => {
    const folderId = String(req.params.folderId);
    const docIds = store.deleteFolder(folderId);
    stickyNoteStore.deleteByFolder(folderId);

    for (const docId of docIds) {
      pageStore.deletePages(docId);
    }

    await Promise.allSettled(
      docIds.map((docId) => ragSystem.vectorStore.deleteByDocument(docId)),
    );

    res.json({ deleted: true, removedDocuments: docIds.length });
  });

  router.post(
    '/folders/:folderId/documents',
    upload.array('files', 15),
    async (req: Request, res: Response) => {
      const folderId = String(req.params.folderId);
      const folder = store.getFolder(folderId);
      if (!folder) {
        res.status(404).json({ error: 'Folder not found.' });
        return;
      }

      const files = (req.files as Express.Multer.File[] | undefined) ?? [];
      if (files.length === 0) {
        res.status(400).json({ error: 'Please upload at least one PDF file.' });
        return;
      }

      const preExistingGraph = store.getGraph(folderId);
      const hadExistingGraph = Boolean(
        preExistingGraph && preExistingGraph.nodes.length > 1,
      );
      const batchNodes: KnowledgeNode[] = [];
      const batchPages: ExtractedPage[] = [];
      const batchDocs: VaultDocument[] = [];
      const results = [];

      for (const file of files) {
        const documentId = `doc-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

        try {
          const ragResult = await ragSystem.processDocument({
            folderId: folder.id,
            folderName: folder.name,
            documentId,
            documentName: file.originalname,
            fileBuffer: file.buffer,
          });

          // Persist every extracted page verbatim for 100%-lossless node content viewing
          pageStore.savePages(documentId, ragResult.pages);

          const doc: VaultDocument = {
            id: documentId,
            folderId: folder.id,
            name: file.originalname,
            size: file.size,
            pageCount: ragResult.pageCount,
            chunkCount: ragResult.chunkCount,
            status: 'ready',
            errorMessage: ragResult.storedInChroma
              ? undefined
              : `Vector store error: ${ragResult.chromaError ?? 'unknown error'}`,
            uploadedAt: new Date().toISOString(),
          };

          if (hadExistingGraph) {
            store.addDocumentAndGraph(folder.id, doc, [], []);
            batchNodes.push(...ragResult.nodes);
            batchPages.push(...ragResult.pages);
            batchDocs.push(doc);
          } else {
            store.addDocumentAndGraph(folder.id, doc, ragResult.nodes, ragResult.edges, {
              source: ragResult.graphSource,
              maxDepth: ragResult.maxDepth,
              totalPages: ragResult.pageCount,
            });
          }

          results.push({
            document: doc,
            storedInChroma: ragResult.storedInChroma,
            chromaError: ragResult.chromaError,
            graphSource: ragResult.graphSource,
            aiError: ragResult.aiError,
            extractedNodes: ragResult.nodes.length - 1,
          });
        } catch (error) {
          const message =
            error instanceof Error ? error.message : 'Failed to process PDF.';
          results.push({
            document: {
              id: documentId,
              folderId: folder.id,
              name: file.originalname,
              size: file.size,
              status: 'failed',
              errorMessage: message,
              uploadedAt: new Date().toISOString(),
            },
            storedInChroma: false,
            error: message,
          });
        }
      }

      // Case 1: Adding new files to a folder that ALREADY has an organized graph ->
      // lock all existing nodes/IDs and attach/group the new batch under ONE branch.
      if (hadExistingGraph && preExistingGraph && batchDocs.length > 0 && batchNodes.length > 0) {
        try {
          const primaryDoc = batchDocs[0];
          const merged = await mergeNewBatchIntoExistingGraph(
            preExistingGraph.nodes,
            preExistingGraph.edges,
            batchNodes,
            batchPages,
            {
              folderId: folder.id,
              folderName: folder.name,
              documentId: primaryDoc.id,
              documentName: primaryDoc.name,
            },
            ragSystem.aiEnabled
              ? {
                  apiKey: ragSystem.activeApiKey,
                  model: ragSystem.activeModel,
                  provider: ragSystem.activeProvider,
                }
              : undefined,
          );
          store.replaceGraph(folder.id, {
            folderId: folder.id,
            folderName: folder.name,
            source: ragSystem.aiEnabled ? 'gemini' : (preExistingGraph.source ?? 'heading-parser'),
            maxDepth: merged.maxDepth,
            totalPages: (preExistingGraph.totalPages ?? 0) + batchPages.length,
            rebuiltAt: new Date().toISOString(),
            nodes: merged.nodes,
            edges: merged.edges,
          });
        } catch (err) {
          console.warn(
            `[Upload] Incremental merge failed: ${err instanceof Error ? err.message : String(err)}`,
          );
        }
      } else {
        // Case 2: Brand-new folder with multiple files -> unify into ONE cohesive tree.
        const updatedFolder = store.getFolder(folderId);
        const currentGraph = store.getGraph(folderId);
        if (
          ragSystem.aiEnabled &&
          updatedFolder &&
          updatedFolder.documents.length > 1 &&
          currentGraph &&
          currentGraph.nodes.length > 1 &&
          results.some((r) => r.document.status === 'ready')
        ) {
          try {
            const allPages = updatedFolder.documents.flatMap((d) =>
              pageStore.getPages(d.id),
            );
            if (allPages.length > 0) {
              const primaryDoc = updatedFolder.documents[0];
              const out = await consolidateExistingOutline(
                currentGraph.nodes,
                allPages,
                {
                  folderId: updatedFolder.id,
                  folderName: updatedFolder.name,
                  documentId: primaryDoc.id,
                  documentName: primaryDoc.name,
                },
                {
                  apiKey: ragSystem.activeApiKey,
                  model: ragSystem.activeModel,
                  provider: ragSystem.activeProvider,
                },
              );
              const finalized = finalizeTree(out.nodes, out.edges, {
                maxChildrenFallback: 10,
              });
              store.replaceGraph(updatedFolder.id, {
                folderId: updatedFolder.id,
                folderName: updatedFolder.name,
                source: 'gemini',
                maxDepth: finalized.maxDepth,
                totalPages: allPages.length || currentGraph.totalPages,
                rebuiltAt: new Date().toISOString(),
                nodes: finalized.nodes,
                edges: finalized.edges,
              });
            }
          } catch (err) {
            console.warn(
              `[Upload] Multi-file consolidation skipped: ${err instanceof Error ? err.message : String(err)}`,
            );
          }
        }
      }

      res.status(201).json({
        folder: store.getFolder(folderId),
        results,
      });
    },
  );

  router.delete(
    '/folders/:folderId/documents/:documentId',
    async (req: Request, res: Response) => {
      const folderId = String(req.params.folderId);
      const documentId = String(req.params.documentId);
      const deleted = store.deleteDocument(folderId, documentId);
      if (!deleted) {
        res.status(404).json({ error: 'Document not found.' });
        return;
      }

      pageStore.deletePages(documentId);
      try {
        await ragSystem.vectorStore.deleteByDocument(documentId);
      } catch {
        // Vector store might be offline during local preview
      }

      res.json({ deleted: true, folder: store.getFolder(folderId) });
    },
  );

  router.get('/folders/:folderId/graph', (req: Request, res: Response) => {
    const folderId = String(req.params.folderId);
    const graph = store.getGraph(folderId);
    if (!graph) {
      res.status(404).json({ error: 'Graph not found for this folder.' });
      return;
    }
    res.json({ graph });
  });

  // 100%-lossless verbatim PDF content for any clicked graph node
  router.get(
    '/folders/:folderId/nodes/:nodeId/content',
    (req: Request, res: Response) => {
      const folderId = String(req.params.folderId);
      const nodeId = String(req.params.nodeId);
      const folder = store.getFolder(folderId);
      const graph = store.getGraph(folderId);

      if (!folder || !graph) {
        res.status(404).json({ error: 'Folder or graph not found.' });
        return;
      }

      const node = graph.nodes.find((n) => n.id === nodeId);
      if (!node) {
        res.status(404).json({ error: 'Node not found.' });
        return;
      }

      const payload = buildNodeContentResponse(node, graph.nodes, folder, pageStore);
      res.json(payload);
    },
  );

  // Browse ANY raw PDF page (1 .. totalPages) directly inside the Explorer
  router.get(
    '/documents/:documentId/pages/:pageNumber',
    (req: Request, res: Response) => {
      const documentId = String(req.params.documentId);
      const pageNumber = Number(req.params.pageNumber);
      const pages = pageStore.getPages(documentId);

      if (pages.length === 0) {
        res.status(404).json({ error: 'No stored pages found for this document.' });
        return;
      }

      const page = pages.find((p) => p.pageNumber === pageNumber);
      if (!page) {
        res.status(404).json({
          error: `Page ${pageNumber} not found (valid range: 1–${pages.length}).`,
        });
        return;
      }

      res.json({
        documentId,
        pageNumber: page.pageNumber,
        totalPages: pages.length,
        text: page.text.replace(/[\uE000-\uF8FF]+/g, '• ').replace(/\u00a0/g, ' '),
      });
    },
  );

  // Rebuild / consolidate an existing folder's graph into 5–10 branches & 4–5+ levels
  router.post(
    '/folders/:folderId/rebuild-graph',
    async (req: Request, res: Response) => {
      const folderId = String(req.params.folderId);
      const folder = store.getFolder(folderId);
      if (!folder) {
        res.status(404).json({ error: 'Folder not found.' });
        return;
      }

      const { mode = 'consolidate' } = (req.body ?? {}) as {
        mode?: 'consolidate' | 'full';
      };
      const existingGraph = store.getGraph(folderId);
      const firstDoc = folder.documents[0];
      if (!firstDoc) {
        res.status(400).json({ error: 'Folder has no uploaded PDFs to rebuild.' });
        return;
      }

      const pages = pageStore.getPages(firstDoc.id);
      if (pages.length === 0) {
        res.status(400).json({ error: 'No extracted pages available for rebuild.' });
        return;
      }

      const meta = {
        folderId: folder.id,
        folderName: folder.name,
        documentId: firstDoc.id,
        documentName: firstDoc.name,
      };

      let rebuiltNodes = existingGraph?.nodes ?? [];
      let rebuiltEdges = existingGraph?.edges ?? [];
      let source: 'gemini' | 'heading-parser' = 'heading-parser';
      let aiError: string | undefined;

      if (ragSystem.aiEnabled) {
        try {
          if (
            mode === 'consolidate' &&
            existingGraph &&
            existingGraph.nodes.length > 5
          ) {
            const out = await consolidateExistingOutline(
              existingGraph.nodes,
              pages,
              meta,
              {
                apiKey: ragSystem.activeApiKey,
                model: ragSystem.activeModel,
                provider: ragSystem.activeProvider,
              },
            );
            rebuiltNodes = out.nodes;
            rebuiltEdges = out.edges;
          } else {
            const out = await buildGeminiHierarchy(pages, meta, {
              apiKey: ragSystem.activeApiKey,
              model: ragSystem.activeModel,
              provider: ragSystem.activeProvider,
            });
            rebuiltNodes = out.nodes;
            rebuiltEdges = out.edges;
          }
          source = 'gemini';
        } catch (err) {
          aiError = err instanceof Error ? err.message : 'Gemini rebuild failed.';
          const fallback = buildHeadingGraph(pages, meta);
          rebuiltNodes = fallback.nodes;
          rebuiltEdges = fallback.edges;
        }
      } else {
        const fallback = buildHeadingGraph(pages, meta);
        rebuiltNodes = fallback.nodes;
        rebuiltEdges = fallback.edges;
      }

      const finalized = finalizeTree(rebuiltNodes, rebuiltEdges, {
        maxChildrenFallback: 10,
      });

      const newGraph: KnowledgeGraph = {
        folderId: folder.id,
        folderName: folder.name,
        source,
        maxDepth: finalized.maxDepth,
        totalPages: pages.length,
        rebuiltAt: new Date().toISOString(),
        nodes: finalized.nodes,
        edges: finalized.edges,
      };

      store.replaceGraph(folder.id, newGraph);
      res.json({ graph: newGraph, source, aiError });
    },
  );

  // --- Per-Node Sticky Notes ---
  router.get('/folders/:folderId/notes', (req: Request, res: Response) => {
    const folderId = String(req.params.folderId);
    res.json({ notes: stickyNoteStore.listByFolder(folderId) });
  });

  router.post(
    '/folders/:folderId/nodes/:nodeId/notes',
    (req: Request, res: Response) => {
      const folderId = String(req.params.folderId);
      const nodeId = String(req.params.nodeId);
      const { content, color } = (req.body ?? {}) as {
        content?: string;
        color?: StickyNoteColor;
      };

      if (!content || !content.trim()) {
        res.status(400).json({ error: 'Note content is required.' });
        return;
      }

      const note = stickyNoteStore.create({
        folderId,
        nodeId,
        content,
        color,
      });
      res.status(201).json({ note });
    },
  );

  router.patch(
    '/folders/:folderId/notes/:noteId',
    (req: Request, res: Response) => {
      const folderId = String(req.params.folderId);
      const noteId = String(req.params.noteId);
      const { content, color } = (req.body ?? {}) as {
        content?: string;
        color?: StickyNoteColor;
      };

      if (typeof content === 'string' && !content.trim()) {
        res.status(400).json({ error: 'Note content cannot be empty.' });
        return;
      }

      const updated = stickyNoteStore.update(folderId, noteId, { content, color });
      if (!updated) {
        res.status(404).json({ error: 'Sticky note not found.' });
        return;
      }
      res.json({ note: updated });
    },
  );

  router.delete(
    '/folders/:folderId/notes/:noteId',
    (req: Request, res: Response) => {
      const folderId = String(req.params.folderId);
      const noteId = String(req.params.noteId);
      const deleted = stickyNoteStore.remove(folderId, noteId);
      if (!deleted) {
        res.status(404).json({ error: 'Sticky note not found.' });
        return;
      }
      res.json({ deleted: true });
    },
  );

  router.post('/rag/search', async (req: Request, res: Response) => {
    const { query, folderId, topK } = req.body as {
      query?: string;
      folderId?: string;
      topK?: number;
    };

    if (!query || !query.trim()) {
      res.status(400).json({ error: 'Search query is required.' });
      return;
    }

    try {
      const matches = await ragSystem.search(query.trim(), {
        folderId,
        topK: typeof topK === 'number' ? topK : 6,
      });
      res.json({ matches });
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Vector search failed.';
      res.status(503).json({
        error: `Vector store is not reachable (${message}).`,
      });
    }
  });

  return router;
}
