"use client";

import { useEffect, useRef, useState, type HTMLAttributes, type RefObject } from "react";

export function useHorizontalTreePan(box: RefObject<HTMLDivElement>, branchId: string | undefined, branchSize: number) {
  const tree = useRef<HTMLUListElement>(null);
  const drag = useRef<{ id: number; x: number; scroll: number; moved: boolean } | null>(null);
  const blockClick = useRef(false);
  const [canPan, setCanPan] = useState(false);

  useEffect(() => {
    const viewport = box.current;
    const content = tree.current;
    if (!viewport || !content) return;
    const measure = () => setCanPan(viewport.scrollWidth > viewport.clientWidth);
    viewport.scrollLeft = (viewport.scrollWidth - viewport.clientWidth) / 2;
    const observer = new ResizeObserver(measure);
    observer.observe(viewport);
    observer.observe(content);
    measure();
    return () => observer.disconnect();
  }, [branchId, branchSize, box]);

  const panHandlers: HTMLAttributes<HTMLDivElement> = {
    onPointerDown: (event) => {
      blockClick.current = false;
      if (!canPan || event.pointerType !== "mouse" || event.button !== 0) return;
      drag.current = { id: event.pointerId, x: event.clientX, scroll: event.currentTarget.scrollLeft, moved: false };
    },
    onPointerMove: (event) => {
      const start = drag.current;
      if (!start || start.id !== event.pointerId || !(event.buttons & 1)) return;
      const delta = event.clientX - start.x;
      if (!start.moved && Math.abs(delta) < 6) return;
      if (!start.moved) event.currentTarget.setPointerCapture(event.pointerId);
      start.moved = true;
      blockClick.current = true;
      event.currentTarget.scrollLeft = start.scroll - delta;
    },
    onPointerLeave: () => { if (!drag.current?.moved) drag.current = null; },
    onPointerUp: () => { drag.current = null; },
    onPointerCancel: () => { drag.current = null; },
    onDragStart: (event) => { if (canPan) event.preventDefault(); },
    onClickCapture: (event) => {
      if (!blockClick.current || event.detail === 0) return;
      blockClick.current = false;
      event.preventDefault();
      event.stopPropagation();
    },
  };

  return { tree, canPan, panHandlers };
}
