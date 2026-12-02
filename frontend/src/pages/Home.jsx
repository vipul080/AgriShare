import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CalendarCheck, Handshake, IndianRupee, Search, Tractor, Users } from 'lucide-react';
import { get } from '../lib/api.js';
import { useI18n } from '../lib/i18n.jsx';
import { useAuth } from '../lib/auth.jsx';
import { useData } from '../lib/data.jsx';
import { categoryPhoto } from '../lib/util.js';
import { SpeakButton } from '../components/common.jsx';

const STEPS = [[Search, 1], [CalendarCheck, 2], [Handshake, 3]];

export default function Home() {
    const { t } = useI18n();
    const { user } = useAuth();
    const { categories } = useData();
    const [stats, setStats] = useState(null);

    useEffect(() => {
        get('/api/stats/public').then(setStats).catch(() => {});
    }, []);

    const howText = STEPS.map(([, n]) => `${t(`ui.home.step${n}.title`)}. ${t(`ui.home.step${n}.text`)}`).join(' ');

    return (
        <>
            <section className="hero">
                <img className="hero-img" src={categoryPhoto('TRACTOR')} alt="" />
                <div className="hero-shade" />
                <div className="hero-content">
                    {user?.name && <p className="hero-hello">{t('ui.home.hello', { name: user.name })}</p>}
                    <h1>{t('ui.home.title')}</h1>
                    <p className="hero-sub">{t('ui.home.tagline')}</p>
                    <div className="hero-actions">
                        <Link className="btn primary lg" to="/browse"><Search size={20} />{t('ui.home.find')}</Link>
                        <SpeakButton text={`${t('ui.home.title')}. ${t('ui.home.need')}. ${t('ui.home.needSub')}. ${t('ui.home.have')}. ${t('ui.home.haveSub')}.`} />
                    </div>
                </div>
            </section>

            <section className="choice-grid">
                <Link className="choice" to="/browse">
                    <span className="choice-icon green"><Tractor size={28} /></span>
                    <span className="choice-text"><b>{t('ui.home.need')}</b><span>{t('ui.home.needSub')}</span></span>
                    <ArrowRight className="choice-arrow" size={22} />
                </Link>
                <Link className="choice" to="/equipment/new">
                    <span className="choice-icon amber"><IndianRupee size={28} /></span>
                    <span className="choice-text"><b>{t('ui.home.have')}</b><span>{t('ui.home.haveSub')}</span></span>
                    <ArrowRight className="choice-arrow" size={22} />
                </Link>
            </section>

            {stats && stats.machines > 0 && (
                <section className="stats">
                    <div className="stat"><Users size={22} /><b>{stats.farmers}</b><span>{t('ui.home.stats.farmers')}</span></div>
                    <div className="stat"><Tractor size={22} /><b>{stats.machines}</b><span>{t('ui.home.stats.machines')}</span></div>
                    <div className="stat"><Handshake size={22} /><b>{stats.completedRentals}</b><span>{t('ui.home.stats.rentals')}</span></div>
                </section>
            )}

            <section className="section">
                <div className="section-head"><h2>{t('ui.home.types')}</h2></div>
                <div className="type-grid">
                    {categories.map((c) => (
                        <Link key={c} className="type-card" to={`/browse?category=${c}`}>
                            <img src={categoryPhoto(c)} alt="" loading="lazy" />
                            <span>{t(`ui.category.${c}`)}</span>
                        </Link>
                    ))}
                </div>
            </section>

            <section className="section">
                <div className="section-head"><h2>{t('ui.home.how')}</h2><SpeakButton text={howText} /></div>
                <div className="steps">
                    {STEPS.map(([Icon, n]) => (
                        <div className="step" key={n}>
                            <div className="step-top"><span className="step-icon"><Icon size={24} /></span><span className="step-num">{n}</span></div>
                            <h3>{t(`ui.home.step${n}.title`)}</h3>
                            <p className="muted">{t(`ui.home.step${n}.text`)}</p>
                        </div>
                    ))}
                </div>
            </section>
        </>
    );
}
