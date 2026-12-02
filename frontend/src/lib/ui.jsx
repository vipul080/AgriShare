import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { ApiError } from './api.js';
import { useI18n } from './i18n.jsx';

// Toasts and on-screen dialogs. Browser confirm() boxes are tiny and look foreign to
// first-time smartphone users, so every yes/no question is a big in-page dialog.

const UIContext = createContext(null);

function ModalHost({ modal }) {
    const ref = useRef(null);
    useEffect(() => {
        const dialog = ref.current;
        if (modal && !dialog.open) dialog.showModal();
        if (!modal && dialog.open) dialog.close();
    }, [modal]);
    return (
        <dialog
            ref={ref}
            className="modal"
            onCancel={(e) => {
                e.preventDefault();
                if (modal && modal.dismissable) modal.close(undefined);
            }}
        >
            {modal ? modal.render(modal.close) : null}
        </dialog>
    );
}

export function UIProvider({ children }) {
    const { t } = useI18n();
    const [toastState, setToastState] = useState(null);
    const [modal, setModal] = useState(null);
    const timer = useRef(null);

    const toast = useCallback((message, isError = false) => {
        clearTimeout(timer.current);
        setToastState({ message, isError });
        timer.current = setTimeout(() => setToastState(null), isError ? 6000 : 3500);
    }, []);

    /** Shows render(close) in the dialog; resolves with whatever close() is called with. */
    const dialog = useCallback((render, { dismissable = true } = {}) => new Promise((resolve) => {
        const close = (value) => {
            setModal(null);
            resolve(value);
        };
        setModal({ render, close, dismissable });
    }), []);

    const confirm = useCallback((message, okKey, danger = false) => dialog((close) => (
        <>
            <h2>{message}</h2>
            <div className="row" style={{ marginTop: 16 }}>
                <button className={`btn ${danger ? 'danger solid' : 'primary'}`} onClick={() => close(true)}>{t(okKey || 'ui.common.yes')}</button>
                <button className="btn" onClick={() => close(false)}>{t('ui.common.no')}</button>
            </div>
        </>
    )), [dialog, t]);

    /** Runs an API call; on failure shows the translated server error and field errors. */
    const attempt = useCallback(async (fn, setErrors) => {
        try {
            const result = await fn();
            setErrors?.({});
            return result;
        } catch (e) {
            if (setErrors && e instanceof ApiError) setErrors(e.fields || {});
            const message = e instanceof ApiError && e.code === 'offline' ? t('ui.common.offline') : e.message || t('ui.common.error');
            toast(message, true);
            return undefined;
        }
    }, [t, toast]);

    const value = useMemo(() => ({ toast, dialog, confirm, attempt }), [toast, dialog, confirm, attempt]);
    return (
        <UIContext.Provider value={value}>
            {children}
            <div className={`toast${toastState?.isError ? ' error' : ''}`} role="status" aria-live="polite" hidden={!toastState}>
                {toastState?.message}
            </div>
            <ModalHost modal={modal} />
        </UIContext.Provider>
    );
}

export const useUI = () => useContext(UIContext);
