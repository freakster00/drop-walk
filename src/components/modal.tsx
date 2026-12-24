import type { ReactNode } from "react";
import { closePanel } from "@/engine";

/** Dimmed backdrop. A tap outside the box closes it; Escape is handled by the engine. */
export function Modal({ id, label, children }: { id: string; label: string; children: ReactNode }) {
  return (
    <div
      className="modal on"
      id={id}
      role="dialog"
      aria-modal
      aria-label={label}
      onClick={(e) => e.target === e.currentTarget && closePanel()}
    >
      {children}
    </div>
  );
}
