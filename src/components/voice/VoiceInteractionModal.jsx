import { useState, useEffect, useRef } from 'react';
import {
  Mic,
  Square,
  CheckCircle2,
  AlertCircle,
  Volume2,
  VolumeX,
  RotateCcw,
  Globe,
  Edit3,
  ArrowRight,
  X,
  Keyboard,
  Sparkles,
  Loader2,
} from 'lucide-react';
import { useSpeechRecognition } from '../../hooks/useSpeechRecognition';
import { useSpeechSynthesis } from '../../hooks/useSpeechSynthesis';
import { useCommandProcessor } from '../../hooks/useCommandProcessor';
import { useShop } from '../../context/useShop';
import CommandConfirmation from './CommandConfirmation';
import {
  SUPPORTED_LANGUAGES,
  DEFAULT_LANGUAGE,
  VOICE_STATES,
  getConfirmationPrompt,
  getSuccessAcknowledgement,
} from '../../services/speechService';

export default function VoiceInteractionModal({ isOpen, onClose }) {
  const [voiceState, setVoiceState] = useState(VOICE_STATES.READY);
  const [selectedLang, setSelectedLang] = useState(DEFAULT_LANGUAGE);
  const [manualText, setManualText] = useState('');
  const [isAudioMuted, setIsAudioMuted] = useState(false);
  const [executionError, setExecutionError] = useState(null);
  const [queryAnswer, setQueryAnswer] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const { executeVoiceAction, metrics } = useShop();

  const {
    transcript,
    setTranscript,
    interimTranscript,
    error: speechError,
    isSupported: isRecognitionSupported,
    startListening,
    stopListening,
    abortListening,
    reset: resetRecognition,
  } = useSpeechRecognition();

  const {
    isSpeaking,
    isSupported: isSynthesisSupported,
    speak,
    stop: stopSpeaking,
  } = useSpeechSynthesis();

  const {
    command,
    processTranscript,
    updateEntity,
    updateIntent,
    confirmCommand,
    resetProcessor,
  } = useCommandProcessor();

  const transcriptInputRef = useRef(null);
  const selectedLangRef = useRef(selectedLang);
  const isAudioMutedRef = useRef(isAudioMuted);

  useEffect(() => {
    selectedLangRef.current = selectedLang;
  }, [selectedLang]);

  useEffect(() => {
    isAudioMutedRef.current = isAudioMuted;
  }, [isAudioMuted]);

  // Active language configuration
  const activeLangConfig =
    SUPPORTED_LANGUAGES.find((l) => l.code === selectedLang) ||
    SUPPORTED_LANGUAGES[0];

  // Lock body scroll while modal is visible
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [isOpen]);

  if (!isOpen) return null;

  // Actions
  const handleStartRecording = () => {
    stopSpeaking();
    resetRecognition();
    resetProcessor();
    setExecutionError(null);
    setQueryAnswer(null);
    setVoiceState(VOICE_STATES.LISTENING);

    startListening({
      lang: selectedLangRef.current,
      onError: () => {
        setVoiceState(VOICE_STATES.ERROR);
      },
      onEnd: () => {
        // Recognition completed
        setVoiceState((currentState) => {
          if (currentState === VOICE_STATES.LISTENING || currentState === VOICE_STATES.PROCESSING) {
            return VOICE_STATES.CONFIRMATION;
          }
          return currentState;
        });

        // Trigger parser and spoken feedback if speech was captured
        setTimeout(() => {
          setTranscript((currentText) => {
            const clean = (currentText || '').trim();
            if (clean) {
              const parsed = processTranscript(clean);
              if (!isAudioMutedRef.current && isSynthesisSupported) {
                const prompt =
                  parsed?.clarificationQuestion && !parsed?.isValid
                    ? parsed.clarificationQuestion
                    : getConfirmationPrompt(clean, selectedLangRef.current);
                speak(prompt, { lang: selectedLangRef.current });
              }
            }
            return currentText;
          });
        }, 100);
      },
    });
  };

  const handleStopRecording = () => {
    setVoiceState(VOICE_STATES.PROCESSING);
    stopListening();
  };

  const handleCancel = () => {
    abortListening();
    stopSpeaking();
    resetRecognition();
    resetProcessor();
    setExecutionError(null);
    setQueryAnswer(null);
    setVoiceState(VOICE_STATES.READY);
    setManualText('');
    onClose();
  };

  const handleConfirmAction = async () => {
    if (isSubmitting) return; // Prevent duplicate confirmation clicks
    const verified = confirmCommand();
    if (!verified) return;

    setExecutionError(null);
    setQueryAnswer(null);
    setIsSubmitting(true);

    try {
      if (verified.intent.endsWith('_QUERY')) {
        let answer = '';
        if (verified.intent === 'SALES_QUERY') {
          answer = `Today's total sales are ₹${metrics.todaySales.toLocaleString('en-IN')}.`;
        } else if (verified.intent === 'PROFIT_QUERY') {
          answer = `Estimated net operating result is ₹${metrics.estimatedProfit.toLocaleString('en-IN')} (Revenue ₹${metrics.todaySales.toLocaleString('en-IN')} minus Expenses ₹${metrics.todayExpenses.toLocaleString('en-IN')}).`;
        } else if (verified.intent === 'EXPENSE_QUERY') {
          answer = `Today's total expenses are ₹${metrics.todayExpenses.toLocaleString('en-IN')}.`;
        } else if (verified.intent === 'UDHAAR_QUERY') {
          answer = `Total outstanding credit is ₹${metrics.pendingUdhaarTotal.toLocaleString('en-IN')} across ${metrics.pendingUdhaarCount} customer accounts.`;
        } else if (verified.intent === 'INVENTORY_QUERY') {
          answer = `Inventory status: ${metrics.totalProductsCount} total products, with ${metrics.lowStockCount} items low on stock.`;
        }
        setQueryAnswer(answer);
        setVoiceState(VOICE_STATES.SUCCESS);

        if (!isAudioMuted && isSynthesisSupported && answer) {
          speak(answer, { lang: selectedLang });
        }
      } else {
        await executeVoiceAction(verified);
        setVoiceState(VOICE_STATES.SUCCESS);

        if (!isAudioMuted && isSynthesisSupported) {
          const ack = getSuccessAcknowledgement(selectedLang);
          speak(ack, { lang: selectedLang });
        }
      }
    } catch (err) {
      console.error('Failed to execute voice action:', err);
      setExecutionError(err.message || 'Failed to complete transaction.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleTranscriptChange = (newText) => {
    setTranscript(newText);
    if (newText.trim()) {
      processTranscript(newText, { force: true });
    }
  };

  const handleManualSubmit = (e) => {
    e.preventDefault();
    const clean = manualText.trim();
    if (!clean) return;

    setTranscript(clean);
    const parsed = processTranscript(clean, { force: true });
    setVoiceState(VOICE_STATES.CONFIRMATION);

    if (!isAudioMuted && isSynthesisSupported) {
      const prompt =
        parsed?.clarificationQuestion && !parsed?.isValid
          ? parsed.clarificationQuestion
          : getConfirmationPrompt(clean, selectedLang);
      speak(prompt, { lang: selectedLang });
    }
  };

  const handleReplaySpokenPrompt = () => {
    if (!isSynthesisSupported) return;

    if (command?.clarificationQuestion && !command?.isValid) {
      speak(command.clarificationQuestion, { lang: selectedLang });
    } else {
      const targetText = transcript.trim();
      if (targetText) {
        const prompt = getConfirmationPrompt(targetText, selectedLang);
        speak(prompt, { lang: selectedLang });
      }
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs animate-in fade-in duration-150"
      role="dialog"
      aria-modal="true"
      aria-label="Voice Assistant"
    >
      <div className="bg-white w-full max-w-lg rounded-3xl shadow-2xl border border-[var(--color-border-subtle)] flex flex-col max-h-[92vh] overflow-hidden animate-in zoom-in-95 duration-150">
        {/* Modal Header */}
        <div className="px-5 py-4 border-b border-[var(--color-border-subtle)] flex items-center justify-between bg-[var(--color-ivory-surface)]">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[var(--color-forest-surface)] text-[var(--color-forest)] flex items-center justify-center font-bold">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-base text-[var(--color-ink)] leading-snug">
                Voice Billing Assistant
              </h3>
              <p className="text-[11px] text-[var(--color-ink-muted)]">
                State: <span className="font-bold text-[var(--color-forest)] uppercase tracking-wider">{voiceState}</span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Audio Feedback Mute Toggle */}
            {isSynthesisSupported && (
              <button
                type="button"
                onClick={() => {
                  if (isSpeaking) stopSpeaking();
                  setIsAudioMuted(!isAudioMuted);
                }}
                title={isAudioMuted ? 'Voice audio feedback muted' : 'Voice audio feedback enabled'}
                className={`w-9 h-9 rounded-xl border flex items-center justify-center cursor-pointer transition-colors ${
                  isAudioMuted
                    ? 'bg-rose-50 border-rose-200 text-rose-600'
                    : 'bg-white border-[var(--color-border-subtle)] text-stone-600 hover:bg-stone-50'
                }`}
              >
                {isAudioMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              </button>
            )}

            {/* Close Button */}
            <button
              type="button"
              onClick={handleCancel}
              className="w-9 h-9 rounded-xl hover:bg-[var(--color-ivory-muted)] flex items-center justify-center text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Modal Body */}
        <div className="p-5 overflow-y-auto space-y-4 flex-1">
          {/* Language Selector Bar (Visible across states) */}
          <div className="bg-[var(--color-ivory)] p-3 rounded-2xl border border-[var(--color-border-subtle)] flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <div className="flex items-center gap-2 text-xs font-bold text-[var(--color-ink-muted)]">
              <Globe className="w-4 h-4 text-[var(--color-forest)]" />
              <span>Spoken Language:</span>
            </div>

            <div className="flex items-center gap-1.5 self-start sm:self-auto">
              {SUPPORTED_LANGUAGES.map((lang) => {
                const isSelected = selectedLang === lang.code;
                return (
                  <button
                    key={lang.code}
                    type="button"
                    disabled={voiceState === VOICE_STATES.LISTENING}
                    onClick={() => setSelectedLang(lang.code)}
                    className={`text-xs px-3 py-1.5 rounded-xl font-bold transition-all cursor-pointer min-h-[36px] ${
                      isSelected
                        ? 'bg-[var(--color-forest)] text-white shadow-xs'
                        : 'bg-white border border-[var(--color-border-subtle)] text-[var(--color-ink-muted)] hover:bg-stone-50 disabled:opacity-50 disabled:cursor-not-allowed'
                    }`}
                  >
                    <span>{lang.label}</span>
                    <span className="text-[10px] opacity-75 ml-1">({lang.nativeLabel})</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* State 1: READY */}
          {voiceState === VOICE_STATES.READY && (
            <div className="text-center py-4 space-y-4">
              <div className="w-20 h-20 rounded-full bg-[var(--color-forest-surface)] text-[var(--color-forest)] mx-auto flex items-center justify-center shadow-inner">
                <Mic className="w-10 h-10" />
              </div>

              <div>
                <h4 className="text-lg font-bold text-[var(--color-ink)]">
                  Ready to Listen in {activeLangConfig.label}
                </h4>
                <p className="text-xs text-[var(--color-ink-muted)] mt-1 max-w-sm mx-auto">
                  Tap the button below and speak your shop billing or credit command naturally.
                </p>
              </div>

              {/* Kirana Spoken Example Box */}
              <div className="p-3.5 rounded-2xl bg-amber-50/80 border border-amber-200 text-left">
                <p className="text-[11px] font-bold text-amber-900 uppercase tracking-wider mb-1">
                  Example Spoken Command ({activeLangConfig.label}):
                </p>
                <p className="text-xs font-semibold text-amber-950 italic">
                  "{activeLangConfig.examplePrompt}"
                </p>
              </div>

              {/* Start Recording CTA */}
              <div className="pt-2 flex flex-col gap-2">
                <button
                  type="button"
                  onClick={handleStartRecording}
                  className="w-full min-h-[52px] py-3.5 rounded-2xl bg-[var(--color-forest)] hover:bg-[var(--color-forest-dark)] active:scale-[0.98] text-white font-bold text-base flex items-center justify-center gap-3 shadow-md hover:shadow-lg transition-all cursor-pointer"
                >
                  <Mic className="w-5 h-5 text-white animate-pulse" />
                  <span>Start Speaking</span>
                </button>

                <button
                  type="button"
                  onClick={() => setVoiceState(VOICE_STATES.ERROR)}
                  className="text-xs font-semibold text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] py-2 inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Keyboard className="w-3.5 h-3.5" />
                  <span>Prefer typing? Switch to manual text input</span>
                </button>
              </div>
            </div>
          )}

          {/* State 2: LISTENING */}
          {voiceState === VOICE_STATES.LISTENING && (
            <div className="text-center py-4 space-y-5">
              {/* Animated Listening Pulse Ring & Audio Wave Visualizer */}
              <div className="relative w-24 h-24 mx-auto flex items-center justify-center">
                <div className="absolute inset-0 rounded-full bg-emerald-400/25 animate-ping" />
                <div className="absolute -inset-2 rounded-full border-2 border-emerald-500/30 animate-pulse" />
                <div className="relative w-20 h-20 rounded-full bg-[var(--color-forest)] text-white flex items-center justify-center shadow-lg">
                  <Mic className="w-10 h-10 animate-bounce" />
                </div>
              </div>

              {/* Status Header */}
              <div>
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 text-emerald-800 text-xs font-bold border border-emerald-200 mb-1">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                  <span>Listening actively in {activeLangConfig.label}...</span>
                </div>
                <p className="text-xs text-[var(--color-ink-muted)]">
                  Speak clearly into your microphone
                </p>
              </div>

              {/* Live Audio Transcript Box */}
              <div className="p-4 rounded-2xl bg-[var(--color-ivory)] border border-[var(--color-border-subtle)] text-left min-h-[90px] flex flex-col justify-between">
                <div>
                  <span className="text-[10px] font-bold text-[var(--color-ink-subtle)] uppercase tracking-wider block mb-1">
                    Live Recognition Transcript:
                  </span>
                  <div className="text-sm font-semibold text-[var(--color-ink)] leading-relaxed min-h-[32px]">
                    {transcript && <span className="text-[var(--color-forest)]">{transcript} </span>}
                    {interimTranscript && (
                      <span className="text-stone-400 italic">{interimTranscript}</span>
                    )}
                    {!transcript && !interimTranscript && (
                      <span className="text-stone-400 italic font-normal">Waiting for speech...</span>
                    )}
                  </div>
                </div>

                <div className="mt-2 flex items-center justify-between text-[11px] text-[var(--color-ink-subtle)]">
                  <span>Language model: {activeLangConfig.code}</span>
                  <span className="flex items-center gap-1 text-emerald-700 font-semibold">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                    Recording
                  </span>
                </div>
              </div>

              {/* Stop Recording Action */}
              <button
                type="button"
                onClick={handleStopRecording}
                className="w-full min-h-[52px] py-3.5 rounded-2xl bg-rose-600 hover:bg-rose-700 active:scale-[0.98] text-white font-bold text-base flex items-center justify-center gap-2.5 shadow-md cursor-pointer transition-transform"
              >
                <Square className="w-5 h-5 fill-white" />
                <span>Stop Recording</span>
              </button>
            </div>
          )}

          {/* State 3: PROCESSING */}
          {voiceState === VOICE_STATES.PROCESSING && (
            <div className="py-12 text-center space-y-4">
              <div className="w-16 h-16 rounded-full bg-[var(--color-ivory-muted)] text-[var(--color-forest)] mx-auto flex items-center justify-center">
                <Loader2 className="w-8 h-8 animate-spin" />
              </div>
              <div>
                <h4 className="text-base font-bold text-[var(--color-ink)]">
                  Understanding Spoken Command...
                </h4>
                <p className="text-xs text-[var(--color-ink-muted)] mt-1">
                  Extracting shop transaction details and intent
                </p>
              </div>
            </div>
          )}

          {/* State 4: CONFIRMATION (Voice + Command Intelligence Preview) */}
          {voiceState === VOICE_STATES.CONFIRMATION && (
            <div className="space-y-4 py-2">
              {/* Spoken Voice Feedback Notice */}
              <div className="p-3.5 rounded-2xl bg-[var(--color-forest-surface)] border border-emerald-200 flex items-start justify-between gap-3 text-xs text-emerald-950">
                <div className="flex items-start gap-2.5">
                  <Volume2 className={`w-5 h-5 shrink-0 text-[var(--color-forest)] mt-0.5 ${isSpeaking ? 'animate-pulse' : ''}`} />
                  <div>
                    <p className="font-bold text-sm">
                      {isSpeaking ? 'Assistant speaking prompt...' : 'Voice Assistant Feedback:'}
                    </p>
                    <p className="text-xs text-emerald-900 mt-0.5 italic">
                      "{command?.clarificationQuestion && !command?.isValid
                        ? command.clarificationQuestion
                        : getConfirmationPrompt(transcript, selectedLang)}"
                    </p>
                  </div>
                </div>

                {isSynthesisSupported && (
                  <button
                    type="button"
                    onClick={handleReplaySpokenPrompt}
                    title="Replay spoken question"
                    className="p-1.5 rounded-lg bg-white border border-emerald-300 text-[var(--color-forest)] hover:bg-emerald-50 shrink-0 font-bold text-[11px] flex items-center gap-1 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Replay</span>
                  </button>
                )}
              </div>

              {/* Editable Transcript Field */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-[var(--color-ink-muted)] flex items-center gap-1.5">
                    <Edit3 className="w-3.5 h-3.5 text-[var(--color-forest)]" />
                    <span>Recognized Voice Transcript (Editable):</span>
                  </label>
                  <span className="text-[11px] text-[var(--color-ink-subtle)]">
                    Edit words if recognition made an error
                  </span>
                </div>

                <textarea
                  ref={transcriptInputRef}
                  rows={2}
                  value={transcript}
                  onChange={(e) => handleTranscriptChange(e.target.value)}
                  className="w-full p-3 rounded-2xl border-2 border-[var(--color-border-subtle)] focus:border-[var(--color-forest)] focus:outline-hidden text-sm font-semibold text-[var(--color-ink)] leading-relaxed shadow-2xs resize-none"
                  placeholder="Recognized command will appear here..."
                />
              </div>

              {/* Structured Command Preview & Parameter Editor */}
              {command ? (
                <CommandConfirmation
                  command={command}
                  onUpdateEntity={updateEntity}
                  onUpdateIntent={updateIntent}
                  onConfirm={handleConfirmAction}
                  onRecordAgain={handleStartRecording}
                  onCancel={handleCancel}
                  isSubmitting={isSubmitting}
                />
              ) : (
                <div className="p-4 rounded-2xl bg-stone-50 border border-stone-200 text-center text-xs text-stone-500">
                  No command parsed yet. Speak or type a command above.
                </div>
              )}
            </div>
          )}

          {/* State 5: SUCCESS */}
          {voiceState === VOICE_STATES.SUCCESS && (
            <div className="py-6 text-center space-y-4 animate-in fade-in zoom-in-95 duration-150">
              <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-700 mx-auto flex items-center justify-center shadow-xs">
                <CheckCircle2 className="w-10 h-10" />
              </div>

              <div>
                <h4 className="text-xl font-bold text-[var(--color-ink)]">
                  {queryAnswer ? 'Query Answered' : 'Action Successfully Saved!'}
                </h4>
                <p className="text-xs text-[var(--color-ink-muted)] mt-1">
                  {queryAnswer
                    ? 'Information retrieved from live shop database.'
                    : `Transaction processed and persisted into your local database.`}
                </p>
              </div>

              {/* Execution Error Notice if an atomic rule blocked it */}
              {executionError && (
                <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-left flex items-start gap-3">
                  <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
                  <div>
                    <h5 className="font-bold text-xs text-rose-900">Transaction Not Saved</h5>
                    <p className="text-xs text-rose-800 mt-0.5">{executionError}</p>
                  </div>
                </div>
              )}

              {/* Query Live Answer Card */}
              {queryAnswer && (
                <div className="p-4 rounded-2xl bg-indigo-50 border border-indigo-200 text-left">
                  <span className="text-[10px] font-bold text-indigo-700 uppercase tracking-wider block mb-1">
                    Live Shop Intelligence:
                  </span>
                  <p className="text-sm font-bold text-indigo-950 leading-relaxed">
                    {queryAnswer}
                  </p>
                </div>
              )}

              {/* Structured Summary of Confirmed Command */}
              <div className="p-4 rounded-2xl bg-[var(--color-ivory)] border border-[var(--color-border-subtle)] text-left space-y-2">
                <div className="flex items-center justify-between pb-2 border-b border-stone-200">
                  <span className="text-[11px] font-bold text-[var(--color-ink-muted)] uppercase tracking-wider">
                    Action Type:
                  </span>
                  <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-300">
                    {command?.intent || 'VERIFIED'}
                  </span>
                </div>

                {command?.entities?.amount !== null && command?.entities?.amount !== undefined && (
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-[var(--color-ink-muted)]">Amount:</span>
                    <span className="font-bold text-[var(--color-forest)]">₹{Number(command.entities.amount).toLocaleString('en-IN')}</span>
                  </div>
                )}

                {command?.entities?.customerName && (
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-[var(--color-ink-muted)]">Customer:</span>
                    <span className="font-bold text-[var(--color-ink)]">{command.entities.customerName}</span>
                  </div>
                )}

                {command?.entities?.productName && (
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-[var(--color-ink-muted)]">Item:</span>
                    <span className="font-bold text-[var(--color-ink)]">{command.entities.productName}</span>
                  </div>
                )}

                {command?.entities?.quantity !== null && command?.entities?.quantity !== undefined && (
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-[var(--color-ink-muted)]">Quantity:</span>
                    <span className="font-bold text-[var(--color-ink)]">{command.entities.quantity} {command?.entities?.unit || ''}</span>
                  </div>
                )}

                {command?.entities?.paymentMode && (
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-[var(--color-ink-muted)]">Payment Mode:</span>
                    <span className="font-bold text-[var(--color-ink)]">{command.entities.paymentMode}</span>
                  </div>
                )}

                <div className="pt-2 border-t border-stone-200 text-[11px] text-[var(--color-ink-subtle)] italic">
                  "{command?.rawTranscript || transcript}"
                </div>
              </div>

              {!queryAnswer && !executionError && (
                <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-[11px] text-emerald-900 font-medium">
                  <strong>Persistent Storage:</strong> Record saved directly into local IndexedDB (Dexie).
                </div>
              )}

              <div className="pt-3 grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={handleStartRecording}
                  className="min-h-[48px] py-3 rounded-2xl bg-[var(--color-forest-surface)] hover:bg-emerald-100/70 border border-emerald-200 text-[var(--color-forest)] font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Mic className="w-4 h-4" />
                  <span>Record Another</span>
                </button>

                <button
                  type="button"
                  onClick={handleCancel}
                  className="min-h-[48px] py-3 rounded-2xl bg-[var(--color-forest)] hover:bg-[var(--color-forest-dark)] text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-xs cursor-pointer"
                >
                  <span>Done</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {/* State 6: ERROR & MANUAL TEXT INPUT FALLBACK */}
          {voiceState === VOICE_STATES.ERROR && (
            <div className="space-y-4 py-2">
              {/* Error Notice */}
              <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-left flex items-start gap-3">
                <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
                <div>
                  <h4 className="font-bold text-sm text-rose-900">
                    {speechError?.title || (!isRecognitionSupported ? 'Speech Recognition Unavailable' : 'Voice Input Error')}
                  </h4>
                  <p className="text-xs text-rose-800 mt-0.5 leading-relaxed">
                    {speechError?.message ||
                      (!isRecognitionSupported
                        ? 'Speech recognition is not supported in this browser. Please type your command below.'
                        : 'No speech was detected or recognition encountered an issue. You can try again or type manually.')}
                  </p>
                </div>
              </div>

              {/* Manual Text Input Fallback */}
              <form onSubmit={handleManualSubmit} className="space-y-3 p-4 rounded-2xl bg-[var(--color-ivory)] border border-[var(--color-border-subtle)]">
                <div className="flex items-center gap-2 text-xs font-bold text-[var(--color-ink)]">
                  <Keyboard className="w-4 h-4 text-[var(--color-forest)]" />
                  <span>Manual Input Fallback:</span>
                </div>

                <textarea
                  rows={3}
                  value={manualText}
                  onChange={(e) => setManualText(e.target.value)}
                  placeholder="Type your shop command here (e.g. Ramesh ne 200 rupaye udhaar liye)..."
                  className="w-full p-3 rounded-xl bg-white border border-[var(--color-border-subtle)] focus:border-[var(--color-forest)] focus:outline-hidden text-xs text-[var(--color-ink)] font-medium resize-none"
                />

                <button
                  type="submit"
                  disabled={!manualText.trim()}
                  className="w-full min-h-[44px] py-2.5 rounded-xl bg-[var(--color-forest)] hover:bg-[var(--color-forest-dark)] text-white font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed shadow-2xs"
                >
                  <span>Submit Manual Command</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </form>

              {/* Actions */}
              <div className="pt-2 flex items-center justify-between gap-3">
                {isRecognitionSupported && (
                  <button
                    type="button"
                    onClick={handleStartRecording}
                    className="min-h-[44px] px-4 py-2.5 rounded-xl bg-white border border-[var(--color-border-subtle)] hover:bg-stone-50 text-[var(--color-ink)] font-bold text-xs flex items-center gap-1.5 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Try Voice Again</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={handleCancel}
                  className="min-h-[44px] px-4 py-2.5 rounded-xl text-stone-500 hover:text-stone-700 font-bold text-xs cursor-pointer ml-auto"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
