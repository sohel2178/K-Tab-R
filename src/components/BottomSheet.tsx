"use client";

import { useRef, useState } from "react";

/**
 * Two-state sheet for phones: a peek that shows the summary, and an open state
 * with everything. Drag or tap the handle to switch.
 */
export function BottomSheet({
  peek,
  className = "",
  summary,
  children,
}: {
  peek: number;
  className?: string;
  /** Compact content shown while collapsed; tapping it opens the sheet. */
  summary?: React.ReactNode;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const [drag, setDrag] = useState(0);
  const [dragging, setDragging] = useState(false);
  const startY = useRef<number | null>(null);
  const moved = useRef(false);

  const onDown = (e: React.PointerEvent) => {
    startY.current = e.clientY;
    moved.current = false;
    setDragging(true);
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
  };
  const onMove = (e: React.PointerEvent) => {
    if (startY.current === null) return;
    const dy = e.clientY - startY.current;
    if (Math.abs(dy) > 4) moved.current = true;
    setDrag(dy);
  };
  const onUp = () => {
    if (startY.current === null) return;
    if (!moved.current) setOpen((o) => !o);
    else if (drag < -40) setOpen(true);
    else if (drag > 40) setOpen(false);
    startY.current = null;
    setDragging(false);
    setDrag(0);
  };

  const base = open ? "0px" : `calc(100% - ${peek}px)`;

  return (
    <div
      className={`absolute inset-x-0 bottom-0 z-30 flex h-[88%] flex-col rounded-t-[18px] bg-asphalt shadow-[0_-12px_32px_-16px_rgb(0_0_0/0.5)] ${
        !dragging ? "transition-transform duration-300 ease-out" : ""
      } ${className}`}
      style={{ transform: `translateY(calc(${base} + ${drag}px))` }}
    >
      <button
        type="button"
        aria-expanded={open}
        aria-label={open ? "Collapse details" : "Expand details"}
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onUp}
        className="flex h-6 w-full shrink-0 touch-none items-center justify-center"
      >
        <span aria-hidden className="h-1 w-10 rounded-full bg-asphalt-line" />
      </button>
      {!open && summary ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Expand details"
          className="block w-full shrink-0 text-left"
        >
          {summary}
        </button>
      ) : (
        <div className={`min-h-0 flex-1 ${open ? "overflow-y-auto overscroll-contain" : "overflow-hidden"}`}>
          {children}
        </div>
      )}
    </div>
  );
}
