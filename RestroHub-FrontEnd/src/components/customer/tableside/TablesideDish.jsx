import { formatRupees } from '@/utils/customerTemplate';
import VegMark from './VegMark';
import TablesideQuantity from './TablesideQuantity';
import { focusRing } from './ui';

// One menu line: name, note and price read like a printed card; the photo and the add
// control sit on the right where the thumb is.
const TablesideDish = ({ item, onOpen }) => {
  const soldOut = item.isAvailable === false;
  return (
    <li className={`flex gap-4 py-5 ${soldOut ? 'opacity-60' : ''}`}>
      <div className="min-w-0 flex-1">
        <div className="flex items-start gap-2">
          <VegMark isVeg={item.isVeg} className="mt-[0.4rem]" />
          <h3 className="font-heading text-lg leading-snug">
            <button
              type="button"
              onClick={() => onOpen(item)}
              className={`rounded-sm text-left text-site-fg underline-offset-4 transition-colors hover:text-site-primary hover:underline ${focusRing}`}
            >
              {item.name}
            </button>
          </h3>
        </div>
        <p className="mt-1 pl-[1.375rem] font-semibold tabular-nums text-site-fg">
          {formatRupees(item.price)}
        </p>
        {item.description && (
          <p className="mt-1.5 line-clamp-2 pl-[1.375rem] text-sm leading-relaxed text-site-fg-2">
            {item.description}
          </p>
        )}
      </div>

      <div className="flex w-28 shrink-0 flex-col items-center">
        {item.image && (
          // Pointer shortcut to the same details the name button opens.
          <div
            onClick={() => onOpen(item)}
            className="aspect-square w-28 cursor-pointer overflow-hidden rounded-xl bg-site-bg-3"
          >
            <img
              src={item.image}
              alt=""
              loading="lazy"
              className={`h-full w-full object-cover ${soldOut ? 'grayscale' : ''}`}
            />
          </div>
        )}
        <TablesideQuantity item={item} className={item.image ? '-mt-5' : 'mt-1'} />
      </div>
    </li>
  );
};

export default TablesideDish;
