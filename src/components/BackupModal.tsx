import { useEffect, useMemo, useRef, useState, type ChangeEvent } from 'react';
import { AlertTriangle, Check, Copy, DatabaseBackup, Download, History, RotateCcw, Upload } from 'lucide-react';
import { MONSTERS } from '../data/monsters';
import { describeBackupReason, loadSaveBackups, type SaveBackup } from '../game/backups';
import { exportSaveText } from '../game/save';
import type { MetaState, RunState } from '../game/types';
import { Modal } from './Modal';
import '../styles/backup.css';
import '../styles/followup-guide.css';

export interface BackupModalProps {
  meta: MetaState;
  runs: RunState[];
  onClose: () => void;
  onImport: (raw: string) => { ok: true } | { ok: false; error: string };
  /** Restore one of the rolling automatic backups. */
  onRestoreBackup?: (backupId: string) => { ok: true } | { ok: false; error: string };
}

type CopyState = 'idle' | 'ok' | 'error';
interface StatusMessage {
  kind: 'ok' | 'error';
  text: string;
}

const PHASE_LABELS: Record<string, string> = {
  map: 'On map',
  battle: 'In battle',
  reward: 'Choosing reward',
  rest: 'At rest site',
  shop: 'In shop',
  event: 'At event',
};

function formatBackupTime(ms: number): string {
  if (!Number.isFinite(ms)) return '';
  const date = new Date(ms);
  if (Number.isNaN(date.getTime())) return '';
  try {
    return date.toLocaleString(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
  } catch {
    return date.toISOString().slice(0, 16).replace('T', ' ');
  }
}

function backupSummary(backup: SaveBackup): string {
  const count = backup.runs.length;
  const climbs = `${count} saved ${count === 1 ? 'climb' : 'climbs'}`;
  return `${climbs} · best ${Math.max(0, backup.meta.bestScore ?? 0).toLocaleString()}`;
}

function backupActiveClimb(backup: SaveBackup): string | null {
  const run = backup.runs.find((item) => item.id === backup.activeRunId) ?? backup.runs[0];
  if (!run) return null;
  const name = MONSTERS[run.starterId]?.name ?? run.starterId;
  const phase = PHASE_LABELS[run.phase] ?? run.phase;
  return `${name} · ${phase}`;
}

async function copyToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    /* Fall through to the legacy path. */
  }
  try {
    const helper = document.createElement('textarea');
    helper.value = text;
    helper.setAttribute('readonly', '');
    helper.style.position = 'fixed';
    helper.style.top = '-1000px';
    helper.style.opacity = '0';
    document.body.appendChild(helper);
    helper.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(helper);
    return ok;
  } catch {
    return false;
  }
}

function downloadTextFile(text: string, filename: string): boolean {
  try {
    const blob = new Blob([text], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.style.display = 'none';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    return true;
  } catch {
    return false;
  }
}

/** Save backup and restore dialog: copy or download a save code, or load one back. */
export function BackupModal({ meta, runs, onClose, onImport, onRestoreBackup }: BackupModalProps) {
  const activeRuns = useMemo(
    () => runs.filter((run) => run.phase !== 'won' && run.phase !== 'lost'),
    [runs],
  );
  const code = useMemo(() => exportSaveText(meta, activeRuns), [meta, activeRuns]);

  const [copyState, setCopyState] = useState<CopyState>('idle');
  const [downloaded, setDownloaded] = useState(false);
  const [importText, setImportText] = useState('');
  const [confirming, setConfirming] = useState(false);
  const [status, setStatus] = useState<StatusMessage | null>(null);
  const [backups, setBackups] = useState<SaveBackup[]>(() => loadSaveBackups());
  const [restoreTargetId, setRestoreTargetId] = useState<string | null>(null);
  const [autoStatus, setAutoStatus] = useState<StatusMessage | null>(null);
  const copyTimer = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimer.current !== null) window.clearTimeout(copyTimer.current);
    };
  }, []);

  useEffect(() => {
    setBackups(loadSaveBackups());
  }, [meta, runs]);

  const handleCopy = async () => {
    const ok = await copyToClipboard(code);
    setCopyState(ok ? 'ok' : 'error');
    if (copyTimer.current !== null) window.clearTimeout(copyTimer.current);
    if (ok) {
      copyTimer.current = window.setTimeout(() => {
        setCopyState('idle');
        copyTimer.current = null;
      }, 2000);
    }
  };

  const handleDownload = () => {
    const dateKey = new Date().toISOString().slice(0, 10);
    const ok = downloadTextFile(code, `wildkin-save-${dateKey}.json`);
    setDownloaded(ok);
    if (!ok) {
      setStatus({ kind: 'error', text: 'Could not create the file. Copy the code instead.' });
    }
  };

  const handleImportTextChange = (event: ChangeEvent<HTMLTextAreaElement>) => {
    setImportText(event.target.value);
    setConfirming(false);
    setStatus(null);
  };

  const handleFileChosen = async (event: ChangeEvent<HTMLInputElement>) => {
    const input = event.currentTarget;
    const file = input.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      setImportText(text);
      setConfirming(false);
      setStatus(null);
    } catch {
      setConfirming(false);
      setStatus({ kind: 'error', text: 'Could not read that file. Try again or paste the code instead.' });
    } finally {
      input.value = '';
    }
  };

  const handleRestoreClick = () => {
    if (!importText.trim()) return;
    if (!confirming) {
      setConfirming(true);
      setStatus(null);
      return;
    }
    const result = onImport(importText);
    if (result.ok) {
      setImportText('');
      setConfirming(false);
      setStatus({ kind: 'ok', text: 'Save restored. Your records and saved climbs are updated.' });
      setBackups(loadSaveBackups());
    } else {
      setConfirming(false);
      setStatus({ kind: 'error', text: result.error });
    }
  };

  const handleAutoRestoreClick = (backupId: string) => {
    setAutoStatus(null);
    setRestoreTargetId(backupId);
  };

  const handleAutoRestoreConfirm = (backupId: string) => {
    if (!onRestoreBackup) {
      setRestoreTargetId(null);
      setAutoStatus({ kind: 'error', text: 'Restoring backups is not available right now.' });
      return;
    }
    const result = onRestoreBackup(backupId);
    setRestoreTargetId(null);
    setBackups(loadSaveBackups());
    if (result.ok) {
      setAutoStatus({ kind: 'ok', text: 'Backup restored. Your earlier saves are back.' });
    } else {
      setAutoStatus({ kind: 'error', text: result.error });
    }
  };

  const canRestore = importText.trim().length > 0;

  return (
    <Modal title="Back up & restore" onClose={onClose} className="modal-panel--backup">
      <div className="backup">
        <p className="backup-lede">
          Your saves live only in this browser. Back them up to keep your records, unlocks and all saved climbs safe, or
          move them to another browser or device.
        </p>

        <section className="backup-section backup-auto" aria-labelledby="backup-auto-title">
          <div className="backup-section__head">
            <span className="backup-section__icon" aria-hidden="true">
              <History size={19} />
            </span>
            <div>
              <h3 id="backup-auto-title">Automatic backups</h3>
              <p>The last 3 automatic saves. Restore one if a climb goes wrong.</p>
            </div>
          </div>

          {backups.length === 0 ? (
            <p className="backup-note backup-auto-empty">
              No automatic backups yet. Backups are kept when you start, replace, abandon or import a climb.
            </p>
          ) : (
            <ul className="backup-auto-list">
              {backups.map((backup) => {
                const confirmingRestore = restoreTargetId === backup.id;
                const activeClimb = backupActiveClimb(backup);
                return (
                  <li className="backup-auto-row" key={backup.id} data-backup-id={backup.id} data-reason={backup.reason}>
                    <div className="backup-auto-row__top">
                      <div className="backup-auto-row__who">
                        <strong>{describeBackupReason(backup.reason)}</strong>
                        <span className="backup-auto-row__time">{formatBackupTime(backup.savedAt)}</span>
                      </div>
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm backup-auto-restore"
                        aria-expanded={confirmingRestore}
                        disabled={!onRestoreBackup}
                        onClick={() => handleAutoRestoreClick(backup.id)}
                      >
                        <RotateCcw size={14} aria-hidden="true" /> Restore previous save
                      </button>
                    </div>
                    <p className="backup-auto-row__meta">
                      {backupSummary(backup)}
                      {activeClimb ? ` · Active: ${activeClimb}` : ''}
                    </p>
                    {confirmingRestore ? (
                      <div className="backup-auto-confirm" role="group" aria-label="Confirm backup restore">
                        <p>
                          <AlertTriangle size={15} aria-hidden="true" />
                          <span>Restore this backup? Your current saves are snapshotted first, then replaced.</span>
                        </p>
                        <div className="backup-auto-confirm__actions">
                          <button
                            type="button"
                            className="btn btn-ghost btn-sm backup-auto-confirm-cancel"
                            onClick={() => setRestoreTargetId(null)}
                          >
                            Cancel
                          </button>
                          <button
                            type="button"
                            className="btn btn-danger btn-sm backup-auto-confirm-yes"
                            onClick={() => handleAutoRestoreConfirm(backup.id)}
                          >
                            Replace &amp; restore
                          </button>
                        </div>
                      </div>
                    ) : null}
                  </li>
                );
              })}
            </ul>
          )}

          {autoStatus ? (
            <p
              className={`backup-status backup-status--${autoStatus.kind} backup-auto-status`}
              role={autoStatus.kind === 'ok' ? 'status' : 'alert'}
            >
              {autoStatus.kind === 'ok' ? (
                <Check size={16} aria-hidden="true" />
              ) : (
                <AlertTriangle size={16} aria-hidden="true" />
              )}
              <span>{autoStatus.text}</span>
            </p>
          ) : null}
        </section>

        <section className="backup-section" aria-labelledby="backup-out-title">
          <div className="backup-section__head">
            <span className="backup-section__icon" aria-hidden="true">
              <DatabaseBackup size={19} />
            </span>
            <div>
              <h3 id="backup-out-title">Back up</h3>
              <p>Copy the save code or download it as a file. Keep it somewhere safe.</p>
            </div>
          </div>

          <label className="backup-label" htmlFor="backup-export-code">
            Your save code
          </label>
          <textarea
            id="backup-export-code"
            className="backup-export-text"
            readOnly
            rows={4}
            spellCheck={false}
            value={code}
            aria-label="Wildkin save code"
            onFocus={(event) => event.currentTarget.select()}
          />

          <div className="backup-actions">
            <button type="button" className="btn btn-gold btn-sm backup-copy" onClick={() => void handleCopy()}>
              {copyState === 'ok' ? <Check size={15} aria-hidden="true" /> : <Copy size={15} aria-hidden="true" />}
              Copy code
            </button>
            <button type="button" className="btn btn-ghost btn-sm backup-download" onClick={handleDownload}>
              <Download size={15} aria-hidden="true" />
              Download file
            </button>
            {copyState === 'ok' ? (
              <span className="backup-feedback backup-feedback--ok" role="status">
                <Check size={14} aria-hidden="true" /> Copied!
              </span>
            ) : null}
            {copyState === 'error' ? (
              <span className="backup-feedback backup-feedback--error" role="alert">
                <AlertTriangle size={14} aria-hidden="true" /> Copy failed. Select the code and copy it.
              </span>
            ) : null}
            {downloaded ? (
              <span className="backup-feedback backup-feedback--ok" role="status">
                <Check size={14} aria-hidden="true" /> File saved.
              </span>
            ) : null}
          </div>

          <p className="backup-note">
            The code holds your records, unlocks and all saved climbs ({activeRuns.length} of 3 slots used). Anyone with the
            code can load your saves, so keep it private.
          </p>
        </section>

        <section className="backup-section" aria-labelledby="backup-in-title">
          <div className="backup-section__head">
            <span className="backup-section__icon" aria-hidden="true">
              <Upload size={19} />
            </span>
            <div>
              <h3 id="backup-in-title">Restore</h3>
              <p>Paste a save code or load a backup file. This replaces the saves in this browser.</p>
            </div>
          </div>

          <label className="backup-label" htmlFor="backup-import-code">
            Save code to restore
          </label>
          <textarea
            id="backup-import-code"
            className="backup-import-text"
            rows={4}
            spellCheck={false}
            placeholder="Paste a Wildkin save code here"
            value={importText}
            aria-label="Paste a Wildkin save code"
            onChange={handleImportTextChange}
          />

          <div className="backup-restore-row">
            <label className="btn btn-ghost btn-sm backup-file-btn">
              <Upload size={15} aria-hidden="true" />
              Load file
              <input
                type="file"
                accept=".json,application/json,text/plain"
                className="backup-file"
                aria-label="Load a save file"
                onChange={(event) => void handleFileChosen(event)}
              />
            </label>
            <span className="backup-hint">or paste a code above</span>
            <button
              type="button"
              className="btn btn-primary backup-restore"
              disabled={!canRestore}
              aria-expanded={confirming}
              onClick={handleRestoreClick}
            >
              Restore save
            </button>
          </div>

          {confirming ? (
            <div className="backup-confirm" role="group" aria-label="Confirm restore">
              <p>
                <AlertTriangle size={16} aria-hidden="true" />
                <span>This replaces your current records and all saved climbs on this device.</span>
              </p>
              <div className="backup-confirm__actions">
                <button
                  type="button"
                  className="btn btn-ghost btn-sm backup-confirm-cancel"
                  onClick={() => setConfirming(false)}
                >
                  Cancel
                </button>
                <button type="button" className="btn btn-danger btn-sm backup-confirm-yes" onClick={handleRestoreClick}>
                  Replace and restore
                </button>
              </div>
            </div>
          ) : null}

          {status ? (
            <p
              className={`backup-status backup-status--${status.kind}`}
              role={status.kind === 'ok' ? 'status' : 'alert'}
            >
              {status.kind === 'ok' ? (
                <Check size={16} aria-hidden="true" />
              ) : (
                <AlertTriangle size={16} aria-hidden="true" />
              )}
              <span>{status.text}</span>
            </p>
          ) : null}
        </section>
      </div>
    </Modal>
  );
}

export default BackupModal;
