import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { clearAuthPreservingPrefs } from '@/components/DefaultThemeSelector';

/**
 * Monitor JWT expiration timestamp and automatically log out (preserving
 * theme & seasonal preferences) if the token is missing, invalid, or expired.
 */
export function useTokenExpiryLogout() {
  const navigate = useNavigate();

  useEffect(() => {
    const handleAutoLogout = () => {
      clearAuthPreservingPrefs();
      toast.error('Session Expired. Please login again.', {
        id: 'session-expired-auto',
      });
      navigate('/', { replace: true });
    };

    const token = localStorage.getItem('token');
    if (!token) {
      handleAutoLogout();
      return;
    }

    try {
      const payload = JSON.parse(atob(token.split('.')[1]));
      const expiryTime = payload.exp * 1000;
      const currentTime = Date.now();

      if (!expiryTime || currentTime >= expiryTime) {
        handleAutoLogout();
        return;
      }

      const timeoutId = setTimeout(handleAutoLogout, expiryTime - currentTime);
      return () => clearTimeout(timeoutId);
    } catch {
      handleAutoLogout();
    }
  }, [navigate]);
}
