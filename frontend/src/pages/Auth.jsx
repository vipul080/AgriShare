import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { post } from '../lib/api.js';
import { useI18n } from '../lib/i18n.jsx';
import { takeReturnTo, useAuth } from '../lib/auth.jsx';
import { useUI } from '../lib/ui.jsx';
import { formData, locate } from '../lib/util.js';
import { Check, Lock, LogIn, Mail, MapPin, Phone, Sprout, UserPlus, UserRound } from 'lucide-react';
import { FieldError, IconLabel, PasswordField, RoleChoices } from '../components/common.jsx';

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
        <div className="auth-card">
            <div className="auth-head">
                <span className="auth-icon"><LogIn size={26} /></span>
                <h1>{t('ui.auth.login')}</h1>
            </div>
            <form onSubmit={submit} noValidate>
                <div className="field">
                    <IconLabel icon={Phone} htmlFor="identifier">{t('ui.auth.identifier')}</IconLabel>
                    <input id="identifier" name="identifier" inputMode="tel" autoComplete="username" required />
                    <FieldError errors={errors} name="identifier" />
                </div>
                <PasswordField id="password" name="password" autoComplete="current-password" icon={Lock} label={t('ui.auth.password')} errors={errors} />
                <button className="btn primary block lg" type="submit"><LogIn size={20} />{t('ui.auth.login')}</button>
            </form>
            <div className="divider" />
            <Link className="btn block" to="/register"><UserPlus size={18} />{t('ui.auth.noAccount')}</Link>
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
        <div className="auth-card wide">
            <div className="auth-head">
                <span className="auth-icon"><Sprout size={26} /></span>
                <h1>{t('ui.auth.register')}</h1>
            </div>
            <form onSubmit={submit} noValidate>
                <div className="field">
                    <IconLabel icon={UserRound} htmlFor="name">{t('ui.auth.name')}</IconLabel>
                    <input id="name" name="name" autoComplete="name" required />
                    <FieldError errors={errors} name="name" />
                </div>
                <div className="field">
                    <IconLabel icon={Phone} htmlFor="phone">{t('ui.auth.phone')}</IconLabel>
                    <input id="phone" name="phone" type="tel" inputMode="numeric" maxLength={10} autoComplete="tel-national" placeholder="98765 43210" required />
                    <div className="hint">{t('ui.auth.whyPhone')}</div>
                    <FieldError errors={errors} name="phone" />
                </div>
                <PasswordField id="password" name="password" autoComplete="new-password" errors={errors} icon={Lock}
                    label={<>{t('ui.auth.password')} <span className="hint">{t('ui.auth.passwordHint')}</span></>} />
                <RoleChoices value={role} onChange={setRole} />
                <div className="field">
                    <button type="button" className={`btn block${coords ? ' done' : ''}`} onClick={shareLocation}>
                        {coords ? <Check size={18} /> : <MapPin size={18} />}{t(coords ? 'ui.auth.locationSet' : 'ui.auth.shareLocation')}
                    </button>
                </div>
                <details className="field more">
                    <summary><Mail size={16} />{t('ui.auth.email')}</summary>
                    <input id="email" name="email" type="email" autoComplete="email" aria-label={t('ui.auth.email')} style={{ marginTop: 8 }} />
                    <FieldError errors={errors} name="email" />
                </details>
                <p className="small muted">
                    {t('ui.auth.agree')} <a href="/terms.html" target="_blank" rel="noopener">{t('ui.footer.terms')}</a> ·{' '}
                    <a href="/privacy.html" target="_blank" rel="noopener">{t('ui.footer.privacy')}</a>
                </p>
                <button className="btn primary block lg" type="submit"><Check size={20} />{t('ui.auth.register')}</button>
            </form>
            <div className="divider" />
            <Link className="btn block" to="/login"><LogIn size={18} />{t('ui.auth.haveAccount')}</Link>
        </div>
    );
}
