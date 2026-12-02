import { CloseIcon } from "./Icons.tsx";

type NoticeToastProps = {
  message: string | null;
  onDismiss: () => void;
  actionLabel?: string;
  onAction?: () => void;
};

export default function NoticeToast({
  message,
  onDismiss,
  actionLabel,
  onAction,
}: NoticeToastProps) {
  if (!message) return null;

  return (
    <div className="fixed top-4 left-4 right-4 z-[60] mx-auto max-w-md">
      <div
        role="status"
        aria-live="polite"
        className="flex items-center justify-between gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm text-emerald-900 shadow-lg"
      >
        <span className="min-w-0 flex-1 leading-snug">{message}</span>
        <div className="flex shrink-0 items-center gap-1">
          {actionLabel && onAction && (
            <button
              type="button"
              onClick={onAction}
              className="min-h-[36px] rounded-xl bg-emerald-800 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-emerald-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
            >
              {actionLabel}
            </button>
          )}
          <button
            type="button"
            onClick={onDismiss}
            aria-label="Dismiss message"
            className="flex h-9 w-9 items-center justify-center rounded-xl text-emerald-700 transition hover:bg-emerald-100 hover:text-emerald-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
          >
            <CloseIcon className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
