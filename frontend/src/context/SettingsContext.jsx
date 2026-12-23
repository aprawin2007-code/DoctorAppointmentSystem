import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { settingsApi } from '../services/api';

const SettingsContext = createContext(null);

const DEFAULT_SETTINGS = {
  currencyCode: 'USD',
  currencyName: 'US Dollar',
  currencySymbol: '$',
  exchangeRate: 1,
  hasAdmin: true,
};

export function SettingsProvider({ children }) {
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [loadingSettings, setLoadingSettings] = useState(true);

  const refreshSettings = useCallback(async () => {
    try {
      const data = await settingsApi.getPublic();
      setSettings({
        currencyCode: data.currencyCode || 'USD',
        currencyName: data.currencyName || 'US Dollar',
        currencySymbol: data.currencySymbol || '$',
        exchangeRate: Number(data.exchangeRate) > 0 ? Number(data.exchangeRate) : 1,
        hasAdmin: Boolean(data.hasAdmin),
        updatedAt: data.updatedAt,
      });
    } catch {
      // Keep current/default settings if backend is temporarily unreachable
    } finally {
      setLoadingSettings(false);
    }
  }, []);

  useEffect(() => {
    refreshSettings();
  }, [refreshSettings]);

  const applySettings = useCallback((updated) => {
    setSettings((prev) => ({
      ...prev,
      currencyCode: updated.currencyCode || prev.currencyCode,
      currencyName: updated.currencyName || prev.currencyName,
      currencySymbol: updated.currencySymbol || prev.currencySymbol,
      exchangeRate:
        Number(updated.exchangeRate) > 0 ? Number(updated.exchangeRate) : prev.exchangeRate,
      hasAdmin:
        typeof updated.hasAdmin === 'boolean' ? updated.hasAdmin : prev.hasAdmin,
      updatedAt: updated.updatedAt || prev.updatedAt,
    }));
  }, []);

  const formatMoney = useCallback(
    (amount, overrideSettings) => {
      const active = overrideSettings || settings;
      const base = Number(amount);
      if (Number.isNaN(base)) {
        return `${active.currencySymbol}0`;
      }
      const rate = Number(active.exchangeRate) > 0 ? Number(active.exchangeRate) : 1;
      const converted = base * rate;
      const hasDecimals = Math.abs(converted % 1) > 0.004;
      const formattedNum = new Intl.NumberFormat('en-US', {
        minimumFractionDigits: hasDecimals ? 2 : 0,
        maximumFractionDigits: hasDecimals ? 2 : 0,
      }).format(converted);
      const symbol = active.currencySymbol || '';
      const needsSpace = symbol.length > 1 && /^[A-Za-z]+$/.test(symbol);
      return needsSpace ? `${symbol} ${formattedNum}` : `${symbol}${formattedNum}`;
    },
    [settings]
  );

  return (
    <SettingsContext.Provider
      value={{
        settings,
        loadingSettings,
        refreshSettings,
        applySettings,
        formatMoney,
      }}
    >
      {children}
    </SettingsContext.Provider>
  );
}

export function useSettings() {
  const ctx = useContext(SettingsContext);
  if (!ctx) {
    throw new Error('useSettings must be used inside a SettingsProvider');
  }
  return ctx;
}
