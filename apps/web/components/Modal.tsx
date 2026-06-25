"use client";

import { useEffect } from "react";

interface Props {
  open: boolean;
  onClose: () => void;
  title: string;
  children?: React.ReactNode;
  /** Footer action buttons. */
  footer?: React.ReactNode;
  icon?: React.ReactNode;
}

export default function Modal({ open, onClose, title, children, footer, icon }: Props) {
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    if (open) document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div className="absolute inset-0 bg-slate-900/50 backdrop-blur-sm animate-[fadeIn_.15s_ease]" />
      <div
        className="relative w-full max-w-md rounded-xl2 bg-white p-6 shadow-card dark:bg-slate-800 dark:ring-1 dark:ring-slate-700 animate-[popIn_.18s_ease]"
        onClick={(e) => e.stopPropagation()}
      >
        {icon && <div className="mb-3 text-4xl">{icon}</div>}
        <h3 className="text-lg font-bold">{title}</h3>
        {children && <div className="mt-2 text-sm text-muted">{children}</div>}
        {footer && <div className="mt-6 flex justify-end gap-3">{footer}</div>}
      </div>
      <style jsx global>{`
        @keyframes fadeIn {
          from {
            opacity: 0;
          }
        }
        @keyframes popIn {
          from {
            opacity: 0;
            transform: translateY(8px) scale(0.98);
          }
        }
      `}</style>
    </div>
  );
}
