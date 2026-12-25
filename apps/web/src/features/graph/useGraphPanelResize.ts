import { useEffect, useRef, useState } from 'react';
import type { PointerEvent as ReactPointerEvent, RefObject } from 'react';
import { isEditableTarget } from '../../lib/shortcuts';

const RIGHT_PANEL_MIN_WIDTH = 260;
const RIGHT_PANEL_COLLAPSE_THRESHOLD = 140;

export function useGraphPanelResize(containerRef: RefObject<HTMLDivElement | null>) {
  const [panelWidth, setPanelWidth] = useState(410);
  const [panelHidden, setPanelHidden] = useState(false);
  const isResizingPanel = useRef(false);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (isEditableTarget(e.target)) return;
      const mod = e.ctrlKey || e.metaKey;
      if (mod && !e.shiftKey && !e.altKey && e.key.toLowerCase() === 'r') {
        e.preventDefault();
        setPanelHidden((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const handleStartPanelResize = (event: ReactPointerEvent<HTMLDivElement>) => {
    event.preventDefault();
    isResizingPanel.current = true;
    document.body.style.cursor = 'col-resize';
    document.body.style.userSelect = 'none';

    const onMove = (e: PointerEvent) => {
      if (!isResizingPanel.current || !containerRef.current) return;
      const rect = containerRef.current.getBoundingClientRect();
      const nextWidth = rect.right - e.clientX;
      if (nextWidth < RIGHT_PANEL_COLLAPSE_THRESHOLD) {
        setPanelHidden(true);
        return;
      }
      const maxWidth = Math.max(RIGHT_PANEL_MIN_WIDTH + 60, rect.width * 0.68);
      setPanelHidden(false);
      setPanelWidth(Math.min(maxWidth, Math.max(RIGHT_PANEL_MIN_WIDTH, nextWidth)));
    };

    const onUp = () => {
      isResizingPanel.current = false;
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  return {
    panelWidth,
    panelHidden,
    setPanelHidden,
    handleStartPanelResize,
  };
}
