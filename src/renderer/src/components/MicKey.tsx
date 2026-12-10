/**
 * SkillFloor HQ: the 🎤 key beside Send. Press to talk, press again to stop; the
 * words are put in the box to check before sending. Speech becomes text on this
 * computer (main/speech.ts).
 */
import { useEffect, useRef, useState } from 'react';

type State = 'idle' | 'rec' | 'work';

export function MicKey({ onText }: { onText: (text: string) => void }) {
  const [state, setState] = useState<State>('idle');
  const [note, setNote] = useState('');
  const [secs, setSecs] = useState(0);
  const rec = useRef<{ stream: MediaStream; ctx: AudioContext; chunks: Float32Array[] } | null>(null);
  const onTextRef = useRef(onText);
  onTextRef.current = onText; // the box may change while the words are being written

  const working = useRef(false); // only the key that was pressed shows the download
  useEffect(() => window.cth.speech.onProgress((pct) => { if (working.current) setNote(`Getting the voice model ready (first time only): ${pct}%`); }), []);
  useEffect(() => {
    if (state !== 'rec') return;
    const t0 = Date.now();
    const iv = setInterval(() => {
      const s = Math.floor((Date.now() - t0) / 1000);
      setSecs(s);
      if (s >= 120) void stop(); // the most main takes
    }, 250);
    return () => clearInterval(iv);
  }, [state]); // eslint-disable-line react-hooks/exhaustive-deps -- stop() reads only refs
  useEffect(() => () => { release(); }, []);

  function release() {
    const r = rec.current; rec.current = null;
    r?.stream.getTracks().forEach((t) => t.stop());
    void r?.ctx.close().catch(() => {});
    void window.cth.speech.mic(false);
  }

  async function start() {
    setNote('');
    try {
      await window.cth.speech.mic(true);
      const stream = await navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true } });
      const ctx = new AudioContext({ sampleRate: 16000 });
      const src = ctx.createMediaStreamSource(stream);
      // ScriptProcessor: no worklet file to load under the app's script rules.
      const proc = ctx.createScriptProcessor(4096, 1, 1);
      const chunks: Float32Array[] = [];
      proc.onaudioprocess = (e) => { chunks.push(new Float32Array(e.inputBuffer.getChannelData(0))); };
      src.connect(proc); proc.connect(ctx.destination);
      rec.current = { stream, ctx, chunks };
      setSecs(0); setState('rec');
    } catch {
      release();
      setNote('The mic could not start. Check that a microphone is connected and allowed in your system settings.');
    }
  }

  async function stop() {
    const r = rec.current;
    if (!r) { setState('idle'); return; } // the recording was already let go
    const chunks = r.chunks;
    release();
    setState('work');
    working.current = true;
    const n = chunks.reduce((a, c) => a + c.length, 0);
    const all = new Float32Array(n);
    let o = 0; for (const c of chunks) { all.set(c, o); o += c.length; }
    // Whisper invents words ("you", "Thank you.") for silence: don't send silence at all.
    let peak = 0; for (let i = 0; i < all.length; i++) { const v = Math.abs(all[i]); if (v > peak) peak = v; }
    if (peak < 0.02) { working.current = false; setState('idle'); setNote('I could not hear anything. Check your mic and talk a bit louder.'); return; }
    const res = await window.cth.speech.transcribe(all);
    working.current = false;
    setState('idle');
    if (res.ok) { setNote(''); onTextRef.current(res.text); } else setNote(res.error);
  }

  const label = state === 'rec' ? <><MicIcon /> {secs}s</> : state === 'work' ? '…' : <MicIcon />;
  return (
    <>
      {note && <span style={{ flexBasis: '100%', order: -1, fontSize: 12, color: 'var(--cth-ink-700)' }}>{note}</span>}
      <button type="button" className={`sf-chip-btn sf-lift${state === 'rec' ? ' sf-mic-rec' : ''}`} disabled={state === 'work'}
        onClick={() => { void (state === 'rec' ? stop() : start()); }}
        title={state === 'rec' ? 'Stop and turn what you said into text' : 'Talk instead of typing'}
        aria-label={state === 'rec' ? 'Stop recording' : 'Talk instead of typing'}>
        {label}
      </button>
    </>
  );
}

/** The mic in outline: a capsule with three side lines, a curved holder and a stand. */
function MicIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="square" aria-hidden="true">
      <rect x="8" y="2" width="8" height="13" rx="4" />
      <path d="M12.5 6.5h3.5M12.5 9h3.5M12.5 11.5h3.5" />
      <path d="M5 10v1a7 7 0 0 0 14 0v-1" />
      <path d="M12 18v3M8 21.5h8" />
    </svg>
  );
}
