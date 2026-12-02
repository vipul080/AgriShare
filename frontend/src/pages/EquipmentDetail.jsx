import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Marker } from 'react-leaflet';
import { AlertTriangle, ArrowLeft, Ban, Banknote, CalendarDays, Check, LogIn, MapPin, MessageSquare, Minus, Pencil, Plus, Smartphone, Sparkles, Star } from 'lucide-react';
import { get, post } from '../lib/api.js';
import { useI18n } from '../lib/i18n.jsx';
import { rememberReturnTo, useAuth } from '../lib/auth.jsx';
import { useUI } from '../lib/ui.jsx';
import { onlineFee, useData } from '../lib/data.jsx';
import { addDays, MAX_DAYS, today } from '../lib/util.js';
import { FeaturedPill, IconBadge, Loading, SpeakButton, StarRow, Stars, Thumb } from '../components/common.jsx';
import { BaseMap } from '../components/maps.jsx';
import { useBookingCheckout, usePay } from '../components/payments.jsx';

function TakenDates({ booked }) {
    const { t, date } = useI18n();
    if (!booked.length) return null;
    return (
        <>
            <p className="taken-label"><CalendarDays size={16} />{t('ui.book.taken')}</p>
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
            <h2 className="card-title"><CalendarDays size={22} />{t('ui.book.title')}</h2>
            <form onSubmit={submit} noValidate>
                <label>{t('ui.book.when')}</label>
                <div className="seg wide" role="group">
                    <button type="button" className={when === '0' ? 'active' : ''} onClick={() => pickDay('0')}>{t('ui.book.today')}</button>
                    <button type="button" className={when === '1' ? 'active' : ''} onClick={() => pickDay('1')}>{t('ui.book.tomorrow')}</button>
                    <button type="button" className={when === 'other' ? 'active' : ''} onClick={() => pickDay('other')}>{t('ui.book.otherDay')}</button>
                </div>
                {when === 'other' && (
                    <input type="date" aria-label={t('ui.book.otherDay')} value={start} min={today()} max={addDays(today(), 180)}
                        onChange={(ev) => ev.target.value && setStart(ev.target.value)} style={{ marginTop: 8 }} />
                )}
                <TakenDates booked={booked} />

                <label className="gap-top">{t('ui.book.howLong')}</label>
                <div className="stepper">
                    <button type="button" aria-label="−" onClick={() => setDays(Math.max(1, days - 1))} disabled={days <= 1}><Minus size={22} /></button>
                    <output>{daysText(days)}</output>
                    <button type="button" aria-label="+" onClick={() => setDays(Math.min(MAX_DAYS, days + 1))} disabled={days >= MAX_DAYS}><Plus size={22} /></button>
                </div>
                <p className="muted small until">{t('ui.book.until', { date: date(end) })}</p>
                {clash && <div className="warn"><AlertTriangle size={18} />{t('ui.book.clash')}</div>}

                <label className="gap-top">{t('ui.book.payment')}</label>
                <div className="option-grid">
                    <label className="option-card">
                        <input type="radio" name="pay" value="CASH" checked={pay === 'CASH'} onChange={() => setPay('CASH')} />
                        <span className="option-icon"><Banknote size={22} /></span><b>{t('ui.book.cash')}</b><small>{t('ui.book.cashSub')}</small>
                    </label>
                    {payConfig.mode !== 'off' && (
                        <label className="option-card">
                            <input type="radio" name="pay" value="ONLINE" checked={pay === 'ONLINE'} onChange={() => setPay('ONLINE')} />
                            <span className="option-icon"><Smartphone size={22} /></span><b>{t('ui.book.online')}</b><small>{t('ui.book.onlineSub')}</small>
                        </label>
                    )}
                </div>

                {fee > 0 && <p className="muted small gap-top-sm">{t('ui.book.fee', { rent: money(rent), fee: money(fee) })}</p>}
                <div className="total-box"><span>{t('ui.book.totalLabel')}</span><b>₹{money(rent + fee)}</b></div>

                <details className="more">
                    <summary><MessageSquare size={16} />{t('ui.book.note')}</summary>
                    <textarea maxLength={500} value={note} onChange={(ev) => setNote(ev.target.value)} style={{ marginTop: 8 }} />
                </details>
                <button className="btn primary block lg" type="submit" disabled={clash || busy}>
                    <Check size={22} />{t('ui.book.submit')}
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
            <div className="status-banner amber gap-top">
                <IconBadge icon={Sparkles} tone="amber" /><div><b>{t('ui.boost.active', { date: date(e.featuredUntil) })}</b></div>
            </div>
        );
    }
    const b = payConfig.boost;
    if (!b || !b.enabled) return null;

    const start = async () => {
        const started = await ui.attempt(() => post(`/api/equipment/${e.id}/boost`));
        if (!started) return;
        const done = await pay(started.checkout, `${e.name} · ${daysText(started.days)}`,
            `/api/equipment/boosts/${started.boostId}/verify`, null, t('ui.boost.done'));
        if (done) onBoosted();
    };
    return (
        <div className="boost-box">
            <h3><Sparkles size={20} />{t('ui.boost.title')}</h3>
            <p className="small">{t('ui.boost.text', { days: b.days })}</p>
            <button type="button" className="btn amber block" onClick={start}><Sparkles size={18} />{t('ui.boost.button', { price: money(b.price) })}</button>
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

    if (!data) return <Loading />;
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
                <Link className="btn block" to={`/equipment/${e.id}/edit`}><Pencil size={18} />{t('ui.book.edit')}</Link>
                <BoostBox e={e} onBoosted={load} />
            </>
        );
    } else if (!e.available) {
        bookCard = <div className="status-banner red"><IconBadge icon={Ban} tone="red" /><b>{t('ui.equipment.unavailable')}</b></div>;
    } else if (!loggedIn) {
        bookCard = (
            <>
                <h2 className="card-title"><CalendarDays size={22} />{t('ui.book.title')}</h2>
                <TakenDates booked={booked} />
                <Link className="btn primary block lg gap-top" to="/login"><LogIn size={20} />{t('ui.book.loginFirst')}</Link>
            </>
        );
    } else {
        bookCard = <BookingForm e={e} booked={booked} />;
    }

    return (
        <>
            <Link to="/browse" className="back-link"><ArrowLeft size={18} />{t('ui.common.back')}</Link>
            <div className="detail-grid">
                <div className="stack">
                    <div className="detail-photo">
                        <Thumb imageUrl={e.imageUrl} category={e.category} className="detail-img" />
                        <div className="eq-badges"><FeaturedPill equipment={e} overlay /></div>
                    </div>
                    <div className="card">
                        <div className="eq-kicker">{t(`ui.category.${e.category}`)}</div>
                        <div className="title-row"><h1>{e.name}</h1><SpeakButton text={say} /></div>
                        <div className="detail-meta">
                            <span className="price big">{t('ui.equipment.perDay', { price: money(e.pricePerDay) })}</span>
                            <Stars avg={e.averageRating} count={e.reviewCount} />
                        </div>
                        <div className="owner-row">
                            <span className="avatar">{e.owner.name?.trim().charAt(0).toUpperCase()}</span>
                            <div>
                                <div className="muted small">{t('ui.equipment.owner')}</div>
                                <b>{e.owner.name}</b>
                            </div>
                        </div>
                        {e.address && <p className="place"><MapPin size={18} />{e.address}</p>}
                        {e.description && <p className="description">{e.description}</p>}
                    </div>
                    <div className="map-card">
                        <BaseMap center={{ lat: e.latitude, lng: e.longitude }} zoom={13}>
                            <Marker position={[e.latitude, e.longitude]} />
                        </BaseMap>
                    </div>
                </div>
                <div className="stack">
                    <div className="card book-card">{bookCard}</div>
                    <div className="card">
                        <h2 className="card-title"><Star size={22} />{t('ui.reviews.title')}</h2>
                        {reviews.reviews.length ? reviews.reviews.map((r) => (
                            <div key={r.id} className="review">
                                <div className="review-head">
                                    <span className="avatar small">{r.reviewer.name?.trim().charAt(0).toUpperCase()}</span>
                                    <b>{r.reviewer.name}</b>
                                    <span className="spacer" />
                                    <StarRow rating={r.rating} size={15} />
                                </div>
                                {r.comment && <p>{r.comment}</p>}
                                <div className="muted small">{date(r.createdAt)}</div>
                            </div>
                        )) : <p className="muted">{t('ui.reviews.empty')}</p>}
                    </div>
                </div>
            </div>
        </>
    );
}
