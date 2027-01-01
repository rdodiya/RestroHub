import { useState } from 'react';
import { Download, QrCode, Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';

const QRHeader = () => {
  const [downloading, setDownloading] = useState(false);

  const handleDownloadAll = async () => {
    try {
      setDownloading(true);
      // 🔌 await api.get('/api/qr/download-all', { responseType: 'blob' });
      await new Promise((r) => setTimeout(r, 500));
      console.log('Download all QRs');
    } catch (err) {
      console.error('Download failed:', err);
      toast.error('Download failed');
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
      {/* Left */}
      <div>
        <div className="flex items-center gap-2.5">
          <QrCode className="hidden h-5 w-5 text-accent-ink sm:block" strokeWidth={1.75} />
          <h1 className="font-display text-2xl leading-tight text-fg sm:text-[28px]">
            QR display settings
          </h1>
        </div>
        <p className="mt-1 text-sm text-fg-3">Customize how table QR codes look</p>
      </div>

      {/* Right */}
      <button
        onClick={handleDownloadAll}
        disabled={downloading}
        className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-rail px-5 py-2.5 text-sm font-medium text-rail-fg shadow-card btn-press hover:bg-rail-2 disabled:opacity-50 sm:w-auto"
      >
        {downloading ? (
          <Loader2 className="h-4 w-4 animate-spin text-turq" />
        ) : (
          <Download className="h-4 w-4 text-turq" strokeWidth={1.75} />
        )}
        Download all QRs
      </button>
    </div>
  );
};

export default QRHeader;
