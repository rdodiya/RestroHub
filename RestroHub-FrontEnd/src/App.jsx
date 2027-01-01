// src/App.jsx
import { BrowserRouter } from 'react-router-dom';
import { GoogleOAuthProvider } from '@react-oauth/google';
import { Toaster } from 'react-hot-toast';
import AppRoutes from './routes';
import AnalyticsTracker from '@components/common/AnalyticsTracker';
import CookieConsent from '@components/common/CookieConsent';
import { ThemeProvider } from '@context/ThemeContext';
import './index.css';
import './styles/global.css';

function App() {
  const googleClientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;

  if (!googleClientId) {
    console.warn(
      'VITE_GOOGLE_CLIENT_ID is not set. Google OAuth will be disabled.\n' +
        'Please set VITE_GOOGLE_CLIENT_ID in your .env file and restart your Vite server.'
    );
  }

  return (
    <GoogleOAuthProvider clientId={googleClientId || ''}>
      <ThemeProvider>
        <BrowserRouter basename={import.meta.env.BASE_URL}>
          <AppRoutes />
          <AnalyticsTracker />
          <CookieConsent />
          <Toaster
            position="top-right"
            reverseOrder={false}
            toastOptions={{
              style: {
                background: 'rgb(var(--ui-raised))',
                color: 'rgb(var(--ui-fg))',
                border: '1px solid rgb(var(--ui-line))',
                boxShadow: 'var(--ui-shadow-pop)',
              },
              success: {
                iconTheme: { primary: 'rgb(var(--ui-ok))', secondary: 'rgb(var(--ui-raised))' },
              },
              error: {
                iconTheme: {
                  primary: 'rgb(var(--ui-danger))',
                  secondary: 'rgb(var(--ui-raised))',
                },
              },
            }}
          />
        </BrowserRouter>
      </ThemeProvider>
    </GoogleOAuthProvider>
  );
}

export default App;
