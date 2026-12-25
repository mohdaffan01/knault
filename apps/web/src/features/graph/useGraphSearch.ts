import { useState } from 'react';
import type { FormEvent } from 'react';
import type { KnowledgeGraph, KnowledgeNode } from '@knowledge-vault/shared';
import { searchRagChunks } from '../../lib/api';
import type { RagSearchMatch } from '../../lib/api';

function collectMatchingNodeIds(
  nodes: KnowledgeNode[],
  query: string,
  matches: RagSearchMatch[],
): Set<string> {
  const lowerQ = query.toLowerCase();
  const matchedPages = new Set(matches.map((m) => m.metadata.pageNumber));
  const matchedNodeIds = new Set<string>();

  for (const node of nodes) {
    if (node.level === 0) continue;
    const labelHit = node.label.toLowerCase().includes(lowerQ);
    const summaryHit = node.summary.toLowerCase().includes(lowerQ);
    const keywordHit = node.keywords.some((k) => k.toLowerCase().includes(lowerQ));
    if (labelHit || summaryHit || keywordHit) {
      matchedNodeIds.add(node.id);
    }
  }

  // Also reveal the tightest node(s) covering each RAG-matched page
  for (const pageNum of matchedPages) {
    const covering = nodes.filter((node) => {
      if (node.level === 0) return false;
      const inRange =
        node.pageRange && pageNum >= node.pageRange.start && pageNum <= node.pageRange.end;
      const inRefs = node.references.some((r) => r.pageNumber === pageNum);
      return inRange || inRefs;
    });
    if (covering.length > 0) {
      const maxLevel = Math.max(...covering.map((n) => n.level));
      for (const n of covering) {
        if (n.level === maxLevel) matchedNodeIds.add(n.id);
      }
    }
  }

  return matchedNodeIds;
}

export function useGraphSearch(
  graph: KnowledgeGraph,
  onRevealMatches: (matchedNodeIds: Set<string>) => void,
) {
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<RagSearchMatch[] | null>(null);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [isSearching, setIsSearching] = useState(false);

  const handleSearch = async (e: FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    if (!q) {
      setSearchResults(null);
      setSearchError(null);
      return;
    }

    setIsSearching(true);
    setSearchError(null);
    try {
      const matches = await searchRagChunks(q, graph.folderId);
      setSearchResults(matches);
      const matchedNodeIds = collectMatchingNodeIds(graph.nodes, q, matches);
      if (matchedNodeIds.size > 0) {
        onRevealMatches(matchedNodeIds);
      }
    } catch (err) {
      setSearchError(err instanceof Error ? err.message : 'Search failed.');
    } finally {
      setIsSearching(false);
    }
  };

  return {
    searchQuery,
    setSearchQuery,
    searchResults,
    setSearchResults,
    searchError,
    isSearching,
    handleSearch,
  };
}
