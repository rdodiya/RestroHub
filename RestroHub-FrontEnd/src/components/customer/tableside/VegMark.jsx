// The Indian veg / non-veg food symbol: a square with a dot. Its colours are regulated, so
// they stay fixed in every restaurant theme.
const VegMark = ({ isVeg, className = '' }) => (
  <span
    role="img"
    aria-label={isVeg ? 'Vegetarian' : 'Non-vegetarian'}
    title={isVeg ? 'Vegetarian' : 'Non-vegetarian'}
    className={`inline-flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-[2px] border-[1.5px] bg-site-bg ${className}`}
    // theme-allow: food-mark
    style={{ borderColor: isVeg ? '#16a34a' : '#a0381e' }}
  >
    <span
      className="h-1.5 w-1.5 rounded-full"
      // theme-allow: food-mark
      style={{ backgroundColor: isVeg ? '#16a34a' : '#a0381e' }}
    />
  </span>
);

export default VegMark;
