import { useState, useRef, useCallback } from 'react';
import { parseCommand } from '../services/commandParser.js';
import { validateCommand } from '../services/commandValidator.js';

/**
 * Dukaan Saathi - Command Processor Hook
 * Bridges speech recognition transcripts to structured Kirana business commands.
 * Handles parsing, entity overrides, validation, duplicate prevention, and confirmation.
 */
export function useCommandProcessor() {
  const [command, setCommand] = useState(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isConfirmed, setIsConfirmed] = useState(false);
  const [confirmedCommand, setConfirmedCommand] = useState(null);

  // Prevents duplicate parsing of identical speech recognition results
  const lastProcessedTranscriptRef = useRef('');

  /**
   * Process a transcript into a structured command
   */
  const processTranscript = useCallback((rawTranscript, { force = false } = {}) => {
    const text = (rawTranscript || '').trim();

    if (!text) {
      setCommand(null);
      setIsConfirmed(false);
      setConfirmedCommand(null);
      lastProcessedTranscriptRef.current = '';
      return null;
    }

    // Skip duplicate processing unless forced
    if (!force && text === lastProcessedTranscriptRef.current) {
      return command;
    }

    setIsProcessing(true);
    lastProcessedTranscriptRef.current = text;

    try {
      const parsed = parseCommand(text);
      setCommand(parsed);
      setIsConfirmed(false);
      setConfirmedCommand(null);
      return parsed;
    } finally {
      setIsProcessing(false);
    }
  }, [command]);

  /**
   * Manually override or update an entity field
   */
  const updateEntity = useCallback((field, value) => {
    setCommand((prev) => {
      if (!prev) return null;

      let processedValue = value;
      if (field === 'amount' || field === 'quantity') {
        if (value === '' || value === null || value === undefined) {
          processedValue = null;
        } else {
          const num = Number(value);
          processedValue = Number.isNaN(num) ? value : num;
        }
      }

      const updatedEntities = {
        ...prev.entities,
        [field]: processedValue,
      };

      const validation = validateCommand({
        intent: prev.intent,
        entities: updatedEntities,
        isAmbiguous: false,
      });

      return {
        ...prev,
        entities: updatedEntities,
        isValid: validation.isValid,
        missingFields: validation.missingFields,
        clarificationQuestion: validation.clarificationQuestion,
      };
    });
  }, []);

  /**
   * Manually override the command intent
   */
  const updateIntent = useCallback((newIntent) => {
    setCommand((prev) => {
      if (!prev) return null;

      const validation = validateCommand({
        intent: newIntent,
        entities: prev.entities,
        isAmbiguous: false,
      });

      return {
        ...prev,
        intent: newIntent,
        isValid: validation.isValid,
        missingFields: validation.missingFields,
        clarificationQuestion: validation.clarificationQuestion,
      };
    });
  }, []);

  /**
   * Confirm the validated command
   * Note: Financial safety rule - does not mutate the database in Milestone 4.
   */
  const confirmCommand = useCallback(() => {
    if (!command || !command.isValid) {
      return null;
    }

    setIsConfirmed(true);
    setConfirmedCommand({ ...command });
    return command;
  }, [command]);

  /**
   * Reset processor state
   */
  const resetProcessor = useCallback(() => {
    setCommand(null);
    setIsProcessing(false);
    setIsConfirmed(false);
    setConfirmedCommand(null);
    lastProcessedTranscriptRef.current = '';
  }, []);

  return {
    command,
    isProcessing,
    isConfirmed,
    confirmedCommand,
    processTranscript,
    updateEntity,
    updateIntent,
    confirmCommand,
    resetProcessor,
  };
}
