"use client";

import { useEffect, useRef, useState } from "react";
import type { SpeechLocale } from "@/lib/admin-utils";

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  0: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionErrorEventLike {
  error: string;
}

interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionLike;

interface SpeechWindow {
  SpeechRecognition?: SpeechRecognitionCtor;
  webkitSpeechRecognition?: SpeechRecognitionCtor;
}

interface VoiceDictationButtonProps {
  /** Preferred speech locale ("en-US" or "bn-BD"). */
  locale?: SpeechLocale;
  /** Allow switching between English and Bangla directly on the mic bar. */
  allowLanguageToggle?: boolean;
  /** Called with finalized spoken phrases. */
  onTranscript: (spokenText: string) => void;
  compact?: boolean;
}

/**
 * Web Speech API dictation control supporting both English (en-US) and Bangla (bn-BD).
 */
export function VoiceDictationButton({
  locale = "en-US",
  allowLanguageToggle = false,
  onTranscript,
  compact = false,
}: VoiceDictationButtonProps) {
  const [selectedLocale, setSelectedLocale] = useState<SpeechLocale>(locale);
  const [listening, setListening] = useState(false);
  const [interimText, setInterimText] = useState("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const onTranscriptRef = useRef(onTranscript);
  const activeLocale = allowLanguageToggle ? selectedLocale : locale;

  useEffect(() => {
    onTranscriptRef.current = onTranscript;
  }, [onTranscript]);

  useEffect(() => {
    return () => {
      recognitionRef.current?.stop();
      recognitionRef.current = null;
    };
  }, []);

  function stopDictation() {
    recognitionRef.current?.stop();
    recognitionRef.current = null;
    setListening(false);
    setInterimText("");
  }

  function startDictation(targetLocale: SpeechLocale) {
    if (typeof window === "undefined") return;
    const win = window as unknown as SpeechWindow;
    const Ctor = win.SpeechRecognition || win.webkitSpeechRecognition;

    if (!Ctor) {
      setErrorMsg(
        targetLocale === "bn-BD"
          ? "ভয়েস ইনপুট Chrome বা Edge ব্রাউজারে সমর্থিত।"
          : "Voice input requires Chrome or Edge."
      );
      return;
    }

    stopDictation();
    setErrorMsg(null);

    try {
      const recognition = new Ctor();
      recognition.lang = targetLocale;
      recognition.continuous = true;
      recognition.interimResults = true;

      recognition.onresult = (event) => {
        let interim = "";
        const finalizedParts: string[] = [];

        for (let i = event.resultIndex; i < event.results.length; i += 1) {
          const result = event.results[i];
          const text = result[0]?.transcript ?? "";
          if (result.isFinal) {
            if (text.trim()) finalizedParts.push(text.trim());
          } else {
            interim += text;
          }
        }

        setInterimText(interim.trim());
        if (finalizedParts.length > 0) {
          onTranscriptRef.current(finalizedParts.join(" "));
        }
      };

      recognition.onerror = (event) => {
        if (event.error === "aborted") return;
        const msg =
          event.error === "not-allowed"
            ? targetLocale === "bn-BD"
              ? "মাইক্রোফোন অনুমতি দেওয়া হয়নি।"
              : "Microphone permission denied."
            : event.error === "no-speech"
              ? targetLocale === "bn-BD"
                ? "কোনো কথা শোনা যায়নি, আবার চেষ্টা করুন।"
                : "No speech detected. Try again."
              : `Voice error: ${event.error}`;
        setErrorMsg(msg);
        setListening(false);
        setInterimText("");
      };

      recognition.onend = () => {
        recognitionRef.current = null;
        setListening(false);
        setInterimText("");
      };

      recognitionRef.current = recognition;
      recognition.start();
      setListening(true);
    } catch {
      setErrorMsg("Could not start voice recognition.");
      setListening(false);
    }
  }

  function handleLanguageSwitch(nextLocale: SpeechLocale) {
    setSelectedLocale(nextLocale);
    if (listening) {
      startDictation(nextLocale);
    }
  }

  const isBnVoice = activeLocale === "bn-BD";

  return (
    <div className="flex flex-col items-end gap-1">
      <div className="inline-flex items-center gap-1">
        {allowLanguageToggle && (
          <div
            role="group"
            aria-label="Voice dictation language"
            className="inline-flex rounded-md border border-border bg-background p-0.5 text-[10px] font-medium"
          >
            <button
              type="button"
              onClick={() => handleLanguageSwitch("en-US")}
              className={`rounded px-1.5 py-0.5 transition-colors ${
                activeLocale === "en-US"
                  ? "bg-accent text-white"
                  : "text-muted hover:text-foreground"
              }`}
            >
              EN
            </button>
            <button
              type="button"
              onClick={() => handleLanguageSwitch("bn-BD")}
              className={`rounded px-1.5 py-0.5 transition-colors ${
                activeLocale === "bn-BD"
                  ? "bg-accent text-white"
                  : "text-muted hover:text-foreground"
              }`}
            >
              বাং
            </button>
          </div>
        )}

        <button
          type="button"
          onClick={() => (listening ? stopDictation() : startDictation(activeLocale))}
          aria-pressed={listening}
          aria-label={
            listening
              ? isBnVoice
                ? "ভয়েস ইনপুট বন্ধ করুন"
                : "Stop voice input"
              : isBnVoice
                ? "বাংলায় ভয়েস ইনপুট শুরু করুন"
                : "Start English voice input"
          }
          title={
            listening
              ? "Stop voice dictation"
              : isBnVoice
                ? "Speak in Bangla (bn-BD)"
                : "Speak in English (en-US)"
          }
          className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-1 text-[11px] font-medium transition-colors ${
            listening
              ? "border-red-400 bg-red-50 text-red-700 dark:border-red-800 dark:bg-red-950/50 dark:text-red-300"
              : "border-border bg-background text-muted hover:border-[var(--border-strong)] hover:bg-subtle hover:text-foreground"
          }`}
        >
          <span className="relative flex h-2.5 w-2.5 items-center justify-center">
            {listening && (
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-red-500 opacity-75" />
            )}
            <svg
              width="12"
              height="12"
              viewBox="0 0 16 16"
              fill="none"
              aria-hidden="true"
              className="relative shrink-0"
            >
              <rect
                x="5.75"
                y="1.75"
                width="4.5"
                height="7.5"
                rx="2.25"
                stroke="currentColor"
                strokeWidth="1.4"
              />
              <path
                d="M3.25 7.5C3.25 10.1234 5.37665 12.25 8 12.25C10.6234 12.25 12.75 10.1234 12.75 7.5M8 12.25V14.5M5.75 14.5H10.25"
                stroke="currentColor"
                strokeWidth="1.4"
                strokeLinecap="round"
              />
            </svg>
          </span>

          {!compact && (
            <span>
              {listening
                ? isBnVoice
                  ? "শুনছি..."
                  : "Listening..."
                : isBnVoice
                  ? "Voice (বাং)"
                  : "Voice (EN)"}
            </span>
          )}
          {compact && (
            <span className="text-[10px]">
              {listening ? "Stop" : isBnVoice ? "বাং" : "EN"}
            </span>
          )}
        </button>
      </div>

      {interimText && (
        <p className="max-w-[240px] truncate rounded bg-accent-soft px-2 py-0.5 text-[11px] text-accent">
          “{interimText}”
        </p>
      )}
      {errorMsg && (
        <p role="alert" className="text-[11px] text-red-600 dark:text-red-400">
          {errorMsg}
        </p>
      )}
    </div>
  );
}
