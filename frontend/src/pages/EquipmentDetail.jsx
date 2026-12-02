import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Marker } from 'react-leaflet';
import { get, post } from '../lib/api.js';
import { useI18n } from '../lib/i18n.jsx';
import { rememberReturnTo, useAuth } from '../lib/auth.jsx';
import { useUI } from '../lib/ui.jsx';
import { onlineFee, useData } from '../lib/data.jsx';
import { addDays, ICONS, MAX_DAYS, today } from '../lib/util.js';
import { FeaturedPill, SpeakButton, Stars, Thumb } from '../components/common.jsx';
import { BaseMap } from '../components/maps.jsx';
import { useBookingCheckout, usePay } from '../components/payments.jsx';

function TakenDates({ booked }) {
    const { t, date } = useI18n();
    if (!booked.length) return null;
    return (
        <>
            <p className="small muted" style={{ margin: '10px 0 4px' }}>📅 {t('ui.book.taken')}</p>
            <ul className="booked-list">
                {booked.map((b) => <li key={`${b.startDate}-${b.endDate}`} className="pill amber">{date(b.startDate)} – {date(b.endDate)}</li>)}
            </ul>
        </>
    );
}

function BookingForm({ e, booked }) {
    const { t, money, date, daysText } = useI18n();
    const ui = useUI();
    const { payConfig } = useData();
    const checkout = useBookingCheckout();
    const navigate = useNavigate();
    const [when, setWhen] = useState('0'); // '0' today, '1' tomorrow, 'other'
    const [start, setStart] = useState(today());
    const [days, setDays] = useState(1);
    const [pay, setPay] = useState('CASH');
    const [note, setNote] = useState('');
    const [busy, setBusy] = useState(false);

    const end = addDays(start, days - 1);
    const rent = days * Number(e.pricePerDay);
    const fee = pay === 'ONLINE' ? onlineFee(payConfig, rent) : 0;
    const clash = booked.some((b) => b.startDate <= end && b.endDate >= start);

    const pickDay = (value) => {
        setWhen(value);
        if (value !== 'other') setStart(addDays(today(), Number(value)));
    };

    const submit = async (ev) => {
        ev.preventDefault();
        setBusy(true);
        const booking = await ui.attempt(() => post('/api/bookings', {
            equipmentId: e.id, startDate: start, endDate: end, paymentMethod: pay, note: note.trim() || null,
        }));
        setBusy(false);
        if (!booking) return;
        if (booking.checkout) await checkout(booking);
        else ui.toast(t('ui.book.sent'));
        navigate('/dashboard/bookings');
    };

    return (
        <>
            <h2>📅 {t('ui.book.title')}</h2>
            <form onSubmit={submit} noValidate>
                <label>{t('ui.book.when')}</label>
                <div className="chips">
                    <button type="button" className={`chip${when === '0' ? ' active' : ''}`} onClick={() => pickDay('0')}>{t('ui.book.today')}</button>
                    <button type="button" className={`chip${when === '1' ? ' active' : ''}`} onClick={() => pickDay('1')}>{t('ui.book.tomorrow')}</button>
                    <button type="button" className={`chip${when === 'other' ? ' active' : ''}`} onClick={() => pickDay('other')}>📅 {t('ui.book.otherDay')}</button>
                </div>
                {when === 'other' && (
                    <input type="date" aria-label={t('ui.book.otherDay')} value={start} min={today()} max={addDays(today(), 180)}
                        onChange={(ev) => ev.target.value && setStart(ev.target.value)} style={{ marginTop: 8 }} />
                )}
                <TakenDates booked={booked} />

                <label style={{ marginTop: 16 }}>{t('ui.book.howLong')}</label>
                <div className="stepper">
                    <button type="button" aria-label="−" onClick={() => setDays(Math.max(1, days - 1))}>−</button>
                    <output>{daysText(days)}</output>
                    <button type="button" aria-label="+" onClick={() => setDays(Math.min(MAX_DAYS, days + 1))}>+</button>
                </div>
                <p className="muted" style={{ margin: '6px 0 0' }}>{t('ui.book.until', { date: date(end) })}</p>
                {clash && <div className="warn">⚠️ {t('ui.book.clash')}</div>}

                <label style={{ marginTop: 16 }}>{t('ui.book.payment')}</label>
                <div className="pay-cards">
                    <label className="pay-card">
                        <input type="radio" name="pay" value="CASH" checked={pay === 'CASH'} onChange={() => setPay('CASH')} />
                        <span className="emoji">💵</span><b>{t('ui.book.cash')}</b><small>{t('ui.book.cashSub')}</small>
                    </label>
                    {payConfig.mode !== 'off' && (
                        <label className="pay-card">
                            <input type="radio" name="pay" value="ONLINE" checked={pay === 'ONLINE'} onChange={() => setPay('ONLINE')} />
                            <span className="emoji">📱</span><b>{t('ui.book.online')}</b><small>{t('ui.book.onlineSub')}</small>
                        </label>
                    )}
                </div>

                {fee > 0 && <p className="muted small" style={{ margin: '10px 0 0' }}>{t('ui.book.fee', { rent: money(rent), fee: money(fee) })}</p>}
                <div className="total-box"><span>{t('ui.book.totalLabel')}</span><b>₹{money(rent + fee)}</b></div>

                <details style={{ marginBottom: 12 }}>
                    <summary className="muted">💬 {t('ui.book.note')}</summary>
                    <textarea maxLength={500} value={note} onChange={(ev) => setNote(ev.target.value)} style={{ marginTop: 8 }} />
                </details>
                <button className="btn primary block" type="submit" disabled={clash || busy} style={{ minHeight: 60, fontSize: '1.2rem' }}>
                    ✅ {t('ui.book.submit')}
                </button>
            </form>
        </>
    );
}

/** Optional paid listing boost, offered only to the owner and only when switched on. */
function BoostBox({ e, onBoosted }) {
    const { t, money, date, daysText } = useI18n();
    const ui = useUI();
    const { payConfig } = useData();
    const pay = usePay();

    if (e.featured) {
        return (
            <div className="status-banner amber" style={{ marginTop: 12 }}>
                <span className="emoji">⭐</span><div><b>{t('ui.boost.active', { date: date(e.featuredUntil) })}</b></div>
            </div>
        );
    }
    const b = payConfig.boost;
    if (!b || !b.enabled) return null;

    const start = async () => {
        const started = await ui.attempt(() => post(`/api/equipment/${e.id}/boost`));
        if (!started) return;
        const done = await pay(started.checkout, `⭐ ${e.name} · ${daysText(started.days)}`,
            `/api/equipment/boosts/${started.boostId}/verify`, null, t('ui.boost.done'));
        if (done) onBoosted();
    };
    return (
        <div className="card" style={{ marginTop: 12, background: 'var(--amber-soft)', borderColor: 'var(--amber)' }}>
            <h3>⭐ {t('ui.boost.title')}</h3>
            <p className="small">{t('ui.boost.text', { days: b.days })}</p>
            <button type="button" className="btn amber block" onClick={start}>⭐ {t('ui.boost.button', { price: money(b.price) })}</button>
        </div>
    );
}

export default function EquipmentDetail() {
    const { id } = useParams();
    const { t, money, date } = useI18n();
    const { user, loggedIn } = useAuth();
    const ui = useUI();
    const [data, setData] = useState(null);

    const load = useCallback(async () => {
        const result = await ui.attempt(() => Promise.all([
            get(`/api/equipment/${id}`),
            get(`/api/equipment/${id}/reviews`),
            get(`/api/equipment/${id}/booked-dates`),
        ]));
        if (result) setData({ e: result[0], reviews: result[1], booked: result[2] });
    }, [id, ui]);

    useEffect(() => { load(); }, [load]);
    useEffect(() => {
        if (!loggedIn) rememberReturnTo(`/equipment/${id}`);
    }, [loggedIn, id]);

    if (!data) return <div className="loading">{t('ui.common.loading')}</div>;
    const { e, reviews, booked } = data;
    const mine = user && user.id === e.owner.id;
    const say = [e.name, t(`ui.category.${e.category}`), t('ui.equipment.perDay', { price: money(e.pricePerDay) }),
        `${t('ui.equipment.owner')}: ${e.owner.name}`, e.address || '', e.description || ''].filter(Boolean).join('. ');

    let bookCard;
    if (mine) {
        bookCard = (
            <>
                <p>{t('ui.book.own')}</p>
                <TakenDates booked={booked} />
                <Link className="btn block" to={`/equipment/${e.id}/edit`}>✏️ {t('ui.book.edit')}</Link>
                <BoostBox e={e} onBoosted={load} />
            </>
        );
    } else if (!e.available) {
        bookCard = <div className="status-banner red"><span className="emoji">🚫</span><b>{t('ui.equipment.unavailable')}</b></div>;
    } else if (!loggedIn) {
        bookCard = (
            <>
                <h2>📅 {t('ui.book.title')}</h2>
                <TakenDates booked={booked} />
                <Link className="btn primary block" to="/login">👤 {t('ui.book.loginFirst')}</Link>
            </>
        );
    } else {
        bookCard = <BookingForm e={e} booked={booked} />;
    }

    return (
        <>
            <p><Link to="/browse" className="btn small">← {t('ui.common.back')}</Link></p>
            <div className="grid two">
                <div className="stack">
                    <Thumb imageUrl={e.imageUrl} category={e.category} className="detail-photo card" />
                    <div className="card">
                        <div className="title-row"><h1>{e.name}</h1><SpeakButton text={say} /></div>
                        <div className="row">
                            <span className="pill">{ICONS[e.category]} {t(`ui.category.${e.category}`)}</span>
                            <FeaturedPill equipment={e} />
                            <span><Stars avg={e.averageRating} count={e.reviewCount} /></span>
                        </div>
                        <p className="price" style={{ marginTop: 10, fontSize: '1.6rem' }}>{t('ui.equipment.perDay', { price: money(e.pricePerDay) })}</p>
                        <p>👨‍🌾 <b>{e.owner.name}</b>{e.address && <><br />📍 {e.address}</>}</p>
                        {e.description && <p style={{ whiteSpace: 'pre-line' }}>{e.description}</p>}
                    </div>
                    <div className="card">{bookCard}</div>
                </div>
                <div className="stack">
                    <div className="card">
                        <BaseMap center={{ lat: e.latitude, lng: e.longitude }} zoom={13}>
                            <Marker position={[e.latitude, e.longitude]} />
                        </BaseMap>
                    </div>
                    <div className="card">
                        <h2>⭐ {t('ui.reviews.title')}</h2>
                        {reviews.reviews.length ? reviews.reviews.map((r) => (
                            <div key={r.id} style={{ borderTop: '1px solid var(--line)', padding: '10px 0' }}>
                                <div className="row">
                                    <b>{r.reviewer.name}</b><span className="spacer" />
                                    <span className="stars">{'★'.repeat(r.rating)}{'☆'.repeat(5 - r.rating)}</span>
                                </div>
                                {r.comment && <p style={{ margin: '4px 0 0' }}>{r.comment}</p>}
                                <div className="muted small">{date(r.createdAt)}</div>
                            </div>
                        )) : <p className="muted">{t('ui.reviews.empty')}</p>}
                    </div>
                </div>
            </div>
        </>
    );
}
