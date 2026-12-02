import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { get, post } from '../lib/api.js';
import { useI18n } from '../lib/i18n.jsx';
import { useAuth } from '../lib/auth.jsx';
import { useUI } from '../lib/ui.jsx';
import { useData } from '../lib/data.jsx';
import { NOTIFICATION_ICONS, STATUS, today } from '../lib/util.js';
import { Ban, Banknote, Bell, CalendarDays, CheckCheck, CircleCheck, CircleX, ClipboardList, Flag, Inbox, MessageSquare, Phone, Plus, Search, Smartphone, Star, Tractor, UserRound } from 'lucide-react';
import { Empty, EquipmentCard, IconBadge, Loading, SpeakButton, Thumb } from '../components/common.jsx';
import { useBookingCheckout } from '../components/payments.jsx';

const TABS = [['bookings', ClipboardList], ['requests', Inbox], ['equipment', Tractor], ['notifications', Bell]];

export default function Dashboard() {
    const { tab = 'bookings' } = useParams();
    const { t } = useI18n();
    return (
        <>
            <nav className="tabs">
                {TABS.map(([name, Icon]) => (
                    <Link key={name} to={`/dashboard/${name}`} className={name === tab ? 'active' : ''}><Icon size={18} />{t(`ui.dash.${name}`)}</Link>
                ))}
            </nav>
            <div className="stack">
                {tab === 'equipment' ? <MyMachines />
                    : tab === 'notifications' ? <Notifications />
                        : <Bookings asOwner={tab === 'requests'} key={tab} />}
            </div>
        </>
    );
}

function Bookings({ asOwner }) {
    const { t } = useI18n();
    const ui = useUI();
    const [list, setList] = useState(null);

    const load = useCallback(async () => {
        const result = await ui.attempt(() => get(asOwner ? '/api/bookings/incoming' : '/api/bookings/mine'));
        if (result) setList(result);
    }, [asOwner, ui]);
    useEffect(() => { load(); }, [load]);

    if (!list) return <Loading />;
    if (!list.length) {
        return (
            <Empty icon={asOwner ? Inbox : ClipboardList}>
                <p>{t(asOwner ? 'ui.dash.noRequests' : 'ui.dash.noBookings')}</p>
                {!asOwner && <Link className="btn primary" to="/browse"><Search size={18} />{t('ui.home.find')}</Link>}
            </Empty>
        );
    }
    return list.map((b) => <BookingCard key={b.id} b={b} asOwner={asOwner} reload={load} />);
}

function statusHelp(t, status, asOwner) {
    if (asOwner && (status === 'REQUESTED' || status === 'CONFIRMED')) return t(`ui.statusHelp.owner.${status}`);
    return t(`ui.statusHelp.${status}`);
}

function BookingCard({ b, asOwner, reload }) {
    const { t, money, date, daysText } = useI18n();
    const ui = useUI();
    const checkout = useBookingCheckout();
    const other = asOwner ? b.renter : b.owner;
    const otherPhone = asOwner ? b.renterPhone : b.ownerPhone;
    const started = today() >= b.startDate;
    const [StatusIcon, colour] = STATUS[b.status];
    const help = statusHelp(t, b.status, asOwner);
    const range = t('ui.booking.range', { start: date(b.startDate), end: date(b.endDate) });

    const actions = [];
    if (!asOwner) {
        if (b.status === 'AWAITING_PAYMENT') actions.push(['pay', 'primary', Smartphone, 'ui.booking.pay']);
        if (['AWAITING_PAYMENT', 'REQUESTED'].includes(b.status) || (b.status === 'CONFIRMED' && !started)) {
            actions.push(['cancel', 'danger', Ban, 'ui.booking.cancel']);
        }
    } else {
        if (b.status === 'REQUESTED') actions.push(['approve', 'primary', CircleCheck, 'ui.booking.approve'], ['reject', 'danger', CircleX, 'ui.booking.reject']);
        if (b.status === 'CONFIRMED' && started) actions.push(['complete', 'primary', Flag, 'ui.booking.complete']);
        if (b.status === 'CONFIRMED' && !started) actions.push(['cancel', 'danger', Ban, 'ui.booking.cancel']);
    }
    if (b.status === 'COMPLETED' && !b.reviewedByMe) actions.push(['review', 'amber', Star, 'ui.booking.rate']);

    const run = async (action) => {
        const base = `/api/bookings/${b.id}`;
        if (action === 'pay') {
            const fresh = await ui.attempt(() => get(base));
            if (fresh?.checkout) await checkout(fresh);
            return reload();
        }
        if (action === 'review') {
            const done = await ui.dialog((close) => <ReviewDialog b={b} asOwner={asOwner} close={close} />);
            if (done) reload();
            return;
        }
        if (action === 'reject') {
            const done = await ui.dialog((close) => <RejectDialog b={b} close={close} />);
            if (done) reload();
            return;
        }
        if (action === 'cancel' && !(await ui.confirm(t('ui.booking.confirmCancel'), 'ui.booking.cancel', true))) return;
        const done = await ui.attempt(() => post(`${base}/${action}`));
        if (done) {
            ui.toast(t(`ui.status.${done.status}`));
            reload();
        }
    };

    const say = [t(`ui.status.${b.status}`), help, b.equipment.name, range, daysText(b.days),
        t('ui.booking.total', { total: money(b.totalAmount) }), `${t(asOwner ? 'ui.booking.renter' : 'ui.booking.owner')}: ${other.name}`].join('. ');

    return (
        <div className="card booking-card">
            <div className={`status-banner ${colour}`}>
                <IconBadge icon={StatusIcon} tone={colour} />
                <div className="status-text"><b>{t(`ui.status.${b.status}`)}</b><span>{help}</span></div>
                <SpeakButton text={say} />
            </div>
            <div className="top">
                <Thumb imageUrl={b.equipment.imageUrl} category={b.equipment.category} className="mini" />
                <div className="booking-info">
                    <b className="booking-name"><Link to={`/equipment/${b.equipment.id}`}>{b.equipment.name}</Link></b>
                    <div className="meta-line"><CalendarDays size={16} />{range} · {daysText(b.days)}</div>
                    <div className="meta-line"><UserRound size={16} />{t(asOwner ? 'ui.booking.renter' : 'ui.booking.owner')}: {other.name}</div>
                    <div className="booking-money">
                        <span className="price">₹{money(b.amountPayable)}</span>
                        <span className="pill grey">{b.paymentMethod === 'CASH' ? <Banknote size={14} /> : <Smartphone size={14} />}{t(`ui.payment.${b.paymentStatus}`)}</span>
                        {Number(b.platformFee) > 0 && <span className="muted small">{t('ui.booking.fee', { fee: money(b.platformFee) })}</span>}
                    </div>
                </div>
            </div>
            {b.note && <p className="note"><MessageSquare size={16} />{b.note}</p>}
            {b.rejectReason && <p className="note">{t('ui.booking.reason', { reason: b.rejectReason })}</p>}
            {otherPhone && (
                <>
                    <a className="btn block call-btn" href={`tel:+91${otherPhone}`}>
                        <Phone size={20} />{t('ui.booking.call')} {other.name} · {otherPhone}
                    </a>
                    {b.paymentMethod === 'CASH' && !asOwner && b.status === 'CONFIRMED' && (
                        <p className="note muted"><Banknote size={16} />{t('ui.booking.cashNote')}</p>
                    )}
                </>
            )}
            {b.status === 'COMPLETED' && b.reviewedByMe && <p className="note muted"><CheckCheck size={16} />{t('ui.booking.reviewed')}</p>}
            {actions.length > 0 && (
                <div className="actions">
                    {actions.map(([action, style, Icon, key]) => (
                        <button key={action} className={`btn ${style}`} onClick={() => run(action)}><Icon size={18} />{t(key)}</button>
                    ))}
                </div>
            )}
        </div>
    );
}

function RejectDialog({ b, close }) {
    const { t } = useI18n();
    const ui = useUI();
    const [reason, setReason] = useState('');
    const reject = async () => close(await ui.attempt(() => post(`/api/bookings/${b.id}/reject`, { reason: reason.trim() || null })));
    return (
        <>
            <h2 className="card-title"><CircleX size={22} />{t('ui.booking.reject')}</h2>
            <div className="field">
                <label htmlFor="reason">{t('ui.booking.rejectReason')}</label>
                <textarea id="reason" maxLength={500} value={reason} onChange={(e) => setReason(e.target.value)} />
            </div>
            <div className="dialog-actions">
                <button className="btn danger solid" onClick={reject}>{t('ui.booking.reject')}</button>
                <button className="btn" onClick={() => close(undefined)}>{t('ui.common.cancel')}</button>
            </div>
        </>
    );
}

function ReviewDialog({ b, asOwner, close }) {
    const { t } = useI18n();
    const ui = useUI();
    const [rating, setRating] = useState(0);
    const [comment, setComment] = useState('');
    const who = asOwner ? b.renter.name : b.owner.name;

    const send = async () => {
        const ok = await ui.attempt(() => post(`/api/bookings/${b.id}/review`, { rating, comment: comment.trim() || null }));
        if (ok) ui.toast(t('ui.review.thanks'));
        close(ok);
    };
    return (
        <>
            <h2>{t('ui.review.title', { name: who })}</h2>
            <div className="star-input">
                {[1, 2, 3, 4, 5].map((n) => (
                    <button type="button" key={n} aria-label={String(n)} className={n <= rating ? 'on' : ''} onClick={() => setRating(n)}><Star size={34} /></button>
                ))}
            </div>
            <div className="field">
                <label htmlFor="comment">{t('ui.review.comment')}</label>
                <textarea id="comment" maxLength={1000} value={comment} onChange={(e) => setComment(e.target.value)} />
            </div>
            <div className="dialog-actions">
                <button className="btn primary" disabled={!rating} onClick={send}>{t('ui.review.submit')}</button>
                <button className="btn" onClick={() => close(undefined)}>{t('ui.common.cancel')}</button>
            </div>
        </>
    );
}

function MyMachines() {
    const { t } = useI18n();
    const ui = useUI();
    const [list, setList] = useState(null);
    useEffect(() => {
        ui.attempt(() => get('/api/equipment/mine')).then((r) => r && setList(r));
    }, [ui]);
    return (
        <>
            <Link className="btn primary block lg" to="/equipment/new"><Plus size={20} />{t('ui.dash.addEquipment')}</Link>
            {!list ? <Loading />
                : list.length ? <div className="grid cards">{list.map((e) => <EquipmentCard key={e.id} e={e} />)}</div>
                    : <Empty icon={Tractor}>{t('ui.dash.noEquipment')}</Empty>}
        </>
    );
}

function Notifications() {
    const { t, date, dateTime } = useI18n();
    const ui = useUI();
    const { user } = useAuth();
    const { refreshUnread } = useData();
    const navigate = useNavigate();
    const [list, setList] = useState(null);

    const load = useCallback(async () => {
        const result = await ui.attempt(() => get('/api/notifications'));
        if (result) setList(result);
    }, [ui]);
    useEffect(() => { load(); }, [load]);

    const readAll = async () => {
        await ui.attempt(() => post('/api/notifications/read-all'));
        refreshUnread();
        load();
    };

    const open = (n) => {
        post(`/api/notifications/${n.id}/read`).then(refreshUnread).catch(() => {});
        // owners act on requests; renters follow their own bookings
        const ownerSide = n.type === 'BOOKING_REQUESTED'
            || (['BOOKING_CANCELLED', 'BOOKING_EXPIRED'].includes(n.type) && n.params.owner === user?.name);
        navigate(ownerSide ? '/dashboard/requests' : '/dashboard/bookings');
    };

    if (!list) return <Loading />;
    return (
        <>
            {list.some((n) => !n.read) && <div className="right"><button className="btn small" onClick={readAll}><CheckCheck size={16} />{t('ui.dash.markAllRead')}</button></div>}
            {list.length ? list.map((n) => {
                // same {named} placeholders as the push text; dates in the reader's language
                const body = t(`notification.${n.type}.body`, { ...n.params, start: date(n.params.start), end: date(n.params.end) });
                const title = t(`notification.${n.type}.title`);
                const [NIcon, tone] = NOTIFICATION_ICONS[n.type] || [Bell, 'grey'];
                return (
                    <div key={n.id} className={`card notif${n.read ? '' : ' unread'}`}>
                        <IconBadge icon={NIcon} tone={tone} />
                        <button type="button" className="notif-body" onClick={() => open(n)}>
                            <b>{title}</b>
                            <div>{body}</div>
                            <div className="muted small">{dateTime(n.createdAt)}</div>
                        </button>
                        <SpeakButton text={`${title}. ${body}`} />
                    </div>
                );
            }) : <Empty icon={Bell}>{t('ui.dash.noNotifications')}</Empty>}
        </>
    );
}
