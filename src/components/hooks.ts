import { useCallback, useEffect, useState } from 'react';
import {
  DATA_CHANGED_EVENT,
  createDefaultSettings,
  loadMistakes,
  loadProgress,
  loadSettings,
  saveSettings,
} from '../lib/storage';
import type { AppSettings, MistakeState, ProgressState } from '../lib/types';

export function useMounted(): boolean {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  return mounted;
}

export function useSettings() {
  const mounted = useMounted();
  const [settings, setSettings] = useState<AppSettings>(() => createDefaultSettings(new Date(0)));

  const refresh = useCallback(() => {
    setSettings(loadSettings());
  }, []);

  useEffect(() => {
    if (!mounted) return;
    refresh();
    const onData = (event: Event) => {
      const detail = (event as CustomEvent<{ key?: string }>).detail;
      if (!detail?.key || detail.key.includes('settings')) refresh();
    };
    window.addEventListener(DATA_CHANGED_EVENT, onData);
    window.addEventListener('storage', refresh);
    return () => {
      window.removeEventListener(DATA_CHANGED_EVENT, onData);
      window.removeEventListener('storage', refresh);
    };
  }, [mounted, refresh]);

  const updateSettings = useCallback((patch: Partial<Pick<AppSettings, 'goal'>>) => {
    const next = saveSettings(patch);
    setSettings(next);
    return next;
  }, []);

  return { settings, updateSettings, mounted };
}

export function useProgress() {
  const mounted = useMounted();
  const [progress, setProgress] = useState<ProgressState | null>(null);

  const refresh = useCallback(() => {
    setProgress(loadProgress());
  }, []);

  useEffect(() => {
    if (!mounted) return;
    refresh();
    const onData = (event: Event) => {
      const detail = (event as CustomEvent<{ key?: string }>).detail;
      if (!detail?.key || detail.key.includes('progress') || detail.key === undefined) refresh();
    };
    const onStorage = () => refresh();
    window.addEventListener(DATA_CHANGED_EVENT, onData);
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener(DATA_CHANGED_EVENT, onData);
      window.removeEventListener('storage', onStorage);
    };
  }, [mounted, refresh]);

  return { progress, mounted, refresh };
}

export function useMistakes() {
  const mounted = useMounted();
  const [mistakes, setMistakes] = useState<MistakeState | null>(null);

  const refresh = useCallback(() => {
    setMistakes(loadMistakes());
  }, []);

  useEffect(() => {
    if (!mounted) return;
    refresh();
    const onData = (event: Event) => {
      const detail = (event as CustomEvent<{ key?: string }>).detail;
      if (!detail?.key || detail.key.includes('mistakes') || detail.key === undefined) refresh();
    };
    const onStorage = () => refresh();
    window.addEventListener(DATA_CHANGED_EVENT, onData);
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener(DATA_CHANGED_EVENT, onData);
      window.removeEventListener('storage', onStorage);
    };
  }, [mounted, refresh]);

  return { mistakes, mounted, refresh };
}
