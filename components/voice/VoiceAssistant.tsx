"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { Mic, MicOff, Volume2, VolumeX, Languages, X } from "lucide-react";
import { Button } from "@/components/ui/Button";

interface VoiceAssistantProps {
  onTranscript?: (text: string) => void;
  onCommand?: (command: string, args?: any) => void;
  autoExecute?: boolean;
}

const LANGUAGES = [
  { code: 'en-IN', name: 'English (India)', flag: '🇮🇳' },
  { code: 'hi-IN', name: 'हिन्दी', flag: '🇮🇳' },
  { code: 'mr-IN', name: 'मराठी', flag: '🇮🇳' },
];

export function VoiceAssistant({ onTranscript, onCommand, autoExecute = false }: VoiceAssistantProps) {
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [selectedLang, setSelectedLang] = useState('en-IN');
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [showLangMenu, setShowLangMenu] = useState(false);
  const recognitionRef = useRef<any>(null);

  // Initialize Speech Recognition
  useEffect(() => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (SpeechRecognition) {
      const recognition = new SpeechRecognition();
      recognition.continuous = false;
      recognition.interimResults = true;
      recognition.lang = selectedLang;

      recognition.onstart = () => setIsListening(true);
      recognition.onend = () => setIsListening(false);
      recognition.onerror = (event: any) => {
        console.error("Speech recognition error", event.error);
        setIsListening(false);
      };

      recognition.onresult = (event: any) => {
        const current = event.resultIndex;
        const transcriptText = event.results[current][0].transcript;
        setTranscript(transcriptText);
        
        if (event.results[current].isFinal) {
          if (onTranscript) onTranscript(transcriptText);
          processCommand(transcriptText);
        }
      };

      recognitionRef.current = recognition;
    }

    return () => {
      if (recognitionRef.current) recognitionRef.current.abort();
    };
  }, [selectedLang, onTranscript]);

  const toggleListening = () => {
    if (isListening) {
      recognitionRef.current?.stop();
    } else {
      setTranscript("");
      recognitionRef.current?.start();
    }
  };

  const processCommand = (text: string) => {
    const lowerText = text.toLowerCase();
    
    // Simple command patterns
    if (lowerText.includes("recommend") || lowerText.includes("grow") || lowerText.includes("suggest")) {
      if (onCommand) onCommand("GET_RECOMMENDATION");
    } else if (lowerText.includes("clear") || lowerText.includes("reset")) {
      if (onCommand) onCommand("CLEAR_FORM");
    }
  };

  const speak = (text: string) => {
    if (!('speechSynthesis' in window)) return;
    
    window.speechSynthesis.cancel();
    const utterance = new SpeechUtterance(text);
    utterance.lang = selectedLang;
    utterance.onstart = () => setIsSpeaking(true);
    utterance.onend = () => setIsSpeaking(false);
    window.speechSynthesis.speak(utterance);
  };

  return (
    <div className="fixed bottom-8 right-8 z-50 flex flex-col items-end gap-3">
      {/* Transcript Bubble */}
      { (transcript || isListening) && (
        <div className="bg-white border border-orange-100 shadow-2xl rounded-2xl p-4 max-w-xs animate-in slide-in-from-bottom-4 fade-in duration-300">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[10px] font-bold text-orange-500 uppercase tracking-wider">
              {isListening ? "Listening..." : "I heard:"}
            </span>
            <button onClick={() => setTranscript("")} className="text-gray-300 hover:text-gray-500">
              <X size={14} />
            </button>
          </div>
          <p className="text-sm text-gray-700 font-medium italic">
            {transcript || "..."}
          </p>
          {isListening && (
            <div className="mt-2 flex gap-1">
              <div className="w-1 h-1 bg-orange-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
              <div className="w-1 h-1 bg-orange-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
              <div className="w-1 h-1 bg-orange-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
            </div>
          )}
        </div>
      )}

      {/* Control Buttons */}
      <div className="flex items-center gap-2">
        {/* Language Selector */}
        <div className="relative">
          <button 
            onClick={() => setShowLangMenu(!showLangMenu)}
            className="h-10 w-10 flex items-center justify-center rounded-full bg-white border border-gray-100 shadow-lg hover:bg-gray-50 transition-all"
          >
            <Languages size={18} className="text-gray-600" />
          </button>
          
          {showLangMenu && (
            <div className="absolute bottom-12 right-0 bg-white border border-gray-100 shadow-xl rounded-xl p-2 min-w-[160px] animate-in zoom-in-95 duration-200">
              {LANGUAGES.map(lang => (
                <button
                  key={lang.code}
                  onClick={() => {
                    setSelectedLang(lang.code);
                    setShowLangMenu(false);
                  }}
                  className={`w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium transition-colors ${
                    selectedLang === lang.code ? 'bg-orange-50 text-orange-600' : 'text-gray-600 hover:bg-gray-50'
                  }`}
                >
                  <span>{lang.flag}</span>
                  <span>{lang.name}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Mic FAB */}
        <button
          onClick={toggleListening}
          className={`
            h-16 w-16 flex items-center justify-center rounded-full shadow-2xl transition-all active:scale-90
            ${isListening 
              ? 'bg-red-500 text-white animate-pulse shadow-red-200' 
              : 'bg-orange-600 text-white hover:bg-orange-700 shadow-orange-200'
            }
          `}
        >
          {isListening ? <Mic size={28} /> : <MicOff size={28} />}
          
          {/* Animated Rings when listening */}
          {isListening && (
            <>
              <div className="absolute inset-0 rounded-full border-4 border-red-500 animate-ping opacity-20" />
              <div className="absolute -inset-2 rounded-full border border-red-500 animate-ping opacity-10" style={{ animationDelay: '500ms' }} />
            </>
          )}
        </button>
      </div>
    </div>
  );
}
