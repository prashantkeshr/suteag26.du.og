import { useEffect, useMemo, useRef, useState } from 'react';
import { Play, Pause, Square } from 'lucide-react';
import type { ToolDefinition } from '@/types/tool';
import { Button, Card, Select } from '@/components/ui/primitives';
import { TextPanel } from '@/components/tools/common';
import { OpenTextButton } from '@/tools/text/shared';

const supported = typeof window !== 'undefined' && 'speechSynthesis' in window;

export default function TextToSpeechTool({ initialFiles }: { tool: ToolDefinition; initialFiles?: File[] }) {
  const [input, setInput] = useState('');
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [voiceId, setVoiceId] = useState('');
  const [rate, setRate] = useState(1);
  const [pitch, setPitch] = useState(1);
  const [state, setState] = useState<'idle' | 'speaking' | 'paused'>('idle');
  const utterRef = useRef<SpeechSynthesisUtterance | null>(null);

  useEffect(() => {
    if (!supported) return;
    const load = () => {
      const list = window.speechSynthesis.getVoices();
      setVoices(list);
      setVoiceId((cur) => cur || list.find((v) => v.lang.toLowerCase().startsWith('hi'))?.voiceURI || list[0]?.voiceURI || '');
    };
    load();
    window.speechSynthesis.addEventListener('voiceschanged', load);
    return () => {
      window.speechSynthesis.removeEventListener('voiceschanged', load);
      window.speechSynthesis.cancel();
    };
  }, []);

  const options = useMemo(
    () =>
      voices.map((v) => ({
        value: v.voiceURI,
        label: `${v.name} — ${v.lang}${v.lang.toLowerCase().startsWith('hi') ? ' · हिन्दी' : ''}`,
      })),
    [voices],
  );

  function speak() {
    if (!supported || !input.trim()) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(input);
    const v = voices.find((x) => x.voiceURI === voiceId);
    if (v) {
      u.voice = v;
      u.lang = v.lang;
    }
    u.rate = rate;
    u.pitch = pitch;
    u.onend = () => setState('idle');
    u.onerror = () => setState('idle');
    utterRef.current = u;
    window.speechSynthesis.speak(u);
    setState('speaking');
  }

  function togglePause() {
    if (state === 'speaking') {
      window.speechSynthesis.pause();
      setState('paused');
    } else if (state === 'paused') {
      window.speechSynthesis.resume();
      setState('speaking');
    }
  }

  function stop() {
    window.speechSynthesis.cancel();
    setState('idle');
  }

  if (!supported) {
    return <p className="text-sm text-muted">Text-to-speech is not available in this browser. Try the latest Chrome, Edge, Safari or Firefox.</p>;
  }

  return (
    <div className="space-y-4">
      <div className="grid gap-4 lg:grid-cols-[1fr_280px]">
        <TextPanel
          id="tts-in"
          label="Text to read aloud"
          value={input}
          onChange={setInput}
          rows={14}
          placeholder={'Type or paste text here. Hindi and other languages work if your device has a matching voice.'}
          actions={<OpenTextButton accept=".txt,.md,text/plain" onText={(t) => setInput(t)} initialFiles={initialFiles} />}
        />
        <Card className="h-fit space-y-4 p-4">
          <Select label="Voice" value={voiceId} onChange={(e) => setVoiceId(e.target.value)} options={options.length ? options : [{ value: '', label: 'No voices found' }]} hint="Voices come from your device/browser." />
          <label className="block text-sm">
            <span className="mb-1 block text-muted">Speed · {rate.toFixed(1)}×</span>
            <input type="range" min={0.5} max={2} step={0.1} value={rate} onChange={(e) => setRate(Number(e.target.value))} className="w-full" />
          </label>
          <label className="block text-sm">
            <span className="mb-1 block text-muted">Pitch · {pitch.toFixed(1)}</span>
            <input type="range" min={0} max={2} step={0.1} value={pitch} onChange={(e) => setPitch(Number(e.target.value))} className="w-full" />
          </label>
          <div className="flex gap-2">
            <Button variant="primary" icon={<Play size={16} />} onClick={speak} disabled={!input.trim()} className="flex-1">
              {state === 'idle' ? 'Speak' : 'Restart'}
            </Button>
            <Button icon={<Pause size={16} />} onClick={togglePause} disabled={state === 'idle'} aria-label={state === 'paused' ? 'Resume' : 'Pause'} />
            <Button icon={<Square size={16} />} onClick={stop} disabled={state === 'idle'} aria-label="Stop" />
          </div>
          <p className="text-xs text-muted">Reads aloud on your device. Saving the speech as an audio file is not possible from a browser.</p>
        </Card>
      </div>
    </div>
  );
}
