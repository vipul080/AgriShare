import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { post } from '../lib/api.js';
import { useI18n } from '../lib/i18n.jsx';
import { takeReturnTo, useAuth } from '../lib/auth.jsx';
import { useUI } from '../lib/ui.jsx';
import { formData, locate } from '../lib/util.js';
import { FieldError, PasswordField, RoleChoices } from '../components/common.jsx';

/** After login: store the session, switch to the farmer's saved language, go back where they were. */
function useSignedIn() {
    const { signIn } = useAuth();
    const { lang, setLang } = useI18n();
    const navigate = useNavigate();
    return async (auth) => {
        signIn(auth);
        if (auth.preferredLanguage && auth.preferredLanguage !== lang) await setLang(auth.preferredLanguage);
        navigate(takeReturnTo());
    };
}

export function Login() {
    const { t } = useI18n();
    const ui = useUI();
    const signedIn = useSignedIn();
    const [errors, setErrors] = useState({});

    const submit = async (e) => {
        e.preventDefault();
        const auth = await ui.attempt(() => post('/api/auth/login', formData(e.target)), setErrors);
        if (auth) await signedIn(auth);
    };

    return (
        <div className="card" style={{ maxWidth: 460, margin: '0 auto' }}>
            <h1>👤 {t('ui.auth.login')}</h1>
            <form onSubmit={submit} noValidate>
                <div className="field">
                    <label htmlFor="identifier">📱 {t('ui.auth.identifier')}</label>
                    <input id="identifier" name="identifier" inputMode="tel" autoComplete="username" required />
                    <FieldError errors={errors} name="identifier" />
                </div>
                <PasswordField id="password" name="password" autoComplete="current-password" label={`🔒 ${t('ui.auth.password')}`} errors={errors} />
                <button className="btn primary block" type="submit" style={{ minHeight: 56 }}>{t('ui.auth.login')}</button>
            </form>
            <Link className="btn block" to="/register" style={{ marginTop: 14 }}>✨ {t('ui.auth.noAccount')}</Link>
        </div>
    );
}

export function Register() {
    const { t, lang } = useI18n();
    const ui = useUI();
    const signedIn = useSignedIn();
    const [errors, setErrors] = useState({});
    const [role, setRole] = useState('BOTH');
    const [coords, setCoords] = useState(null);

    const shareLocation = async () => {
        try { setCoords(await locate()); } catch { ui.toast(t('ui.browse.locationDenied'), true); }
    };

    const submit = async (e) => {
        e.preventDefault();
        const data = { ...formData(e.target), role, preferredLanguage: lang };
        if (data.phone) data.phone = data.phone.replace(/\D/g, '');
        if (coords) Object.assign(data, { latitude: coords.lat, longitude: coords.lng });
        const auth = await ui.attempt(() => post('/api/auth/register', data), setErrors);
        if (auth) await signedIn(auth);
    };

    return (
        <div className="card" style={{ maxWidth: 520, margin: '0 auto' }}>
            <h1>✨ {t('ui.auth.register')}</h1>
            <form onSubmit={submit} noValidate>
                <div className="field">
                    <label htmlFor="name">👤 {t('ui.auth.name')}</label>
                    <input id="name" name="name" autoComplete="name" required />
                    <FieldError errors={errors} name="name" />
                </div>
                <div className="field">
                    <label htmlFor="phone">📱 {t('ui.auth.phone')}</label>
                    <input id="phone" name="phone" type="tel" inputMode="numeric" maxLength={10} autoComplete="tel-national" placeholder="98765 43210" required />
                    <div className="hint">{t('ui.auth.whyPhone')}</div>
                    <FieldError errors={errors} name="phone" />
                </div>
                <PasswordField id="password" name="password" autoComplete="new-password" errors={errors}
                    label={<>🔒 {t('ui.auth.password')} <span className="hint">{t('ui.auth.passwordHint')}</span></>} />
                <RoleChoices value={role} onChange={setRole} />
                <div className="field">
                    <button type="button" className="btn block" onClick={shareLocation}>📍 {t('ui.auth.shareLocation')}</button>
                    {coords && <div className="hint">✅ {t('ui.auth.locationSet')}</div>}
                </div>
                <details className="field">
                    <summary className="muted">✉️ {t('ui.auth.email')}</summary>
                    <input id="email" name="email" type="email" autoComplete="email" aria-label={t('ui.auth.email')} style={{ marginTop: 8 }} />
                    <FieldError errors={errors} name="email" />
                </details>
                <p className="small muted">
                    {t('ui.auth.agree')} <a href="/terms.html" target="_blank" rel="noopener">{t('ui.footer.terms')}</a> ·{' '}
                    <a href="/privacy.html" target="_blank" rel="noopener">{t('ui.footer.privacy')}</a>
                </p>
                <button className="btn primary block" type="submit" style={{ minHeight: 56 }}>✅ {t('ui.auth.register')}</button>
            </form>
            <Link className="btn block" to="/login" style={{ marginTop: 14 }}>{t('ui.auth.haveAccount')}</Link>
        </div>
    );
}
