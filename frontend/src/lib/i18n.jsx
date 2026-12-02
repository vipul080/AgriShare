import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { setApiLang } from './api.js';

// Texts come from /api/i18n/{lang}: the same bundles the server uses for its error messages.

const FONTS = {
    hi: 'Noto+Sans+Devanagari', mr: 'Noto+Sans+Devanagari', pa: 'Noto+Sans+Gurmukhi',
    gu: 'Noto+Sans+Gujarati', bn: 'Noto+Sans+Bengali', ta: 'Noto+Sans+Tamil',
    te: 'Noto+Sans+Telugu', kn: 'Noto+Sans+Kannada',
};
const SUPPORTED = ['en', 'hi', 'pa', 'mr', 'gu', 'bn', 'ta', 'te', 'kn'];
const STORAGE_KEY = 'agrishare.lang';

export function storedLang() {
    try { return localStorage.getItem(STORAGE_KEY); } catch { return null; }
}

/** First visit: use the phone's language if we support it. */
export function initialLang() {
    const saved = storedLang();
    if (saved && SUPPORTED.includes(saved)) return saved;
    const browser = (navigator.language || 'en').slice(0, 2).toLowerCase();
    return SUPPORTED.includes(browser) ? browser : 'en';
}

/** t('ui.book.total', {days: 3, total: '4,500'}) fills {named} placeholders. */
function makeT(messages) {
    return (key, params) => {
        let text = messages[key] ?? key;
        if (params) {
            for (const [name, value] of Object.entries(params)) {
                text = text.split(`{${name}}`).join(value ?? '');
            }
        }
        return text;
    };
}

function applyFont(code) {
    const family = FONTS[code];
    const link = document.getElementById('script-font');
    if (link) link.href = family ? `https://fonts.googleapis.com/css2?family=${family}:wght@400;600;700&display=swap` : '';
    document.documentElement.style.setProperty('--script-font', family ? `"${family.replace(/\+/g, ' ')}"` : 'sans-serif');
}

const I18nContext = createContext(null);

export function I18nProvider({ children }) {
    const [state, setState] = useState({ lang: null, messages: {} });
    const [languages, setLanguages] = useState([]);

    useEffect(() => {
        fetch('/api/i18n').then((r) => r.json()).then(setLanguages).catch(() => {});
    }, []);

    const setLang = useCallback(async (code) => {
        if (!SUPPORTED.includes(code)) code = 'en';
        const messages = await (await fetch(`/api/i18n/${code}`)).json();
        try { localStorage.setItem(STORAGE_KEY, code); } catch { /* private mode */ }
        document.documentElement.lang = code;
        applyFont(code);
        setApiLang(code);
        setState({ lang: code, messages });
    }, []);

    const value = useMemo(() => {
        const t = makeT(state.messages);
        const locale = state.lang && state.lang !== 'en' ? `${state.lang}-IN` : 'en-IN';
        return {
            lang: state.lang,
            ready: !!state.lang,
            languages,
            setLang,
            t,
            /** Indian grouping: 1,00,000. */
            money: (amount) => new Intl.NumberFormat(locale, { maximumFractionDigits: 2 }).format(Number(amount)),
            date: (iso) => {
                if (!iso) return '';
                const d = iso.length === 10 ? new Date(`${iso}T00:00:00`) : new Date(iso);
                return new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short' }).format(d);
            },
            dateTime: (iso) => new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })
                .format(new Date(iso)),
            daysText: (n) => (Number(n) === 1 ? t('ui.common.day') : t('ui.common.days', { n })),
        };
    }, [state, languages, setLang]);

    return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export const useI18n = () => useContext(I18nContext);
