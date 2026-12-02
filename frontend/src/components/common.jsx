import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useI18n } from '../lib/i18n.jsx';
import { canSpeak, ICONS, speak, stopSpeaking } from '../lib/util.js';

export function Thumb({ imageUrl, category, className = 'thumb' }) {
    return (
        <div className={className}>
            {imageUrl ? <img src={imageUrl} alt="" loading="lazy" /> : ICONS[category] || '🔧'}
        </div>
    );
}

export function Stars({ avg, count }) {
    const { t } = useI18n();
    if (!count) return <span className="pill grey">{t('ui.equipment.new')}</span>;
    return <><span className="stars">★</span> {t('ui.equipment.rating', { avg: avg.toFixed(1), count })}</>;
}

export function FeaturedPill({ equipment }) {
    const { t } = useI18n();
    return equipment.featured ? <span className="pill amber">⭐ {t('ui.equipment.featured')}</span> : null;
}

export function EquipmentCard({ e }) {
    const { t, money } = useI18n();
    return (
        <Link className="card eq-card" to={`/equipment/${e.id}`}>
            <Thumb imageUrl={e.imageUrl} category={e.category} />
            <div className="body">
                <h3>{e.name}</h3>
                <div className="muted small">{ICONS[e.category]} {t(`ui.category.${e.category}`)}{e.address ? ` · ${e.address}` : ''}</div>
                <div className="row" style={{ marginTop: 6 }}>
                    <span className="price">{t('ui.equipment.perDay', { price: money(e.pricePerDay) })}</span>
                    <span className="spacer" />
                    <span className="small"><Stars avg={e.averageRating} count={e.reviewCount} /></span>
                </div>
                <div className="row" style={{ marginTop: 4 }}>
                    <FeaturedPill equipment={e} />
                    {e.distanceKm != null && <span className="dist">📍 {t('ui.equipment.distance', { km: e.distanceKm })}</span>}
                    {!e.available && <span className="pill red">{t('ui.equipment.unavailable')}</span>}
                </div>
            </div>
        </Link>
    );
}

// Only one button speaks at a time; starting another stops the current one.
let activeSetter = null;

export function SpeakButton({ text }) {
    const { t, lang } = useI18n();
    const [on, setOn] = useState(false);

    useEffect(() => () => {
        if (activeSetter === setOn) {
            stopSpeaking();
            activeSetter = null;
        }
    }, []);

    if (!canSpeak() || !text) return null;

    const click = () => {
        if (on) {
            stopSpeaking();
            setOn(false);
            activeSetter = null;
            return;
        }
        activeSetter?.(false);
        activeSetter = setOn;
        setOn(true);
        speak(text, lang, () => {
            setOn(false);
            if (activeSetter === setOn) activeSetter = null;
        });
    };
    return <button type="button" className={`speak${on ? ' speaking' : ''}`} onClick={click}>🔊 {t('ui.speak')}</button>;
}

export function FieldError({ errors, name }) {
    return errors?.[name] ? <div className="error">{errors[name]}</div> : null;
}

export function PasswordField({ id, name, autoComplete, label, errors }) {
    const { t } = useI18n();
    const [shown, setShown] = useState(false);
    return (
        <div className="field">
            <label htmlFor={id}>{label}</label>
            <div className="pw-wrap">
                <input id={id} name={name} type={shown ? 'text' : 'password'} autoComplete={autoComplete} />
                <button type="button" onClick={() => setShown(!shown)}>
                    {shown ? '🙈' : '👁'} {t(shown ? 'ui.auth.hide' : 'ui.auth.show')}
                </button>
            </div>
            <FieldError errors={errors} name={name} />
        </div>
    );
}

const ROLES = [['RENTER', '🚜'], ['OWNER', '💰'], ['BOTH', '🔁']];

export function RoleChoices({ value, onChange }) {
    const { t } = useI18n();
    return (
        <div className="field">
            <label>{t('ui.profile.role')}</label>
            <div className="grid three">
                {ROLES.map(([role, emoji]) => (
                    <label className="pay-card" key={role}>
                        <input type="radio" name="role" value={role} checked={value === role} onChange={() => onChange(role)} />
                        <span className="emoji">{emoji}</span><b>{t(`ui.role.${role}`)}</b>
                    </label>
                ))}
            </div>
        </div>
    );
}

export function Empty({ icon, children }) {
    return <div className="card empty"><div style={{ fontSize: '3rem' }}>{icon}</div>{children}</div>;
}
