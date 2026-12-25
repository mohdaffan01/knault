import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import type { KnowledgeGraph, KnowledgeNode, NodeContentResponse } from '@knowledge-vault/shared';
import { fetchDocumentPage, fetchNodeContent } from '../../lib/api';
import type { DocumentPageResponse } from '../../lib/api';

export function useNodeContent(
  graph: KnowledgeGraph,
  selectedNode: KnowledgeNode | null,
  selectedDocId: string | null,
  isPagesTabActive: boolean,
) {
  const contentCacheRef = useRef(new Map<string, NodeContentResponse>());
  const [nodeContent, setNodeContent] = useState<NodeContentResponse | null>(null);
  const [contentLoading, setContentLoading] = useState(false);
  const [contentError, setContentError] = useState<string | null>(null);

  const [browsePageNum, setBrowsePageNum] = useState(1);
  const [pageInput, setPageInput] = useState('1');
  const [rawPage, setRawPage] = useState<DocumentPageResponse | null>(null);
  const [rawPageLoading, setRawPageLoading] = useState(false);
  const [rawPageError, setRawPageError] = useState<string | null>(null);

  useEffect(() => {
    contentCacheRef.current.clear();
  }, [graph]);

  useEffect(() => {
    if (!selectedNode) {
      setNodeContent(null);
      return;
    }

    const startPage =
      selectedNode.pageRange?.start ?? selectedNode.references[0]?.pageNumber ?? 1;
    setBrowsePageNum(startPage);
    setPageInput(String(startPage));

    const cached = contentCacheRef.current.get(selectedNode.id);
    if (cached) {
      setNodeContent(cached);
      setContentError(null);
      setContentLoading(false);
      return;
    }

    let cancelled = false;
    setContentLoading(true);
    setContentError(null);

    fetchNodeContent(graph.folderId, selectedNode.id)
      .then((res) => {
        if (cancelled) return;
        contentCacheRef.current.set(selectedNode.id, res);
        setNodeContent(res);
      })
      .catch((err) => {
        if (cancelled) return;
        setContentError(
          err instanceof Error ? err.message : 'Failed to load full PDF content.',
        );
      })
      .finally(() => {
        if (!cancelled) setContentLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [graph.folderId, selectedNode]);

  useEffect(() => {
    if (!isPagesTabActive || !selectedDocId) return;

    let cancelled = false;
    setRawPageLoading(true);
    setRawPageError(null);

    fetchDocumentPage(selectedDocId, browsePageNum)
      .then((res) => {
        if (!cancelled) setRawPage(res);
      })
      .catch((err) => {
        if (!cancelled) {
          setRawPageError(err instanceof Error ? err.message : 'Failed to load page.');
        }
      })
      .finally(() => {
        if (!cancelled) setRawPageLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [isPagesTabActive, selectedDocId, browsePageNum]);

  const goToPage = (pageNumber: number) => {
    setBrowsePageNum(pageNumber);
    setPageInput(String(pageNumber));
  };

  const handlePageJump = (e: FormEvent) => {
    e.preventDefault();
    const parsed = Number(pageInput);
    const maxPages = rawPage?.totalPages ?? graph.totalPages ?? 9999;
    if (Number.isFinite(parsed) && parsed >= 1 && parsed <= maxPages) {
      setBrowsePageNum(Math.floor(parsed));
    }
  };

  return {
    nodeContent,
    contentLoading,
    contentError,
    browsePageNum,
    pageInput,
    setPageInput,
    rawPage,
    rawPageLoading,
    rawPageError,
    goToPage,
    handlePageJump,
  };
}
