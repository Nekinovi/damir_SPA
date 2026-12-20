import { useEffect, useState } from 'react';
import { ShoppingBag, X } from 'lucide-react';
import {
  CATEGORY_FILTERS,
  GIFT_WRAP_PRICE_KM,
  LEATHER_TONES,
  MEDIA,
  MONOGRAM_PRICE_KM,
  PRODUCTS,
  SEASONS_STORY,
  UI,
  formatKm,
  getProductById,
  getVariantForTone,
  t,
} from './data/catalog';
import {
  CartItem,
  DemoOrder,
  Lang,
  LeatherToneId,
  Product,
  ProductCategoryId,
} from './types';
import { ResilientImage } from './components/ResilientImage';
import { ProductDetailSection } from './components/ProductDetailSection';
import { ContactSection } from './components/ContactSection';
import { CartDrawer } from './components/CartDrawer';
import { CheckoutModal } from './components/CheckoutModal';
import { OrdersModal } from './components/OrdersModal';

const CART_KEY = 'atelje_cart_v1';
const ORDERS_KEY = 'atelje_orders_v1';
const LANG_KEY = 'atelje_lang_v1';

function loadJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export default function App() {
  const [lang, setLang] = useState<Lang>(() => {
    try {
      return localStorage.getItem(LANG_KEY) === 'en' ? 'en' : 'bs';
    } catch {
      return 'bs';
    }
  });
  const [showDemoBar, setShowDemoBar] = useState(true);
  const [categoryFilter, setCategoryFilter] = useState<ProductCategoryId>('all');

  // Track active color swatch per card in the collection grid
  const [cardTones, setCardTones] = useState<Record<string, LeatherToneId>>(() => {
    const initial: Record<string, LeatherToneId> = {};
    for (const p of PRODUCTS) {
      initial[p.id] = p.variants[0].toneId;
    }
    return initial;
  });

  const [selectedProduct, setSelectedProduct] = useState<Product>(PRODUCTS[0]);
  const [selectedToneId, setSelectedToneId] = useState<LeatherToneId>(
    PRODUCTS[0].variants[0].toneId
  );

  const [cart, setCart] = useState<CartItem[]>(() => loadJson<CartItem[]>(CART_KEY, []));
  const [orders, setOrders] = useState<DemoOrder[]>(() => loadJson<DemoOrder[]>(ORDERS_KEY, []));
  const [promoCode, setPromoCode] = useState<string | null>(null);

  const [cartOpen, setCartOpen] = useState(false);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [ordersOpen, setOrdersOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    document.documentElement.lang = lang;
    try {
      localStorage.setItem(LANG_KEY, lang);
    } catch {
      // ignore storage quota errors
    }
  }, [lang]);

  useEffect(() => {
    try {
      localStorage.setItem(CART_KEY, JSON.stringify(cart));
    } catch {
      // ignore storage quota errors
    }
  }, [cart]);

  useEffect(() => {
    try {
      localStorage.setItem(ORDERS_KEY, JSON.stringify(orders));
    } catch {
      // ignore storage quota errors
    }
  }, [orders]);

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        setCartOpen(false);
        setCheckoutOpen(false);
        setOrdersOpen(false);
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const totalCount = cart.reduce((sum, item) => sum + item.quantity, 0);
  const filteredProducts =
    categoryFilter === 'all'
      ? PRODUCTS
      : PRODUCTS.filter((p) => p.categoryId === categoryFilter);

  function showToast(msg: string) {
    setToast(msg);
    window.setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 3200);
  }

  function handleAddToCart(params: {
    productId: string;
    toneId: LeatherToneId;
    monogram: string;
    giftWrap: boolean;
    quantity: number;
  }) {
    const product = getProductById(params.productId);
    const toneName = LEATHER_TONES[params.toneId]?.name[lang] ?? '';
    const cleanMono = params.monogram.trim().toUpperCase().slice(0, 3);
    const unitPriceKm =
      product.priceKm +
      (cleanMono ? MONOGRAM_PRICE_KM : 0) +
      (params.giftWrap ? GIFT_WRAP_PRICE_KM : 0);
    const key = `${product.id}|${params.toneId}|${cleanMono}|${params.giftWrap ? 'G' : 'N'}`;

    setCart((prev) => {
      const existing = prev.find((item) => item.key === key);
      if (existing) {
        return prev.map((item) =>
          item.key === key ? { ...item, quantity: item.quantity + params.quantity } : item
        );
      }
      return [
        ...prev,
        {
          key,
          productId: product.id,
          toneId: params.toneId,
          monogram: cleanMono,
          giftWrap: params.giftWrap,
          unitPriceKm,
          quantity: params.quantity,
        },
      ];
    });

    showToast(`${t(UI.pdp.addedToast, lang)}: ${t(product.name, lang)} (${toneName})`);
  }

  function handleUpdateQty(key: string, qty: number) {
    if (qty <= 0) {
      setCart((prev) => prev.filter((item) => item.key !== key));
      return;
    }
    setCart((prev) => prev.map((item) => (item.key === key ? { ...item, quantity: qty } : item)));
  }

  function handleRemoveItem(key: string) {
    setCart((prev) => prev.filter((item) => item.key !== key));
  }

  function handleOrderCreated(order: DemoOrder) {
    setOrders((prev) => [order, ...prev]);
    setCart([]);
    setPromoCode(null);
  }

  function handleSelectProduct(product: Product, preferredTone?: LeatherToneId) {
    const nextTone = preferredTone ?? cardTones[product.id] ?? product.variants[0].toneId;
    setSelectedProduct(product);
    setSelectedToneId(nextTone);
    setCardTones((prev) => ({ ...prev, [product.id]: nextTone }));
  }

  function handleSelectCard(product: Product, preferredTone?: LeatherToneId) {
    handleSelectProduct(product, preferredTone);
    const el = document.getElementById('komad');
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  }

  function handleSeasonSelect(productId: string, toneId: LeatherToneId) {
    const product = getProductById(productId);
    handleSelectCard(product, toneId);
  }

  return (
    <div className="min-h-screen bg-[#f7f5f1] text-[#262523] flex flex-col">
      {/* Slim dismissible top demo notice strip */}
      {showDemoBar && (
        <div className="bg-[#4e5340] text-[#eef0e8] text-[11px] tracking-[0.09em] uppercase">
          <div className="max-w-[1160px] mx-auto px-6 h-9 flex items-center justify-between gap-4">
            <span className="truncate">{t(UI.demoBar, lang)}</span>
            <div className="flex items-center gap-4 shrink-0">
              <div className="flex items-center gap-1" role="group" aria-label="Language">
                <button
                  type="button"
                  onClick={() => setLang('bs')}
                  aria-pressed={lang === 'bs'}
                  className={`px-1 py-0.5 transition-opacity whitespace-nowrap ${
                    lang === 'bs' ? 'opacity-100 underline underline-offset-4' : 'opacity-65 hover:opacity-100'
                  }`}
                >
                  BS
                </button>
                <span className="opacity-40" aria-hidden="true">/</span>
                <button
                  type="button"
                  onClick={() => setLang('en')}
                  aria-pressed={lang === 'en'}
                  className={`px-1 py-0.5 transition-opacity whitespace-nowrap ${
                    lang === 'en' ? 'opacity-100 underline underline-offset-4' : 'opacity-65 hover:opacity-100'
                  }`}
                >
                  EN
                </button>
              </div>
              <button
                type="button"
                onClick={() => setShowDemoBar(false)}
                className="opacity-75 hover:opacity-100 transition-opacity"
                aria-label={lang === 'bs' ? 'Zatvori obavijest' : 'Dismiss banner'}
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Top Navigation Bar — strict 3-zone contract */}
      <header className="sticky top-0 z-30 border-b border-[#ddd9d1] bg-[#f7f5f1]/94 backdrop-blur-md">
        <div className="max-w-[1160px] mx-auto px-6 h-16 flex items-center justify-between gap-8">
          <a
            href="#top"
            className="font-serif text-[22px] tracking-[0.26em] uppercase text-[#262523] whitespace-nowrap shrink-0"
          >
            Atelje
          </a>

          <nav className="hidden md:flex items-center gap-7 text-[12px] tracking-[0.11em] uppercase text-[#656058]">
            <a href="#kolekcija" className="hover:text-[#262523] transition-colors whitespace-nowrap shrink-0">
              {t(UI.nav.collection, lang)}
            </a>
            <a href="#komad" className="hover:text-[#262523] transition-colors whitespace-nowrap shrink-0">
              {t(UI.nav.detail, lang)}
            </a>
            <a href="#film" className="hover:text-[#262523] transition-colors whitespace-nowrap shrink-0">
              {t(UI.nav.film, lang)}
            </a>
            <a href="#prica" className="hover:text-[#262523] transition-colors whitespace-nowrap shrink-0">
              {t(UI.nav.story, lang)}
            </a>
            <a href="#kontakt" className="hover:text-[#262523] transition-colors whitespace-nowrap shrink-0">
              {t(UI.nav.contact, lang)}
            </a>
          </nav>

          <button
            type="button"
            onClick={() => setCartOpen(true)}
            className="flex items-center gap-2 px-4 py-2 border border-[#262523] text-[12px] tracking-[0.11em] uppercase text-[#262523] hover:bg-[#262523] hover:text-[#f7f5f1] transition-colors whitespace-nowrap shrink-0"
          >
            <ShoppingBag className="w-3.5 h-3.5" strokeWidth={1.6} />
            <span>
              {t(UI.nav.cart, lang)} ({totalCount})
            </span>
          </button>
        </div>
      </header>

      <main id="top" className="flex-1">
        {/* Hero */}
        <section className="relative min-h-[72vh] max-h-[760px] flex items-end bg-[#2a2a26] overflow-hidden">
          <ResilientImage
            src={MEDIA.hero}
            alt={
              lang === 'bs'
                ? 'Žena u maslinastom kaputu nosi kestenjastu kožnu torbu jesenjim šetalištem'
                : 'Woman in an olive coat carrying a chestnut leather tote down an autumn promenade'
            }
            objectPosition="50% 38%"
            loading="eager"
            className="absolute inset-0 w-full h-full object-cover"
          />
          <div
            className="absolute inset-0 bg-gradient-to-t from-[#141412]/78 via-[#141412]/28 to-[#141412]/15"
            aria-hidden="true"
          />
          <div className="relative z-10 w-full max-w-[1160px] mx-auto px-6 pb-14 sm:pb-16 pt-28 text-[#f6f4ef]">
            <p className="text-[11.5px] tracking-[0.2em] uppercase text-[#e6e2da]/90 mb-3">
              {t(UI.hero.kicker, lang)}
            </p>
            <h1 className="font-serif text-[clamp(2.25rem,4.6vw,3.75rem)] font-normal leading-[1.1] max-w-[17ch] mb-4">
              {t(UI.hero.title, lang)}
            </h1>
            <p className="text-[15.5px] sm:text-[16.5px] text-[#e6e2da] max-w-[48ch] mb-8 leading-relaxed">
              {t(UI.hero.body, lang)}
            </p>
            <a
              href="#kolekcija"
              className="inline-block px-7 py-3.5 border border-[#f6f4ef] text-[12px] tracking-[0.14em] uppercase text-[#f6f4ef] hover:bg-[#f6f4ef] hover:text-[#262523] transition-colors whitespace-nowrap"
            >
              {t(UI.hero.cta, lang)}
            </a>
          </div>
        </section>

        {/* Featured Collection with Category Filter & Per-Card Color Swatches */}
        <section id="kolekcija" className="py-20 lg:py-24">
          <div className="max-w-[1160px] mx-auto px-6">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
              <div>
                <p className="text-xs tracking-[0.18em] uppercase text-[#656058] mb-2">
                  {t(UI.collection.eyebrow, lang)}
                </p>
                <h2 className="font-serif text-[32px] lg:text-[38px] font-normal leading-[1.15] text-[#262523]">
                  {t(UI.collection.title, lang)}
                </h2>
              </div>

              {/* Clean Segmented Category Filter */}
              <div className="flex flex-wrap gap-1.5" role="group" aria-label={lang === 'bs' ? 'Kategorije' : 'Categories'}>
                {CATEGORY_FILTERS.map((cat) => {
                  const active = categoryFilter === cat.id;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setCategoryFilter(cat.id)}
                      aria-pressed={active}
                      className={`px-3.5 py-2 text-xs tracking-[0.08em] uppercase border transition-colors whitespace-nowrap shrink-0 ${
                        active
                          ? 'border-[#262523] bg-[#262523] text-[#f7f5f1]'
                          : 'border-[#ddd9d1] text-[#656058] hover:border-[#262523] hover:text-[#262523]'
                      }`}
                    >
                      {t(cat.label, lang)}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-12">
              {filteredProducts.map((product) => {
                const activeToneId = cardTones[product.id] ?? product.variants[0].toneId;
                const activeVariant = getVariantForTone(product, activeToneId);
                const activeTone = LEATHER_TONES[activeVariant.toneId];

                return (
                  <article key={product.id} className="group flex flex-col">
                    <button
                      type="button"
                      onClick={() => handleSelectCard(product, activeVariant.toneId)}
                      className="block w-full text-left overflow-hidden bg-[#f2f0eb] aspect-[3/4] p-5 mb-4 flex items-center justify-center"
                    >
                      <ResilientImage
                        src={activeVariant.cardImage}
                        alt={`${t(product.name, lang)} — ${t(activeTone.name, lang)}`}
                        fit={activeVariant.cardFit ?? 'contain'}
                        blendMultiply={Boolean(activeVariant.cardIsStudio)}
                        className={`w-full h-full object-contain transition-transform duration-500 ease-out group-hover:scale-[1.04] ${
                          activeVariant.cardIsStudio ? 'mix-blend-multiply' : ''
                        }`}
                      />
                    </button>

                    <div className="flex items-center justify-between gap-3 mb-1.5">
                      <div className="flex items-center gap-2 text-xs text-[#656058]">
                        <span>{t(product.category, lang)}</span>
                        <span aria-hidden="true">·</span>
                        <span>{t(product.leadTime, lang)}</span>
                      </div>

                      {/* Real color swatches swapping the photo directly on the card */}
                      {product.variants.length > 1 && (
                        <div className="flex items-center gap-1.5">
                          {product.variants.map((variant) => {
                            const tone = LEATHER_TONES[variant.toneId];
                            const isActive = variant.toneId === activeVariant.toneId;
                            return (
                              <button
                                key={variant.toneId}
                                type="button"
                                onClick={() =>
                                  setCardTones((prev) => ({
                                    ...prev,
                                    [product.id]: variant.toneId,
                                  }))
                                }
                                title={t(tone.name, lang)}
                                aria-label={`${t(product.name, lang)} — ${t(tone.name, lang)}`}
                                aria-pressed={isActive}
                                className={`w-4 h-4 rounded-full border border-black/15 transition-transform ${
                                  isActive
                                    ? 'ring-1 ring-[#262523] ring-offset-2 ring-offset-[#f7f5f1] scale-105'
                                    : 'opacity-80 hover:opacity-100'
                                }`}
                                style={{ backgroundColor: tone.swatchHex }}
                              />
                            );
                          })}
                        </div>
                      )}
                    </div>

                    <div className="flex items-baseline justify-between gap-4 mb-1">
                      <h3 className="font-serif text-[22px] font-normal leading-snug text-[#262523]">
                        <button
                          type="button"
                          onClick={() => handleSelectCard(product, activeVariant.toneId)}
                          className="text-left hover:text-[#6b4a36] transition-colors"
                        >
                          {t(product.name, lang)}
                        </button>
                      </h3>
                      <span className="text-[15px] font-medium tabular-nums text-[#262523] shrink-0">
                        {formatKm(product.priceKm)}
                      </span>
                    </div>

                    <p className="text-xs text-[#656058] mb-4">
                      {t(activeTone.name, lang)}
                      {product.variants.length > 1
                        ? ` · ${product.variants.length} ${t(UI.collection.colorsCount, lang)}`
                        : ''}
                    </p>

                    <div className="mt-auto flex items-center gap-3 pt-3 border-t border-[#ddd9d1]">
                      <button
                        type="button"
                        onClick={() =>
                          handleAddToCart({
                            productId: product.id,
                            toneId: activeVariant.toneId,
                            monogram: '',
                            giftWrap: false,
                            quantity: 1,
                          })
                        }
                        className="flex-1 py-2.5 bg-[#262523] text-[#f7f5f1] text-[11.5px] tracking-[0.12em] uppercase hover:bg-[#4e5340] transition-colors whitespace-nowrap"
                      >
                        {t(UI.collection.quickAdd, lang)}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSelectCard(product, activeVariant.toneId)}
                        className="px-4 py-2.5 border border-[#ddd9d1] text-[11.5px] tracking-[0.12em] uppercase text-[#4f4b45] hover:border-[#262523] hover:text-[#262523] transition-colors whitespace-nowrap shrink-0"
                      >
                        {t(UI.collection.viewDetails, lang)}
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        {/* Contiguous PDP & Customizer */}
        <ProductDetailSection
          lang={lang}
          selectedProduct={selectedProduct}
          selectedToneId={selectedToneId}
          onSelectProduct={handleSelectProduct}
          onSelectTone={(tone) => {
            setSelectedToneId(tone);
            setCardTones((prev) => ({ ...prev, [selectedProduct.id]: tone }));
          }}
          onAddToCart={handleAddToCart}
        />

        {/* Ambient Film Section */}
        <section id="film" className="bg-[#eceae4] border-y border-[#ddd9d1] py-20 lg:py-24">
          <div className="max-w-[1160px] mx-auto px-6">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
              <div className="lg:col-span-7">
                <video
                  src={MEDIA.videoWalk}
                  poster={MEDIA.videoPoster}
                  controls
                  playsInline
                  preload="metadata"
                  className="w-full aspect-video bg-[#1e1d1b] block"
                />
              </div>
              <div className="lg:col-span-5 space-y-4">
                <p className="text-xs tracking-[0.18em] uppercase text-[#656058]">
                  {t(UI.film.eyebrow, lang)}
                </p>
                <h2 className="font-serif text-[32px] lg:text-[38px] font-normal leading-[1.15] text-[#262523]">
                  {t(UI.film.title, lang)}
                </h2>
                <p className="text-[15px] text-[#4f4b45] leading-relaxed max-w-[42ch]">
                  {t(UI.film.body, lang)}
                </p>
                <p className="text-xs text-[#656058] pt-1">{t(UI.film.hint, lang)}</p>
              </div>
            </div>
          </div>
        </section>

        {/* Complete Four Seasons Editorial Story (all 4 real Sarajevo promenade photos!) */}
        <section id="prica" className="py-20 lg:py-24">
          <div className="max-w-[1160px] mx-auto px-6">
            <div className="max-w-[56ch] mb-12 space-y-3">
              <p className="text-xs tracking-[0.18em] uppercase text-[#656058]">
                {t(UI.story.eyebrow, lang)}
              </p>
              <h2 className="font-serif text-[32px] lg:text-[38px] font-normal leading-[1.15] text-[#262523]">
                {t(UI.story.title, lang)}
              </h2>
              <p className="text-[15px] text-[#656058] leading-relaxed">
                {t(UI.story.body, lang)}
              </p>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-5 sm:gap-6">
              {SEASONS_STORY.map((season) => (
                <figure key={season.id} className="group space-y-3">
                  <button
                    type="button"
                    onClick={() => handleSeasonSelect(season.productId, season.toneId)}
                    className="block w-full aspect-[3/4] bg-[#eceae4] overflow-hidden text-left"
                  >
                    <ResilientImage
                      src={season.image}
                      alt={t(season.alt, lang)}
                      objectPosition={season.objectPosition}
                      className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                    />
                  </button>
                  <figcaption className="flex flex-col gap-0.5">
                    <span className="text-[11.5px] tracking-[0.14em] uppercase text-[#262523] font-medium">
                      {t(season.label, lang)}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleSeasonSelect(season.productId, season.toneId)}
                      className="text-left text-xs text-[#656058] hover:text-[#262523] underline-offset-4 hover:underline transition-colors"
                    >
                      {t(season.bagTitle, lang)}
                    </button>
                  </figcaption>
                </figure>
              ))}
            </div>
          </div>
        </section>

        {/* Contact & Custom Inquiry */}
        <ContactSection lang={lang} />
      </main>

      {/* Footer */}
      <footer className="border-t border-[#ddd9d1] py-12 text-sm text-[#656058]">
        <div className="max-w-[1160px] mx-auto px-6 flex flex-col sm:flex-row justify-between gap-8 items-start">
          <div className="space-y-2">
            <span className="block font-serif text-[20px] tracking-[0.26em] uppercase text-[#262523]">
              Atelje
            </span>
            <p className="text-xs">{t(UI.footer.location, lang)}</p>
            <p className="text-xs text-[#8f897f]">{t(UI.footer.copy, lang)}</p>
          </div>

          <div className="flex flex-wrap items-center gap-6 text-xs tracking-[0.1em] uppercase">
            <button
              type="button"
              onClick={() => setOrdersOpen(true)}
              className="hover:text-[#262523] transition-colors whitespace-nowrap"
            >
              {t(UI.footer.orders, lang)} ({orders.length})
            </button>
            <a
              href="#kontakt"
              className="hover:text-[#262523] transition-colors whitespace-nowrap"
            >
              Instagram
            </a>
            <a
              href="#kontakt"
              className="hover:text-[#262523] transition-colors whitespace-nowrap"
            >
              WhatsApp
            </a>
            <div className="flex items-center gap-1 pl-2 border-l border-[#ddd9d1]">
              <button
                type="button"
                onClick={() => setLang('bs')}
                aria-pressed={lang === 'bs'}
                className={lang === 'bs' ? 'text-[#262523] font-medium' : 'hover:text-[#262523]'}
              >
                BS
              </button>
              <span aria-hidden="true">/</span>
              <button
                type="button"
                onClick={() => setLang('en')}
                aria-pressed={lang === 'en'}
                className={lang === 'en' ? 'text-[#262523] font-medium' : 'hover:text-[#262523]'}
              >
                EN
              </button>
            </div>
          </div>
        </div>
      </footer>

      {/* Non-blocking add-to-bag toast */}
      {toast && !cartOpen && !checkoutOpen && (
        <div
          role="status"
          className="fixed bottom-6 right-6 z-40 bg-[#262523] text-[#f7f5f1] px-5 py-3.5 flex items-center gap-5 shadow-xl text-sm max-w-[calc(100vw-3rem)]"
        >
          <span className="truncate">{toast}</span>
          <button
            type="button"
            onClick={() => {
              setToast(null);
              setCartOpen(true);
            }}
            className="text-xs tracking-[0.12em] uppercase underline underline-offset-4 text-[#e6e2da] hover:text-white whitespace-nowrap shrink-0"
          >
            {t(UI.nav.cart, lang)} ({totalCount})
          </button>
        </div>
      )}

      {/* Drawers & Modals */}
      <CartDrawer
        open={cartOpen}
        lang={lang}
        items={cart}
        promoCode={promoCode}
        onApplyPromo={setPromoCode}
        onUpdateQty={handleUpdateQty}
        onRemoveItem={handleRemoveItem}
        onClose={() => setCartOpen(false)}
        onProceedCheckout={() => {
          setCartOpen(false);
          setCheckoutOpen(true);
        }}
      />

      <CheckoutModal
        open={checkoutOpen}
        lang={lang}
        items={cart}
        promoCode={promoCode}
        onClose={() => setCheckoutOpen(false)}
        onBackToCart={() => {
          setCheckoutOpen(false);
          setCartOpen(true);
        }}
        onOrderCreated={handleOrderCreated}
        onOpenOrders={() => setOrdersOpen(true)}
      />

      <OrdersModal
        open={ordersOpen}
        lang={lang}
        orders={orders}
        onClose={() => setOrdersOpen(false)}
        onClearOrders={() => setOrders([])}
      />
    </div>
  );
}
