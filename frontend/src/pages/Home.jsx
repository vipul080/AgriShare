import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { get } from '../lib/api.js';
import { useI18n } from '../lib/i18n.jsx';
import { useAuth } from '../lib/auth.jsx';
import { SpeakButton } from '../components/common.jsx';

const STEPS = [['🔍', 1], ['📅', 2], ['🤝', 3]];

export default function Home() {
    const { t } = useI18n();
    const { user } = useAuth();
    const [stats, setStats] = useState(null);

    useEffect(() => {
        get('/api/stats/public').then(setStats).catch(() => {});
    }, []);

    const howText = STEPS.map(([, n]) => `${t(`ui.home.step${n}.title`)}. ${t(`ui.home.step${n}.text`)}`).join(' ');

    return (
        <>
            <div className="title-row">
                <h1>{user?.name ? t('ui.home.hello', { name: user.name }) : t('ui.home.title')}</h1>
                <SpeakButton text={`${t('ui.home.need')}. ${t('ui.home.needSub')}. ${t('ui.home.have')}. ${t('ui.home.haveSub')}.`} />
            </div>
            <div className="grid two" style={{ marginBottom: 18 }}>
                <Link className="big-choice need" to="/browse">
                    <span className="emoji">🚜</span>
                    <div><b>{t('ui.home.need')}</b><span>{t('ui.home.needSub')}</span></div>
                </Link>
                <Link className="big-choice have" to="/equipment/new">
                    <span className="emoji">💰</span>
                    <div><b>{t('ui.home.have')}</b><span>{t('ui.home.haveSub')}</span></div>
                </Link>
            </div>
            {stats && stats.machines > 0 && (
                <section className="stats" style={{ marginBottom: 18 }}>
                    <div className="card stat"><b>👨‍🌾 {stats.farmers}</b>{t('ui.home.stats.farmers')}</div>
                    <div className="card stat"><b>🚜 {stats.machines}</b>{t('ui.home.stats.machines')}</div>
                    <div className="card stat"><b>🤝 {stats.completedRentals}</b>{t('ui.home.stats.rentals')}</div>
                </section>
            )}
            <div className="title-row"><h2>{t('ui.home.how')}</h2><SpeakButton text={howText} /></div>
            <section className="grid three">
                {STEPS.map(([emoji, n]) => (
                    <div className="card" key={n}>
                        <div className="row"><span style={{ fontSize: '2.4rem' }}>{emoji}</span><span className="step-num">{n}</span></div>
                        <h3>{t(`ui.home.step${n}.title`)}</h3>
                        <p className="muted">{t(`ui.home.step${n}.text`)}</p>
                    </div>
                ))}
            </section>
        </>
    );
}
