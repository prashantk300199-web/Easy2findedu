import { useEffect, useRef, useState, type ComponentPropsWithoutRef } from 'react';

type Recognition = {
  lang: string;
  processLocally?: boolean;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onend: (() => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
};
type RecognizerConstructor = {
  new (): Recognition;
  available?: (options: { langs: string[]; processLocally: boolean }) => Promise<string>;
};

const errors: Record<string, string> = {
  'not-allowed': 'Microphone access was blocked. Allow it in the browser site settings, then retry.',
  'service-not-allowed': 'The browser blocked speech recognition. Try another browser or use system voice typing.',
  'audio-capture': 'No microphone was available. Connect or select a microphone and retry.',
  'no-speech': 'No speech was detected. Check your microphone and try again.',
  network: 'The speech service could not connect. Try again or use system voice typing (Windows: Win + H).',
  'language-not-supported': 'The browser does not support your dictation language.',
};
const control = 'min-h-11 rounded-md border border-slate-500 bg-slate-800 px-3 text-sm font-medium text-white hover:bg-slate-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-amber-300 disabled:bg-slate-900 disabled:text-slate-300';

export function VoiceTextarea(props: ComponentPropsWithoutRef<'textarea'>) {
  const textarea = useRef<HTMLTextAreaElement>(null);
  const recognition = useRef<Recognition | null>(null);
  const speech = useRef<SpeechSynthesisUtterance | null>(null);
  const [starting, setStarting] = useState(false);
  const [listening, setListening] = useState(false);
  const [reading, setReading] = useState(false);
  const [message, setMessage] = useState('');
  const browser = window as Window & {
    SpeechRecognition?: RecognizerConstructor;
    webkitSpeechRecognition?: RecognizerConstructor;
  };
  const Recognizer = browser.SpeechRecognition ?? browser.webkitSpeechRecognition;

  useEffect(() => () => {
    const current = recognition.current;
    recognition.current = null;
    if (current) {
      current.onend = current.onerror = current.onresult = null;
      current.abort();
    }
    if (speech.current) {
      speech.current.onend = speech.current.onerror = null;
      window.speechSynthesis.cancel();
    }
  }, []);

  async function dictate() {
    if (listening) {
      recognition.current?.stop();
      return;
    }
    if (!Recognizer) {
      setMessage('Dictation is not available in this browser. Try system voice typing (Windows: Win + H).');
      return;
    }
    if (recognition.current) return;
    setMessage('');
    setStarting(true);
    const current = new Recognizer();
    recognition.current = current;
    current.lang = navigator.language || document.documentElement.lang || 'en-IN';

    function reset() {
      if (recognition.current !== current) return;
      recognition.current = null;
      setStarting(false);
      setListening(false);
    }
    current.onend = reset;
    current.onerror = ({ error }) => {
      if (recognition.current !== current) return;
      reset();
      if (error !== 'aborted') setMessage(errors[error] ?? 'Dictation stopped. Please try again.');
    };
    current.onresult = event => {
      const field = textarea.current;
      if (!field || recognition.current !== current) return;
      const transcript = Array.from(event.results, result => result[0]?.transcript).filter(Boolean).join(' ').trim();
      if (!transcript) return;
      const next = [field.value.trimEnd(), transcript].filter(Boolean).join(' ');
      // Use the native setter so React sees the input event as a value change.
      const setter = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value')?.set;
      setter?.call(field, field.maxLength >= 0 ? next.slice(0, field.maxLength) : next);
      field.dispatchEvent(new Event('input', { bubbles: true }));
    };

    if (Recognizer.available && 'processLocally' in current) {
      const status = await Recognizer.available({ langs: [current.lang], processLocally: true }).catch(() => 'unavailable');
      if (recognition.current !== current) return;
      if (status === 'available') current.processLocally = true;
    }
    try {
      current.start();
      setListening(true);
      setStarting(false);
    } catch (error) {
      reset();
      setMessage(error instanceof DOMException && error.name === 'NotAllowedError' ? errors['not-allowed'] :
        'Dictation could not start. Try again or use system voice typing (Windows: Win + H).');
    }
  }

  function read() {
    if (reading) {
      speech.current = null;
      window.speechSynthesis.cancel();
      setReading(false);
      return;
    }
    const text = textarea.current?.value.trim();
    if (!text) return;
    setMessage('');
    const utterance = new SpeechSynthesisUtterance(text);
    speech.current = utterance;
    utterance.lang = navigator.language || document.documentElement.lang || 'en-IN';
    utterance.onend = () => {
      if (speech.current !== utterance) return;
      speech.current = null;
      setReading(false);
    };
    utterance.onerror = ({ error }) => {
      if (speech.current !== utterance) return;
      speech.current = null;
      setReading(false);
      if (error !== 'canceled' && error !== 'interrupted') setMessage('Read aloud is unavailable. Check your system speech output settings.');
    };
    setReading(true);
    window.speechSynthesis.speak(utterance);
  }

  return (
    <div className="min-w-0 w-full">
      <textarea {...props} ref={textarea} />
      <div className="mt-2 flex flex-wrap gap-2">
        {!props.disabled && !props.readOnly && (
          <button className={control} type="button" aria-pressed={listening} disabled={starting || reading} onClick={dictate}>
            {starting ? 'Starting…' : listening ? 'Stop dictation' : 'Dictate'}
          </button>
        )}
        {'speechSynthesis' in browser && (
          <button className={control} type="button" aria-pressed={reading} onClick={read}
            disabled={starting || listening || (!reading && !String(props.value ?? props.defaultValue ?? '').trim())}>
            {reading ? 'Stop reading' : 'Read aloud'}
          </button>
        )}
      </div>
      {(message || listening) && <p role="status" className="mt-2 rounded bg-slate-900 px-3 py-2 text-sm text-amber-100">{message || 'Listening…'}</p>}
    </div>
  );
}