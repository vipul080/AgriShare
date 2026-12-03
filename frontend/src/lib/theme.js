import { useEffect, useState } from 'react';

const media = window.matchMedia('(prefers-color-scheme: dark)');
const current = () => document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
const apply = (theme) => document.documentElement.setAttribute('data-theme', theme);

/** Light or dark. Follows the device until the farmer picks one, then remembers that choice. */
export function useTheme() {
    const [theme, setTheme] = useState(current);

    useEffect(() => {
        const follow = (e) => {
            let saved = null;
            try { saved = localStorage.getItem('theme'); } catch { /* private mode */ }
            if (!saved) { apply(e.matches ? 'dark' : 'light'); setTheme(current()); }
        };
        media.addEventListener('change', follow);
        return () => media.removeEventListener('change', follow);
    }, []);

    const toggle = () => {
        const next = current() === 'dark' ? 'light' : 'dark';
        apply(next);
        try { localStorage.setItem('theme', next); } catch { /* private mode */ }
        setTheme(next);
    };
    return [theme, toggle];
}
