import { useCallback, useState } from 'react';
import { post } from '../lib/api.js';
import { useI18n } from '../lib/i18n.jsx';
import { useUI } from '../lib/ui.jsx';
import { Check, Info, ShieldCheck, Smartphone } from 'lucide-react';

function MockCheckout({ checkout, description, note, onPay, onClose }) {
    const { t, money } = useI18n();
    const [busy, setBusy] = useState(false);
    return (
        <>
            <h2 className="card-title"><Smartphone size={22} />{t('ui.pay.title', { amount: money(checkout.amountPaise / 100) })}</h2>
            <p>{description}</p>
            {note && <p className="note muted"><ShieldCheck size={16} />{note}</p>}
            <p className="note amber"><Info size={16} />{t('ui.pay.mockNote')}</p>
            <div className="dialog-actions">
                <button className="btn primary" disabled={busy} onClick={() => { setBusy(true); onPay(); }}><Check size={18} />{t('ui.pay.payNow')}</button>
                <button className="btn" onClick={onClose}>{t('ui.common.close')}</button>
            </div>
        </>
    );
}

function loadRazorpay() {
    if (window.Razorpay) return Promise.resolve();
    return new Promise((resolve, reject) => {
        const s = document.createElement('script');
        s.src = 'https://checkout.razorpay.com/v1/checkout.js';
        s.onload = resolve;
        s.onerror = reject;
        document.head.appendChild(s);
    });
}

/**
 * Shared checkout for bookings and boosts. Resolves with the verify response, or
 * undefined if the farmer closed it. Mock mode shows a stand-in dialog (no real money).
 */
export function usePay() {
    const ui = useUI();
    return useCallback(async (checkout, description, verifyPath, note, successText) => {
        const verify = async (fields) => {
            const done = await ui.attempt(() => post(verifyPath, fields));
            if (done) ui.toast(successText);
            return done;
        };

        if (checkout.mode === 'razorpay') {
            await loadRazorpay();
            return new Promise((resolve) => {
                new window.Razorpay({
                    key: checkout.keyId,
                    amount: checkout.amountPaise,
                    currency: checkout.currency,
                    order_id: checkout.orderId,
                    name: 'KisanShare',
                    description,
                    handler: async (resp) => resolve(await verify(resp)),
                    modal: { ondismiss: () => resolve(undefined) },
                    theme: { color: '#1d6b45' },
                }).open();
            });
        }

        return ui.dialog((close) => (
            <MockCheckout
                checkout={checkout}
                description={description}
                note={note}
                onClose={() => close(undefined)}
                onPay={async () => close(await verify({
                    orderId: checkout.orderId,
                    paymentId: `pay_mock_${Math.random().toString(36).slice(2, 12)}`,
                    signature: 'mock',
                }))}
            />
        ));
    }, [ui]);
}

/** Opens the checkout for a booking that is still waiting for online payment. */
export function useBookingCheckout() {
    const pay = usePay();
    const { t, date } = useI18n();
    return useCallback((booking) => pay(
        booking.checkout,
        `${booking.equipment.name} · ${date(booking.startDate)} – ${date(booking.endDate)}`,
        `/api/bookings/${booking.id}/payment/verify`,
        t('ui.pay.held'),
        t('ui.pay.success'),
    ), [pay, t, date]);
}
