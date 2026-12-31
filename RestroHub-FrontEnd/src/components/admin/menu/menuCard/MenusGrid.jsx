// MenusGrid.jsx
import { useState, useEffect, forwardRef, useImperativeHandle } from 'react';
import { useBranch } from '@context/BranchContext';
import {
  Search,
  RefreshCw,
  AlertCircle,
  UtensilsCrossed,
  Edit3,
  Trash2,
  MapPin,
  Tag,
  MoreVertical,
  Plus,
  FileText,
  Eye,
  X,
  ChevronRight,
  Hash,
  Building2,
  Layers,
  Shield,
  Sparkles,
  Clock,
  Leaf,
  Drumstick,
  IndianRupee,
  ImageOff,
  ChevronDown,
  Star,
  Flame,
  Coffee,
  BadgePercent,
  Calendar,
  CalendarRange,
} from 'lucide-react';
import { Dialog } from '@headlessui/react';
import api from '@services/common/api';
import AdminSkeleton from '../../AdminSkeleton';
import toast from 'react-hot-toast';

// ============================================
// CONSTANTS
// ============================================
// One accent for every menu (was eight hue gradients); kept as a function so call sites stay as they are.
const getCardGradient = () => 'bg-accent';

const categoryStyleSets = [
  {
    bg: 'bg-accent-soft',
    text: 'text-accent-ink',
    border: 'border-accent-line',
    dot: 'bg-accent',
    light: 'bg-raised',
  },
];

const getCategoryStyle = (index) => categoryStyleSets[index % categoryStyleSets.length];

// ============================================
// VEG / NON-VEG INDICATOR
// ============================================
const VegIndicator = ({ isVeg }) => (
  <div
    className={`
      w-5 h-5 border-2 rounded-sm flex items-center justify-center shrink-0
      ${isVeg ? 'border-veg' : 'border-nonveg'}
    `}
    title={isVeg ? 'Vegetarian' : 'Non-Vegetarian'}
  >
    <div className={`w-2 h-2 rounded-full ${isVeg ? 'bg-veg' : 'bg-nonveg'}`} />
  </div>
);

// ============================================
// FOOD ITEM ROW (inside detail modal)
// ============================================
const FoodItemRow = ({ food, isLast }) => {
  const hasDiscount = food.discountedPrice && food.discountedPrice < food.price;

  return (
    <div
      className={`
        flex items-start gap-3 sm:gap-4 py-4 group/food
        ${!isLast ? 'border-b border-dashed border-line' : ''}
        hover:bg-surface-2/60 -mx-3 px-3 rounded-lg transition-colors
      `}
    >
      {/* Food Image or Placeholder */}
      <div
        className="w-16 h-16 sm:w-20 sm:h-20 rounded-xl overflow-hidden shrink-0
                      bg-surface-2 border border-line"
      >
        {food.imageUrl ? (
          <img
            src={food.imageUrl}
            alt={food.name}
            className="w-full h-full object-cover"
            onError={(e) => {
              e.target.style.display = 'none';
              e.target.nextSibling.style.display = 'flex';
            }}
          />
        ) : null}
        <div
          className={`w-full h-full items-center justify-center bg-surface
                      ${food.imageUrl ? 'hidden' : 'flex'}`}
        >
          <Coffee className="w-6 h-6 text-fg-3/70" />
        </div>
      </div>

      {/* Food Details */}
      <div className="flex-1 min-w-0">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 mb-1">
              <VegIndicator isVeg={food.isVeg} />
              <h4 className="font-semibold text-fg text-sm sm:text-base truncate">{food.name}</h4>
              {!food.isAvailable && (
                <span
                  className="px-2 py-0.5 bg-danger-bg text-danger text-[10px] font-bold
                                 rounded-full uppercase tracking-wider shrink-0"
                >
                  Unavailable
                </span>
              )}
            </div>

            {food.description && (
              <p className="text-xs sm:text-sm text-fg-3 line-clamp-2 leading-relaxed mb-1.5">
                {food.description}
              </p>
            )}

            {/* Meta Tags */}
            <div className="flex flex-wrap items-center gap-2">
              {food.preparationTime && (
                <span className="inline-flex items-center gap-1 text-[11px] text-fg-3 font-medium">
                  <Clock className="w-3 h-3" />
                  {food.preparationTime} min
                </span>
              )}
              {food.servingSize && (
                <span className="inline-flex items-center gap-1 text-[11px] text-fg-3 font-medium">
                  <UtensilsCrossed className="w-3 h-3" />
                  {food.servingSize}
                </span>
              )}
              {food.foodType && (
                <span className="inline-flex items-center gap-1 text-[11px] text-fg-3 font-medium">
                  <Flame className="w-3 h-3" />
                  {food.foodType}
                </span>
              )}
            </div>
          </div>

          {/* Price */}
          <div className="text-right shrink-0 ml-2">
            {hasDiscount ? (
              <>
                <div className="flex items-center gap-1 justify-end mb-0.5">
                  <BadgePercent className="w-3.5 h-3.5 text-ok" />
                  <span className="text-xs text-ok font-bold">OFFER</span>
                </div>
                <p className="text-sm text-fg-3 line-through">₹{Number(food.price).toFixed(0)}</p>
                <p className="text-lg font-bold text-ok">
                  ₹{Number(food.discountedPrice).toFixed(0)}
                </p>
              </>
            ) : (
              <p className={`text-lg font-bold ${food.isAvailable ? 'text-fg' : 'text-fg-3'}`}>
                ₹{Number(food.price).toFixed(0)}
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

// ============================================
// CATEGORY SECTION (inside detail modal)
// ============================================
const CategoryMenuSection = ({ category, index, defaultExpanded = true }) => {
  const [expanded, setExpanded] = useState(defaultExpanded);
  const style = getCategoryStyle(index);
  const foodCount = category.foods?.length || category.foodCount || 0;

  return (
    <div
      className={`rounded-2xl border overflow-hidden transition-colors duration-200
                     ${expanded ? `${style.border} shadow-sm` : 'border-line'}`}
    >
      {/* Category Header */}
      <button
        onClick={() => setExpanded(!expanded)}
        className={`
          w-full flex items-center justify-between px-5 py-4 text-left
          transition-colors duration-200
          ${expanded ? `${style.bg} border-b ${style.border}` : 'bg-raised hover:bg-surface-2'}
        `}
      >
        <div className="flex items-center gap-3 min-w-0 flex-1">
          <div
            className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0
                           ${expanded ? style.light : 'bg-surface-2'}`}
          >
            <Tag className={`w-4 h-4 ${expanded ? style.text : 'text-fg-3'}`} />
          </div>
          <div className="min-w-0">
            <h3
              className={`font-bold text-sm sm:text-base truncate
                           ${expanded ? style.text : 'text-fg-2'}`}
            >
              {category.name}
            </h3>
            {category.description && (
              <p className="text-xs text-fg-3 truncate mt-0.5">{category.description}</p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0 ml-3">
          <span
            className={`
            px-2.5 py-1 text-xs font-bold rounded-full
            ${expanded ? `${style.light} ${style.text}` : 'bg-surface-2 text-fg-3'}
          `}
          >
            {foodCount} {foodCount === 1 ? 'item' : 'items'}
          </span>
          <ChevronDown
            className={`w-5 h-5 transition-transform duration-200
                       ${expanded ? 'rotate-180' : ''}
                       ${expanded ? style.text : 'text-fg-3'}`}
          />
        </div>
      </button>

      {/* Food Items List */}
      {expanded && (
        <div className="bg-raised px-5 py-2">
          {category.foods && category.foods.length > 0 ? (
            category.foods.map((food, idx) => (
              <FoodItemRow
                key={food.foodId}
                food={food}
                isLast={idx === category.foods.length - 1}
              />
            ))
          ) : (
            <div className="py-8 text-center">
              <Coffee className="w-8 h-8 text-fg-3/50 mx-auto mb-2" />
              <p className="text-sm text-fg-3 italic">No items in this category yet</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

// ============================================
// MENU DETAIL MODAL (HOTEL MENU STYLE)
// ============================================
const MenuDetailModal = ({ isOpen, onClose, menu, onEdit, onDelete }) => {
  const [activeSection, setActiveSection] = useState('menu');

  if (!menu) return null;

  const gradient = getCardGradient(menu.menuId);
  const totalFoods =
    menu.totalFoodCount ||
    menu.categories?.reduce((sum, cat) => sum + (cat.foods?.length || 0), 0) ||
    0;
  const vegCount =
    menu.categories?.reduce(
      (sum, cat) => sum + (cat.foods?.filter((f) => f.isVeg).length || 0),
      0
    ) || 0;
  const nonVegCount = totalFoods - vegCount;

  return (
    <Dialog open={isOpen} onClose={onClose} className="app-ui font-ui relative z-50 text-fg">
      <div className="fixed inset-0 bg-scrim/60" aria-hidden="true" />

      <div className="fixed inset-0 flex items-center justify-center p-3 sm:p-4">
        <Dialog.Panel
          className="w-full max-w-3xl bg-raised rounded-3xl shadow-pop border border-line animate-fade-up
                     max-h-[94vh] overflow-hidden flex flex-col"
        >
          {/* ========== HERO HEADER ========== */}
          <div className={`relative ${gradient} shrink-0 overflow-hidden`}>
            {/* Decorative Elements */}
            <div className="absolute inset-0">
              <div className="absolute -top-10 -right-10 w-40 h-40 rounded-full bg-on-accent/10" />
              <div className="absolute -bottom-10 -left-10 w-32 h-32 rounded-full bg-on-accent/5" />
              <div className="absolute top-1/2 right-1/4 w-24 h-24 rounded-full bg-on-accent/5" />
              {/* Pattern overlay */}
              <div
                className="absolute inset-0 opacity-5"
                style={{
                  backgroundImage: `radial-gradient(circle at 2px 2px, white 1px, transparent 0)`,
                  backgroundSize: '24px 24px',
                }}
              />
            </div>

            <div className="relative px-6 sm:px-8 pt-6 pb-5">
              {/* Close */}
              <button
                onClick={onClose}
                className="absolute top-4 right-4 p-2 bg-on-accent/15 hover:bg-on-accent/25
                           rounded-xl transition-colors"
              >
                <X className="w-5 h-5 text-on-accent" />
              </button>

              {/* Title Row */}
              <div className="flex items-start gap-4 mb-4">
                <div
                  className="w-14 h-14 bg-on-accent/20 rounded-2xl flex items-center
                                justify-center border border-on-accent/20 shrink-0"
                >
                  <UtensilsCrossed className="w-7 h-7 text-on-accent" />
                </div>
                <div className="min-w-0 flex-1">
                  <Dialog.Title className="text-xl sm:text-2xl font-bold text-on-accent leading-tight">
                    {menu.menuName}
                  </Dialog.Title>
                  <div className="flex items-center gap-3 mt-2 flex-wrap">
                    <span
                      className={`inline-flex items-center gap-1.5 px-3 py-1 text-xs font-bold
                                      rounded-full border
                                      ${
                                        menu.isDeleted
                                          ? 'bg-on-accent/15 text-on-accent border-on-accent/20'
                                          : 'bg-on-accent/15 text-on-accent border-on-accent/20'
                                      }`}
                    >
                      <span
                        className={`w-2 h-2 rounded-full ${
                          menu.isDeleted ? 'bg-on-accent/60' : 'bg-on-accent animate-pulse'
                        }`}
                      />
                      {menu.isDeleted ? 'Deleted' : 'Active'}
                    </span>
                    {menu.branch && (
                      <span
                        className="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-medium
                                       rounded-full bg-on-accent/15 text-on-accent/90
                                       border border-on-accent/10"
                      >
                        <MapPin className="w-3 h-3" />
                        {menu.branch.name}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Quick Stats Row */}
              <div className="grid grid-cols-4 gap-2 sm:gap-3">
                {[
                  { label: 'Categories', value: menu.categories?.length || 0, icon: Layers },
                  { label: 'Total Items', value: totalFoods, icon: UtensilsCrossed },
                  { label: 'Veg', value: vegCount, icon: Leaf },
                  { label: 'Non-Veg', value: nonVegCount, icon: Drumstick },
                ].map((stat, i) => (
                  <div
                    key={i}
                    className="bg-on-accent/15 rounded-xl px-3 py-2.5
                                          border border-on-accent/10 text-center"
                  >
                    <stat.icon className="w-4 h-4 text-on-accent/70 mx-auto mb-1" />
                    <p className="text-lg sm:text-xl font-bold text-on-accent leading-none">
                      {stat.value}
                    </p>
                    <p className="text-[10px] sm:text-xs text-on-accent/60 font-medium mt-0.5">
                      {stat.label}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* Section Tabs */}
            <div className="relative px-6 sm:px-8 pb-0 flex gap-1">
              {[
                { id: 'menu', label: 'Full Menu', icon: UtensilsCrossed },
                { id: 'info', label: 'Details', icon: FileText },
              ].map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveSection(tab.id)}
                  className={`
                    flex items-center gap-1.5 px-4 py-2.5 text-xs sm:text-sm font-semibold
                    rounded-t-xl transition-colors duration-200
                    ${
                      activeSection === tab.id
                        ? 'bg-raised text-fg shadow-sm'
                        : 'bg-on-accent/10 text-on-accent/70 hover:bg-on-accent/20 hover:text-on-accent'
                    }
                  `}
                >
                  <tab.icon className="w-3.5 h-3.5" />
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {/* ========== BODY ========== */}
          <div className="flex-1 overflow-y-auto">
            {/* ---- FULL MENU VIEW ---- */}
            {activeSection === 'menu' && (
              <div className="px-6 sm:px-8 py-6 space-y-4">
                {menu.menuDesc && (
                  <div
                    className="p-4 bg-warn-bg rounded-xl border border-warn/30
                                  flex items-start gap-3"
                  >
                    <Sparkles className="w-5 h-5 text-warn shrink-0 mt-0.5" />
                    <p className="text-sm text-warn leading-relaxed italic">{menu.menuDesc}</p>
                  </div>
                )}

                {/* Veg / Non-Veg Legend */}
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div className="flex items-center gap-1.5">
                      <VegIndicator isVeg={true} />
                      <span className="text-xs text-fg-3 font-medium">Veg</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <VegIndicator isVeg={false} />
                      <span className="text-xs text-fg-3 font-medium">Non-Veg</span>
                    </div>
                  </div>
                  <span className="text-xs text-fg-3">
                    {totalFoods} items across {menu.categories?.length || 0} categories
                  </span>
                </div>

                {/* Category Sections */}
                {menu.categories && menu.categories.length > 0 ? (
                  <div className="space-y-3">
                    {menu.categories.map((cat, idx) => (
                      <CategoryMenuSection
                        key={cat.categoryId}
                        category={cat}
                        index={idx}
                        defaultExpanded={idx < 3}
                      />
                    ))}
                  </div>
                ) : (
                  <div className="py-12 text-center">
                    <div
                      className="w-16 h-16 bg-surface-2 rounded-2xl flex items-center
                                    justify-center mx-auto mb-4"
                    >
                      <UtensilsCrossed className="w-8 h-8 text-fg-3/70" />
                    </div>
                    <p className="text-fg-3 font-medium mb-1">No categories yet</p>
                    <p className="text-sm text-fg-3">
                      Add categories with food items to build your menu
                    </p>
                  </div>
                )}
              </div>
            )}

            {/* ---- DETAILS VIEW ---- */}
            {activeSection === 'info' && (
              <div className="px-6 sm:px-8 py-6 space-y-6">
                {/* Description */}
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 bg-accent-soft rounded-lg flex items-center justify-center">
                      <FileText className="w-4 h-4 text-accent" />
                    </div>
                    <h3 className="text-sm font-bold text-fg-2 uppercase tracking-wider">
                      Description
                    </h3>
                  </div>
                  <div className="ml-10 p-4 bg-surface rounded-xl border border-line">
                    <p className="text-sm text-fg-2 leading-relaxed">
                      {menu.menuDesc || (
                        <span className="italic text-fg-3">No description provided</span>
                      )}
                    </p>
                  </div>
                </div>

                {/* Branch */}
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 bg-ok-bg rounded-lg flex items-center justify-center">
                      <Building2 className="w-4 h-4 text-ok" />
                    </div>
                    <h3 className="text-sm font-bold text-fg-2 uppercase tracking-wider">Branch</h3>
                  </div>
                  <div className="ml-10">
                    {menu.branch ? (
                      <div
                        className="p-4 bg-ok-bg rounded-xl
                                      border border-ok/30"
                      >
                        <div className="flex items-center gap-3">
                          <div
                            className="w-10 h-10 bg-ok-bg rounded-xl flex items-center
                                          justify-center shrink-0"
                          >
                            <MapPin className="w-5 h-5 text-ok" />
                          </div>
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-fg">{menu.branch.name}</p>
                            {menu.branch.address?.city && (
                              <p className="text-xs text-fg-3 mt-0.5">
                                📍 {menu.branch.address.city}
                                {menu.branch.address?.state ? `, ${menu.branch.address.state}` : ''}
                              </p>
                            )}
                            {menu.branch.phone && (
                              <p className="text-xs text-fg-3 mt-0.5">📞 {menu.branch.phone}</p>
                            )}
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div
                        className="p-4 bg-surface rounded-xl border border-dashed border-line
                                      text-center"
                      >
                        <MapPin className="w-5 h-5 text-fg-3/70 mx-auto mb-1" />
                        <p className="text-sm text-fg-3 italic">No branch assigned</p>
                      </div>
                    )}
                  </div>
                </div>

                {/* All Categories List */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 bg-accent-soft rounded-lg flex items-center justify-center">
                        <Layers className="w-4 h-4 text-accent" />
                      </div>
                      <h3 className="text-sm font-bold text-fg-2 uppercase tracking-wider">
                        All Categories
                      </h3>
                    </div>
                    {menu.categories && menu.categories.length > 0 && (
                      <span
                        className="px-2.5 py-1 bg-accent-soft text-accent-ink text-xs font-bold
                                       rounded-full"
                      >
                        {menu.categories.length} total
                      </span>
                    )}
                  </div>
                  <div className="ml-10">
                    {menu.categories && menu.categories.length > 0 ? (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {menu.categories.map((cat, idx) => {
                          const style = getCategoryStyle(idx);
                          return (
                            <div
                              key={cat.categoryId}
                              className={`flex items-center gap-3 px-4 py-3 rounded-xl border
                                          ${style.bg} ${style.border}
                                          transition-colors`}
                            >
                              <div className={`w-2.5 h-2.5 rounded-full ${style.dot} shrink-0`} />
                              <div className="min-w-0 flex-1">
                                <p className={`text-sm font-semibold ${style.text} truncate`}>
                                  {cat.name}
                                </p>
                                <p className="text-xs text-fg-3 mt-0.5">
                                  {cat.foodCount || cat.foods?.length || 0} items
                                </p>
                              </div>
                              <Tag className={`w-3.5 h-3.5 ${style.text} opacity-50 shrink-0`} />
                            </div>
                          );
                        })}
                      </div>
                    ) : (
                      <div
                        className="p-4 bg-surface rounded-xl border border-dashed border-line
                                      text-center"
                      >
                        <Tag className="w-5 h-5 text-fg-3/70 mx-auto mb-1" />
                        <p className="text-sm text-fg-3 italic">No categories assigned</p>
                      </div>
                    )}
                  </div>
                </div>

                {/* Status Info */}
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 bg-accent-soft rounded-lg flex items-center justify-center">
                      <Shield className="w-4 h-4 text-accent-ink" />
                    </div>
                    <h3 className="text-sm font-bold text-fg-2 uppercase tracking-wider">
                      Status Info
                    </h3>
                  </div>
                  <div className="ml-10 grid grid-cols-2 gap-3">
                    <div className="p-3 bg-surface rounded-xl border border-line">
                      <p className="text-xs text-fg-3 font-medium mb-1">Menu ID</p>
                      <p className="text-sm font-bold text-fg"># {menu.menuId}</p>
                    </div>
                    <div className="p-3 bg-surface rounded-xl border border-line">
                      <p className="text-xs text-fg-3 font-medium mb-1">Status</p>
                      <div className="flex items-center gap-1.5">
                        <span
                          className={`w-2 h-2 rounded-full ${
                            menu.isDeleted ? 'bg-danger' : 'bg-ok animate-pulse'
                          }`}
                        />
                        <p
                          className={`text-sm font-bold ${
                            menu.isDeleted ? 'text-danger' : 'text-ok'
                          }`}
                        >
                          {menu.isDeleted ? 'Deleted' : 'Active'}
                        </p>
                      </div>
                    </div>
                    <div className="p-3 bg-surface rounded-xl border border-line">
                      <p className="text-xs text-fg-3 font-medium mb-1">Total Items</p>
                      <p className="text-sm font-bold text-fg">{totalFoods}</p>
                    </div>
                    <div className="p-3 bg-surface rounded-xl border border-line">
                      <p className="text-xs text-fg-3 font-medium mb-1">Branch</p>
                      <p className="text-sm font-bold text-fg truncate">
                        {menu.branch?.name || 'Unassigned'}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Schedule & Recurrence */}
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 bg-accent-soft rounded-lg flex items-center justify-center">
                      <CalendarRange className="w-4 h-4 text-accent-ink" />
                    </div>
                    <h3 className="text-sm font-bold text-fg-2 uppercase tracking-wider">
                      Schedule & Recurrence
                    </h3>
                  </div>
                  <div className="ml-10 grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="p-3 bg-accent-soft rounded-xl border border-accent-line">
                      <p className="text-xs text-accent font-medium mb-1">Assigned Date Range</p>
                      <p className="text-sm font-bold text-fg">
                        {menu.startDate || menu.endDate
                          ? `${menu.startDate || 'Start'} to ${menu.endDate || 'Ongoing'}`
                          : 'Everyday / All Dates'}
                      </p>
                    </div>
                    <div className="p-3 bg-surface rounded-xl border border-line">
                      <p className="text-xs text-fg-3 font-medium mb-1">Active Days of Week</p>
                      <p className="text-sm font-bold text-fg">
                        {menu.dayOfWeek
                          ? menu.dayOfWeek
                              .split(',')
                              .map((d) => d.trim())
                              .join(', ')
                          : 'All 7 Days (Mon - Sun)'}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* ========== FOOTER ========== */}
          <div
            className="sticky bottom-0 bg-raised border-t border-line px-6 sm:px-8 py-4
                          flex items-center justify-between shrink-0"
          >
            <button
              onClick={onClose}
              className="px-5 py-2.5 border border-line rounded-xl hover:bg-surface-2
                         transition-colors font-medium text-fg-2 text-sm"
            >
              Close
            </button>
            <div className="flex gap-2.5">
              <button
                onClick={() => {
                  onClose();
                  setTimeout(() => onDelete(menu.menuId), 200);
                }}
                className="flex items-center gap-2 px-4 py-2.5 border border-danger-line
                           text-danger rounded-xl hover:bg-danger-bg transition-colors
                           font-medium text-sm"
              >
                <Trash2 className="w-4 h-4" />
                <span className="hidden sm:inline">Delete</span>
              </button>
              <button
                onClick={() => {
                  onClose();
                  setTimeout(() => onEdit(menu), 200);
                }}
                className="flex items-center gap-2 px-5 py-2.5 bg-accent
                            text-on-accent rounded-xl hover:bg-accent-hover
                            transition-colors font-semibold text-sm"
              >
                <Edit3 className="w-4 h-4" />
                Edit Menu
              </button>
            </div>
          </div>
        </Dialog.Panel>
      </div>
    </Dialog>
  );
};

// ============================================
// MENU CARD COMPONENT
// ============================================
const MenuCard = ({ menu, onEdit, onDelete, onView, deleting }) => {
  const [showActions, setShowActions] = useState(false);

  const gradient = getCardGradient(menu.menuId);
  const visibleCategories = menu.categories?.slice(0, 3) || [];
  const remainingCount = (menu.categories?.length || 0) - 3;
  const totalFoods =
    menu.totalFoodCount ||
    menu.categories?.reduce((sum, cat) => sum + (cat.foods?.length || 0), 0) ||
    0;

  return (
    <div
      className={`
        group relative bg-raised rounded-2xl overflow-hidden
        transition-colors duration-150 ease-ui
        hover:border-line-strong
        ${
          menu.isDeleted
            ? 'border-2 border-danger-line ring-1 ring-danger/20'
            : 'border border-line shadow-card'
        }
      `}
    >
      {/* Gradient Top Bar */}
      <div
        className={`h-2 ${gradient}
                       ${menu.isDeleted ? 'opacity-30' : 'opacity-100'}`}
      />

      <div className="p-5 sm:p-6">
        {/* Top: Icon + Name + Actions */}
        <div className="flex items-start justify-between mb-3">
          <div className="flex items-center gap-3 min-w-0 flex-1">
            <div
              className={`
                relative w-12 h-12 rounded-2xl flex items-center justify-center shrink-0
                ${menu.isDeleted ? 'bg-danger-bg' : `${gradient}`}
              `}
            >
              <UtensilsCrossed
                className={`w-5 h-5
                            ${menu.isDeleted ? 'text-danger' : 'text-on-accent'}`}
              />
              {!menu.isDeleted && (
                <div
                  className="absolute -top-1 -right-1 w-3.5 h-3.5 bg-ok rounded-full
                                border-2 border-raised"
                >
                  <div className="w-full h-full bg-ok rounded-full" />
                </div>
              )}
            </div>

            <div className="min-w-0 flex-1">
              <h3
                className="font-bold text-fg text-base leading-tight truncate
                             group-hover:text-accent-ink transition-colors duration-150"
              >
                {menu.menuName}
              </h3>
              {menu.branch ? (
                <div className="flex items-center gap-1.5 mt-1">
                  <MapPin className="w-3.5 h-3.5 text-ok shrink-0" />
                  <span className="text-xs text-fg-3 truncate font-medium">
                    {menu.branch.name}
                    {menu.branch.address?.city ? ` • ${menu.branch.address.city}` : ''}
                  </span>
                </div>
              ) : (
                <div className="flex items-center gap-1.5 mt-1">
                  <MapPin className="w-3.5 h-3.5 text-fg-3/70 shrink-0" />
                  <span className="text-xs text-fg-3 italic">No branch</span>
                </div>
              )}

              {/* Datewise Schedule Badge */}
              <div className="flex items-center gap-1.5 mt-1.5 flex-wrap">
                {menu.startDate || menu.endDate ? (
                  <span className="inline-flex items-center gap-1 text-[11px] font-medium text-accent-ink bg-accent-soft px-2 py-0.5 rounded-md border border-accent-line">
                    <Calendar className="w-3 h-3 text-accent shrink-0" />
                    {menu.startDate || 'Any'} &rarr; {menu.endDate || 'Ongoing'}
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-[11px] font-medium text-fg-3 bg-surface px-2 py-0.5 rounded-md border border-line">
                    <Calendar className="w-3 h-3 text-fg-3 shrink-0" />
                    All Dates
                  </span>
                )}
                {menu.dayOfWeek && (
                  <span className="inline-flex items-center gap-1 text-[11px] font-medium text-fg-2 bg-surface-2 px-2 py-0.5 rounded-md border border-line">
                    <Clock className="w-3 h-3 text-fg-3 shrink-0" />
                    {menu.dayOfWeek
                      .split(',')
                      .map((d) => d.slice(0, 3))
                      .join(', ')}
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Badge + Dropdown */}
          <div className="flex items-center gap-2 shrink-0 ml-2">
            <span
              className={`
                inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-bold rounded-full
                ${
                  menu.isDeleted
                    ? 'bg-danger-bg text-danger ring-1 ring-danger/20'
                    : 'bg-ok-bg text-ok ring-1 ring-ok/30'
                }
              `}
            >
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  menu.isDeleted ? 'bg-danger' : 'bg-ok animate-pulse'
                }`}
              />
              {menu.isDeleted ? 'Deleted' : 'Active'}
            </span>

            <div className="relative">
              <button
                onClick={() => setShowActions(!showActions)}
                className="p-1.5 hover:bg-surface-2 rounded-lg transition-colors duration-200
                           opacity-0 group-hover:opacity-100"
              >
                <MoreVertical className="w-4 h-4 text-fg-3" />
              </button>

              {showActions && (
                <>
                  <div className="fixed inset-0 z-10" onClick={() => setShowActions(false)} />
                  <div
                    className="absolute right-0 top-full mt-1 z-20 bg-raised border border-line
                                  rounded-xl shadow-pop py-1.5 min-w-[160px] animate-fade-up"
                  >
                    <button
                      onClick={() => {
                        setShowActions(false);
                        onView(menu);
                      }}
                      className="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm text-fg-2
                                 hover:bg-accent-soft hover:text-accent-ink transition-colors"
                    >
                      <Eye className="w-4 h-4 text-accent" />
                      View Full Menu
                    </button>
                    <button
                      onClick={() => {
                        setShowActions(false);
                        onEdit(menu);
                      }}
                      className="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm text-fg-2
                                 hover:bg-warn-bg hover:text-warn transition-colors"
                    >
                      <Edit3 className="w-4 h-4 text-warn" />
                      Edit Menu
                    </button>
                    <div className="h-px bg-line my-1" />
                    <button
                      onClick={() => {
                        setShowActions(false);
                        onDelete(menu.menuId);
                      }}
                      disabled={deleting}
                      className="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm text-danger
                                 hover:bg-danger-bg transition-colors disabled:opacity-50"
                    >
                      <Trash2 className="w-4 h-4" />
                      Delete Menu
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Description */}
        {menu.menuDesc && (
          <div
            className="mb-4 p-3 bg-surface rounded-xl border border-line/80
                          group-hover:bg-accent-soft/40 group-hover:border-accent-line/50
                          transition-colors duration-150"
          >
            <p className="text-sm text-fg-3 line-clamp-2 leading-relaxed">{menu.menuDesc}</p>
          </div>
        )}

        {/* Quick Stats */}
        <div className="grid grid-cols-3 gap-2 mb-4">
          <div className="bg-accent-soft rounded-xl px-3 py-2 text-center border border-accent-line/50">
            <p className="text-base font-bold text-accent-ink">{menu.categories?.length || 0}</p>
            <p className="text-[10px] text-accent font-medium">Categories</p>
          </div>
          <div className="bg-ok-bg rounded-xl px-3 py-2 text-center border border-ok/20">
            <p className="text-base font-bold text-ok">{totalFoods}</p>
            <p className="text-[10px] text-ok font-medium">Items</p>
          </div>
          <div className="bg-surface rounded-xl px-3 py-2 text-center border border-line">
            <p className="text-base font-bold text-fg">#{menu.menuId}</p>
            <p className="text-[10px] text-fg-3 font-medium">Menu ID</p>
          </div>
        </div>

        {/* Categories */}
        <div className="mb-1">
          <div className="flex items-center gap-1.5 mb-2">
            <Tag className="w-3.5 h-3.5 text-fg-3/70" />
            <span className="text-[11px] font-bold text-fg-3 uppercase tracking-widest">
              Categories
            </span>
          </div>
          {menu.categories && menu.categories.length > 0 ? (
            <div className="flex flex-wrap gap-1.5">
              {visibleCategories.map((cat, idx) => {
                const style = getCategoryStyle(idx);
                return (
                  <span
                    key={cat.categoryId}
                    className={`
                      inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold
                      rounded-full border cursor-default
                      ${style.bg} ${style.text} ${style.border}
                    `}
                  >
                    <span className={`w-1.5 h-1.5 rounded-full ${style.dot}`} />
                    {cat.name}
                    {cat.foodCount || cat.foods?.length ? (
                      <span className="opacity-60">({cat.foodCount || cat.foods?.length})</span>
                    ) : null}
                  </span>
                );
              })}
              {remainingCount > 0 && (
                <button
                  onClick={() => onView(menu)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-bold
                             rounded-full bg-surface-2 text-fg-3 border border-line
                             hover:bg-accent-soft hover:text-accent-ink hover:border-accent-line
                             transition-colors duration-200"
                >
                  +{remainingCount} more
                  <ChevronRight className="w-3 h-3" />
                </button>
              )}
            </div>
          ) : (
            <p className="text-xs text-fg-3 italic pl-1">No categories</p>
          )}
        </div>
      </div>

      {/* Card Footer */}
      <div
        className="px-5 sm:px-6 py-3.5 bg-surface
                      border-t border-line flex items-center justify-between"
      >
        <button
          onClick={() => onView(menu)}
          className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold
                     text-accent-ink bg-accent-soft border border-accent-line
                     hover:bg-accent-line/40 rounded-xl transition-colors duration-200"
        >
          <Eye className="w-3.5 h-3.5" />
          Full View
        </button>

        <div className="flex items-center gap-2">
          <button
            onClick={() => onEdit(menu)}
            className="flex items-center gap-1.5 px-3 py-2 text-xs font-semibold
                       text-accent-ink bg-accent-soft border border-accent-line
                       hover:bg-accent-line/40 rounded-xl transition-colors duration-200"
          >
            <Edit3 className="w-3.5 h-3.5" />
            Edit
          </button>
          <button
            onClick={() => onDelete(menu.menuId)}
            disabled={deleting}
            className="flex items-center justify-center w-9 h-9 text-fg-3
                       hover:text-danger hover:bg-danger-bg border border-transparent
                       hover:border-danger-line rounded-xl transition-colors duration-200
                       disabled:opacity-50"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Bottom Accent */}
      <div
        className={`h-0.5 ${gradient} opacity-0 group-hover:opacity-100
                       transition-opacity duration-200`}
      />
    </div>
  );
};

// ============================================
// MAIN MENUS GRID COMPONENT
// ============================================
const MenusGrid = forwardRef(({ onEditMenu, onCreateMenu }, ref) => {
  const [menus, setMenus] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [deletingId, setDeletingId] = useState(null);

  // Detail modal
  const [viewingMenu, setViewingMenu] = useState(null);
  const [selectedDateFilter, setSelectedDateFilter] = useState(''); // '' means All, 'YYYY-MM-DD'
  const [isDetailOpen, setIsDetailOpen] = useState(false);

  const { effectiveBranchId } = useBranch();

  useEffect(() => {
    fetchMenus();
  }, [effectiveBranchId]);

  useImperativeHandle(ref, () => ({
    refreshMenus() {
      fetchMenus();
    },
  }));

  const fetchMenus = async () => {
    try {
      setLoading(true);
      setError(null);

      if (!effectiveBranchId) {
        setMenus([]);
        return;
      }
      const response = await api.get(`/secure/api/v1/menus/branch/${effectiveBranchId}`);

      const menuList = response.data?.content || response.data || [];
      setMenus(Array.isArray(menuList) ? menuList : []);
    } catch (err) {
      console.error('Failed to fetch menus:', err.response?.data || err);
      toast.error('Failed to fetch menus');
      setError('Failed to load menus');
      setMenus([]);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (menuId) => {
    if (!window.confirm('Are you sure you want to delete this menu?')) return;

    try {
      setDeletingId(menuId);
      await api.delete(`/secure/api/v1/menus/${menuId}`);
      setMenus((prev) => prev.filter((m) => m.menuId !== menuId));
    } catch (err) {
      console.error('Failed to delete menu:', err.response?.data || err);
      toast.error(
        err.response?.data?.message || 'Failed to delete menu' // Fallback message
      );
    } finally {
      setDeletingId(null);
    }
  };

  const openDetailModal = (menu) => {
    setViewingMenu(menu);
    setIsDetailOpen(true);
  };

  const closeDetailModal = () => {
    setIsDetailOpen(false);
    setTimeout(() => setViewingMenu(null), 200);
  };

  const checkMenuDateActive = (menu, dateStr) => {
    if (!dateStr) return true;

    // Date range check
    const checkDate = new Date(dateStr);
    if (menu.startDate) {
      const start = new Date(menu.startDate);
      if (checkDate < start) return false;
    }
    if (menu.endDate) {
      const end = new Date(menu.endDate);
      if (checkDate > end) return false;
    }

    // Day of week check
    if (menu.dayOfWeek) {
      const dayNames = [
        'SUNDAY',
        'MONDAY',
        'TUESDAY',
        'WEDNESDAY',
        'THURSDAY',
        'FRIDAY',
        'SATURDAY',
      ];
      const dayName = dayNames[checkDate.getDay()];
      const activeDays = menu.dayOfWeek.split(',').map((d) => d.trim().toUpperCase());
      if (!activeDays.includes(dayName)) return false;
    }

    return true;
  };

  const filteredMenus = menus.filter((menu) => {
    const matchesSearch =
      menu.menuName?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      menu.menuDesc?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      menu.branch?.name?.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesDate = checkMenuDateActive(menu, selectedDateFilter);

    return matchesSearch && matchesDate;
  });

  return (
    <div className="space-y-5">
      {/* Stats */}
      {!loading && menus.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[
            {
              label: 'Total Menus',
              value: menus.length,
              icon: UtensilsCrossed,
              bg: 'bg-accent-soft',
              text: 'text-accent-ink',
            },
            {
              label: 'Active',
              value: menus.filter((m) => !m.isDeleted).length,
              icon: Sparkles,
              bg: 'bg-ok-bg',
              text: 'text-ok',
            },
            {
              label: 'Total Items',
              value: menus.reduce(
                (sum, m) =>
                  sum +
                  (m.totalFoodCount ||
                    m.categories?.reduce((s, c) => s + (c.foods?.length || 0), 0) ||
                    0),
                0
              ),
              icon: Coffee,
              bg: 'bg-warn-bg',
              text: 'text-warn',
            },
            {
              label: 'With Branch',
              value: menus.filter((m) => m.branch).length,
              icon: Building2,
              bg: 'bg-surface-2',
              text: 'text-fg-2',
            },
          ].map((stat, idx) => (
            <div
              key={idx}
              className="relative bg-raised rounded-2xl border border-line shadow-sm
                                      px-4 py-4 overflow-hidden group hover:border-line-strong transition-colors"
            >
              <div
                className={`absolute top-0 left-0 right-0 h-1 bg-current ${stat.text}
                               opacity-60 group-hover:opacity-100 transition-opacity`}
              />
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs text-fg-3 font-medium">{stat.label}</p>
                  <p className={`text-2xl font-bold mt-1 ${stat.text}`}>{stat.value}</p>
                </div>
                <div className={`w-10 h-10 ${stat.bg} rounded-xl flex items-center justify-center`}>
                  <stat.icon className={`w-5 h-5 ${stat.text}`} />
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Search + Date Filter + Refresh */}
      <div className="flex flex-col md:flex-row gap-3">
        <div
          className="flex-1 flex items-center gap-2 bg-raised rounded-xl border border-line
                        shadow-sm px-4 py-3 focus-within:border-accent focus-within:ring-2
                        focus-within:ring-accent/20 transition-colors"
        >
          <Search className="w-5 h-5 text-fg-3 shrink-0" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search menus by name, description, or branch..."
            className="bg-transparent outline-none flex-1 min-w-0 text-fg
                       placeholder:text-fg-3 text-sm sm:text-base"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="text-fg-3 hover:text-fg-2 text-sm font-medium shrink-0"
            >
              Clear
            </button>
          )}
        </div>

        {/* Datewise Filter Selector */}
        <div className="flex items-center gap-2 bg-raised border border-line rounded-xl px-3 py-2 shadow-sm shrink-0">
          <Calendar className="w-4 h-4 text-accent-ink shrink-0" />
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                const todayStr = new Date().toISOString().split('T')[0];
                setSelectedDateFilter((prev) => (prev === todayStr ? '' : todayStr));
              }}
              className={`px-2.5 py-1 text-xs font-semibold rounded-lg transition-colors ${
                selectedDateFilter === new Date().toISOString().split('T')[0]
                  ? 'bg-accent text-on-accent shadow-xs'
                  : 'bg-surface-2 text-fg-2 hover:bg-line'
              }`}
            >
              Active Today
            </button>
            <input
              type="date"
              value={selectedDateFilter}
              onChange={(e) => setSelectedDateFilter(e.target.value)}
              className="text-xs bg-surface border border-line rounded-lg px-2 py-1 text-fg-2 outline-none focus:ring-1 focus:ring-accent/20"
              title="Filter by specific date"
            />
            {selectedDateFilter && (
              <button
                type="button"
                onClick={() => setSelectedDateFilter('')}
                className="text-fg-3 hover:text-danger p-1"
                title="Clear date filter"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        <button
          onClick={fetchMenus}
          disabled={loading}
          className="flex items-center justify-center gap-2 px-4 py-3 bg-raised border
                           border-line rounded-xl hover:bg-surface-2 transition-colors
                           text-fg-2 font-medium text-sm shadow-sm disabled:opacity-50 shrink-0"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          <span className="sm:inline hidden">Refresh</span>
        </button>
      </div>

      {/* Content */}
      {loading ? (
        <div className="grid gap-5 grid-cols-1 lg:grid-cols-2 xl:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <AdminSkeleton key={i} variant="menu-card" />
          ))}
        </div>
      ) : error && menus.length === 0 ? (
        <div className="bg-raised rounded-2xl border border-line text-center p-8 sm:p-12 shadow-sm">
          <AlertCircle className="w-14 h-14 text-danger/50 mx-auto mb-4" />
          <p className="text-danger font-semibold mb-2">{error}</p>
          <button
            onClick={fetchMenus}
            className="flex items-center gap-2 mx-auto px-5 py-2.5 text-sm text-accent-ink
                             bg-accent-soft hover:bg-accent-line/40 rounded-xl transition-colors font-semibold"
          >
            <RefreshCw className="w-4 h-4" />
            Try Again
          </button>
        </div>
      ) : filteredMenus.length === 0 ? (
        <div className="bg-raised rounded-2xl border border-line text-center p-10 sm:p-16 shadow-sm">
          <div className="w-20 h-20 bg-accent-soft rounded-3xl flex items-center justify-center mx-auto mb-5">
            <UtensilsCrossed className="w-10 h-10 text-accent/50" />
          </div>
          <p className="text-fg-2 font-bold text-lg mb-1">
            {searchQuery ? 'No menus found' : 'No menus yet'}
          </p>
          <p className="text-fg-3 text-sm mb-6 max-w-md mx-auto">
            {searchQuery
              ? `No results for "${searchQuery}"`
              : 'Create your first menu to organize your food items.'}
          </p>
          {!searchQuery && (
            <button
              onClick={onCreateMenu}
              className="inline-flex items-center gap-2 px-6 py-3 bg-accent
                                text-on-accent rounded-xl hover:bg-accent-hover 
                               transition-colors font-semibold"
            >
              <Plus className="w-5 h-5" />
              Create Your First Menu
            </button>
          )}
        </div>
      ) : (
        <div className="grid gap-5 grid-cols-1 lg:grid-cols-2 xl:grid-cols-3">
          {filteredMenus.map((menu) => (
            <MenuCard
              key={menu.menuId}
              menu={menu}
              onEdit={onEditMenu}
              onDelete={handleDelete}
              onView={openDetailModal}
              deleting={deletingId === menu.menuId}
            />
          ))}
        </div>
      )}

      {/* Count */}
      {!loading && filteredMenus.length > 0 && (
        <div className="text-center pt-2">
          <p className="text-xs sm:text-sm text-fg-3">
            Showing <span className="font-semibold text-fg-2">{filteredMenus.length}</span> of{' '}
            <span className="font-semibold text-fg-2">{menus.length}</span> menus
          </p>
        </div>
      )}

      {/* Detail Modal */}
      <MenuDetailModal
        isOpen={isDetailOpen}
        onClose={closeDetailModal}
        menu={viewingMenu}
        onEdit={onEditMenu}
        onDelete={handleDelete}
      />
    </div>
  );
});

MenusGrid.displayName = 'MenusGrid';

export default MenusGrid;
