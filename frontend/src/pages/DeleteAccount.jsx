import { useState } from 'react';
import { Link } from 'react-router-dom';
import { del } from '../lib/api.js';
import { useI18n } from '../lib/i18n.jsx';
import { rememberReturnTo, useAuth } from '../lib/auth.jsx';
import { useUI } from '../lib/ui.jsx';
import { formData } from '../lib/util.js';
import { Empty, PasswordField } from '../components/common.jsx';
import { CircleCheck, LogIn, Trash2 } from 'lucide-react';

/** Password re-entry plus an on-screen "are you sure"; shared by Profile and the public page. */
export function DeleteForm({ onDeleted }) {
    const { t } = useI18n();
    const ui = useUI();
    const [errors, setErrors] = useState({});

    const submit = async (e) => {
        e.preventDefault();
        const data = formData(e.target);
        if (!(await ui.confirm(`${t('ui.profile.delete')}?`, 'ui.profile.delete', true))) return;
        const ok = await ui.attempt(() => del('/api/users/me', data).then(() => true), setErrors);
        if (ok) onDeleted();
    };

    return (
        <>
            <p className="small">{t('ui.profile.deleteHelp')}</p>
            <form onSubmit={submit} noValidate>
                <PasswordField id="del-password" name="password" autoComplete="current-password" label={t('ui.profile.deleteConfirm')} errors={errors} />
                <button className="btn danger solid block" type="submit"><Trash2 size={18} />{t('ui.profile.delete')}</button>
            </form>
        </>
    );
}

export function Deleted() {
    const { t } = useI18n();
    return <Empty icon={CircleCheck}><h2>{t('ui.profile.deleted')}</h2></Empty>;
}

/** Public page for Google Play's "account deletion URL" requirement. */
export default function DeleteAccount() {
    const { t } = useI18n();
    const { loggedIn, signOut } = useAuth();
    const [deleted, setDeleted] = useState(false);
    if (deleted) return <Deleted />;
    return (
        <div className="card prose" style={{ margin: '0 auto' }}>
            <h1>{t('ui.deletePage.title')}</h1>
            <p>{t('ui.deletePage.intro')}</p>
            <p>{t('ui.deletePage.what')}</p>
            {loggedIn
                ? <DeleteForm onDeleted={() => { signOut(); setDeleted(true); }} />
                : <Link className="btn primary" to="/login" onClick={() => rememberReturnTo('/delete-account')}><LogIn size={18} />{t('ui.deletePage.login')}</Link>}
        </div>
    );
}
