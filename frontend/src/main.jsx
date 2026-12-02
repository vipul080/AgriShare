import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { HashRouter } from 'react-router-dom';
import App from './App.jsx';
import { I18nProvider } from './lib/i18n.jsx';
import { AuthProvider } from './lib/auth.jsx';
import { UIProvider } from './lib/ui.jsx';
import { DataProvider } from './lib/data.jsx';

// Hash URLs (#/browse) keep this a static site: Spring only ever serves index.html.
createRoot(document.getElementById('root')).render(
    <StrictMode>
        <HashRouter>
            <I18nProvider>
                <AuthProvider>
                    <UIProvider>
                        <DataProvider>
                            <App />
                        </DataProvider>
                    </UIProvider>
                </AuthProvider>
            </I18nProvider>
        </HashRouter>
    </StrictMode>,
);
