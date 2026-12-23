import { Capacitor } from '@capacitor/core';
import { Directory, Encoding, Filesystem } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import { useRef, useState } from 'react';
import { NOTES } from '../learn/notes';
import { exportData, importData } from '../review/backup';
import { find } from '../review/bank';
import { day, due, weak } from '../review/history';
import { loadHistory } from '../review/record';
import { load } from '../store/storage';
import { Sync } from './Sync';

export function Report({ onNote }: { onNote: (title: string) => void }) {
  const history = loadHistory();
  const entries = Object.values(history);
  const right = entries.reduce((s, e) => s + e.right, 0);
  const total = right + entries.reduce((s, e) => s + e.wrong, 0);
  const rows = weak(history);
  const read = load<string[]>('read', []);
  const unread = NOTES.find((n) => !read.includes(n.title));
  const [message, setMessage] = useState('');
  const file = useRef<HTMLInputElement>(null);

  async function download() {
    const name = `traffic-tycoon-${day()}.json`;
    // The Android app cannot download from a link, so it opens the share sheet.
    if (Capacitor.isNativePlatform()) {
      try {
        const file = await Filesystem.writeFile({ path: name, data: exportData(localStorage), directory: Directory.Cache, encoding: Encoding.UTF8 });
        await Share.share({ files: [file.uri] });
        setMessage('Backup shared.');
      } catch {
        setMessage('Backup was not shared.');
      }
      return;
    }
    const link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob([exportData(localStorage)], { type: 'application/json' }));
    link.download = name;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
    setMessage('Backup saved to your downloads.');
  }
  async function restore(picked: File | undefined) {
    if (!picked || !window.confirm('Replace the progress on this device with the backup?')) return;
    try {
      importData(localStorage, await picked.text());
      location.reload();
    } catch {
      setMessage('That file is not a Traffic Tycoon backup. Nothing was changed.');
    }
  }

  return (
    <>
      <h3>Weak spots</h3>
      <p className="help">
        {total ? `${right} of ${total} answers right (${Math.round((100 * right) / total)}%). ${due(history).filter(find).length} questions to revisit.` : 'Play a quiz, Topic Quest or Today’s 10 and your weak topics appear here.'}
      </p>
      {rows.length > 0 && (
        <table className="problems">
          <thead>
            <tr>
              <th>Topic</th>
              <th>Right</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {rows.slice(0, 15).map((t) => (
              <tr key={t.topic}>
                <td>{t.topic}</td>
                <td>{Math.round((100 * t.right) / (t.right + t.wrong))}%</td>
                <td>{NOTES.some((n) => n.title === t.topic) && <button onClick={() => onNote(t.topic)}>Revise</button>}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {unread && (
        <p>
          Next new topic: <button onClick={() => onNote(unread.title)}>{unread.title}</button>
        </p>
      )}
      <Sync />
      <h3>Backup</h3>
      <p className="help">Save your progress to a file, and restore that file here or on another device.</p>
      <div className="controls">
        <button className="primary" onClick={download}>
          Export progress
        </button>
        <button onClick={() => file.current?.click()}>Import progress</button>
        <input ref={file} type="file" accept={Capacitor.isNativePlatform() ? undefined : 'application/json,.json'} hidden onChange={(e) => { restore(e.target.files?.[0]); e.target.value = ''; }} />
      </div>
      {message && <p role="status">{message}</p>}
    </>
  );
}
