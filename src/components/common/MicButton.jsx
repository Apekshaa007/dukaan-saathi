import { useState } from 'react';
import { Mic, Sparkles } from 'lucide-react';
import VoiceInteractionModal from '../voice/VoiceInteractionModal';

export default function MicButton() {
  const [isVoiceModalOpen, setIsVoiceModalOpen] = useState(false);

  return (
    <>
      <div className="bg-white rounded-2xl border border-[var(--color-border-subtle)] p-5 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-3 text-center sm:text-left">
          <div className="w-10 h-10 rounded-full bg-[var(--color-saffron-surface)] text-[var(--color-saffron)] flex items-center justify-center shrink-0">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-bold text-base text-[var(--color-ink)]">
              Voice Billing Assistant
            </h3>
            <p className="text-xs text-[var(--color-ink-muted)]">
              Tap to speak. Tell me what you want to record.
            </p>
          </div>
        </div>

        {/* Big Prominent Touch Button */}
        <button
          type="button"
          onClick={() => setIsVoiceModalOpen(true)}
          className="w-full sm:w-auto min-h-[52px] px-6 py-3.5 rounded-2xl bg-[var(--color-forest)] hover:bg-[var(--color-forest-dark)] active:scale-[0.98] text-white font-bold flex items-center justify-center gap-3 shadow-md hover:shadow-lg transition-all cursor-pointer"
        >
          <div className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center">
            <Mic className="w-5 h-5 text-white animate-pulse" />
          </div>
          <span className="text-base tracking-wide">Tap to Speak</span>
        </button>
      </div>

      {/* Voice Interaction Modal */}
      <VoiceInteractionModal
        isOpen={isVoiceModalOpen}
        onClose={() => setIsVoiceModalOpen(false)}
      />
    </>
  );
}
