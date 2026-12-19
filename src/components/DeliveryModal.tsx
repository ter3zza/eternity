import { useEffect, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  FileText,
  MessageSquarePlus,
  X,
} from 'lucide-react';
import type { CatalogItem } from '../types';

interface DeliveryModalProps {
  item: CatalogItem | null;
  onClose: () => void;
  onNotify: (msg: string) => void;
  onLeaveReview?: (item: CatalogItem) => void;
}

/**
 * Triggers a real browser file download using a UTF-8 Blob (with BOM for Cyrillic readability on Windows).
 */
export function downloadDeliveryFile(
  fileName: string,
  content: string,
  mimeType = 'text/plain;charset=utf-8',
): void {
  const bomContent = `\uFEFF${content}`;
  const blob = new Blob([bomContent], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function DeliveryModal({
  item,
  onClose,
  onNotify,
  onLeaveReview,
}: DeliveryModalProps) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setCopied(false);
  }, [item?.id]);

  useEffect(() => {
    if (!item) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [item, onClose]);

  if (!item?.delivery) return null;

  const { delivery } = item;

  const handleDownload = () => {
    downloadDeliveryFile(delivery.fileName, delivery.fileContent, delivery.mimeType);
    onNotify(`Файл «${delivery.fileName}» скачан`);
  };

  const handleCopy = () => {
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(delivery.fileContent).catch(() => {});
    }
    setCopied(true);
    onNotify('Содержимое файла скопировано');
    window.setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="delivery-modal-title"
    >
      <div
        onClick={onClose}
        className="animate-modal-fade fixed inset-0 bg-[#05070B]/70 backdrop-blur-sm"
        aria-hidden="true"
      />

      <div className="animate-sheet-up relative z-10 w-full max-w-[480px] max-h-[92dvh] sm:max-h-[88dvh] flex flex-col rounded-t-[28px] sm:rounded-[28px] bg-white dark:bg-[#10141C] border border-slate-900/[0.06] dark:border-white/[0.1] shadow-[0_24px_64px_rgba(0,0,0,0.45)] overflow-hidden">
        <div className="sm:hidden pt-2.5 pb-1 flex justify-center" aria-hidden="true">
          <span className="w-10 h-1 rounded-full bg-slate-300 dark:bg-slate-600" />
        </div>

        <div className="flex items-start justify-between gap-4 px-4 sm:px-5 pt-3.5 pb-3 border-b border-slate-900/[0.06] dark:border-white/[0.08]">
          <div>
            <h2
              id="delivery-modal-title"
              className="text-[20px] font-extrabold tracking-[-0.02em] text-[#0F172A] dark:text-[#F8FAFC]"
            >
              Выдача товара
            </h2>
            <p className="mt-0.5 text-[13px] text-[#64748B] dark:text-[#94A3B8]">
              {item.title}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Закрыть окно выдачи"
            className="w-10 h-10 rounded-full bg-slate-100 hover:bg-slate-200 dark:bg-white/[0.08] dark:hover:bg-white/[0.14] text-[#334155] dark:text-[#E2E8F0] inline-flex items-center justify-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-ring shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 sm:p-5 space-y-4 overflow-y-auto overscroll-contain flex-1">
          <div className="flex items-center justify-between gap-3 rounded-2xl bg-[#F4F6F9] dark:bg-[#07090D] px-4 py-3 border border-slate-900/[0.06] dark:border-white/[0.07]">
            <div className="flex items-center gap-3 min-w-0">
              <span className="w-10 h-10 rounded-xl bg-accent-soft text-accent-ink inline-flex items-center justify-center shrink-0">
                <FileText className="w-5 h-5" />
              </span>
              <div className="min-w-0">
                <p className="font-mono text-[13px] font-semibold text-[#0F172A] dark:text-[#F1F5F9] truncate">
                  {delivery.fileName}
                </p>
                <p className="text-[12px] text-[#64748B] dark:text-[#94A3B8]">
                  Готов к скачиванию · сохранён в «Мои покупки»
                </p>
              </div>
            </div>
          </div>

          {delivery.installNote && (
            <p className="text-[13px] leading-[1.55] text-[#475569] dark:text-[#CBD5E1]">
              {delivery.installNote}
            </p>
          )}

          <div className="rounded-2xl bg-[#0B0E14] text-slate-200 border border-white/[0.08] overflow-hidden">
            <div className="flex items-center justify-between px-3.5 py-2 border-b border-white/[0.08] text-[12px] text-slate-400">
              <span className="font-mono truncate">{delivery.fileName}</span>
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1 font-semibold text-slate-200 hover:text-white transition-colors whitespace-nowrap"
              >
                {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                {copied ? 'Скопировано' : 'Копировать'}
              </button>
            </div>
            <pre className="p-3.5 text-[11px] sm:text-[12px] leading-[1.5] font-mono overflow-x-auto max-h-52 whitespace-pre">
              {delivery.fileContent}
            </pre>
          </div>
        </div>

        <div className="p-4 sm:px-6 pb-safe border-t border-slate-900/[0.06] dark:border-white/[0.08] space-y-2">
          {delivery.externalUrl && (
            <a
              href={delivery.externalUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full min-h-[48px] px-5 py-3 rounded-2xl bg-accent hover:bg-accent-hover text-accent-on text-[15px] font-bold shadow-accent inline-flex items-center justify-center gap-2 transition-all duration-150 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-accent-ring"
            >
              <span>{delivery.externalLabel ?? 'Открыть ссылку'}</span>
              <ExternalLink className="w-4 h-4 shrink-0" />
            </a>
          )}

          <button
            type="button"
            onClick={handleDownload}
            className={`w-full px-5 rounded-2xl font-bold inline-flex items-center justify-center gap-2 transition-all duration-150 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-accent-ring ${
              delivery.externalUrl
                ? 'min-h-[42px] py-2.5 bg-accent-soft hover:bg-accent-soft-hover text-accent-ink text-[13px]'
                : 'min-h-[48px] py-3 bg-accent hover:bg-accent-hover text-accent-on text-[15px] shadow-accent'
            }`}
          >
            <Download className="w-4 h-4 shrink-0" />
            <span>Скачать файл ({delivery.fileName})</span>
          </button>

          {delivery.googleDriveUrl && (
            <a
              href={delivery.googleDriveUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full min-h-[42px] px-4 py-2 rounded-xl bg-accent-soft hover:bg-accent-soft-hover text-accent-ink text-[13px] font-semibold inline-flex items-center justify-center gap-1.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-ring"
            >
              <span>Открыть на Google Диске</span>
              <ExternalLink className="w-3.5 h-3.5 shrink-0" />
            </a>
          )}

          {onLeaveReview && (
            <button
              type="button"
              onClick={() => onLeaveReview(item)}
              className="w-full min-h-[40px] px-4 py-2 rounded-xl border border-slate-900/[0.08] dark:border-white/[0.1] hover:bg-slate-100 dark:hover:bg-white/[0.06] text-[#334155] dark:text-[#CBD5E1] text-[13px] font-semibold inline-flex items-center justify-center gap-1.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-ring"
            >
              <MessageSquarePlus className="w-4 h-4 shrink-0" />
              <span>Оставить отзыв о товаре</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
