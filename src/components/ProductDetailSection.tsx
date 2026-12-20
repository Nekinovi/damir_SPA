import { useEffect, useState } from 'react';
import { Check, Minus, Plus } from 'lucide-react';
import {
  CARRY_MODES,
  GIFT_WRAP_PRICE_KM,
  LEATHER_TONES,
  MONOGRAM_PRICE_KM,
  PRODUCTS,
  UI,
  formatEurApprox,
  formatKm,
  getVariantForTone,
  t,
} from '../data/catalog';
import { CarryModeId, Lang, LeatherToneId, Product } from '../types';
import { ResilientImage } from './ResilientImage';

interface ProductDetailSectionProps {
  lang: Lang;
  selectedProduct: Product;
  selectedToneId: LeatherToneId;
  onSelectProduct: (product: Product, preferredTone?: LeatherToneId) => void;
  onSelectTone: (toneId: LeatherToneId) => void;
  onAddToCart: (params: {
    productId: string;
    toneId: LeatherToneId;
    monogram: string;
    giftWrap: boolean;
    quantity: number;
  }) => void;
}

export function ProductDetailSection({
  lang,
  selectedProduct,
  selectedToneId,
  onSelectProduct,
  onSelectTone,
  onAddToCart,
}: ProductDetailSectionProps) {
  const activeVariant = getVariantForTone(selectedProduct, selectedToneId);
  const [activeImageId, setActiveImageId] = useState<string>(activeVariant.gallery[0].id);
  const [carryMode, setCarryMode] = useState<CarryModeId>(selectedProduct.carryModes[0]);
  const [monogram, setMonogram] = useState('');
  const [giftWrap, setGiftWrap] = useState(false);
  const [quantity, setQuantity] = useState(1);
  const [justAdded, setJustAdded] = useState(false);

  useEffect(() => {
    const nextVariant = getVariantForTone(selectedProduct, selectedToneId);
    setActiveImageId(nextVariant.gallery[0].id);
  }, [selectedProduct, selectedToneId]);

  useEffect(() => {
    if (!selectedProduct.carryModes.includes(carryMode)) {
      setCarryMode(selectedProduct.carryModes[0]);
    }
  }, [selectedProduct, carryMode]);

  const activeGallery =
    activeVariant.gallery.find((img) => img.id === activeImageId) ?? activeVariant.gallery[0];

  const cleanMonogram = monogram.trim().toUpperCase().replace(/[^A-ZČĆŽŠĐ]/g, '').slice(0, 3);
  const activeTone = LEATHER_TONES[activeVariant.toneId];
  const activeCarry = CARRY_MODES[carryMode] ?? CARRY_MODES.shoulder;

  const unitPriceKm =
    selectedProduct.priceKm +
    (cleanMonogram.length > 0 ? MONOGRAM_PRICE_KM : 0) +
    (giftWrap ? GIFT_WRAP_PRICE_KM : 0);

  function handleAdd() {
    onAddToCart({
      productId: selectedProduct.id,
      toneId: activeVariant.toneId,
      monogram: cleanMonogram,
      giftWrap,
      quantity,
    });
    setJustAdded(true);
    window.setTimeout(() => setJustAdded(false), 1800);
  }

  return (
    <section id="komad" className="border-t border-[#ddd9d1] py-20 lg:py-24">
      <div className="max-w-[1160px] mx-auto px-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-start">
          {/* Dynamic Variant Gallery Column */}
          <div className="lg:col-span-6 lg:sticky lg:top-24 space-y-4">
            <div
              className={`aspect-[3/4] w-full overflow-hidden flex items-center justify-center ${
                activeGallery.isStudio ? 'bg-[#f2f0eb] p-6 sm:p-8' : 'bg-[#eceae4]'
              }`}
            >
              <ResilientImage
                src={activeGallery.src}
                alt={t(activeGallery.alt, lang)}
                objectPosition={activeGallery.objectPosition}
                fit={activeGallery.fit ?? 'cover'}
                blendMultiply={Boolean(activeGallery.isStudio)}
                loading="eager"
              />
            </div>

            {activeVariant.gallery.length > 1 && (
              <div className="grid grid-cols-4 gap-3">
                {activeVariant.gallery.map((img) => {
                  const isActive = activeGallery.id === img.id;
                  return (
                    <button
                      key={img.id}
                      type="button"
                      onClick={() => setActiveImageId(img.id)}
                      className={`group text-left transition-opacity ${
                        isActive
                          ? 'opacity-100 ring-1 ring-[#262523] ring-offset-2 ring-offset-[#f7f5f1]'
                          : 'opacity-70 hover:opacity-100'
                      }`}
                      aria-label={t(img.caption, lang)}
                      aria-pressed={isActive}
                    >
                      <div
                        className={`aspect-[3/4] overflow-hidden flex items-center justify-center ${
                          img.isStudio ? 'bg-[#f2f0eb] p-1.5' : 'bg-[#eceae4]'
                        }`}
                      >
                        <ResilientImage
                          src={img.src}
                          alt={t(img.alt, lang)}
                          objectPosition={img.objectPosition}
                          fit={img.fit ?? 'cover'}
                          blendMultiply={Boolean(img.isStudio)}
                        />
                      </div>
                    </button>
                  );
                })}
              </div>
            )}

            <p className="text-xs text-[#656058]">
              {t(activeGallery.caption, lang)} · {selectedProduct.sku}
              {activeVariant.seasonLabel ? ` · ${t(activeVariant.seasonLabel, lang)}` : ''}
            </p>
          </div>

          {/* Contiguous Purchase Module */}
          <div className="lg:col-span-6 space-y-7">
            <div>
              <p className="text-xs tracking-[0.16em] uppercase text-[#656058] mb-3">
                {t(UI.pdp.eyebrow, lang)} · {t(selectedProduct.category, lang)}
              </p>

              {/* Model switcher */}
              <div className="flex flex-wrap gap-2 mb-5">
                {PRODUCTS.map((p) => {
                  const selected = p.id === selectedProduct.id;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => onSelectProduct(p, p.variants[0].toneId)}
                      className={`px-3 py-1.5 text-xs border transition-colors whitespace-nowrap shrink-0 ${
                        selected
                          ? 'border-[#262523] bg-[#262523] text-[#f7f5f1]'
                          : 'border-[#ddd9d1] text-[#656058] hover:border-[#262523] hover:text-[#262523]'
                      }`}
                    >
                      {t(p.name, lang).replace(' — kestenjasta', '').replace(' (Satchel)', '')}
                    </button>
                  );
                })}
              </div>

              <h2 className="font-serif text-[32px] lg:text-[38px] font-normal leading-[1.15] text-[#262523] mb-3">
                {t(selectedProduct.name, lang)}
              </h2>

              <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1 mb-4">
                <span className="text-2xl font-medium tabular-nums text-[#262523]">
                  {formatKm(unitPriceKm)}
                </span>
                <span className="text-sm tabular-nums text-[#656058]">
                  {formatEurApprox(unitPriceKm)}
                </span>
                <span className="text-xs text-[#656058]">·</span>
                <span className="text-xs text-[#656058]">
                  {t(UI.collection.leadPrefix, lang)}: {t(selectedProduct.leadTime, lang)}
                </span>
              </div>

              <p className="text-[15px] leading-relaxed text-[#4f4b45] max-w-[54ch]">
                {t(selectedProduct.description, lang)}
              </p>
            </div>

            {/* Real Leather Finish Selector (switches gallery images!) */}
            <div className="space-y-3 pt-4 border-t border-[#ddd9d1]">
              <div className="flex items-baseline justify-between gap-4">
                <span className="text-xs tracking-[0.14em] uppercase text-[#656058]">
                  {t(UI.pdp.toneLabel, lang)}
                </span>
                <span className="text-xs text-[#262523] font-medium">
                  {t(activeTone.name, lang)}
                  {activeVariant.seasonLabel
                    ? ` · ${t(activeVariant.seasonLabel, lang)} lookbook`
                    : ''}
                </span>
              </div>
              <div className="flex flex-wrap gap-2.5">
                {selectedProduct.variants.map((variant) => {
                  const tone = LEATHER_TONES[variant.toneId];
                  const active = variant.toneId === activeVariant.toneId;
                  return (
                    <button
                      key={variant.toneId}
                      type="button"
                      onClick={() => onSelectTone(variant.toneId)}
                      className={`flex items-center gap-2.5 px-3.5 py-2 border text-sm transition-colors whitespace-nowrap shrink-0 ${
                        active
                          ? 'border-[#262523] bg-[#f7f5f1] text-[#262523] font-medium'
                          : 'border-[#ddd9d1] text-[#656058] hover:border-[#262523]'
                      }`}
                      aria-pressed={active}
                    >
                      <span
                        className="w-4 h-4 rounded-full border border-black/15 shrink-0"
                        style={{ backgroundColor: tone.swatchHex }}
                        aria-hidden="true"
                      />
                      <span>{t(tone.name, lang)}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Carry Modes */}
            <div className="space-y-3">
              <span className="block text-xs tracking-[0.14em] uppercase text-[#656058]">
                {t(UI.pdp.carryLabel, lang)}
              </span>
              <div
                className={`grid gap-2 ${
                  selectedProduct.carryModes.length === 2 ? 'grid-cols-2' : 'grid-cols-3'
                }`}
              >
                {selectedProduct.carryModes.map((modeId) => {
                  const mode = CARRY_MODES[modeId];
                  const active = carryMode === modeId;
                  return (
                    <button
                      key={modeId}
                      type="button"
                      onClick={() => setCarryMode(modeId)}
                      className={`py-2.5 px-3 text-xs tracking-[0.06em] border transition-colors whitespace-nowrap shrink-0 ${
                        active
                          ? 'border-[#262523] bg-[#eceae4] text-[#262523] font-medium'
                          : 'border-[#ddd9d1] text-[#656058] hover:border-[#262523] hover:text-[#262523]'
                      }`}
                      aria-pressed={active}
                    >
                      {t(mode.label, lang)}
                    </button>
                  );
                })}
              </div>
              <p className="text-sm text-[#656058]">{t(activeCarry.detail, lang)}</p>
            </div>

            {/* Optional Monogram & Gift Wrap */}
            <div className="space-y-4 pt-4 border-t border-[#ddd9d1]">
              <div>
                <label
                  htmlFor="monogram-input"
                  className="block text-xs tracking-[0.14em] uppercase text-[#656058] mb-2"
                >
                  {t(UI.pdp.monogramLabel, lang)}
                </label>
                <div className="flex items-center gap-3 flex-wrap">
                  <input
                    id="monogram-input"
                    type="text"
                    maxLength={3}
                    value={monogram}
                    onChange={(e) => setMonogram(e.target.value)}
                    placeholder={t(UI.pdp.monogramPlaceholder, lang)}
                    className="w-28 px-3.5 py-2.5 bg-transparent border border-[#ddd9d1] text-sm uppercase tracking-[0.2em] text-[#262523] placeholder:normal-case placeholder:tracking-normal placeholder:text-[#8f897f] focus:border-[#262523] focus:outline-none"
                  />
                  {cleanMonogram ? (
                    <span className="text-xs text-[#4e5340]">
                      {lang === 'bs' ? 'Otisak' : 'Stamp'}:{' '}
                      <strong className="tracking-[0.2em]">{cleanMonogram}</strong> (+
                      {formatKm(MONOGRAM_PRICE_KM)})
                    </span>
                  ) : (
                    <span className="text-xs text-[#656058]">{t(UI.pdp.monogramHelp, lang)}</span>
                  )}
                </div>
              </div>

              <label className="flex items-start gap-3 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={giftWrap}
                  onChange={(e) => setGiftWrap(e.target.checked)}
                  className="mt-1 h-4 w-4 accent-[#4e5340]"
                />
                <span className="text-sm text-[#4f4b45]">{t(UI.pdp.giftLabel, lang)}</span>
              </label>
            </div>

            {/* Quantity + Primary Add to Bag CTA */}
            <div className="flex flex-col sm:flex-row gap-3 pt-2">
              <div className="flex items-center border border-[#262523] h-12 w-fit shrink-0">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  className="w-11 h-full flex items-center justify-center text-[#262523] hover:bg-[#eceae4] transition-colors"
                  aria-label={lang === 'bs' ? 'Smanji količinu' : 'Decrease quantity'}
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <span className="w-10 text-center text-sm tabular-nums font-medium">
                  {quantity}
                </span>
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.min(10, q + 1))}
                  className="w-11 h-full flex items-center justify-center text-[#262523] hover:bg-[#eceae4] transition-colors"
                  aria-label={lang === 'bs' ? 'Povećaj količinu' : 'Increase quantity'}
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>

              <button
                type="button"
                onClick={handleAdd}
                className={`flex-1 h-12 px-7 text-xs tracking-[0.14em] uppercase font-medium transition-colors flex items-center justify-center gap-2 whitespace-nowrap ${
                  justAdded
                    ? 'bg-[#4e5340] text-[#f7f5f1]'
                    : 'bg-[#262523] text-[#f7f5f1] hover:bg-[#4e5340]'
                }`}
              >
                {justAdded ? (
                  <>
                    <Check className="w-4 h-4" />
                    <span>{t(UI.pdp.addedToast, lang)}</span>
                  </>
                ) : (
                  <span>
                    {t(UI.pdp.addToCart, lang)} — {formatKm(unitPriceKm * quantity)}
                  </span>
                )}
              </button>
            </div>

            <div className="pt-1">
              <a
                href="#kontakt"
                className="text-xs tracking-[0.1em] uppercase text-[#656058] underline underline-offset-4 hover:text-[#262523] transition-colors"
              >
                {t(UI.pdp.askOrder, lang)}
              </a>
            </div>

            {/* Specifications Table */}
            <dl className="border-t border-[#ddd9d1] text-sm">
              {[
                [t(UI.pdp.specs.material, lang), t(selectedProduct.material, lang)],
                [t(UI.pdp.specs.dimensions, lang), selectedProduct.dimensions],
                [t(UI.pdp.specs.weight, lang), selectedProduct.weight],
                [t(UI.pdp.specs.lining, lang), t(selectedProduct.lining, lang)],
                [t(UI.pdp.specs.leadTime, lang), t(selectedProduct.leadTime, lang)],
                [t(UI.pdp.specs.shipping, lang), t(UI.pdp.specs.shippingValue, lang)],
              ].map(([label, val]) => (
                <div
                  key={label}
                  className="flex justify-between gap-6 py-3 border-b border-[#ddd9d1]"
                >
                  <dt className="text-[#656058]">{label}</dt>
                  <dd className="text-right text-[#262523] tabular-nums">{val}</dd>
                </div>
              ))}
            </dl>

            <ul className="space-y-1.5 text-sm text-[#4f4b45]">
              {selectedProduct.highlights.map((item) => (
                <li key={item.bs} className="flex items-start gap-2.5">
                  <span className="text-[#656058] select-none" aria-hidden="true">–</span>
                  <span>{t(item, lang)}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}
