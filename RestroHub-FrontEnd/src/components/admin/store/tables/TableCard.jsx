import { useState } from 'react';
import { QrCode, Edit2, Trash2, Users, Loader2 } from 'lucide-react';
import api from '@services/common/api';
import toast from 'react-hot-toast';

const TableCard = ({ table, onShowQR, onEdit, onDelete }) => {
  const [saving, setSaving] = useState(false);

  const statusStyles = {
    available: {
      border: 'border-ok/30 hover:border-ok/60',
      badge: 'bg-ok-bg text-ok',
      dot: 'bg-ok',
      numberBg: 'bg-ok-bg',
    },
    occupied: {
      border: 'border-danger-line hover:border-danger',
      badge: 'bg-danger-bg text-danger',
      dot: 'bg-danger',
      numberBg: 'bg-danger-bg',
    },
    reserved: {
      border: 'border-warn/30 hover:border-warn/60',
      badge: 'bg-warn-bg text-warn',
      dot: 'bg-warn',
      numberBg: 'bg-warn-bg',
    },
    inactive: {
      border: 'border-line hover:border-line-strong',
      badge: 'bg-surface-2 text-fg-2',
      dot: 'bg-fg-3',
      numberBg: 'bg-surface',
    },
  };

  const displayStatus = table.isActive ? table.status : 'inactive';
  const styles = statusStyles[displayStatus] || statusStyles.available;

  const handleDelete = async (e) => {
    e.stopPropagation();
    if (!window.confirm(`Delete Table ${table.number}?`)) return;

    try {
      setSaving(true);
      await api.delete(`/secure/api/v1/tables/${table.id}`);
      onDelete(table.id);
    } catch (err) {
      console.error('Delete failed:', err);
      toast.error('Delete failed');
      alert(err.response?.data?.message || 'Failed to delete table');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      onClick={() => table.isActive && onShowQR(table)}
      className={`
        overflow-hidden rounded-2xl border-2 bg-raised transition-colors duration-150
        ${table.isActive ? 'cursor-pointer hover:shadow-lg' : 'opacity-75'}
        ${styles.border}
      `}
    >
      <div className="px-3 py-4 text-center sm:px-4 sm:py-5">
        <div
          className={`
            mx-auto mb-2 flex items-center justify-center
            rounded-xl border border-line shadow-sm
            h-12 w-12 sm:h-14 sm:w-14 lg:h-16 lg:w-16
            ${styles.numberBg}
          `}
        >
          <span className="text-lg font-bold text-fg sm:text-xl lg:text-2xl">{table.number}</span>
        </div>

        <p className="text-xs font-semibold text-fg sm:text-sm">Table {table.number}</p>

        <div className="mt-1 flex items-center justify-center gap-1 text-fg-2">
          <Users className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
          <span className="text-xs sm:text-sm">{table.capacity} seats</span>
        </div>

        <div className="mt-2 flex items-center justify-center">
          <span
            className={`
              inline-flex items-center gap-1.5 rounded-full
              px-2 py-0.5 text-xs font-medium capitalize
              ${styles.badge}
            `}
          >
            <span className={`inline-block h-1.5 w-1.5 rounded-full ${styles.dot}`} />
            {displayStatus}
          </span>
        </div>
      </div>

      <div className="flex items-center justify-center gap-1 border-t border-line px-2 py-2 sm:gap-2 sm:px-3 sm:py-3">
        {table.isActive && (
          <button
            onClick={(e) => {
              e.stopPropagation();
              onShowQR(table);
            }}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-accent-soft text-accent-ink btn-press hover:bg-accent-line/40"
            title="View QR"
          >
            <QrCode className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
          </button>
        )}
        <button
          onClick={(e) => {
            e.stopPropagation();
            onEdit?.(table);
          }}
          className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-surface text-fg-2 btn-press hover:bg-surface-2"
          title="Edit"
        >
          <Edit2 className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
        </button>
        <button
          onClick={handleDelete}
          disabled={saving}
          className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-danger-bg text-danger btn-press hover:bg-danger-line/40 disabled:cursor-not-allowed disabled:opacity-50"
          title="Delete"
        >
          {saving ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <Trash2 className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
          )}
        </button>
      </div>
    </div>
  );
};

export default TableCard;
