import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Eye, EyeOff, IndianRupee, MapPin, Repeat, Sparkles, Square, Star, Tractor, Volume2 } from 'lucide-react';
import { useI18n } from '../lib/i18n.jsx';
import { canSpeak, categoryPhoto, speak, stopSpeaking } from '../lib/util.js';

/** The owner's photo, or a photo of that kind of machine when they have not added one. */
export function Thumb({ imageUrl, category, className = 'thumb' }) {
    return (
        <div className={className}>
            <img src={imageUrl || categoryPhoto(category)} alt="" loading="lazy" />
        </div>
    );
}

export function StarRow({ rating, size = 16 }) {
    return (
        <span className="star-row" aria-label={`${rating}/5`}>
            {[1, 2, 3, 4, 5].map((n) => <Star key={n} size={size} className={n <= rating ? 'on' : ''} />)}
        </span>
    );
}

export function Stars({ avg, count }) {
    const { t } = useI18n();
    if (!count) return <span className="pill green">{t('ui.equipment.new')}</span>;
    return (
        <span className="rating">
            <Star size={16} className="on" />
            {t('ui.equipment.rating', { avg: avg.toFixed(1), count })}
        </span>
    );
}

export function FeaturedPill({ equipment, overlay = false }) {
    const { t } = useI18n();
    if (!equipment.featured) return null;
    return <span className={`pill amber${overlay ? ' overlay' : ''}`}><Sparkles size={14} />{t('ui.equipment.featured')}</span>;
}

export function EquipmentCard({ e }) {
    const { t, money } = useI18n();
    return (
        <Link className="eq-card" to={`/equipment/${e.id}`}>
            <div className="eq-photo">
                <img src={e.imageUrl || categoryPhoto(e.category)} alt="" loading="lazy" />
                <div className="eq-badges">
                    <FeaturedPill equipment={e} overlay />
                    {!e.available && <span className="pill red overlay">{t('ui.equipment.unavailable')}</span>}
                </div>
                {e.distanceKm != null && (
                    <span className="eq-distance"><MapPin size={14} />{t('ui.equipment.distance', { km: e.distanceKm })}</span>
                )}
            </div>
            <div className="eq-body">
                <div className="eq-kicker">{t(`ui.category.${e.category}`)}</div>
                <h3>{e.name}</h3>
                {e.address && <div className="eq-place"><MapPin size={14} />{e.address}</div>}
                <div className="eq-foot">
                    <span className="price">{t('ui.equipment.perDay', { price: money(e.pricePerDay) })}</span>
                    <Stars avg={e.averageRating} count={e.reviewCount} />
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
    return (
        <button type="button" className={`speak${on ? ' speaking' : ''}`} onClick={click} aria-pressed={on}>
            {on ? <Square size={16} /> : <Volume2 size={18} />}<span>{t('ui.speak')}</span>
        </button>
    );
}

export function FieldError({ errors, name }) {
    return errors?.[name] ? <div className="error">{errors[name]}</div> : null;
}

/** A label with a leading icon, used for form fields. */
export function IconLabel({ icon: Icon, htmlFor, children }) {
    return <label htmlFor={htmlFor} className="icon-label">{Icon && <Icon size={18} />}<span>{children}</span></label>;
}

export function PasswordField({ id, name, autoComplete, label, icon, errors }) {
    const { t } = useI18n();
    const [shown, setShown] = useState(false);
    return (
        <div className="field">
            <IconLabel icon={icon} htmlFor={id}>{label}</IconLabel>
            <div className="pw-wrap">
                <input id={id} name={name} type={shown ? 'text' : 'password'} autoComplete={autoComplete} />
                <button type="button" onClick={() => setShown(!shown)} aria-pressed={shown}>
                    {shown ? <EyeOff size={18} /> : <Eye size={18} />}
                    <span>{t(shown ? 'ui.auth.hide' : 'ui.auth.show')}</span>
                </button>
            </div>
            <FieldError errors={errors} name={name} />
        </div>
    );
}

const ROLES = [['RENTER', Tractor], ['OWNER', IndianRupee], ['BOTH', Repeat]];

export function RoleChoices({ value, onChange }) {
    const { t } = useI18n();
    return (
        <div className="field">
            <label>{t('ui.profile.role')}</label>
            <div className="option-grid three">
                {ROLES.map(([role, Icon]) => (
                    <label className="option-card" key={role}>
                        <input type="radio" name="role" value={role} checked={value === role} onChange={() => onChange(role)} />
                        <span className="option-icon"><Icon size={22} /></span>
                        <b>{t(`ui.role.${role}`)}</b>
                    </label>
                ))}
            </div>
        </div>
    );
}

export function Empty({ icon: Icon, children }) {
    return (
        <div className="card empty">
            {Icon && <div className="empty-icon"><Icon size={30} /></div>}
            {children}
        </div>
    );
}

/** Round tinted icon, the visual anchor of statuses and notifications. */
export function IconBadge({ icon: Icon, tone = 'green', size = 22 }) {
    return <span className={`icon-badge ${tone}`}><Icon size={size} /></span>;
}

export function Loading() {
    const { t } = useI18n();
    return <div className="loading"><span className="spinner" />{t('ui.common.loading')}</div>;
}
