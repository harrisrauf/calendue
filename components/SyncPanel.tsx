import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { ChevronRight, Cloud, CloudOff, RefreshCw, Check, AlertTriangle, Loader2, Trash2 } from 'lucide-react';
import { twMerge } from 'tailwind-merge';
import type { SyncSettings } from '../types';
import { saveCredentials, loadCredentials, deleteCredentials } from '../lib/caldav/credentials';
import { testConnection, resetSyncClient } from '../lib/sync';

export type SyncStatus = 'disabled' | 'idle' | 'syncing' | 'ok' | 'error';

interface SyncPanelProps {
  isOpen: boolean;
  settings: SyncSettings;
  status: SyncStatus;
  statusMessage: string;
  lastSyncAt?: string;
  onUpdateSettings: (settings: SyncSettings) => void;
  onSyncNow: () => void;
  onClose: () => void;
}

const SyncPanelComponent: React.FC<SyncPanelProps> = ({
  isOpen,
  settings,
  status,
  statusMessage,
  lastSyncAt,
  onUpdateSettings,
  onSyncNow,
  onClose,
}) => {
  const [serverUrl, setServerUrl] = useState(settings.serverUrl);
  const [username, setUsername] = useState(settings.username);
  const [password, setPassword] = useState('');
  const [hasStoredPassword, setHasStoredPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);

  useEffect(() => {
    setServerUrl(settings.serverUrl);
    setUsername(settings.username);
  }, [settings.serverUrl, settings.username]);

  useEffect(() => {
    let cancelled = false;
    if (!settings.username) {
      setHasStoredPassword(false);
      return;
    }
    loadCredentials(settings.username)
      .then(stored => {
        if (!cancelled) setHasStoredPassword(!!stored);
      })
      .catch(() => {
        if (!cancelled) setHasStoredPassword(false);
      });
    return () => {
      cancelled = true;
    };
  }, [settings.username]);

  const handleTest = async () => {
    if (!serverUrl || !username || (!password && !hasStoredPassword)) {
      setFeedback({ kind: 'error', text: 'Server URL, username and password are required.' });
      return;
    }
    setBusy(true);
    setFeedback(null);
    try {
      const effectivePassword = password || (await loadCredentials(username)) || '';
      await testConnection(serverUrl.trim(), username.trim(), effectivePassword);
      setFeedback({ kind: 'ok', text: 'Connection successful.' });
    } catch (e) {
      setFeedback({ kind: 'error', text: e instanceof Error ? e.message : String(e) });
    } finally {
      setBusy(false);
    }
  };

  const handleSave = async () => {
    if (!serverUrl || !username) {
      setFeedback({ kind: 'error', text: 'Server URL and username are required.' });
      return;
    }
    if (!password && !hasStoredPassword) {
      setFeedback({ kind: 'error', text: 'Enter the account password to enable sync.' });
      return;
    }
    setBusy(true);
    setFeedback(null);
    try {
      if (password) {
        await saveCredentials(username.trim(), password);
        setHasStoredPassword(true);
        setPassword('');
      }
      resetSyncClient();
      onUpdateSettings({ enabled: true, serverUrl: serverUrl.trim(), username: username.trim() });
      setFeedback({ kind: 'ok', text: 'Sync enabled. Running first sync…' });
    } catch (e) {
      setFeedback({ kind: 'error', text: e instanceof Error ? e.message : String(e) });
    } finally {
      setBusy(false);
    }
  };

  const handleDisable = async () => {
    setBusy(true);
    try {
      await deleteCredentials(username);
      resetSyncClient();
      setHasStoredPassword(false);
      onUpdateSettings({ enabled: false, serverUrl, username });
      setFeedback({ kind: 'ok', text: 'Sync disabled and password removed.' });
    } catch (e) {
      setFeedback({ kind: 'error', text: e instanceof Error ? e.message : String(e) });
    } finally {
      setBusy(false);
    }
  };

  const statusColor =
    status === 'ok' ? 'text-emerald-400'
      : status === 'error' ? 'text-red-400'
        : status === 'syncing' ? 'text-blue-400'
          : 'text-white/40';

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: isOpen ? 1 : 0 }}
      style={{ zIndex: isOpen ? 10 : 0, pointerEvents: isOpen ? 'auto' : 'none' }}
      transition={isOpen ? { duration: 0.18, ease: 'easeOut' } : { duration: 0 }}
      className="absolute inset-0 flex flex-col overflow-hidden"
    >
      <div className="flex items-center justify-between p-4 border-b border-white/5 shrink-0">
        <h3 className="text-white/80 font-medium tracking-wide text-sm flex items-center gap-2">
          {settings.enabled ? <Cloud className="w-4 h-4 text-sky-400" /> : <CloudOff className="w-4 h-4 text-white/40" />}
          CalDAV Sync
        </h3>
        <button
          onClick={onClose}
          className="p-1 hover:bg-white/10 rounded text-white/50 hover:text-white transition-colors"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {/* Status strip */}
        <div className="rounded-xl border border-white/10 bg-white/5 p-3 space-y-1">
          <div className="flex items-center justify-between">
            <span className="text-xs text-white/50">Status</span>
            <span className={twMerge('text-xs font-medium flex items-center gap-1.5', statusColor)}>
              {status === 'syncing' && <Loader2 className="w-3 h-3 animate-spin" />}
              {status === 'ok' && <Check className="w-3 h-3" />}
              {status === 'error' && <AlertTriangle className="w-3 h-3" />}
              {status === 'disabled' ? 'Off' : status === 'idle' ? 'Ready' : status.charAt(0).toUpperCase() + status.slice(1)}
            </span>
          </div>
          {statusMessage && <p className="text-[11px] text-white/35 break-words">{statusMessage}</p>}
          {lastSyncAt && (
            <p className="text-[11px] text-white/35">
              Last sync {new Date(lastSyncAt).toLocaleString()}
            </p>
          )}
        </div>

        {/* Settings */}
        <div className="space-y-3">
          <label className="block space-y-1">
            <span className="text-[11px] text-white/30 uppercase tracking-wider font-medium">Server URL</span>
            <input
              value={serverUrl}
              onChange={e => setServerUrl(e.target.value)}
              placeholder="https://your-radicale.up.railway.app"
              className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-sm text-white placeholder-white/20 outline-none focus:border-sky-500/50"
            />
          </label>
          <label className="block space-y-1">
            <span className="text-[11px] text-white/30 uppercase tracking-wider font-medium">Username</span>
            <input
              value={username}
              onChange={e => setUsername(e.target.value)}
              placeholder="glass"
              className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-sm text-white placeholder-white/20 outline-none focus:border-sky-500/50"
            />
          </label>
          <label className="block space-y-1">
            <span className="text-[11px] text-white/30 uppercase tracking-wider font-medium">
              Password {hasStoredPassword && <span className="text-emerald-400/70 normal-case">(stored — leave blank to keep)</span>}
            </span>
            <input
              type="password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              placeholder={hasStoredPassword ? '••••••••' : 'Account password'}
              className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-sm text-white placeholder-white/20 outline-none focus:border-sky-500/50"
            />
          </label>
          <p className="text-[10px] text-white/25 leading-relaxed">
            The password is stored in Windows Credential Manager, never in your calendar data.
          </p>
        </div>

        {feedback && (
          <div className={twMerge(
            'text-xs rounded-lg p-2.5 border break-words',
            feedback.kind === 'ok'
              ? 'text-emerald-300 border-emerald-500/30 bg-emerald-500/10'
              : 'text-red-300 border-red-500/30 bg-red-500/10',
          )}>
            {feedback.text}
          </div>
        )}

        <div className="flex items-center gap-2 flex-wrap">
          <button
            onClick={handleTest}
            disabled={busy}
            className="px-3 py-2 rounded-lg text-xs font-medium bg-white/5 border border-white/10 text-white/70 hover:bg-white/10 transition-colors disabled:opacity-40"
          >
            Test connection
          </button>
          <button
            onClick={handleSave}
            disabled={busy}
            className="px-3 py-2 rounded-lg text-xs font-medium bg-sky-600/80 hover:bg-sky-500 text-white transition-colors disabled:opacity-40"
          >
            {settings.enabled ? 'Save changes' : 'Enable sync'}
          </button>
          {settings.enabled && (
            <button
              onClick={onSyncNow}
              disabled={busy || status === 'syncing'}
              className="px-3 py-2 rounded-lg text-xs font-medium bg-emerald-600/70 hover:bg-emerald-500 text-white transition-colors disabled:opacity-40 flex items-center gap-1.5"
            >
              <RefreshCw className={twMerge('w-3.5 h-3.5', status === 'syncing' && 'animate-spin')} />
              Sync now
            </button>
          )}
        </div>

        {settings.enabled && (
          <button
            onClick={handleDisable}
            disabled={busy}
            className="w-full flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs text-red-300/80 hover:text-red-200 hover:bg-red-500/10 border border-transparent hover:border-red-500/20 transition-all disabled:opacity-40"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Disable sync & remove password
          </button>
        )}
      </div>
    </motion.div>
  );
};

export const SyncPanel = React.memo(SyncPanelComponent);
