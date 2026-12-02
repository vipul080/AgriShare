import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { session } from './api.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
    const [user, setUser] = useState(() => (session.token ? session.user : null));

    // the API client clears the session on a 401; mirror that here
    useEffect(() => {
        const onLogout = () => setUser(null);
        window.addEventListener('agrishare:logout', onLogout);
        return () => window.removeEventListener('agrishare:logout', onLogout);
    }, []);

    const signIn = useCallback((auth) => {
        session.save(auth);
        setUser(session.user);
    }, []);

    const signOut = useCallback(() => {
        session.clear();
        setUser(null);
    }, []);

    const updateUser = useCallback((patch) => {
        session.update(patch);
        setUser(session.user);
    }, []);

    const value = useMemo(() => ({ user, loggedIn: !!user, signIn, signOut, updateUser }), [user, signIn, signOut, updateUser]);
    return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);

const AFTER_LOGIN = 'agrishare.after-login';
export const rememberReturnTo = (path) => sessionStorage.setItem(AFTER_LOGIN, path);
export function takeReturnTo() {
    const next = sessionStorage.getItem(AFTER_LOGIN);
    sessionStorage.removeItem(AFTER_LOGIN);
    return next || '/';
}
