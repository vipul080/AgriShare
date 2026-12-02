import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { get, put } from '../lib/api.js';
import { useI18n } from '../lib/i18n.jsx';
import { useAuth } from '../lib/auth.jsx';
import { useUI } from '../lib/ui.jsx';
import { formData, locate } from '../lib/util.js';
import { FieldError, PasswordField, RoleChoices, Stars } from '../components/common.jsx';
import { useLanguagePicker } from '../components/LanguagePicker.jsx';
import { DeleteForm, Deleted } from './DeleteAccount.jsx';

export default function Profile() {
    const { t, lang, languages } = useI18n();
    const ui = useUI();
    const { signOut, updateUser } = useAuth();
    const pickLanguage = useLanguagePicker();
    const navigate = useNavigate();
    const [me, setMe] = useState(null);
    const [role, setRole] = useState('BOTH');
    const [coords, setCoords] = useState(null);
    const [errors, setErrors] = useState({});
    const [pwErrors, setPwErrors] = useState({});
    const [deleted, setDeleted] = useState(false);

    useEffect(() => {
        ui.attempt(() => get('/api/users/me')).then((p) => {
            if (!p) return;
            setMe(p);
            setRole(p.role);
            if (p.latitude != null) setCoords({ lat: p.latitude, lng: p.longitude });
        });
    }, [ui]);

    if (deleted) return <Deleted />;
    if (!me) return <div className="loading">{t('ui.common.loading')}</div>;
    const current = languages.find((l) => l.code === lang);

    const saveProfile = async (e) => {
        e.preventDefault();
        const data = { ...formData(e.target), role, preferredLanguage: lang };
        if (coords) Object.assign(data, { latitude: coords.lat, longitude: coords.lng });
        const saved = await ui.attempt(() => put('/api/users/me', data), setErrors);
        if (!saved) return;
        setMe(saved);
        updateUser({ name: saved.name });
        ui.toast(`✅ ${t('ui.form.saved')}`);
    };

    const changePassword = async (e) => {
        e.preventDefault();
        const form = e.target;
        const ok = await ui.attempt(() => put('/api/users/me/password', formData(form)).then(() => true), setPwErrors);
        if (ok) {
            form.reset();
            ui.toast(`✅ ${t('ui.profile.passwordChanged')}`);
        }
    };

    const shareLocation = async () => {
        try { setCoords(await locate()); } catch { ui.toast(t('ui.browse.locationDenied'), true); }
    };

    return (
        <div className="stack" style={{ maxWidth: 640, margin: '0 auto' }}>
            <div className="card">
                <h1>👤 {me.name}</h1>
                <p className="muted">📱 {me.phone} · ⭐ <Stars avg={me.averageRating} count={me.reviewCount} /></p>
                <button type="button" className="btn block" onClick={() => pickLanguage()}>🌐 {current?.nativeName}</button>
            </div>

            <div className="card">
                <h2>✏️ {t('ui.profile.title')}</h2>
                <form onSubmit={saveProfile} noValidate>
                    <div className="field">
                        <label htmlFor="name">👤 {t('ui.auth.name')}</label>
                        <input id="name" name="name" defaultValue={me.name} required />
                        <FieldError errors={errors} name="name" />
                    </div>
                    <div className="field">
                        <label htmlFor="address">🏡 {t('ui.form.address')}</label>
                        <input id="address" name="address" defaultValue={me.address ?? ''} />
                    </div>
                    <RoleChoices value={role} onChange={setRole} />
                    <div className="field">
                        <button type="button" className="btn block" onClick={shareLocation}>📍 {t('ui.auth.shareLocation')}</button>
                        {coords && <div className="hint">✅ {t('ui.auth.locationSet')}</div>}
                    </div>
                    <details className="field" open={!!me.email}>
                        <summary className="muted">✉️ {t('ui.auth.email')}</summary>
                        <input id="email" name="email" type="email" aria-label={t('ui.auth.email')} defaultValue={me.email ?? ''} style={{ marginTop: 8 }} />
                        <FieldError errors={errors} name="email" />
                    </details>
                    <button className="btn primary block" type="submit">💾 {t('ui.form.save')}</button>
                </form>
            </div>

            <div className="card">
                <h2>🔒 {t('ui.profile.password')}</h2>
                <form onSubmit={changePassword} noValidate>
                    <PasswordField id="currentPassword" name="currentPassword" autoComplete="current-password"
                        label={t('ui.profile.currentPassword')} errors={pwErrors} />
                    <PasswordField id="newPassword" name="newPassword" autoComplete="new-password" errors={pwErrors}
                        label={<>{t('ui.profile.newPassword')} <span className="hint">{t('ui.auth.passwordHint')}</span></>} />
                    <button className="btn block" type="submit">{t('ui.profile.password')}</button>
                </form>
            </div>

            <div className="card">
                <button className="btn block" onClick={() => { signOut(); navigate('/'); }}>🚪 {t('ui.auth.logout')}</button>
            </div>

            <details className="card" style={{ borderColor: 'var(--red)' }}>
                <summary style={{ color: 'var(--red)', fontWeight: 700 }}>🗑️ {t('ui.profile.delete')}</summary>
                <div style={{ marginTop: 10 }}>
                    <DeleteForm onDeleted={() => { signOut(); setDeleted(true); }} />
                </div>
            </details>
        </div>
    );
}
