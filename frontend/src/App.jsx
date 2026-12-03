import { useEffect, useRef } from 'react';
import { Link, Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { session } from './lib/api.js';
import { initialLang, storedLang, useI18n } from './lib/i18n.jsx';
import { rememberReturnTo, useAuth } from './lib/auth.jsx';
import { useUI } from './lib/ui.jsx';
import { useData } from './lib/data.jsx';
import { stopSpeaking } from './lib/util.js';
import { CalendarDays, Globe, House, LogIn, Moon, Search, Sun, UserRound } from 'lucide-react';
import { useTheme } from './lib/theme.js';
import { Loading } from './components/common.jsx';
import Home from './pages/Home.jsx';
import Browse from './pages/Browse.jsx';
import EquipmentDetail from './pages/EquipmentDetail.jsx';
import EquipmentForm from './pages/EquipmentForm.jsx';
import { Login, Register } from './pages/Auth.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Profile from './pages/Profile.jsx';
import DeleteAccount from './pages/DeleteAccount.jsx';
import { useLanguagePicker } from './components/LanguagePicker.jsx';

function RequireAuth({ children }) {
    const { loggedIn } = useAuth();
    const location = useLocation();
    if (!loggedIn) {
        rememberReturnTo(location.pathname);
        return <Navigate to="/login" replace />;
    }
    return children;
}

/** The four main places. Bottom tab bar on phones, links in the header on wide screens. */
function NavLinks({ className }) {
    const { t } = useI18n();
    const { loggedIn } = useAuth();
    const { unread } = useData();
    const { pathname } = useLocation();
    const tab = (to, Icon, key, active, extra) => (
        <Link to={to} className={active ? 'active' : ''} aria-current={active ? 'page' : undefined}>
            <span className="ic"><Icon size={22} strokeWidth={active ? 2.4 : 2} />{extra}</span>
            <span className="label">{t(key)}</span>
        </Link>
    );
    return (
        <nav className={className}>
            {tab('/', House, 'ui.nav.home', pathname === '/')}
            {tab('/browse', Search, 'ui.nav.find', pathname.startsWith('/browse') || (pathname.startsWith('/equipment/') && !pathname.endsWith('/edit') && pathname !== '/equipment/new'))}
            {tab('/dashboard', CalendarDays, 'ui.nav.bookings', pathname.startsWith('/dashboard'),
                unread > 0 && <span className="badge-dot">{unread > 99 ? '99+' : unread}</span>)}
            {loggedIn
                ? tab('/profile', UserRound, 'ui.nav.me', pathname.startsWith('/profile'))
                : tab('/login', LogIn, 'ui.auth.login', pathname.startsWith('/login') || pathname.startsWith('/register'))}
        </nav>
    );
}

export default function App() {
    const { ready, setLang, languages, lang, t } = useI18n();
    const [theme, toggleTheme] = useTheme();
    const ui = useUI();
    const navigate = useNavigate();
    const location = useLocation();
    const pickLanguage = useLanguagePicker();
    const firstRun = useRef(!session.user?.preferredLanguage && !storedLang()); // checked before setLang remembers anything

    useEffect(() => {
        setLang(session.user?.preferredLanguage || initialLang());
    }, [setLang]);

    // First visit: ask for the language once the list of languages has arrived
    useEffect(() => {
        if (ready && languages.length && firstRun.current) {
            firstRun.current = false;
            pickLanguage(true);
        }
    }, [ready, languages, pickLanguage]);

    useEffect(() => {
        const onLogout = () => {
            ui.toast(t('ui.auth.sessionExpired'), true);
            navigate('/login');
        };
        window.addEventListener('agrishare:logout', onLogout);
        return () => window.removeEventListener('agrishare:logout', onLogout);
    }, [ui, t, navigate]);

    useEffect(() => {
        stopSpeaking();
        window.scrollTo(0, 0);
    }, [location.pathname]);

    if (!ready) return <Loading />;

    const current = languages.find((l) => l.code === lang);
    return (
        <>
            <header className="topbar">
                <div className="topbar-inner">
                    <Link to="/" className="brand" aria-label="KisanShare">
                        <img src="/favicon.svg" alt="" width="34" height="34" />
                        <span>KisanShare</span>
                    </Link>
                    <NavLinks className="topnav" />
                    <button type="button" className="lang-btn" onClick={() => pickLanguage()}>
                        <Globe size={18} /><span>{current?.nativeName}</span>
                    </button>
                    <button type="button" className="theme-btn" onClick={toggleTheme}
                            aria-label={t(theme === 'dark' ? 'ui.theme.light' : 'ui.theme.dark')}
                            title={t(theme === 'dark' ? 'ui.theme.light' : 'ui.theme.dark')}>
                        {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
                    </button>
                </div>
            </header>

            <main className="main">
                <Routes>
                    <Route path="/" element={<Home />} />
                    <Route path="/browse" element={<Browse />} />
                    <Route path="/equipment/new" element={<RequireAuth><EquipmentForm /></RequireAuth>} />
                    <Route path="/equipment/:id/edit" element={<RequireAuth><EquipmentForm /></RequireAuth>} />
                    <Route path="/equipment/:id" element={<EquipmentDetail />} />
                    <Route path="/login" element={<Login />} />
                    <Route path="/register" element={<Register />} />
                    <Route path="/dashboard" element={<RequireAuth><Dashboard /></RequireAuth>} />
                    <Route path="/dashboard/:tab" element={<RequireAuth><Dashboard /></RequireAuth>} />
                    <Route path="/profile" element={<RequireAuth><Profile /></RequireAuth>} />
                    <Route path="/delete-account" element={<DeleteAccount />} />
                    <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>
            </main>

            <footer className="footer">
                <div className="footer-inner">
                    <div className="footer-brand">
                        <img src="/favicon.svg" alt="" width="26" height="26" />
                        <span><b>KisanShare</b> · {t('ui.footer.made')}</span>
                    </div>
                    <div className="footer-links">
                        <a href="/terms.html">{t('ui.footer.terms')}</a>
                        <a href="/privacy.html">{t('ui.footer.privacy')}</a>
                        <Link to="/delete-account">{t('ui.footer.deleteAccount')}</Link>
                    </div>
                </div>
            </footer>

            <NavLinks className="tabbar" />
        </>
    );
}
