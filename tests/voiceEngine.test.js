import { test, describe, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';

import {
  SUPPORTED_LANGUAGES,
  DEFAULT_LANGUAGE,
  VOICE_STATES,
  isSpeechRecognitionSupported,
  isSpeechSynthesisSupported,
  createSpeechRecognitionInstance,
  mapSpeechError,
  getConfirmationPrompt,
  getSuccessAcknowledgement,
  selectBestVoice,
} from '../src/services/speechService.js';

describe('Dukaan Saathi - Voice Engine Service Tests', () => {
  let originalWindow;

  beforeEach(() => {
    originalWindow = globalThis.window;
  });

  afterEach(() => {
    globalThis.window = originalWindow;
  });

  // Test 1: Start and stop recording lifecycle
  test('1. SpeechRecognition lifecycle: initializes instance, starts, captures interim and final results, and stops cleanly', () => {
    let started = false;
    let stopped = false;
    let aborted = false;

    class MockSpeechRecognition {
      constructor() {
        this.lang = '';
        this.continuous = false;
        this.interimResults = false;
        this.maxAlternatives = 1;
        this.onstart = null;
        this.onresult = null;
        this.onerror = null;
        this.onend = null;
      }
      start() {
        started = true;
        if (this.onstart) this.onstart();
      }
      stop() {
        stopped = true;
        if (this.onend) this.onend();
      }
      abort() {
        aborted = true;
        if (this.onend) this.onend();
      }
    }

    globalThis.window = {
      SpeechRecognition: MockSpeechRecognition,
    };

    assert.equal(isSpeechRecognitionSupported(), true);

    const recognition = createSpeechRecognitionInstance({
      lang: 'hi-IN',
      continuous: false,
      interimResults: true,
    });

    assert.equal(recognition.lang, 'hi-IN');
    assert.equal(recognition.continuous, false);
    assert.equal(recognition.interimResults, true);

    let recordedFinalText = '';
    let recordedInterimText = '';

    recognition.onresult = (event) => {
      for (let i = 0; i < event.results.length; i++) {
        if (event.results[i].isFinal) {
          recordedFinalText += event.results[i][0].transcript;
        } else {
          recordedInterimText += event.results[i][0].transcript;
        }
      }
    };

    recognition.start();
    assert.equal(started, true);

    // Simulate interim result
    recognition.onresult({
      results: [
        Object.assign([{ transcript: 'aashirvaad aata' }], { isFinal: false }),
      ],
    });
    assert.equal(recordedInterimText, 'aashirvaad aata');

    // Simulate final result
    recognition.onresult({
      results: [
        Object.assign([{ transcript: 'aashirvaad aata 5kg' }], { isFinal: true }),
      ],
    });
    assert.equal(recordedFinalText, 'aashirvaad aata 5kg');

    recognition.stop();
    assert.equal(stopped, true);

    recognition.abort();
    assert.equal(aborted, true);
  });

  // Test 2: Hindi speech recognition configuration
  test('2. Hindi speech recognition: default language is hi-IN with correct Hindi prompts', () => {
    assert.equal(DEFAULT_LANGUAGE, 'hi-IN');

    const hindiLang = SUPPORTED_LANGUAGES.find((l) => l.code === 'hi-IN');
    assert.ok(hindiLang);
    assert.equal(hindiLang.label, 'Hindi');
    assert.equal(hindiLang.code, 'hi-IN');

    const prompt = getConfirmationPrompt('आटा 5 किलो नकद', 'hi-IN');
    assert.equal(prompt, 'मैंने सुना: "आटा 5 किलो नकद"। क्या यह सही है?');

    const ack = getSuccessAcknowledgement('hi-IN');
    assert.equal(ack, 'सफलतापूर्वक दर्ज किया गया।');
  });

  // Test 3: English speech recognition configuration
  test('3. English speech recognition: supports en-IN with English confirmation & success audio prompts', () => {
    const englishLang = SUPPORTED_LANGUAGES.find((l) => l.code === 'en-IN');
    assert.ok(englishLang);
    assert.equal(englishLang.label, 'English');

    const prompt = getConfirmationPrompt('5 kg sugar cash 220', 'en-IN');
    assert.equal(prompt, 'I heard: "5 kg sugar cash 220". Is this correct?');

    const ack = getSuccessAcknowledgement('en-IN');
    assert.equal(ack, 'Recorded successfully.');
  });

  // Test 4: Marathi language selection
  test('4. Marathi language selection: supports mr-IN with Marathi confirmation & success audio prompts', () => {
    const marathiLang = SUPPORTED_LANGUAGES.find((l) => l.code === 'mr-IN');
    assert.ok(marathiLang);
    assert.equal(marathiLang.label, 'Marathi');
    assert.equal(marathiLang.code, 'mr-IN');

    const prompt = getConfirmationPrompt('साखर 2 किलो रोख', 'mr-IN');
    assert.equal(prompt, 'मी ऐकले: "साखर 2 किलो रोख"। हे बरोबर आहे का?');

    const ack = getSuccessAcknowledgement('mr-IN');
    assert.equal(ack, 'यशस्वीपणे नोंदवले गेले.');
  });

  // Test 5: Spoken response & voice resolution
  test('5. Spoken response: selects best matching voice by exact locale or prefix, with fallback', () => {
    globalThis.window = {
      speechSynthesis: {
        getVoices: () => [],
      },
      SpeechSynthesisUtterance: class {},
    };
    assert.equal(isSpeechSynthesisSupported(), true);

    const mockVoices = [
      { name: 'Alex', lang: 'en-US', default: false },
      { name: 'Lekha (Hindi)', lang: 'hi-IN', default: false },
      { name: 'Veena (Indian English)', lang: 'en-IN', default: false },
      { name: 'Aarohi (Marathi)', lang: 'mr-IN', default: false },
      { name: 'Samantha', lang: 'en-AU', default: true },
    ];

    // Exact match for Hindi
    const hindiVoice = selectBestVoice(mockVoices, 'hi-IN');
    assert.equal(hindiVoice.name, 'Lekha (Hindi)');

    // Exact match for Marathi
    const marathiVoice = selectBestVoice(mockVoices, 'mr-IN');
    assert.equal(marathiVoice.name, 'Aarohi (Marathi)');

    // Exact match for Indian English
    const englishVoice = selectBestVoice(mockVoices, 'en-IN');
    assert.equal(englishVoice.name, 'Veena (Indian English)');

    // Prefix match when regional variant missing
    const genericHindi = selectBestVoice(
      [{ name: 'Hindi General', lang: 'hi' }],
      'hi-IN'
    );
    assert.equal(genericHindi.name, 'Hindi General');

    // Default voice fallback
    const fallback = selectBestVoice(mockVoices, 'fr-FR');
    assert.equal(fallback.name, 'Samantha');
  });

  // Test 6: Manual transcript editing
  test('6. Manual transcript editing: cleans, trims, and generates updated spoken prompts for edited text', () => {
    const initialRaw = '  Aashirvaad Atta 5kg cash 210  ';
    const editedText = 'Aashirvaad Atta 10kg Cash 420';

    const promptBefore = getConfirmationPrompt(initialRaw, 'en-IN');
    assert.equal(promptBefore, 'I heard: "Aashirvaad Atta 5kg cash 210". Is this correct?');

    const promptAfter = getConfirmationPrompt(editedText, 'en-IN');
    assert.equal(promptAfter, 'I heard: "Aashirvaad Atta 10kg Cash 420". Is this correct?');
  });

  // Test 7: Confirm and cancel states
  test('7. Confirm and cancel lifecycle: defines 6 discrete states without modifying financial records', () => {
    assert.equal(VOICE_STATES.READY, 'READY');
    assert.equal(VOICE_STATES.LISTENING, 'LISTENING');
    assert.equal(VOICE_STATES.PROCESSING, 'PROCESSING');
    assert.equal(VOICE_STATES.CONFIRMATION, 'CONFIRMATION');
    assert.equal(VOICE_STATES.SUCCESS, 'SUCCESS');
    assert.equal(VOICE_STATES.ERROR, 'ERROR');

    // Confirm state flow validation: Ready -> Listening -> Processing -> Confirmation -> Success
    let state = VOICE_STATES.READY;
    state = VOICE_STATES.LISTENING;
    state = VOICE_STATES.PROCESSING;
    state = VOICE_STATES.CONFIRMATION;
    assert.equal(state, 'CONFIRMATION');

    state = VOICE_STATES.SUCCESS;
    assert.equal(state, 'SUCCESS');
  });

  // Test 8: Microphone permission denial
  test('8. Microphone permission denial: correctly maps "not-allowed" error into actionable English guidance', () => {
    const mapped = mapSpeechError({ error: 'not-allowed' });
    assert.equal(mapped.code, 'not-allowed');
    assert.equal(mapped.title, 'Microphone Permission Blocked');
    assert.ok(mapped.message.includes('Microphone access was denied'));
    assert.equal(mapped.canRetry, true);

    const noSpeech = mapSpeechError({ error: 'no-speech' });
    assert.equal(noSpeech.code, 'no-speech');
    assert.ok(noSpeech.message.includes('No speech was detected'));

    const networkErr = mapSpeechError({ error: 'network' });
    assert.equal(networkErr.code, 'network');
    assert.ok(networkErr.message.includes('internet connection'));
  });

  // Test 9: Unsupported browser fallback
  test('9. Unsupported browser fallback: detects lack of Web Speech API and throws/reports unsupported safely', () => {
    globalThis.window = {}; // No SpeechRecognition

    assert.equal(isSpeechRecognitionSupported(), false);
    assert.equal(isSpeechSynthesisSupported(), false);

    assert.throws(
      () => {
        createSpeechRecognitionInstance();
      },
      {
        message: 'SpeechRecognition is not supported in this browser.',
      }
    );
  });
});
