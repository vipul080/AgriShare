import { useCallback } from 'react';
import { get, put } from '../lib/api.js';
import { useI18n } from '../lib/i18n.jsx';
import { useAuth } from '../lib/auth.jsx';
import { useUI } from '../lib/ui.jsx';
import { Check, Languages } from 'lucide-react';

/** Big script tiles: the farmer recognises their own script, no English needed. */
function LanguagePicker({ close }) {
    const { languages, lang, setLang } = useI18n();
    const { loggedIn, updateUser } = useAuth();
    const choose = async (code) => {
        await setLang(code);
        if (loggedIn) {
            // remember it on the account so push notifications arrive in this language too
            get('/api/users/me').then((me) => put('/api/users/me', { ...me, preferredLanguage: code })).catch(() => {});
            updateUser({ preferredLanguage: code });
        }
        close(code);
    };
    return (
        <>
            <div className="lang-head"><span className="auth-icon"><Languages size={26} /></span></div>
            <div className="lang-grid">
                {languages.map((l) => (
                    <button type="button" key={l.code} className={`lang-tile${l.code === lang ? ' active' : ''}`} onClick={() => choose(l.code)}>
                        <span>{l.nativeName}</span>
                        {l.code === lang && <Check size={18} />}
                    </button>
                ))}
            </div>
        </>
    );
}

export function useLanguagePicker() {
    const ui = useUI();
    return useCallback((firstRun = false) => ui.dialog((close) => <LanguagePicker close={close} />, { dismissable: !firstRun }), [ui]);
}
