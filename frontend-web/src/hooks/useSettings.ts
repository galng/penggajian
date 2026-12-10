import { useState, useEffect } from 'react';
import api from '../services/api';

interface AppSettings {
  favicon?: string;
  logo?: string;
  logo_light?: string;
  company_name?: string;
  [key: string]: string | undefined;
}

export function useSettings() {
  const [settings, setSettings] = useState<AppSettings>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/settings').then(res => {
      setSettings(res.data?.data || {});
    }).catch(() => {}).finally(() => setLoading(false));
  }, []);

  const updateFavicon = (favicon?: string) => {
    if (favicon) {
      let link = document.querySelector<HTMLLinkElement>("link[rel*='icon']");
      if (!link) {
        link = document.createElement('link');
        link.rel = 'icon';
        document.head.appendChild(link);
      }
      link.href = favicon;
    }
  };

  useEffect(() => {
    if (settings.favicon) updateFavicon(settings.favicon);
  }, [settings.favicon]);

  return { settings, loading, updateFavicon };
}
