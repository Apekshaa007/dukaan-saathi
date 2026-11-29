import { useState, useEffect, useRef, useCallback } from 'react';
import {
  isSpeechSynthesisSupported,
  selectBestVoice,
  DEFAULT_LANGUAGE,
} from '../services/speechService';

export function useSpeechSynthesis() {
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [voices, setVoices] = useState([]);
  const [isSupported] = useState(() => isSpeechSynthesisSupported());

  const utteranceRef = useRef(null);

  // Load available speech synthesis voices
  useEffect(() => {
    if (!isSupported) return;

    const updateVoices = () => {
      try {
        const available = window.speechSynthesis.getVoices() || [];
        setVoices(available);
      } catch {
        setVoices([]);
      }
    };

    updateVoices();

    if (typeof window !== 'undefined' && window.speechSynthesis) {
      window.speechSynthesis.onvoiceschanged = updateVoices;
    }

    return () => {
      if (typeof window !== 'undefined' && window.speechSynthesis) {
        window.speechSynthesis.onvoiceschanged = null;
        try {
          window.speechSynthesis.cancel();
        } catch {
          // Ignore unmount error
        }
      }
      setIsSpeaking(false);
    };
  }, [isSupported]);

  const stop = useCallback(() => {
    if (!isSupported) return;
    try {
      window.speechSynthesis.cancel();
    } catch {
      // Ignore
    }
    setIsSpeaking(false);
  }, [isSupported]);

  const speak = useCallback(
    (text, { lang = DEFAULT_LANGUAGE, rate = 1.0, pitch = 1.0, onEnd, onError } = {}) => {
      if (!isSupported || !text) return;

      try {
        // Cancel any pending or ongoing speech before starting a new response
        window.speechSynthesis.cancel();

        const utterance = new window.SpeechSynthesisUtterance(text);
        utterance.lang = lang;
        utterance.rate = rate;
        utterance.pitch = pitch;

        // Select the best matching voice
        const currentVoices =
          voices.length > 0 ? voices : window.speechSynthesis.getVoices() || [];
        const matchedVoice = selectBestVoice(currentVoices, lang);
        if (matchedVoice) {
          utterance.voice = matchedVoice;
        }

        utterance.onstart = () => {
          setIsSpeaking(true);
        };

        utterance.onend = (e) => {
          setIsSpeaking(false);
          if (onEnd) onEnd(e);
        };

        utterance.onerror = (e) => {
          setIsSpeaking(false);
          // If canceled intentionally, do not bubble as fatal error
          if (e.error !== 'canceled' && onError) {
            onError(e);
          }
        };

        utteranceRef.current = utterance;
        window.speechSynthesis.speak(utterance);
      } catch (err) {
        setIsSpeaking(false);
        if (onError) onError(err);
      }
    },
    [isSupported, voices]
  );

  return {
    isSpeaking,
    isSupported,
    voices,
    speak,
    stop,
  };
}
