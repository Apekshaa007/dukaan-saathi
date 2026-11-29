import { useState, useRef, useEffect, useCallback } from 'react';
import {
  isSpeechRecognitionSupported,
  createSpeechRecognitionInstance,
  mapSpeechError,
  DEFAULT_LANGUAGE,
} from '../services/speechService';

export function useSpeechRecognition() {
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [interimTranscript, setInterimTranscript] = useState('');
  const [error, setError] = useState(null);
  const [isSupported] = useState(() => isSpeechRecognitionSupported());

  const recognitionRef = useRef(null);
  const isListeningRef = useRef(false);
  const currentLangRef = useRef(DEFAULT_LANGUAGE);
  const callbacksRef = useRef({});

  // Clean up on component unmount
  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch {
          // Ignore errors during unmount cleanup
        }
        recognitionRef.current = null;
      }
      isListeningRef.current = false;
    };
  }, []);

  const stopListening = useCallback(() => {
    if (recognitionRef.current && isListeningRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // Recognition might already have stopped
      }
    }
    isListeningRef.current = false;
    setIsListening(false);
  }, []);

  const abortListening = useCallback(() => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.abort();
      } catch {
        // Recognition might already have aborted
      }
      recognitionRef.current = null;
    }
    isListeningRef.current = false;
    setIsListening(false);
    setInterimTranscript('');
  }, []);

  const reset = useCallback(() => {
    abortListening();
    setTranscript('');
    setInterimTranscript('');
    setError(null);
  }, [abortListening]);

  const startListening = useCallback(
    ({
      lang = DEFAULT_LANGUAGE,
      continuous = false,
      onFinalResult,
      onError: customOnError,
      onEnd: customOnEnd,
    } = {}) => {
      callbacksRef.current = {
        onFinalResult,
        onError: customOnError,
        onEnd: customOnEnd,
      };

      if (!isSupported) {
        const unsupportedErr = {
          code: 'unsupported',
          title: 'Browser Not Supported',
          message:
            'Speech recognition is not supported in this browser. Please use Chrome, Edge, or Safari, or enter text manually.',
          canRetry: false,
        };
        setError(unsupportedErr);
        if (customOnError) customOnError(unsupportedErr);
        return;
      }

      // Prevent duplicate instances if already listening
      if (isListeningRef.current && recognitionRef.current) {
        return;
      }

      // Clean up previous instance
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch {
          // Ignore
        }
        recognitionRef.current = null;
      }

      setError(null);
      setInterimTranscript('');
      currentLangRef.current = lang;

      try {
        const recognition = createSpeechRecognitionInstance({
          lang,
          continuous,
          interimResults: true,
          maxAlternatives: 1,
        });

        recognition.onstart = () => {
          isListeningRef.current = true;
          setIsListening(true);
          setError(null);
        };

        recognition.onresult = (event) => {
          let currentInterim = '';
          let currentFinal = '';

          for (let i = event.resultIndex; i < event.results.length; i++) {
            const result = event.results[i];
            const text = result[0]?.transcript || '';

            if (result.isFinal) {
              currentFinal += text;
            } else {
              currentInterim += text;
            }
          }

          if (currentFinal) {
            setTranscript((prev) => {
              const separator = prev && !prev.endsWith(' ') ? ' ' : '';
              const updated = `${prev}${separator}${currentFinal}`.trim();
              if (callbacksRef.current.onFinalResult) {
                callbacksRef.current.onFinalResult(updated);
              }
              return updated;
            });
          }

          setInterimTranscript(currentInterim);
        };

        recognition.onerror = (event) => {
          // Ignore harmless 'aborted' if user purposely stopped
          if (event.error === 'aborted' && !isListeningRef.current) {
            return;
          }

          const mapped = mapSpeechError(event);
          setError(mapped);
          isListeningRef.current = false;
          setIsListening(false);
          setInterimTranscript('');

          if (callbacksRef.current.onError) {
            callbacksRef.current.onError(mapped);
          }
        };

        recognition.onend = () => {
          isListeningRef.current = false;
          setIsListening(false);
          setInterimTranscript('');

          if (callbacksRef.current.onEnd) {
            callbacksRef.current.onEnd();
          }
        };

        recognitionRef.current = recognition;
        recognition.start();
      } catch (err) {
        isListeningRef.current = false;
        setIsListening(false);
        const initErr = {
          code: 'init-error',
          title: 'Speech Initialization Error',
          message:
            err.message ||
            'Could not start speech recognition. Please check your microphone permissions.',
          canRetry: true,
        };
        setError(initErr);
        if (customOnError) customOnError(initErr);
      }
    },
    [isSupported]
  );

  return {
    isListening,
    transcript,
    setTranscript,
    interimTranscript,
    error,
    isSupported,
    startListening,
    stopListening,
    abortListening,
    reset,
  };
}
