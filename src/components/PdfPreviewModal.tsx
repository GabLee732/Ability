import React, { useEffect, useState } from 'react';
import { X, Download, FileText } from 'lucide-react';

interface PdfPreviewModalProps {
  title: string;
  pdfBlob: Blob;
  pageCount: number;
  onClose: () => void;
}

export const PdfPreviewModal: React.FC<PdfPreviewModalProps> = ({
  title,
  pdfBlob,
  pageCount,
  onClose,
}) => {
  const [pdfUrl, setPdfUrl] = useState<string>('');

  useEffect(() => {
    const url = URL.createObjectURL(pdfBlob);
    setPdfUrl(url);
    return () => {
      URL.revokeObjectURL(url);
    };
  }, [pdfBlob]);

  const safeFilename = `${title.replace(/[\\/:*?"<>|]/g, '_').slice(0, 50)}_학습정리본.pdf`;

  const handleDownload = () => {
    if (!pdfUrl) return;
    const a = document.createElement('a');
    a.href = pdfUrl;
    a.download = safeFilename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/90 p-3 sm:p-6 backdrop-blur-sm"
    >
      <div className="flex h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-xl bg-[#121212] shadow-2xl">
        {/* Header with Download CTA */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 px-5 py-3.5">
          <div className="flex min-w-0 items-center gap-2.5">
            <FileText className="h-5 w-5 shrink-0 text-[#2CFF05]" />
            <div className="min-w-0">
              <h2 className="truncate text-sm font-bold text-white sm:text-base">
                PDF 학습 정리본 미리보기 · {title}
              </h2>
              <p className="text-xs text-[#b3b3b3]">
                총 {pageCount}페이지 · 영상 전체 내용 · 핵심 포인트 · 학습 메모 포함
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleDownload}
              className="flex h-10 items-center gap-2 rounded-full bg-[#2CFF05] px-5 text-xs font-bold text-black transition hover:brightness-110"
            >
              <Download className="h-4 w-4" />
              <span>PDF 다운로드</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="PDF 미리보기 닫기"
              className="flex h-10 w-10 items-center justify-center rounded-full text-[#b3b3b3] hover:bg-[#2a2a2a] hover:text-white"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Embedded Native PDF Viewer */}
        <div className="flex-1 bg-[#1e1e1e]">
          {pdfUrl ? (
            <iframe
              src={pdfUrl}
              title={`PDF 미리보기 - ${title}`}
              className="h-full w-full border-0"
            />
          ) : (
            <div className="flex h-full items-center justify-center text-xs text-[#b3b3b3]">
              PDF 문서를 생성하고 있습니다...
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
