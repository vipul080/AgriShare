import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Marker } from 'react-leaflet';
import { del, get, post, put } from '../lib/api.js';
import { useI18n } from '../lib/i18n.jsx';
import { useAuth } from '../lib/auth.jsx';
import { useUI } from '../lib/ui.jsx';
import { useData } from '../lib/data.jsx';
import { categoryPhoto, HOME, locate } from '../lib/util.js';
import { Camera, Check, FileText, LocateFixed, Pencil, Plus, Save, Trash2 } from 'lucide-react';
import { FieldError, Loading } from '../components/common.jsx';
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

    if (!form) return <Loading />;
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
        ui.toast(t('ui.form.saved'));
        navigate(`/equipment/${saved.id}`);
    };

    const remove = async () => {
        if (!(await ui.confirm(t('ui.form.confirmDelete'), 'ui.form.delete', true))) return;
        const ok = await ui.attempt(() => del(`/api/equipment/${id}`).then(() => true));
        if (ok) navigate('/dashboard/equipment');
    };

    return (
        <div className="card form-card">
            <div className="auth-head">
                <span className="auth-icon">{id ? <Pencil size={24} /> : <Plus size={26} />}</span>
                <h1>{t(id ? 'ui.form.editTitle' : 'ui.form.newTitle')}</h1>
            </div>
            <form onSubmit={save} noValidate>
                <div className="field">
                    <label className="step-label"><span className="n">1</span>{t('ui.form.category')}</label>
                    <div className="type-pick">
                        {categories.map((c) => (
                            <label key={c} className={`type-option${c === form.category ? ' active' : ''}`}>
                                <input type="radio" name="category" value={c} checked={c === form.category} onChange={() => set({ category: c })} />
                                <img src={categoryPhoto(c)} alt="" loading="lazy" />
                                <span>{t(`ui.category.${c}`)}</span>
                                {c === form.category && <span className="tick"><Check size={16} /></span>}
                            </label>
                        ))}
                    </div>
                    <FieldError errors={errors} name="category" />
                </div>
                <div className="field">
                    <label htmlFor="name" className="step-label"><span className="n">2</span>{t('ui.form.name')}</label>
                    <input id="name" maxLength={120} value={form.name} placeholder={t('ui.form.namePlaceholder')} onChange={(e) => set({ name: e.target.value })} />
                    <FieldError errors={errors} name="name" />
                </div>
                <div className="field">
                    <label htmlFor="pricePerDay" className="step-label"><span className="n">3</span>{t('ui.form.price')}</label>
                    <div className="input-prefix">
                        <span>₹</span>
                        <input id="pricePerDay" type="number" inputMode="numeric" min="1" step="1" placeholder="1500" value={form.pricePerDay}
                            onChange={(e) => set({ pricePerDay: e.target.value })} />
                    </div>
                    <FieldError errors={errors} name="pricePerDay" />
                </div>
                <div className="field">
                    <label className="step-label"><span className="n">4</span>{t('ui.form.location')}</label>
                    <p className="hint">{t('ui.form.locationHelp')}</p>
                    <button type="button" className="btn soft block map-btn" onClick={takeMyLocation}><LocateFixed size={18} />{t('ui.form.useMyLocation')}</button>
                    <BaseMap center={point || HOME} zoom={point ? 14 : 10} className="map tall">
                        <OnMapClick onClick={setPoint} />
                        <FlyTo point={zoomTo} zoom={15} />
                        {point && <Marker position={[point.lat, point.lng]} />}
                    </BaseMap>
                </div>
                <div className="field">
                    <span className="step-label"><span className="n">5</span>{t('ui.form.photo')}</span>
                    <label htmlFor="photo" className="file-drop">
                        <Camera size={26} />
                        <span>{photo ? photo.name : t('ui.form.photo')}</span>
                        <input id="photo" type="file" accept="image/jpeg,image/png,image/webp" capture="environment"
                            onChange={(e) => setPhoto(e.target.files[0] || null)} />
                    </label>
                </div>
                <details className="field more" open={!!(form.description || form.address)}>
                    <summary><FileText size={16} />{t('ui.form.description')}</summary>
                    <div className="field" style={{ marginTop: 8 }}>
                        <label htmlFor="address">{t('ui.form.address')}</label>
                        <input id="address" maxLength={255} value={form.address} onChange={(e) => set({ address: e.target.value })} />
                    </div>
                    <textarea aria-label={t('ui.form.description')} maxLength={2000} value={form.description} onChange={(e) => set({ description: e.target.value })} />
                </details>
                <label className="switch">
                    <input type="checkbox" checked={form.available} onChange={(e) => set({ available: e.target.checked })} />
                    <span className="track" /><span>{t('ui.form.available')}</span>
                </label>
                <button className="btn primary block lg gap-top" type="submit" disabled={busy}>
                    <Save size={20} />{t('ui.form.save')}
                </button>
                {id && <button className="btn danger block gap-top-sm" type="button" onClick={remove}><Trash2 size={18} />{t('ui.form.delete')}</button>}
            </form>
        </div>
    );
}
