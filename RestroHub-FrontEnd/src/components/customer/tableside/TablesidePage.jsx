import { useEffect, useMemo, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import { BellRing, ReceiptText, ShoppingBag } from 'lucide-react';
import { useSiteData } from '@context/SiteContext.jsx';
import { useCustomerOrder } from '@context/CustomerOrderContext.jsx';
import { useServiceRequest } from '@hooks/useServiceRequest';
import { menuSections, formatRupees } from '@/utils/customerTemplate';
import ReservationsSection from '../ReservationsSection.jsx';
import TablesideDish from './TablesideDish';
import TablesideDishSheet from './TablesideDishSheet';
import TablesideOrderSheet from './TablesideOrderSheet';
import { focusRing, primaryButton, quietButton } from './ui';

const sectionId = (i) => `tt-cat-${i}`;

// Tableside template (templateKey tableside_v1): the menu as a phone-sized card for a diner
// already seated. Categories stay pinned, dishes read like a printed menu, and the order and
// the waiter are one thumb away in the bottom dock.
const TablesidePage = () => {
  const { siteData } = useSiteData();
  const { tableInfo, totalItemsCount, totalAmount, isCartOpen, setIsCartOpen, placedOrder } =
    useCustomerOrder();
  const service = useServiceRequest();

  const sections = useMemo(() => menuSections(siteData?.menu), [siteData]);
  const [active, setActive] = useState(0);
  const [openDish, setOpenDish] = useState(null);
  const [details, setDetails] = useState({
    customerName: '',
    customerPhone: '',
    specialInstructions: '',
  });
  const railRef = useRef(null);
  const headerRef = useRef(null);
  const [headerH, setHeaderH] = useState(106);

  // CustomerLayout's overflow-x-hidden wrapper breaks position: sticky, so the header is
  // fixed and this spacer follows its real height (rail hidden from lg, 44px taps on touch).
  useEffect(() => {
    const el = headerRef.current;
    if (!el) return undefined;
    const ro = new ResizeObserver(() => setHeaderH(el.offsetHeight));
    ro.observe(el);
    return () => ro.disconnect();
  }, [siteData]);

  // Highlight the category being read.
  useEffect(() => {
    const els = sections.map((_, i) => document.getElementById(sectionId(i))).filter(Boolean);
    if (!els.length) return undefined;
    const io = new IntersectionObserver(
      (entries) => {
        const hit = entries.find((e) => e.isIntersecting);
        if (hit) setActive(Number(hit.target.dataset.index));
      },
      { rootMargin: '-140px 0px -60% 0px' }
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [sections]);

  // Keep the active chip in view on the phone rail.
  useEffect(() => {
    const chip = railRef.current?.querySelector(`[data-index="${active}"]`);
    if (chip) railRef.current.scrollTo({ left: chip.offsetLeft - 16, behavior: 'smooth' });
  }, [active]);

  const jumpTo = (i) => {
    setActive(i);
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    document
      .getElementById(sectionId(i))
      ?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
  };

  const ask = async (type) => {
    const result = await service.sendRequest(type);
    if (result) toast[result.ok ? 'success' : 'error'](result.message);
  };

  if (!siteData) return null;

  const { navigation = {}, menu = {}, about = {}, contact = {}, footer = {} } = siteData;
  const table = tableInfo?.tableNumber;
  const showDock = service.available || totalItemsCount > 0;
  const visit = [contact.location, contact.hours, contact.contact].filter((b) => b?.lines?.length);

  const chip = (i, name, vertical) => (
    <button
      key={name}
      type="button"
      data-index={i}
      onClick={() => jumpTo(i)}
      aria-current={active === i ? 'true' : undefined}
      className={`shrink-0 whitespace-nowrap text-sm font-medium transition-colors duration-150 ${focusRing} ${
        vertical
          ? `block w-full rounded-lg px-3 py-2 text-left ${active === i ? 'bg-site-bg-3 text-site-fg' : 'text-site-fg-2 hover:text-site-fg'}`
          : `rounded-full border px-4 py-2 ${active === i ? 'border-site-button bg-site-button text-site-on-button' : 'border-site-line text-site-fg-2 hover:border-site-primary hover:text-site-fg'}`
      }`}
    >
      {name}
    </button>
  );

  return (
    <div className="min-h-screen bg-site-bg text-site-fg selection:bg-site-primary selection:text-site-on-button">
      <a
        href="#tt-menu"
        className="sr-only z-[60] rounded-lg bg-site-button px-4 py-2 text-site-on-button focus:not-sr-only focus:fixed focus:left-3 focus:top-3"
      >
        Skip to menu
      </a>

      <header
        ref={headerRef}
        className="fixed inset-x-0 top-0 z-30 border-b border-site-line bg-site-header"
      >
        <div className="mx-auto flex h-14 max-w-5xl items-center gap-3 px-4">
          {navigation.logo ? (
            <img
              src={navigation.logo}
              alt={navigation.name || 'Restaurant'}
              className="h-8 w-auto"
            />
          ) : (
            <p className="truncate font-heading text-lg leading-none text-site-fg">
              {navigation.name || siteData.siteName}
            </p>
          )}
          {table && (
            <p className="ml-auto shrink-0 rounded-full border border-site-line px-3 py-1 text-sm text-site-fg-2">
              Table <span className="font-semibold tabular-nums text-site-fg">{table}</span>
            </p>
          )}
        </div>
        <nav aria-label="Menu categories" className="lg:hidden">
          <div
            ref={railRef}
            className="relative mx-auto flex max-w-5xl gap-2 overflow-x-auto px-4 pb-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            {sections.map((s, i) => chip(i, s.name, false))}
          </div>
        </nav>
      </header>
      <div style={{ height: headerH }} aria-hidden="true" />

      <div
        className={`mx-auto max-w-5xl px-4 lg:grid lg:grid-cols-[12rem_minmax(0,1fr)] lg:gap-12 ${showDock ? 'pb-28' : 'pb-10'}`}
      >
        <nav aria-label="Menu categories" className="hidden lg:block">
          {/* fixed without left/right keeps its grid-column x position */}
          <div className="fixed top-24 max-h-[calc(100vh-10rem)] w-48 space-y-1 overflow-y-auto">
            {sections.map((s, i) => chip(i, s.name, true))}
          </div>
        </nav>

        <main id="tt-menu" className="max-w-2xl">
          <div className="pb-2 pt-7 lg:pt-10">
            <h1 className="font-heading text-3xl leading-tight text-site-fg sm:text-4xl">
              {menu.title || 'Menu'}
            </h1>
            {menu.subtitle && <p className="mt-2 text-site-fg-2">{menu.subtitle}</p>}
          </div>

          {sections.map((s, i) => (
            <section
              key={s.name}
              id={sectionId(i)}
              data-index={i}
              aria-labelledby={`${sectionId(i)}-h`}
              className="scroll-mt-32 pt-8 lg:scroll-mt-20"
            >
              <div className="flex items-baseline justify-between gap-3 border-b-2 border-site-fg pb-2">
                <h2 id={`${sectionId(i)}-h`} className="font-heading text-2xl text-site-fg">
                  {s.name}
                </h2>
                <span className="text-sm tabular-nums text-site-fg-3">{s.items.length}</span>
              </div>
              {s.items.length ? (
                <ul className="divide-y divide-site-line">
                  {s.items.map((item, idx) => (
                    <TablesideDish key={item.id ?? idx} item={item} onOpen={setOpenDish} />
                  ))}
                </ul>
              ) : (
                <p className="py-6 text-sm text-site-fg-3">Nothing in this category yet.</p>
              )}
            </section>
          ))}
        </main>
      </div>

      {/* z-10: slides over the fixed category list at lg */}
      {!tableInfo?.tableId && (
        <div className="relative z-10">
          <ReservationsSection />
        </div>
      )}

      <footer className="relative z-10 border-t border-site-line bg-site-bg-2">
        <div className={`mx-auto max-w-5xl px-4 py-10 ${showDock ? 'pb-32' : ''}`}>
          {(about.description || []).length > 0 && (
            <div className="max-w-prose space-y-3 text-site-fg-2">
              {about.description.map((p, i) => (
                <p key={i} className="leading-relaxed">
                  {p}
                </p>
              ))}
            </div>
          )}
          {visit.length > 0 && (
            <dl className="mt-8 grid gap-6 sm:grid-cols-3">
              {visit.map((b) => (
                <div key={b.title}>
                  <dt className="font-heading text-lg text-site-fg">{b.title}</dt>
                  {b.lines.map((line, i) => (
                    <dd key={i} className="mt-1 text-sm text-site-fg-2">
                      {line}
                    </dd>
                  ))}
                  {b.mapUrl && (
                    <dd className="mt-2">
                      <a
                        href={b.mapUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={`rounded-sm text-sm font-medium text-site-primary underline underline-offset-4 ${focusRing}`}
                      >
                        Get directions
                      </a>
                    </dd>
                  )}
                </div>
              ))}
            </dl>
          )}
          {footer.copyright && <p className="mt-10 text-xs text-site-fg-3">{footer.copyright}</p>}
        </div>
      </footer>

      {showDock && (
        <div className="fixed inset-x-0 bottom-0 z-40 border-t border-site-line bg-site-header px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3">
          <div className="mx-auto flex max-w-2xl items-stretch gap-2">
            {service.available && (
              <>
                <button
                  type="button"
                  onClick={() => ask('CALL_WAITER')}
                  disabled={service.isLoading}
                  className={`${quietButton} h-12 px-3 disabled:opacity-50 ${totalItemsCount ? 'w-12 px-0 sm:w-auto sm:px-4' : 'flex-1'}`}
                >
                  <BellRing className="h-5 w-5 shrink-0" aria-hidden="true" />
                  <span className={totalItemsCount ? 'sr-only sm:not-sr-only' : ''}>
                    Call waiter
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => ask('REQUEST_BILL')}
                  disabled={service.isLoading}
                  className={`${quietButton} h-12 px-3 disabled:opacity-50 ${totalItemsCount ? 'w-12 px-0 sm:w-auto sm:px-4' : 'flex-1'}`}
                >
                  <ReceiptText className="h-5 w-5 shrink-0" aria-hidden="true" />
                  <span className={totalItemsCount ? 'sr-only sm:not-sr-only' : ''}>
                    Request bill
                  </span>
                </button>
              </>
            )}
            {totalItemsCount > 0 && (
              <button
                type="button"
                onClick={() => setIsCartOpen(true)}
                className={`${primaryButton} h-12 min-w-0 flex-1 justify-between whitespace-nowrap px-4`}
              >
                <span className="flex items-center gap-2">
                  <ShoppingBag className="hidden h-5 w-5 sm:block" aria-hidden="true" />
                  View order
                </span>
                <span className="tabular-nums">
                  {totalItemsCount} · {formatRupees(totalAmount)}
                </span>
              </button>
            )}
          </div>
        </div>
      )}

      {openDish && <TablesideDishSheet item={openDish} onClose={() => setOpenDish(null)} />}
      {(isCartOpen || placedOrder) && (
        <TablesideOrderSheet details={details} setDetails={setDetails} />
      )}
    </div>
  );
};

export default TablesidePage;
