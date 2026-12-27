import { useEffect, useMemo, useRef, useState, type ChangeEvent } from 'react';
import { AlertTriangle, Check, Copy, DatabaseBackup, Download, Upload } from 'lucide-react';
import { exportSaveText } from '../game/save';
import type { MetaState, RunState } from '../game/types';
import { Modal } from './Modal';

export interface BackupModalProps {
  meta: MetaState;
  run: RunState | null;
  onClose: () => void;
  onImport: (raw: string) => { ok: true } | { ok: false; error: string };
}

type CopyState = 'idle' | 'ok' | 'error';
interface StatusMessage {
  kind: 'ok' | 'error';
  text: string;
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
export function BackupModal({ meta, run, onClose, onImport }: BackupModalProps) {
  const activeRun = run && run.phase !== 'won' && run.phase !== 'lost' ? run : null;
  const code = useMemo(() => exportSaveText(meta, activeRun), [meta, activeRun]);

  const [copyState, setCopyState] = useState<CopyState>('idle');
  const [downloaded, setDownloaded] = useState(false);
  const [importText, setImportText] = useState('');
  const [confirming, setConfirming] = useState(false);
  const [status, setStatus] = useState<StatusMessage | null>(null);
  const copyTimer = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimer.current !== null) window.clearTimeout(copyTimer.current);
    };
  }, []);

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
      setStatus({ kind: 'ok', text: 'Save restored. Your records and active climb are updated.' });
    } else {
      setConfirming(false);
      setStatus({ kind: 'error', text: result.error });
    }
  };

  const canRestore = importText.trim().length > 0;

  return (
    <Modal title="Back up & restore" onClose={onClose} className="modal-panel--backup">
      <div className="backup">
        <p className="backup-lede">
          Your saves live only in this browser. Back them up to keep your records, unlocks and active climb safe, or
          move them to another browser or device.
        </p>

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
            The code holds your records, unlocks and active climb (if any). Anyone with the code can load your saves, so
            keep it private.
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
                <span>This replaces your current records and any active climb on this device.</span>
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
