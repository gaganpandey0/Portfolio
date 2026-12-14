import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Minus, Plus, RotateCcw } from 'lucide-react';
import { Document, Page, pdfjs } from 'react-pdf';
import 'react-pdf/dist/Page/AnnotationLayer.css';
import 'react-pdf/dist/Page/TextLayer.css';

pdfjs.GlobalWorkerOptions.workerSrc = new URL(
  'pdfjs-dist/build/pdf.worker.min.mjs',
  import.meta.url,
).toString();

export default function ResumePdfViewer({ file }: { file: string }) {
  const viewerRef = useRef<HTMLDivElement>(null);
  const [pageWidth, setPageWidth] = useState(800);
  const [pageNumber, setPageNumber] = useState(1);
  const [numPages, setNumPages] = useState(0);
  const [zoom, setZoom] = useState(1);
  const [error, setError] = useState('');

  useEffect(() => {
    const viewer = viewerRef.current;
    if (!viewer) return;
    const observer = new ResizeObserver(([entry]) => {
      if (entry) setPageWidth(Math.max(1, entry.contentRect.width - 32));
    });
    observer.observe(viewer);
    return () => observer.disconnect();
  }, []);

  const changeZoom = (amount: number) =>
    setZoom((current) => Math.min(2.5, Math.max(0.6, Math.round((current + amount) * 10) / 10)));

  return (
    <section className="resume-pdf-viewer" aria-label="Interactive resume PDF viewer">
      <div className="resume-pdf-toolbar" role="toolbar" aria-label="PDF controls">
        <button
          type="button"
          aria-label="Previous page"
          disabled={!numPages || pageNumber <= 1}
          onClick={() => setPageNumber((page) => Math.max(1, page - 1))}
        >
          <ChevronLeft size={17} />
        </button>
        <span className="resume-pdf-page-count" aria-live="polite">
          Page {numPages ? pageNumber : '–'} of {numPages || '–'}
        </span>
        <button
          type="button"
          aria-label="Next page"
          disabled={!numPages || pageNumber >= numPages}
          onClick={() => setPageNumber((page) => Math.min(numPages, page + 1))}
        >
          <ChevronRight size={17} />
        </button>
        <span className="resume-pdf-toolbar-spacer" />
        <button
          type="button"
          aria-label="Zoom out"
          disabled={zoom <= 0.6}
          onClick={() => changeZoom(-0.2)}
        >
          <Minus size={16} />
        </button>
        <span className="resume-pdf-zoom" aria-live="polite">
          {Math.round(zoom * 100)}%
        </span>
        <button
          type="button"
          aria-label="Zoom in"
          disabled={zoom >= 2.5}
          onClick={() => changeZoom(0.2)}
        >
          <Plus size={16} />
        </button>
        <button type="button" aria-label="Reset zoom" onClick={() => setZoom(1)}>
          <RotateCcw size={15} />
        </button>
      </div>
      <div className="resume-pdf-page" ref={viewerRef}>
        <Document
          file={file}
          className="resume-pdf-document"
          loading={<p className="resume-pdf-message">Loading resume PDF…</p>}
          error={
            <p className="resume-pdf-message" role="alert">
              {error || 'Resume PDF could not be loaded. Use Download PDF above.'}
            </p>
          }
          onLoadSuccess={({ numPages: total }) => {
            setNumPages(total);
            setPageNumber(1);
            setError('');
          }}
          onLoadError={(cause) => setError(cause.message)}
        >
          <Page
            pageNumber={pageNumber}
            width={pageWidth * zoom}
            renderAnnotationLayer
            renderTextLayer
          />
        </Document>
      </div>
    </section>
  );
}
