import { formatRupees } from '@/utils/customerTemplate';
import TablesideSheet from './TablesideSheet';
import TablesideQuantity from './TablesideQuantity';
import VegMark from './VegMark';

const TablesideDishSheet = ({ item, onClose }) => (
  <TablesideSheet
    title={item.name}
    onClose={onClose}
    footer={
      <div className="flex items-center justify-between gap-4">
        <p className="font-heading text-2xl tabular-nums">{formatRupees(item.price)}</p>
        <TablesideQuantity item={item} size="lg" />
      </div>
    }
  >
    {item.image && (
      <img
        src={item.image}
        alt={item.name}
        className={`mb-4 aspect-[4/3] w-full rounded-xl object-cover ${item.isAvailable === false ? 'grayscale' : ''}`}
      />
    )}
    <p className="flex items-center gap-2 text-sm text-site-fg-2">
      <VegMark isVeg={item.isVeg} />
      {item.isVeg ? 'Vegetarian' : 'Non-vegetarian'}
      {item.isAvailable === false && (
        <span className="text-site-fg-3">· Currently unavailable</span>
      )}
    </p>
    {item.description && (
      <p className="mt-3 max-w-prose leading-relaxed text-site-fg">{item.description}</p>
    )}
  </TablesideSheet>
);

export default TablesideDishSheet;
