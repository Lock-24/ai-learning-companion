import { useCallback, useEffect, useRef, useState } from 'react';

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  length: number;
  [index: number]: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionResultListLike {
  length: number;
  [index: number]: SpeechRecognitionResultLike;
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: SpeechRecognitionResultListLike;
}

interface SpeechRecognitionErrorEventLike {
  error: string;
}

interface SpeechRecognitionInstance {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onstart: (() => void) | null;
  onend: (() => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type SpeechRecognitionConstructor = new () => SpeechRecognitionInstance;

export type VoiceInputState =
  | 'idle'
  | 'requesting_permission'
  | 'listening'
  | 'processing'
  | 'completed'
  | 'error';

export function getSpeechRecognitionConstructor(): SpeechRecognitionConstructor | null {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as {
    SpeechRecognition?: SpeechRecognitionConstructor;
    webkitSpeechRecognition?: SpeechRecognitionConstructor;
  };
  return win.SpeechRecognition ?? win.webkitSpeechRecognition ?? null;
}

export function mapMediaDeviceError(err: unknown): string {
  const name = err instanceof Error ? err.name : '';
  switch (name) {
    case 'NotAllowedError':
    case 'PermissionDeniedError':
      return 'Microphone permission was denied. Please allow microphone access in your browser settings and try again.';
    case 'NotFoundError':
    case 'DevicesNotFoundError':
      return 'No microphone was detected. Please connect a microphone and try again.';
    case 'NotReadableError':
    case 'TrackStartError':
      return 'Your microphone is currently in use by another app or could not be read.';
    case 'SecurityError':
      return 'Microphone access requires a secure HTTPS connection (or localhost).';
    default:
      return 'Unable to access your microphone. Please check your browser and device permissions.';
  }
}

export function mapSpeechError(errorCode: string): string | null {
  switch (errorCode) {
    case 'not-allowed':
    case 'service-not-allowed':
      return 'Microphone permission was denied. Please allow microphone access in your browser settings.';
    case 'audio-capture':
      return 'No microphone was found or audio capture failed. Check your audio input device.';
    case 'network':
      return 'Speech recognition encountered a network error. Please try again.';
    case 'no-speech':
    case 'aborted':
      return null;
    default:
      return 'Unable to capture voice input right now. Please try typing or retry.';
  }
}

export interface UseSpeechRecognitionOptions {
  onTranscriptChange: (transcript: string) => void;
  onError?: (message: string) => void;
  lang?: string;
}

export function useSpeechRecognition({
  onTranscriptChange,
  onError,
  lang = 'en-US',
}: UseSpeechRecognitionOptions) {
  const [isSupported] = useState<boolean>(() => getSpeechRecognitionConstructor() !== null);
  const [voiceState, setVoiceState] = useState<VoiceInputState>('idle');
  const [voiceError, setVoiceError] = useState<string | null>(null);

  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const sessionSeqRef = useRef(0);
  const finalTranscriptRef = useRef('');
  const hasTranscriptRef = useRef(false);
  const voiceStateRef = useRef<VoiceInputState>('idle');
  const stopFallbackTimerRef = useRef<number | null>(null);

  const onTranscriptChangeRef = useRef(onTranscriptChange);
  const onErrorRef = useRef(onError);
  onTranscriptChangeRef.current = onTranscriptChange;
  onErrorRef.current = onError;

  const updateState = useCallback((next: VoiceInputState) => {
    voiceStateRef.current = next;
    setVoiceState(next);
  }, []);

  const stopMediaTracks = useCallback(() => {
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((track) => {
        try {
          track.stop();
        } catch {
          // Ignore track stop errors
        }
      });
      mediaStreamRef.current = null;
    }
  }, []);

  const clearStopFallbackTimer = useCallback(() => {
    if (stopFallbackTimerRef.current !== null) {
      window.clearTimeout(stopFallbackTimerRef.current);
      stopFallbackTimerRef.current = null;
    }
  }, []);

  const stopListening = useCallback(() => {
    clearStopFallbackTimer();
    stopMediaTracks();

    const recognition = recognitionRef.current;
    if (!recognition) {
      if (voiceStateRef.current === 'requesting_permission') {
        sessionSeqRef.current += 1;
      }
      updateState(hasTranscriptRef.current ? 'completed' : 'idle');
      return;
    }

    updateState('processing');
    try {
      recognition.stop();
      // Safety fallback in case browser does not fire onend promptly
      stopFallbackTimerRef.current = window.setTimeout(() => {
        if (recognitionRef.current === recognition) {
          recognitionRef.current = null;
          updateState(hasTranscriptRef.current ? 'completed' : 'idle');
        }
      }, 800);
    } catch {
      recognitionRef.current = null;
      updateState(hasTranscriptRef.current ? 'completed' : 'idle');
    }
  }, [clearStopFallbackTimer, stopMediaTracks, updateState]);

  const startListening = useCallback(async () => {
    if (
      voiceStateRef.current === 'requesting_permission' ||
      voiceStateRef.current === 'listening' ||
      voiceStateRef.current === 'processing'
    ) {
      return;
    }

    if (typeof window !== 'undefined' && !window.isSecureContext) {
      const msg = 'Microphone access requires a secure HTTPS connection (or localhost).';
      setVoiceError(msg);
      updateState('error');
      onErrorRef.current?.(msg);
      return;
    }

    const SpeechRecognitionCtor = getSpeechRecognitionConstructor();
    if (!SpeechRecognitionCtor) {
      const msg =
        'Voice input is not supported in this browser. Try Google Chrome, Microsoft Edge, or Safari, or type your response.';
      setVoiceError(msg);
      updateState('error');
      onErrorRef.current?.(msg);
      return;
    }

    // Invalidate any lingering previous session
    sessionSeqRef.current += 1;
    const mySeq = sessionSeqRef.current;
    clearStopFallbackTimer();

    if (recognitionRef.current) {
      try {
        recognitionRef.current.abort();
      } catch {
        // Ignore abort errors
      }
      recognitionRef.current = null;
    }
    stopMediaTracks();

    setVoiceError(null);
    finalTranscriptRef.current = '';
    hasTranscriptRef.current = false;
    updateState('requesting_permission');

    // Explicitly request microphone permission via MediaDevices API on user click
    if (typeof navigator !== 'undefined' && navigator.mediaDevices?.getUserMedia) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        mediaStreamRef.current = stream;
        // Release hardware stream immediately so SpeechRecognition can capture audio cleanly
        stopMediaTracks();

        if (sessionSeqRef.current !== mySeq) {
          return;
        }
      } catch (err) {
        stopMediaTracks();
        if (sessionSeqRef.current !== mySeq) {
          return;
        }
        const msg = mapMediaDeviceError(err);
        setVoiceError(msg);
        updateState('error');
        onErrorRef.current?.(msg);
        return;
      }
    }

    const recognition = new SpeechRecognitionCtor();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = lang;

    recognition.onstart = () => {
      if (sessionSeqRef.current !== mySeq || recognitionRef.current !== recognition) return;
      updateState('listening');
    };

    recognition.onresult = (event: SpeechRecognitionEventLike) => {
      if (sessionSeqRef.current !== mySeq || recognitionRef.current !== recognition) return;

      let interim = '';
      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        const result = event.results[i];
        const piece = result[0]?.transcript ?? '';
        if (result.isFinal) {
          finalTranscriptRef.current = `${finalTranscriptRef.current} ${piece}`.trim();
        } else {
          interim = `${interim} ${piece}`.trim();
        }
      }

      const combined = [finalTranscriptRef.current, interim].filter(Boolean).join(' ').trim();
      if (combined.length > 0) {
        hasTranscriptRef.current = true;
      }
      onTranscriptChangeRef.current(combined);
    };

    recognition.onerror = (event: SpeechRecognitionErrorEventLike) => {
      if (sessionSeqRef.current !== mySeq || recognitionRef.current !== recognition) return;
      clearStopFallbackTimer();

      const message = mapSpeechError(event.error);
      if (message) {
        setVoiceError(message);
        updateState('error');
        onErrorRef.current?.(message);
      } else {
        updateState(hasTranscriptRef.current ? 'completed' : 'idle');
      }
    };

    recognition.onend = () => {
      if (sessionSeqRef.current !== mySeq || recognitionRef.current !== recognition) return;
      clearStopFallbackTimer();
      recognitionRef.current = null;
      stopMediaTracks();

      if (voiceStateRef.current !== 'error') {
        updateState(hasTranscriptRef.current ? 'completed' : 'idle');
      }
    };

    recognitionRef.current = recognition;
    try {
      recognition.start();
    } catch {
      recognitionRef.current = null;
      const msg = 'Unable to start speech recognition. Please try again.';
      setVoiceError(msg);
      updateState('error');
      onErrorRef.current?.(msg);
    }
  }, [clearStopFallbackTimer, lang, stopMediaTracks, updateState]);

  const toggleListening = useCallback(() => {
    if (
      voiceStateRef.current === 'listening' ||
      voiceStateRef.current === 'requesting_permission'
    ) {
      stopListening();
    } else {
      void startListening();
    }
  }, [startListening, stopListening]);

  const resetVoiceState = useCallback(() => {
    sessionSeqRef.current += 1;
    clearStopFallbackTimer();
    stopMediaTracks();
    if (recognitionRef.current) {
      try {
        recognitionRef.current.abort();
      } catch {
        // Ignore abort errors
      }
      recognitionRef.current = null;
    }
    finalTranscriptRef.current = '';
    hasTranscriptRef.current = false;
    setVoiceError(null);
    updateState('idle');
  }, [clearStopFallbackTimer, stopMediaTracks, updateState]);

  useEffect(() => {
    return () => {
      sessionSeqRef.current += 1;
      clearStopFallbackTimer();
      stopMediaTracks();
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch {
          // Ignore cleanup errors
        }
        recognitionRef.current = null;
      }
    };
  }, [clearStopFallbackTimer, stopMediaTracks]);

  return {
    isSupported,
    voiceState,
    voiceError,
    isListening: voiceState === 'listening',
    isRequestingPermission: voiceState === 'requesting_permission',
    isProcessing: voiceState === 'processing',
    startListening,
    stopListening,
    toggleListening,
    resetVoiceState,
  };
}
