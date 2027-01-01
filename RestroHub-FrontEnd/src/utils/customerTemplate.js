// Which customer page layout a site's templateKey renders.
// Only the tableside key has its own layout; every other key (modern_v2, luxury_v1, unknown,
// missing) keeps the classic one-page site, exactly as before templates switched anything.
export const TABLESIDE_TEMPLATE_KEY = 'tableside_v1';

export const resolveCustomerTemplate = (templateKey) =>
  templateKey === TABLESIDE_TEMPLATE_KEY ? 'tableside' : 'classic';

// Every category with its dishes, in menu order. Same lookup as MenuSection: the items map
// (what SiteContext builds) first, then category objects that carry their own foods.
export const menuSections = (menu) =>
  (menu?.categories || []).map((cat) => {
    const name = typeof cat === 'string' ? cat : cat?.name || `Category ${cat?.categoryId || ''}`;
    if (menu.items?.[name]) return { name, items: menu.items[name] };
    const foods = typeof cat === 'object' && Array.isArray(cat.foods) ? cat.foods : [];
    return {
      name,
      items: foods.map((f) => ({
        id: f.foodId ?? f.id,
        foodId: f.foodId ?? f.id,
        name: f.name,
        description: f.description,
        image: f.imageUrl || f.image,
        price: f.price,
        isVeg: f.isVeg,
        isAvailable: f.isAvailable,
      })),
    };
  });

export const formatRupees = (price) => {
  if (price === 'varies') return price;
  const n = Number(price) || 0;
  return `₹${Number.isInteger(n) ? n : n.toFixed(2)}`;
};
