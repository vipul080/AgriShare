import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { get } from './api.js';
import { useAuth } from './auth.jsx';

// App-wide data loaded once: machine categories, which payment options are switched on,
// and the unread-notification count for the bell badge.

const DataContext = createContext(null);

export function DataProvider({ children }) {
    const { loggedIn } = useAuth();
    const [categories, setCategories] = useState([]);
    const [payConfig, setPayConfig] = useState({ mode: 'off', onlineFeePercent: 0, onlineFeeCap: 0, boost: { enabled: false } });
    const [unread, setUnread] = useState(0);
    const timer = useRef(null);

    useEffect(() => {
        get('/api/equipment/categories').then(setCategories).catch(() => {});
        get('/api/payments/config').then(setPayConfig).catch(() => {});
    }, []);

    const refreshUnread = useCallback(async () => {
        clearTimeout(timer.current);
        if (!loggedIn) {
            setUnread(0);
            return;
        }
        try {
            setUnread((await get('/api/notifications/unread-count')).count);
        } catch { /* offline: try again later */ }
        timer.current = setTimeout(refreshUnread, 60_000);
    }, [loggedIn]);

    useEffect(() => {
        refreshUnread();
        return () => clearTimeout(timer.current);
    }, [refreshUnread]);

    const value = useMemo(() => ({ categories, payConfig, unread, refreshUnread }), [categories, payConfig, unread, refreshUnread]);
    return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
}

export const useData = () => useContext(DataContext);

/** Same rule as the server: online payments only, whole rupees, capped. Cash is always free. */
export function onlineFee(payConfig, rent) {
    const pct = Number(payConfig.onlineFeePercent);
    if (!(pct > 0)) return 0;
    const fee = Math.round((rent * pct) / 100);
    const cap = Number(payConfig.onlineFeeCap);
    return cap > 0 ? Math.min(fee, cap) : fee;
}
