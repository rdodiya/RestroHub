import { useState } from 'react';
import { X, Download, Loader2, ExternalLink } from 'lucide-react';
import { Dialog } from '@headlessui/react';
import QRCode from 'react-qr-code';
import toast from 'react-hot-toast';

const TableQRModal = ({ isOpen, onClose, table, branchId, restaurantSlug = '1' }) => {
  const [downloading, setDownloading] = useState(false);

  if (!table) return null;

  const targetSlug = restaurantSlug || '1';
  const isCounter = table.number === '0' || table.number === 0;

  let qrUrl = `${window.location.origin}/Restrohub/${targetSlug}/${branchId}?restaurantId=${targetSlug}`;
  if (isCounter) {
    qrUrl += `&tableNumber=0`;
  } else {
    qrUrl += `&tableId=${table.id}&table=${table.number}`;
  }

  const handleDownload = async () => {
    try {
      setDownloading(true);
      const svg = document.getElementById('qr-code-svg');
      if (!svg) {
        throw new Error('QR element not found');
      }

      // Convert SVG to PNG image on canvas
      const svgData = new XMLSerializer().serializeToString(svg);
      const svgBlob = new Blob([svgData], { type: 'image/svg+xml;charset=utf-8' });
      const url = URL.createObjectURL(svgBlob);

      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const padding = 40;
        const size = 600;
        canvas.width = size + padding * 2;
        canvas.height = size + padding * 2 + 80;

        const ctx = canvas.getContext('2d');
        // Fill white background
        ctx.fillStyle = '#ffffff'; // theme-allow: qr-color
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        // Header Table label
        ctx.fillStyle = '#111827'; // theme-allow: qr-color
        ctx.font = 'bold 36px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(
          isCounter ? 'Counter / Takeaway' : `Table ${table.number}`,
          canvas.width / 2,
          50
        );

        // Draw QR code
        ctx.drawImage(img, padding, 70, size, size);

        // Subtitle
        ctx.fillStyle = '#6b7280'; // theme-allow: qr-color
        ctx.font = '22px sans-serif';
        ctx.fillText('Scan to view menu & place order', canvas.width / 2, size + 100);

        URL.revokeObjectURL(url);

        // Trigger download
        const pngUrl = canvas.toDataURL('image/png');
        const downloadLink = document.createElement('a');
        downloadLink.href = pngUrl;
        downloadLink.download = isCounter ? 'counter-qr.png' : `table-${table.number}-qr.png`;
        document.body.appendChild(downloadLink);
        downloadLink.click();
        document.body.removeChild(downloadLink);

        toast.success(isCounter ? 'Counter QR downloaded' : `Table ${table.number} QR downloaded`);
        setDownloading(false);
      };

      img.onerror = () => {
        URL.revokeObjectURL(url);
        toast.error('Failed to generate image');
        setDownloading(false);
      };

      img.src = url;
    } catch (err) {
      console.error('Download failed:', err);
      toast.error('Download failed');
      setDownloading(false);
    }
  };

  return (
    <Dialog open={isOpen} onClose={onClose} className="app-ui font-ui relative z-50 text-fg">
      <div className="fixed inset-0 bg-scrim/60" />
      <div className="fixed inset-0 flex items-center justify-center p-4">
        <Dialog.Panel
          className="
            w-full max-w-sm overflow-hidden rounded-2xl
            border border-line bg-raised shadow-pop animate-fade-up
          "
        >
          {/* Header */}
          <div className="flex items-center justify-between border-b border-line px-5 py-4">
            <Dialog.Title className="text-lg font-bold text-fg">
              {isCounter ? 'Counter - QR Code' : `Table ${table.number} - QR Code`}
            </Dialog.Title>
            <button
              onClick={onClose}
              className="
                inline-flex h-8 w-8 items-center justify-center
                rounded-lg text-fg-3 hover:bg-surface-2 hover:text-fg-2 btn-press
              "
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Body */}
          <div className="px-5 py-6 text-center sm:px-6 sm:py-8">
            {/* QR stays dark-on-white in both themes so it scans; the white frame is its quiet zone */}
            {/* theme-allow: qr-color */}
            <div className="mx-auto inline-flex items-center justify-center rounded-2xl border border-line bg-white p-5 shadow-sm sm:p-6">
              <QRCode id="qr-code-svg" value={qrUrl} size={180} level="H" />
            </div>

            <p className="mt-4 text-sm font-medium text-fg-2">Scan to view menu & place order</p>

            {/* URL Preview */}
            <div
              className="
                mt-3 flex items-center justify-center gap-1.5
                rounded-lg bg-surface px-3 py-2
              "
            >
              <ExternalLink className="h-3 w-3 shrink-0 text-fg-3" />
              <p className="truncate text-xs text-fg-3">{qrUrl}</p>
            </div>
          </div>

          {/* Footer */}
          <div className="flex items-center gap-3 border-t border-line px-5 py-4">
            <button
              onClick={onClose}
              className="
                flex-1 rounded-lg border border-line px-4 py-2.5
                text-sm font-medium text-fg-2
                hover:bg-surface-2 btn-press
              "
            >
              Close
            </button>
            <button
              onClick={handleDownload}
              disabled={downloading}
              className="
                flex-1 inline-flex items-center justify-center gap-2
                rounded-lg bg-accent-soft px-4 py-2.5
                text-sm font-medium text-accent-ink
                border border-accent-line
                hover:bg-accent-line/40 btn-press
                disabled:opacity-50
              "
            >
              {downloading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Download className="h-4 w-4" />
              )}
              Download PNG
            </button>
          </div>
        </Dialog.Panel>
      </div>
    </Dialog>
  );
};

export default TableQRModal;
