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
          className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-line bg-raised text-fg-2 shadow-card btn-press hover:border-line-strong hover:text-fg sm:h-10 sm:w-10"
          aria-label="Back to branches"
        >
          <ArrowLeft className="h-4 w-4 sm:h-5 sm:w-5" />
        </Link>
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <LayoutGrid className="hidden h-5 w-5 text-accent-ink sm:block" strokeWidth={1.75} />
            <h1 className="font-display text-2xl leading-tight text-fg sm:text-[28px]">Tables</h1>
            <span className="rounded-full bg-surface-2 px-2.5 py-0.5 text-xs font-medium tabular-nums text-fg-2">
              Branch #{branchId}
            </span>
            {totalTables > 0 && (
              <span className="rounded-full bg-accent-soft px-2.5 py-0.5 text-xs font-semibold tabular-nums text-accent-ink">
                {totalTables}
              </span>
            )}
          </div>
          <p className="mt-0.5 text-sm text-fg-3">Manage tables and QR codes</p>
        </div>
      </div>

      {/* Right */}
      <div className="flex flex-wrap gap-2 sm:gap-2.5">
        <button
          onClick={handleDownload}
          disabled={downloading}
          className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-line bg-raised px-3.5 py-2 text-sm font-medium text-fg shadow-card btn-press hover:border-line-strong hover:bg-surface-2 disabled:opacity-50 sm:gap-2 sm:px-4 sm:py-2.5"
        >
          {downloading ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Download className="h-4 w-4" strokeWidth={1.75} />
          )}
          <span className="hidden sm:inline">Download</span> QRs
        </button>
        <button
          onClick={onGenerateCounterQR}
          className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-line bg-raised px-3.5 py-2 text-sm font-medium text-fg shadow-card btn-press hover:border-line-strong hover:bg-surface-2 sm:gap-2 sm:px-4 sm:py-2.5"
        >
          Counter QR
        </button>
        <button
          onClick={onAddTable}
          className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-rail px-4 py-2 text-sm font-medium text-rail-fg shadow-card btn-press hover:bg-rail-2 sm:gap-2 sm:px-5 sm:py-2.5"
        >
          <Plus className="h-4 w-4 text-turq" strokeWidth={1.75} />
          Add table
        </button>
      </div>
    </div>
  );
};

export default TablesHeader;
