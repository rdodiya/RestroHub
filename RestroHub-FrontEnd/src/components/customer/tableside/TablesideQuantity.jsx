import { Minus, Plus } from 'lucide-react';
import { useCustomerOrder } from '@context/CustomerOrderContext.jsx';
import { focusRing } from './ui';

// Add button that turns into a - n + stepper once the dish is in the order.
const TablesideQuantity = ({ item, size = 'md', className = '' }) => {
  const { cart, addToCart, updateQuantity } = useCustomerOrder();
  const foodId = item.foodId || item.id;
  const quantity = cart[foodId]?.quantity || 0;
  const h = size === 'lg' ? 'h-12 text-base' : 'h-11 text-sm';

  if (item.isAvailable === false) {
    return (
      <span
        className={`inline-flex ${h} items-center rounded-lg border border-dashed border-site-line px-3 font-medium text-site-fg-3 ${className}`}
      >
        Sold out
      </span>
    );
  }

  if (quantity === 0) {
    return (
      <button
        type="button"
        onClick={() => addToCart(item)}
        aria-label={`Add ${item.name}`}
        className={`inline-flex ${h} min-w-[6rem] items-center justify-center gap-1.5 rounded-lg border border-site-primary bg-site-bg px-4 font-semibold text-site-primary shadow-sm transition-colors duration-150 hover:bg-site-button hover:text-site-on-button active:scale-[0.97] motion-reduce:transform-none ${focusRing} ${className}`}
      >
        <Plus className="h-4 w-4" aria-hidden="true" />
        Add
      </button>
    );
  }

  const step = `inline-flex h-full w-10 items-center justify-center transition-opacity hover:opacity-80 ${focusRing}`;
  return (
    <div
      className={`inline-flex ${h} min-w-[6rem] items-stretch overflow-hidden rounded-lg bg-site-button font-semibold text-site-on-button shadow-sm ${className}`}
    >
      <button
        type="button"
        onClick={() => updateQuantity(foodId, -1)}
        aria-label={`Remove one ${item.name}`}
        className={step}
      >
        <Minus className="h-4 w-4" aria-hidden="true" />
      </button>
      <span
        className="flex min-w-[1.5rem] items-center justify-center tabular-nums"
        aria-live="polite"
      >
        {quantity}
      </span>
      <button
        type="button"
        onClick={() => updateQuantity(foodId, 1)}
        aria-label={`Add one more ${item.name}`}
        className={step}
      >
        <Plus className="h-4 w-4" aria-hidden="true" />
      </button>
    </div>
  );
};

export default TablesideQuantity;
