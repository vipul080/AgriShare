import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Marker } from 'react-leaflet';
import { del, get, post, put } from '../lib/api.js';
import { useI18n } from '../lib/i18n.jsx';
import { useAuth } from '../lib/auth.jsx';
import { useUI } from '../lib/ui.jsx';
import { useData } from '../lib/data.jsx';
import { HOME, ICONS, locate } from '../lib/util.js';
import { FieldError } from '../components/common.jsx';
import { BaseMap, FlyTo, OnMapClick } from '../components/maps.jsx';

const EMPTY = { name: '', category: '', pricePerDay: '', description: '', address: '', available: true };

export default function EquipmentForm() {
    const { id } = useParams();
    const { t } = useI18n();
    const ui = useUI();
    const { user } = useAuth();
    const { categories } = useData();
    const navigate = useNavigate();
    const [form, setForm] = useState(id ? null : EMPTY);
    const [point, setPoint] = useState(null);
    const [zoomTo, setZoomTo] = useState(null);
    const [photo, setPhoto] = useState(null);
    const [errors, setErrors] = useState({});
    const [busy, setBusy] = useState(false);

    useEffect(() => {
        if (!id) return;
        ui.attempt(() => get(`/api/equipment/${id}`)).then((e) => {
            if (!e) return;
            if (e.owner.id !== user?.id) {
                navigate(`/equipment/${id}`, { replace: true });
                return;
            }
            setForm({ name: e.name, category: e.category, pricePerDay: e.pricePerDay, description: e.description ?? '',
                address: e.address ?? '', available: e.available });
            setPoint({ lat: e.latitude, lng: e.longitude });
        });
    }, [id, ui, user, navigate]);

    if (!form) return <div className="loading">{t('ui.common.loading')}</div>;
    const set = (patch) => setForm((f) => ({ ...f, ...patch }));

    const takeMyLocation = async () => {
        try {
            const p = await locate();
            setPoint(p);
            setZoomTo({ ...p });
        } catch {
            ui.toast(t('ui.browse.locationDenied'), true);
        }
    };

    const save = async (e) => {
        e.preventDefault();
        if (!form.category) { ui.toast(t('validation.equipment.category.required'), true); return; }
        if (!point) { ui.toast(t('ui.form.locationRequired'), true); return; }
        const body = {
            name: form.name.trim(), category: form.category, pricePerDay: form.pricePerDay,
            description: form.description.trim() || null, address: form.address.trim() || null,
            available: form.available, latitude: point.lat, longitude: point.lng,
        };
        setBusy(true);
        const saved = await ui.attempt(() => (id ? put(`/api/equipment/${id}`, body) : post('/api/equipment', body)), setErrors);
        if (saved && photo) {
            const upload = new FormData();
            upload.append('file', photo);
            await ui.attempt(() => post(`/api/equipment/${saved.id}/image`, upload));
        }
        setBusy(false);
        if (!saved) return;
        ui.toast(`✅ ${t('ui.form.saved')}`);
        navigate(`/equipment/${saved.id}`);
    };

    const remove = async () => {
        if (!(await ui.confirm(t('ui.form.confirmDelete'), 'ui.form.delete', true))) return;
        const ok = await ui.attempt(() => del(`/api/equipment/${id}`).then(() => true));
        if (ok) navigate('/dashboard/equipment');
    };

    return (
        <div className="card" style={{ maxWidth: 720, margin: '0 auto' }}>
            <h1>{id ? '✏️' : '➕'} {t(id ? 'ui.form.editTitle' : 'ui.form.newTitle')}</h1>
            <form onSubmit={save} noValidate>
                <div className="field">
                    <label>1. {t('ui.form.category')}</label>
                    <div className="cat-strip" style={{ flexWrap: 'wrap' }}>
                        {categories.map((c) => (
                            <label key={c} className={`cat-tile${c === form.category ? ' active' : ''}`}>
                                <input type="radio" name="category" value={c} checked={c === form.category} onChange={() => set({ category: c })} hidden />
                                <span className="emoji">{ICONS[c]}</span>{t(`ui.category.${c}`)}
                            </label>
                        ))}
                    </div>
                    <FieldError errors={errors} name="category" />
                </div>
                <div className="field">
                    <label htmlFor="name">2. {t('ui.form.name')}</label>
                    <input id="name" maxLength={120} value={form.name} placeholder={t('ui.form.namePlaceholder')} onChange={(e) => set({ name: e.target.value })} />
                    <FieldError errors={errors} name="name" />
                </div>
                <div className="field">
                    <label htmlFor="pricePerDay">3. {t('ui.form.price')}</label>
                    <input id="pricePerDay" type="number" inputMode="numeric" min="1" step="1" placeholder="₹ 1500" value={form.pricePerDay}
                        onChange={(e) => set({ pricePerDay: e.target.value })} style={{ fontSize: '1.4rem', fontWeight: 700 }} />
                    <FieldError errors={errors} name="pricePerDay" />
                </div>
                <div className="field">
                    <label>4. 📍 {t('ui.form.location')} <span className="hint">{t('ui.form.locationHelp')}</span></label>
                    <button type="button" className="btn primary block" style={{ marginBottom: 8 }} onClick={takeMyLocation}>📍 {t('ui.form.useMyLocation')}</button>
                    <BaseMap center={point || HOME} zoom={point ? 14 : 10} className="map tall">
                        <OnMapClick onClick={setPoint} />
                        <FlyTo point={zoomTo} zoom={15} />
                        {point && <Marker position={[point.lat, point.lng]} />}
                    </BaseMap>
                </div>
                <div className="field">
                    <label htmlFor="photo">5. 📷 {t('ui.form.photo')}</label>
                    <input id="photo" type="file" accept="image/jpeg,image/png,image/webp" capture="environment"
                        onChange={(e) => setPhoto(e.target.files[0] || null)} />
                </div>
                <details className="field" open={!!(form.description || form.address)}>
                    <summary className="muted">📝 {t('ui.form.description')}</summary>
                    <div className="field" style={{ marginTop: 8 }}>
                        <label htmlFor="address">{t('ui.form.address')}</label>
                        <input id="address" maxLength={255} value={form.address} onChange={(e) => set({ address: e.target.value })} />
                    </div>
                    <textarea aria-label={t('ui.form.description')} maxLength={2000} value={form.description} onChange={(e) => set({ description: e.target.value })} />
                </details>
                <label className="check">
                    <input type="checkbox" checked={form.available} onChange={(e) => set({ available: e.target.checked })} /> ✅ {t('ui.form.available')}
                </label>
                <button className="btn primary block" type="submit" disabled={busy} style={{ marginTop: 14, minHeight: 60, fontSize: '1.2rem' }}>
                    💾 {t('ui.form.save')}
                </button>
                {id && <button className="btn danger block" type="button" style={{ marginTop: 10 }} onClick={remove}>🗑️ {t('ui.form.delete')}</button>}
            </form>
        </div>
    );
}
