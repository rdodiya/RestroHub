import { Clock, ChefHat, CheckCircle2, Receipt, CreditCard, XCircle } from 'lucide-react';

const StatusLegend = () => {
  const statuses = [
    { icon: Clock, label: 'Pending', color: 'text-st-pending' },
    { icon: ChefHat, label: 'Preparing', color: 'text-st-preparing' },
    { icon: CheckCircle2, label: 'Ready', color: 'text-st-ready' },
    { icon: Receipt, label: 'Billed', color: 'text-st-billed' },
    { icon: CreditCard, label: 'Completed', color: 'text-st-completed' },
    { icon: XCircle, label: 'Cancelled', color: 'text-st-cancelled' },
  ];

  return (
    <div className="flex flex-wrap items-center gap-4 text-sm">
      <span className="text-fg-3 font-medium">Status:</span>
      {statuses.map((status) => {
        const Icon = status.icon;
        return (
          <div key={status.label} className="flex items-center gap-1.5">
            <Icon className={`w-4 h-4 ${status.color}`} />
            <span className="text-fg-2">{status.label}</span>
          </div>
        );
      })}
    </div>
  );
};

export default StatusLegend;
