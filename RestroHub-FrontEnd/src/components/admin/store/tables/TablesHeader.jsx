import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, ArrowLeft, Download, Loader2, LayoutGrid } from 'lucide-react';
import toast from 'react-hot-toast';

const TablesHeader = ({ branchId, onAddTable, onGenerateCounterQR, totalTables = 0 }) => {
  const [downloading, setDownloading] = useState(false);

  const handleDownload = async () => {
    try {
      setDownloading(true);
      // ponytail: no backend endpoint for bulk QR download yet; say so instead of faking success.
      toast('Downloading all QR codes is not available yet');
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
      <div className="flex items-center gap-3">
        <Link
          to="/admin/store/branches"
          className="
            inline-flex h-9 w-9 items-center justify-center
            rounded-lg border border-line text-fg-2
            hover:bg-surface-2 btn-press
            sm:h-10 sm:w-10
          "
        >
          <ArrowLeft className="h-4 w-4 sm:h-5 sm:w-5" />
        </Link>
        <div>
          <div className="flex items-center gap-2">
            <LayoutGrid className="h-5 w-5 text-accent-ink hidden sm:block" />
            <h2 className="text-lg font-bold text-fg sm:text-2xl">Tables</h2>
            <span className="rounded bg-surface-2 px-2 py-0.5 text-xs font-medium text-fg-2">
              Branch #{branchId}
            </span>
            {totalTables > 0 && (
              <span className="rounded-full bg-accent-soft px-2 py-0.5 text-xs font-semibold text-accent-ink">
                {totalTables}
              </span>
            )}
          </div>
          <p className="mt-0.5 text-sm text-fg-3">Manage tables and QR codes</p>
        </div>
      </div>

      {/* Right */}
      <div className="flex gap-2 sm:gap-3">
        <button
          onClick={handleDownload}
          disabled={downloading}
          className="
            inline-flex items-center gap-1.5 sm:gap-2 whitespace-nowrap rounded-lg
            border border-line bg-raised px-3 py-2 sm:px-4 sm:py-2.5
            text-sm font-medium text-fg-2
            hover:bg-surface-2 btn-press
            disabled:opacity-50
          "
        >
          {downloading ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Download className="h-4 w-4" />
          )}
          <span className="hidden sm:inline">Download</span> QRs
        </button>
        <button
          onClick={onGenerateCounterQR}
          className="
            inline-flex items-center gap-1.5 sm:gap-2 whitespace-nowrap rounded-lg
            border border-line bg-raised px-3 py-2 sm:px-4 sm:py-2.5
            text-sm font-medium text-fg-2
            hover:bg-surface-2 btn-press
          "
        >
          Counter QR
        </button>
        <button
          onClick={onAddTable}
          className="
            inline-flex items-center gap-1.5 sm:gap-2 whitespace-nowrap rounded-lg
            bg-accent-soft px-3 py-2 sm:px-4 sm:py-2.5
            text-sm font-medium text-accent-ink
            border border-accent-line
            hover:bg-accent-line/40 btn-press
          "
        >
          <Plus className="h-4 w-4" />
          Add Table
        </button>
      </div>
    </div>
  );
};

export default TablesHeader;
