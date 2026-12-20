import { Trash2, X } from 'lucide-react';
import { UI, formatKm, t } from '../data/catalog';
import { DemoOrder, Lang } from '../types';

interface OrdersModalProps {
  open: boolean;
  lang: Lang;
  orders: DemoOrder[];
  onClose: () => void;
  onClearOrders: () => void;
}

export function OrdersModal({
  open,
  lang,
  orders,
  onClose,
  onClearOrders,
}: OrdersModalProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label={t(UI.checkout.viewOrders, lang)}
    >
      <div
        className="absolute inset-0 bg-[#1e1d1b]/50 backdrop-blur-[2px]"
        onClick={onClose}
      />
      <div className="relative w-full max-w-[640px] max-h-[85vh] bg-[#f7f5f1] border border-[#ddd9d1] flex flex-col shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#ddd9d1]">
          <h2 className="font-serif text-2xl font-normal text-[#262523]">
            {t(UI.checkout.viewOrders, lang)}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="w-10 h-10 flex items-center justify-center text-[#656058] hover:text-[#262523]"
            aria-label={lang === 'bs' ? 'Zatvori' : 'Close'}
          >
            <X className="w-5 h-5" strokeWidth={1.5} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
          {orders.length === 0 ? (
            <p className="text-sm text-[#656058] py-12 text-center">
              {lang === 'bs'
                ? 'Još nema sačuvanih demo narudžbi u ovom pregledniku.'
                : 'No demo orders have been placed in this browser yet.'}
            </p>
          ) : (
            orders.map((order) => (
              <div key={order.id} className="border border-[#ddd9d1] bg-[#eceae4]/45 p-4 space-y-2.5">
                <div className="flex items-baseline justify-between gap-4">
                  <div>
                    <p className="text-sm font-medium text-[#262523] tabular-nums">{order.id}</p>
                    <p className="text-xs text-[#656058]">
                      {new Date(order.createdAt).toLocaleString(lang === 'bs' ? 'bs-BA' : 'en-GB', {
                        dateStyle: 'medium',
                        timeStyle: 'short',
                      })}
                      {' · '}
                      {order.customer.fullName}
                    </p>
                  </div>
                  <span className="text-sm font-medium tabular-nums text-[#262523]">
                    {formatKm(order.totalKm)}
                  </span>
                </div>
                <ul className="text-xs text-[#4f4b45] space-y-1 border-t border-[#ddd9d1] pt-2">
                  {order.items.map((item, i) => (
                    <li key={i} className="flex justify-between gap-3">
                      <span>
                        {item.quantity}× {t(item.productName, lang)} ({t(item.toneName, lang)}
                        {item.monogram ? ` · ${item.monogram}` : ''})
                      </span>
                      <span className="tabular-nums shrink-0">
                        {formatKm(item.unitPriceKm * item.quantity)}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            ))
          )}
        </div>

        {orders.length > 0 && (
          <div className="px-6 py-4 border-t border-[#ddd9d1] flex justify-end">
            <button
              type="button"
              onClick={onClearOrders}
              className="flex items-center gap-1.5 text-xs tracking-[0.1em] uppercase text-[#656058] hover:text-[#8b2e24]"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>{lang === 'bs' ? 'Obriši demo historiju' : 'Clear demo history'}</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
