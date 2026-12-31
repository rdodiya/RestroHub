import { CheckCircle2, Loader2 } from 'lucide-react';
import { useCustomerOrder } from '@context/CustomerOrderContext.jsx';
import { formatRupees } from '@/utils/customerTemplate';
import TablesideSheet from './TablesideSheet';
import TablesideQuantity from './TablesideQuantity';
import { fieldClass, primaryButton, quietButton } from './ui';

// The order: review dishes, add notes, place it, then pay by UPI. Same flow and context
// calls as CustomerOrderDrawer. The typed details live in TablesidePage (`details`) so they
// survive the sheet unmounting on close.
const TablesideOrderSheet = ({ details, setDetails }) => {
  const {
    tableInfo,
    cart,
    updateSpecialRequest,
    totalItemsCount,
    totalAmount,
    setIsCartOpen,
    isSubmitting,
    placeOrder,
    placedOrder,
    setPlacedOrder,
  } = useCustomerOrder();

  const { customerName, customerPhone, specialInstructions } = details;
  const setField = (key) => (e) => setDetails((d) => ({ ...d, [key]: e.target.value }));

  const close = () => {
    setIsCartOpen(false);
    if (placedOrder) setPlacedOrder(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await placeOrder({ customerName, customerPhone, specialInstructions });
    } catch {
      // placeOrder already shows the error
    }
  };

  const table = tableInfo?.tableNumber;

  if (placedOrder) {
    return (
      <TablesideSheet
        title="Order placed"
        subtitle={table ? `Table ${table}` : undefined}
        onClose={close}
        footer={
          <button type="button" onClick={close} className={`${quietButton} h-12 w-full`}>
            Back to the menu
          </button>
        }
      >
        <div className="py-2 text-center">
          <CheckCircle2 className="mx-auto h-12 w-12 text-site-primary" aria-hidden="true" />
          <p className="mt-3 font-heading text-2xl">Order #{placedOrder.orderId}</p>
          <p className="mx-auto mt-2 max-w-xs text-sm leading-relaxed text-site-fg-2">
            Sent to the kitchen{table ? `. It will be served at table ${table}.` : '.'}
          </p>
        </div>
        {placedOrder.paymentLink && (
          <div className="mt-5 rounded-xl border border-site-line bg-site-bg-2 p-4">
            <div className="flex items-baseline justify-between gap-3">
              <p className="font-semibold">Pay by UPI</p>
              <p className="font-semibold tabular-nums">{formatRupees(placedOrder.totalAmount)}</p>
            </div>
            <p className="mt-1 text-sm text-site-fg-2">Opens your UPI app to pay this order now.</p>
            <a
              href={placedOrder.paymentLink}
              target="_blank"
              rel="noopener noreferrer"
              className={`${primaryButton} mt-3 h-12 w-full`}
            >
              Pay {formatRupees(placedOrder.totalAmount)} by UPI
            </a>
          </div>
        )}
      </TablesideSheet>
    );
  }

  const lines = Object.entries(cart);

  return (
    <TablesideSheet
      title="Your order"
      subtitle={table ? `Table ${table}` : undefined}
      onClose={close}
      footer={
        lines.length > 0 && (
          <>
            {!tableInfo?.tableId && (
              <p className="mb-2 text-sm text-site-fg-2">
                Scan the QR code on your table to send this order.
              </p>
            )}
            <button
              type="submit"
              form="tableside-order-form"
              disabled={isSubmitting || !tableInfo?.tableId}
              className={`${primaryButton} h-12 w-full text-base`}
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="h-5 w-5 motion-safe:animate-spin" aria-hidden="true" />
                  Placing order…
                </>
              ) : (
                <>
                  Place order
                  <span className="tabular-nums">· {formatRupees(totalAmount)}</span>
                </>
              )}
            </button>
          </>
        )
      }
    >
      {lines.length === 0 ? (
        <div className="py-8 text-center">
          <p className="font-heading text-xl">Nothing added yet</p>
          <p className="mt-1 text-sm text-site-fg-2">Tap Add next to a dish to start your order.</p>
          <button type="button" onClick={close} className={`${quietButton} mt-5 h-11 px-5`}>
            Back to the menu
          </button>
        </div>
      ) : (
        <form id="tableside-order-form" onSubmit={handleSubmit}>
          <ul className="divide-y divide-site-line">
            {lines.map(([foodId, entry]) => (
              <li key={foodId} className="py-3 first:pt-0">
                <div className="flex items-start gap-3">
                  <div className="min-w-0 flex-1">
                    <p className="font-medium leading-snug">{entry.item.name}</p>
                    <p className="mt-0.5 text-sm tabular-nums text-site-fg-2">
                      {formatRupees(entry.item.price)} each
                    </p>
                  </div>
                  <TablesideQuantity item={entry.item} />
                </div>
                <label htmlFor={`tt-note-${foodId}`} className="sr-only">
                  Cooking note for {entry.item.name}
                </label>
                <input
                  id={`tt-note-${foodId}`}
                  type="text"
                  placeholder="Cooking note, e.g. less spicy"
                  value={entry.specialRequest || ''}
                  onChange={(e) => updateSpecialRequest(foodId, e.target.value)}
                  className={`${fieldClass} mt-2`}
                />
              </li>
            ))}
          </ul>

          <div className="mt-2 flex items-baseline justify-between border-t border-site-line pt-3">
            <span className="text-sm text-site-fg-2">
              Subtotal · {totalItemsCount} item{totalItemsCount > 1 ? 's' : ''}
            </span>
            <span className="text-lg font-semibold tabular-nums">{formatRupees(totalAmount)}</span>
          </div>

          <fieldset className="mt-6 space-y-3">
            <legend className="mb-1 font-heading text-lg">
              Your details <span className="font-sans text-sm text-site-fg-3">(optional)</span>
            </legend>
            <div>
              <label htmlFor="tt-name" className="mb-1 block text-sm font-medium text-site-fg-2">
                Name
              </label>
              <input
                id="tt-name"
                type="text"
                autoComplete="name"
                placeholder="e.g. Rahul"
                value={customerName}
                onChange={setField('customerName')}
                className={fieldClass}
              />
            </div>
            <div>
              <label htmlFor="tt-phone" className="mb-1 block text-sm font-medium text-site-fg-2">
                Phone, for a WhatsApp receipt
              </label>
              <input
                id="tt-phone"
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                placeholder="e.g. 9876543210"
                value={customerPhone}
                onChange={setField('customerPhone')}
                className={fieldClass}
              />
            </div>
            <div>
              <label htmlFor="tt-notes" className="mb-1 block text-sm font-medium text-site-fg-2">
                Note for the whole table
              </label>
              <textarea
                id="tt-notes"
                rows={2}
                placeholder="e.g. Serve the starters first"
                value={specialInstructions}
                onChange={setField('specialInstructions')}
                className={`${fieldClass} resize-none`}
              />
            </div>
          </fieldset>
        </form>
      )}
    </TablesideSheet>
  );
};

export default TablesideOrderSheet;
