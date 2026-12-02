import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { LayoutGrid, List, LocateFixed, Map as MapIcon, MapPin, Search, SearchX } from 'lucide-react';
import { Circle, Marker, Popup } from 'react-leaflet';
import { get } from '../lib/api.js';
import { useI18n } from '../lib/i18n.jsx';
import { useUI } from '../lib/ui.jsx';
import { useData } from '../lib/data.jsx';
import { categoryPhoto, HOME, locate } from '../lib/util.js';
import { EquipmentCard, Empty, Loading, SpeakButton } from '../components/common.jsx';
import { BaseMap, FitTo } from '../components/maps.jsx';

// Kept outside the component so the farmer's filters survive going to a machine and back.
const saved = { lat: null, lng: null, radiusKm: 25, category: '', q: '', showMap: false };

export default function Browse() {
    const { t, money } = useI18n();
    const ui = useUI();
    const { categories } = useData();
    const [params] = useSearchParams();
    // a machine-type tile on the home page links here with ?category=
    const [s, setS] = useState(() => ({ ...saved, ...(params.get('category') ? { category: params.get('category') } : {}) }));
    const [qInput, setQInput] = useState(saved.q);
    const [items, setItems] = useState(null);
    const [finding, setFinding] = useState(false);

    useEffect(() => { Object.assign(saved, s); }, [s]);
    const update = (patch) => setS((cur) => ({ ...cur, ...patch }));

    const findMe = useCallback(async (silent) => {
        setFinding(true);
        try {
            update(await locate());
        } catch {
            if (!silent) ui.toast(t('ui.browse.locationDenied'), true);
        } finally {
            setFinding(false);
        }
    }, [ui, t]);

    // First visit: ask for the location straight away so the nearest machines come first.
    useEffect(() => {
        if (saved.lat == null && !sessionStorage.getItem('agrishare.asked-location')) {
            sessionStorage.setItem('agrishare.asked-location', '1');
            findMe(true);
        }
    }, [findMe]);

    useEffect(() => {
        if (finding) return;
        const params = new URLSearchParams();
        if (s.lat != null) {
            params.set('lat', s.lat);
            params.set('lng', s.lng);
            params.set('radiusKm', s.radiusKm);
        }
        if (s.category) params.set('category', s.category);
        if (s.q) params.set('q', s.q);
        let stale = false;
        ui.attempt(() => get(`/api/equipment?${params}`)).then((list) => {
            if (!stale && list) setItems(list);
        });
        return () => { stale = true; };
    }, [s.lat, s.lng, s.radiusKm, s.category, s.q, finding, ui]);

    const located = s.lat != null;
    const summary = finding
        ? t('ui.browse.finding')
        : located ? t('ui.browse.results', { n: items?.length ?? 0, km: s.radiusKm }) : t('ui.browse.newest');
    const speakText = items?.length
        ? `${summary}. ${items.slice(0, 5).map((e) => `${e.name}, ${t('ui.equipment.perDay', { price: money(e.pricePerDay) })}${e.distanceKm != null ? `, ${t('ui.equipment.distance', { km: e.distanceKm })}` : ''}`).join('. ')}`
        : t('ui.browse.empty');

    return (
        <>
            <div className="title-row"><h1>{t('ui.nav.find')}</h1><SpeakButton text={items ? speakText : null} /></div>

            <div className="cat-strip">
                <button type="button" className={`cat-tile${s.category ? '' : ' active'}`} onClick={() => update({ category: '' })}>
                    <span className="cat-img all"><LayoutGrid size={22} /></span>{t('ui.browse.all')}
                </button>
                {categories.map((c) => (
                    <button type="button" key={c} className={`cat-tile${c === s.category ? ' active' : ''}`} onClick={() => update({ category: c })}>
                        <span className="cat-img"><img src={categoryPhoto(c)} alt="" loading="lazy" /></span>{t(`ui.category.${c}`)}
                    </button>
                ))}
            </div>

            <div className="card filter-card">
                <form className="search-row" onSubmit={(e) => { e.preventDefault(); update({ q: qInput.trim() }); }}>
                    <div className="input-icon">
                        <Search size={18} />
                        <input type="search" value={qInput} onChange={(e) => setQInput(e.target.value)}
                            placeholder={t('ui.browse.searchPlaceholder')} aria-label={t('ui.browse.searchPlaceholder')} />
                    </div>
                    <button className="btn primary" type="submit">{t('ui.browse.searchButton')}</button>
                </form>
                <div className="filter-row">
                    {located
                        ? <span className="located"><LocateFixed size={16} />{t('ui.browse.nearYou')}</span>
                        : <button type="button" className="btn soft" onClick={() => findMe(false)}><LocateFixed size={18} />{t('ui.browse.useLocation')}</button>}
                    <div className="chips scroll">
                        {[5, 10, 25, 50].map((km) => (
                            <button type="button" key={km} className={`chip${km === s.radiusKm ? ' active' : ''}`}
                                onClick={() => { update({ radiusKm: km }); if (!located) findMe(false); }}>
                                <MapPin size={14} />{t('ui.browse.km', { n: km })}
                            </button>
                        ))}
                    </div>
                </div>
            </div>

            <div className="results-bar">
                <p className="muted">{summary}</p>
                <div className="seg" role="group">
                    <button type="button" className={s.showMap ? '' : 'active'} onClick={() => update({ showMap: false })}>
                        <List size={16} />{t('ui.browse.showList')}
                    </button>
                    <button type="button" className={s.showMap ? 'active' : ''} onClick={() => update({ showMap: true })}>
                        <MapIcon size={16} />{t('ui.browse.showMap')}
                    </button>
                </div>
            </div>

            {s.showMap && (
                <div className="map-wrap">
                    <BaseMap center={located ? s : HOME} zoom={located ? 11 : 10}>
                        {(items || []).map((e) => (
                            <Marker key={e.id} position={[e.latitude, e.longitude]}>
                                <Popup>
                                    <b>{e.name}</b><br />
                                    {t('ui.equipment.perDay', { price: money(e.pricePerDay) })}<br />
                                    <Link to={`/equipment/${e.id}`}>{t('ui.browse.view')}</Link>
                                </Popup>
                            </Marker>
                        ))}
                        {located && <Circle center={[s.lat, s.lng]} radius={s.radiusKm * 1000}
                            pathOptions={{ color: '#1d6b45', weight: 2, fillOpacity: 0.06 }} />}
                        <FitTo points={(items || []).map((e) => [e.latitude, e.longitude])}
                            circle={located ? { lat: s.lat, lng: s.lng, radiusM: s.radiusKm * 1000 } : null} />
                    </BaseMap>
                </div>
            )}

            {items == null
                ? <Loading />
                : items.length
                    ? <div className="grid cards">{items.map((e) => <EquipmentCard key={e.id} e={e} />)}</div>
                    : <Empty icon={SearchX}>{t('ui.browse.empty')}</Empty>}
        </>
    );
}
