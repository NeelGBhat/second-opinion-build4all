'use client';
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { useT, useWorksheet } from '@/lib/ui/store';

const noop = () => () => {};
/** True only in browsers with the Web Speech synthesis API; false on the server so hydration matches. */
const useSpeechSupported = () => useSyncExternalStore(noop, () => 'speechSynthesis' in window, () => false);

type Mode = 'idle' | 'speaking' | 'paused';

/** Read a text aloud with the device's own voices (nothing is sent anywhere). Pause, resume and stop. */
export function ReadAloud({ text, label }: { text: string; label: string }) {
  const t = useT();
  const { state } = useWorksheet();
  const supported = useSpeechSupported();
  const [mode, setMode] = useState<Mode>('idle');
  const current = useRef<SpeechSynthesisUtterance | null>(null);

  // Stop when the page goes away or the language changes.
  useEffect(() => () => { if (current.current) window.speechSynthesis.cancel(); }, [state.locale]);

  if (!supported) return null;
  const synth = window.speechSynthesis;

  function start() {
    synth.cancel();
    const u = new SpeechSynthesisUtterance(text.replace(/\[[^\]]*\]/g, ' '));
    u.lang = state.locale === 'es' ? 'es-US' : 'en-US';
    u.onend = u.onerror = () => { if (current.current === u) { current.current = null; setMode('idle'); } };
    current.current = u;
    synth.speak(u);
    setMode('speaking');
  }
  const pause = () => { synth.pause(); setMode('paused'); };
  const resume = () => { synth.resume(); setMode('speaking'); };
  const stop = () => { current.current = null; synth.cancel(); setMode('idle'); };

  return (
    <div className="mt-3 flex flex-wrap items-center gap-2" role="group" aria-label={label}>
      {mode === 'idle' && <button type="button" className="btn btn-quiet" onClick={start}>{t('read.start')}</button>}
      {mode === 'speaking' && <button type="button" className="btn btn-quiet" onClick={pause}>{t('read.pause')}</button>}
      {mode === 'paused' && <button type="button" className="btn btn-quiet" onClick={resume}>{t('read.resume')}</button>}
      {mode !== 'idle' && <button type="button" className="btn btn-quiet" onClick={stop}>{t('read.stop')}</button>}
      <span role="status" className="text-sm text-graphite">{mode === 'speaking' ? t('read.speaking') : mode === 'paused' ? t('read.paused') : ''}</span>
    </div>
  );
}
