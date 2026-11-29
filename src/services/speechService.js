/**
 * Dukaan Saathi - Voice Service
 * Wraps browser Web Speech API (SpeechRecognition and SpeechSynthesis)
 */

export const VOICE_STATES = {
  READY: 'READY',
  LISTENING: 'LISTENING',
  PROCESSING: 'PROCESSING',
  CONFIRMATION: 'CONFIRMATION',
  SUCCESS: 'SUCCESS',
  ERROR: 'ERROR',
};

export const SUPPORTED_LANGUAGES = [
  {
    code: 'hi-IN',
    label: 'Hindi',
    nativeLabel: 'हिन्दी',
    langPrefix: 'hi',
    examplePrompt: 'जैसे: आशीर्वाद आटा 5 किलो नकद 210 या शर्मा जी 500 जमा',
  },
  {
    code: 'en-IN',
    label: 'English',
    nativeLabel: 'English (India)',
    langPrefix: 'en',
    examplePrompt: 'e.g. 5 kg sugar cash 220 or Rahul 1000 credit',
  },
  {
    code: 'mr-IN',
    label: 'Marathi',
    nativeLabel: 'मराठी',
    langPrefix: 'mr',
    examplePrompt: 'उदा: साखर 2 किलो रोख 88 किंवा पाटील 500 उधारी',
  },
];

export const DEFAULT_LANGUAGE = 'hi-IN';

/**
 * Checks if SpeechRecognition is supported in the current environment
 */
export function isSpeechRecognitionSupported() {
  if (typeof window === 'undefined') return false;
  return Boolean(window.SpeechRecognition || window.webkitSpeechRecognition);
}

/**
 * Checks if SpeechSynthesis is supported in the current environment
 */
export function isSpeechSynthesisSupported() {
  if (typeof window === 'undefined') return false;
  return 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window;
}

/**
 * Factory to create and configure a browser SpeechRecognition instance
 */
export function createSpeechRecognitionInstance({
  lang = DEFAULT_LANGUAGE,
  continuous = false,
  interimResults = true,
  maxAlternatives = 1,
} = {}) {
  if (!isSpeechRecognitionSupported()) {
    throw new Error('SpeechRecognition is not supported in this browser.');
  }

  const SpeechRecognitionClass =
    window.SpeechRecognition || window.webkitSpeechRecognition;
  const recognition = new SpeechRecognitionClass();

  recognition.lang = lang;
  recognition.continuous = continuous;
  recognition.interimResults = interimResults;
  recognition.maxAlternatives = maxAlternatives;

  return recognition;
}

/**
 * Translates Web Speech API error events into user-friendly diagnostic messages
 */
export function mapSpeechError(errorEvent) {
  const code = errorEvent?.error || errorEvent?.code || 'unknown';

  switch (code) {
    case 'not-allowed':
    case 'permission-denied':
      return {
        code: 'not-allowed',
        title: 'Microphone Permission Blocked',
        message:
          'Microphone access was denied. Please allow microphone permissions in your browser address bar and try again.',
        canRetry: true,
      };

    case 'no-speech':
      return {
        code: 'no-speech',
        title: 'No Speech Detected',
        message:
          'No speech was detected. Please speak closer to your microphone and try again.',
        canRetry: true,
      };

    case 'audio-capture':
      return {
        code: 'audio-capture',
        title: 'Microphone Unavailable',
        message:
          'No microphone was found or your microphone is being used by another application.',
        canRetry: true,
      };

    case 'network':
      return {
        code: 'network',
        title: 'Network Connection Issue',
        message:
          'Speech recognition requires an internet connection for cloud phonetic models. Please check your network.',
        canRetry: true,
      };

    case 'aborted':
      return {
        code: 'aborted',
        title: 'Recognition Stopped',
        message: 'Voice listening was stopped or cancelled.',
        canRetry: true,
      };

    case 'language-not-supported':
      return {
        code: 'language-not-supported',
        title: 'Language Not Supported',
        message:
          'The selected language is not supported by your browser speech engine.',
        canRetry: false,
      };

    default:
      return {
        code,
        title: 'Speech Recognition Error',
        message:
          errorEvent?.message ||
          'An unexpected error occurred during speech recognition. Please try again or type manually.',
        canRetry: true,
      };
  }
}

/**
 * Generates language-appropriate spoken confirmation prompt for speech synthesis
 */
export function getConfirmationPrompt(transcript, langCode = DEFAULT_LANGUAGE) {
  const cleanTranscript = (transcript || '').trim();

  if (langCode.startsWith('hi')) {
    return `मैंने सुना: "${cleanTranscript}"। क्या यह सही है?`;
  }
  if (langCode.startsWith('mr')) {
    return `मी ऐकले: "${cleanTranscript}"। हे बरोबर आहे का?`;
  }
  return `I heard: "${cleanTranscript}". Is this correct?`;
}

/**
 * Generates language-appropriate spoken success message for speech synthesis
 */
export function getSuccessAcknowledgement(langCode = DEFAULT_LANGUAGE) {
  if (langCode.startsWith('hi')) {
    return 'सफलतापूर्वक दर्ज किया गया।';
  }
  if (langCode.startsWith('mr')) {
    return 'यशस्वीपणे नोंदवले गेले.';
  }
  return 'Recorded successfully.';
}

/**
 * Finds the most suitable SpeechSynthesisVoice matching the target language
 */
export function selectBestVoice(voices = [], langCode = DEFAULT_LANGUAGE) {
  if (!voices || voices.length === 0) return null;

  // 1. Exact BCP 47 code match (e.g. 'hi-IN')
  const exact = voices.find(
    (v) => v.lang.toLowerCase() === langCode.toLowerCase()
  );
  if (exact) return exact;

  // 2. Language prefix match (e.g. 'hi')
  const prefix = langCode.split('-')[0].toLowerCase();
  const prefixMatch = voices.find((v) =>
    v.lang.toLowerCase().startsWith(prefix)
  );
  if (prefixMatch) return prefixMatch;

  // 3. Fallback to default voice or first available
  return voices.find((v) => v.default) || voices[0] || null;
}
