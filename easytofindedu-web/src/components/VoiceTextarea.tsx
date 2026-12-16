import { useEffect, useRef, useState, type ComponentPropsWithoutRef } from 'react';

type Recognition = {
  lang: string;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onend: (() => void) | null;
  onerror: (() => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
};

export function VoiceTextarea(props: ComponentPropsWithoutRef<'textarea'>) {
  const textarea = useRef<HTMLTextAreaElement>(null);
  const recognition = useRef<Recognition | null>(null);
  const speech = useRef<SpeechSynthesisUtterance | null>(null);
  const [listening, setListening] = useState(false);
  const [reading, setReading] = useState(false);
  const [message, setMessage] = useState('');
  const browser = window as Window & {
    SpeechRecognition?: new () => Recognition;
    webkitSpeechRecognition?: new () => Recognition;
  };
  const Recognizer = browser.SpeechRecognition ?? browser.webkitSpeechRecognition;

  useEffect(() => () => {
    const current = recognition.current;
    if (current) {
      current.onend = current.onerror = current.onresult = null;
      current.abort();
    }
    if (speech.current) window.speechSynthesis.cancel();
  }, []);

  function dictate() {
    if (listening) {
      recognition.current?.stop();
      return;
    }
    if (!Recognizer) return;
    setMessage('');
    const current = new Recognizer();
    recognition.current = current;
    current.lang = document.documentElement.lang || 'en-IN';
    current.onend = () => setListening(false);
    current.onerror = () => {
      setListening(false);
      setMessage('Dictation could not start. Check your microphone permission or type your response.');
    };
    current.onresult = event => {
      const field = textarea.current;
      if (!field) return;
      const transcript = Array.from(event.results, result => result[0]?.transcript).filter(Boolean).join(' ');
      if (!transcript) return;
      const next = [field.value.trimEnd(), transcript].filter(Boolean).join(' ');
      const setter = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value')?.set;
      setter?.call(field, field.maxLength >= 0 ? next.slice(0, field.maxLength) : next);
      field.dispatchEvent(new Event('input', { bubbles: true }));
    };
    try {
      current.start();
      setListening(true);
    } catch {
      current.onerror();
    }
  }

  function read() {
    if (reading) {
      window.speechSynthesis.cancel();
      speech.current = null;
      setReading(false);
      return;
    }
    const text = textarea.current?.value.trim();
    if (!text) return;
    const utterance = new SpeechSynthesisUtterance(text);
    speech.current = utterance;
    utterance.lang = document.documentElement.lang || 'en-IN';
    utterance.onend = utterance.onerror = () => {
      speech.current = null;
      setReading(false);
    };
    setReading(true);
    window.speechSynthesis.speak(utterance);
  }

  return (
    <div className="min-w-0 w-full">
      <textarea {...props} ref={textarea} />
      <div className="flex flex-wrap gap-x-4 text-sm">
        {Recognizer && !props.disabled && !props.readOnly && (
          <button className="min-h-11 underline" type="button" onClick={dictate}>{listening ? 'Stop dictation' : 'Dictate'}</button>
        )}
        {'speechSynthesis' in browser && (
          <button className="min-h-11 underline disabled:opacity-50" type="button" onClick={read}
            disabled={!reading && !String(props.value ?? props.defaultValue ?? '').trim()}>
            {reading ? 'Stop reading' : 'Read aloud'}
          </button>
        )}
      </div>
      {message && <p role="status" className="text-sm">{message}</p>}
    </div>
  );
}
