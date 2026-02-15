import { useState, useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Volume2, VolumeX, Mic, MicOff, Play, Pause } from "lucide-react";

export interface AICharacterProps {
  message: string;
  emotion?: "neutral" | "happy" | "thinking" | "encouraging" | "concerned";
  isSpeaking?: boolean;
  onSpeechComplete?: () => void;
}

export function AICharacter({ message, emotion = "neutral", isSpeaking = false, onSpeechComplete }: AICharacterProps) {
  const [isVoiceEnabled, setIsVoiceEnabled] = useState(true);
  const [currentEmotion, setCurrentEmotion] = useState(emotion);
  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);

  useEffect(() => {
    setCurrentEmotion(emotion);
  }, [emotion]);

  useEffect(() => {
    if (isSpeaking && isVoiceEnabled && message && 'speechSynthesis' in window) {
      // Cancel any ongoing speech
      window.speechSynthesis.cancel();

      const utterance = new SpeechSynthesisUtterance(message);
      utterance.rate = 0.9;
      utterance.pitch = 1.1;
      utterance.volume = 1;

      // Try to use a more natural voice
      const voices = window.speechSynthesis.getVoices();
      const preferredVoice = voices.find(voice => 
        voice.name.includes('Google') || 
        voice.name.includes('Microsoft') ||
        voice.lang.startsWith('en')
      );
      if (preferredVoice) {
        utterance.voice = preferredVoice;
      }

      utterance.onend = () => {
        if (onSpeechComplete) onSpeechComplete();
      };

      utteranceRef.current = utterance;
      window.speechSynthesis.speak(utterance);

      return () => {
        window.speechSynthesis.cancel();
      };
    }
  }, [isSpeaking, message, isVoiceEnabled, onSpeechComplete]);

  const toggleVoice = () => {
    if (isVoiceEnabled) {
      window.speechSynthesis.cancel();
    }
    setIsVoiceEnabled(!isVoiceEnabled);
  };

  const getCharacterSVG = () => {
    const baseColor = "#3b82f6";
    const accentColor = "#60a5fa";
    
    return (
      <svg viewBox="0 0 200 200" className="w-full h-full">
        {/* Character body */}
        <circle cx="100" cy="100" r="80" fill={baseColor} opacity="0.9">
          {isSpeaking && (
            <animate
              attributeName="r"
              values="80;85;80"
              dur="1s"
              repeatCount="indefinite"
            />
          )}
        </circle>
        
        {/* Face */}
        <circle cx="100" cy="90" r="50" fill="white" opacity="0.95" />
        
        {/* Eyes */}
        {currentEmotion === "thinking" ? (
          <>
            <line x1="80" y1="80" x2="88" y2="85" stroke={baseColor} strokeWidth="3" strokeLinecap="round" />
            <line x1="88" y1="80" x2="80" y2="85" stroke={baseColor} strokeWidth="3" strokeLinecap="round" />
            <line x1="112" y1="80" x2="120" y2="85" stroke={baseColor} strokeWidth="3" strokeLinecap="round" />
            <line x1="120" y1="80" x2="112" y2="85" stroke={baseColor} strokeWidth="3" strokeLinecap="round" />
          </>
        ) : (
          <>
            <circle cx="85" cy="82" r="6" fill={baseColor}>
              {isSpeaking && (
                <animate
                  attributeName="r"
                  values="6;4;6"
                  dur="0.5s"
                  repeatCount="indefinite"
                />
              )}
            </circle>
            <circle cx="115" cy="82" r="6" fill={baseColor}>
              {isSpeaking && (
                <animate
                  attributeName="r"
                  values="6;4;6"
                  dur="0.5s"
                  repeatCount="indefinite"
                />
              )}
            </circle>
          </>
        )}
        
        {/* Mouth based on emotion */}
        {currentEmotion === "happy" && (
          <path
            d="M 80 100 Q 100 115 120 100"
            stroke={baseColor}
            strokeWidth="3"
            fill="none"
            strokeLinecap="round"
          />
        )}
        {currentEmotion === "neutral" && (
          <line x1="85" y1="105" x2="115" y2="105" stroke={baseColor} strokeWidth="3" strokeLinecap="round" />
        )}
        {currentEmotion === "thinking" && (
          <circle cx="100" cy="105" r="3" fill={baseColor} />
        )}
        {currentEmotion === "encouraging" && (
          <path
            d="M 80 105 Q 100 120 120 105"
            stroke={baseColor}
            strokeWidth="3"
            fill="none"
            strokeLinecap="round"
          />
        )}
        {currentEmotion === "concerned" && (
          <path
            d="M 80 110 Q 100 100 120 110"
            stroke={baseColor}
            strokeWidth="3"
            fill="none"
            strokeLinecap="round"
          />
        )}
        
        {/* Speaking indicator */}
        {isSpeaking && (
          <g>
            <circle cx="140" cy="70" r="3" fill={accentColor}>
              <animate attributeName="opacity" values="1;0.3;1" dur="0.6s" repeatCount="indefinite" />
            </circle>
            <circle cx="150" cy="70" r="3" fill={accentColor}>
              <animate attributeName="opacity" values="0.3;1;0.3" dur="0.6s" repeatCount="indefinite" />
            </circle>
            <circle cx="160" cy="70" r="3" fill={accentColor}>
              <animate attributeName="opacity" values="1;0.3;1" dur="0.6s" repeatCount="indefinite" />
            </circle>
          </g>
        )}
        
        {/* Medical symbol */}
        <g transform="translate(100, 140)">
          <rect x="-3" y="-12" width="6" height="24" fill="white" />
          <rect x="-12" y="-3" width="24" height="6" fill="white" />
        </g>
      </svg>
    );
  };

  return (
    <div className="flex flex-col items-center space-y-4">
      <div className="relative">
        <div className="w-48 h-48">
          {getCharacterSVG()}
        </div>
        
        {/* Voice control button */}
        <Button
          size="sm"
          variant="outline"
          className="absolute -bottom-2 -right-2 rounded-full w-10 h-10 p-0"
          onClick={toggleVoice}
        >
          {isVoiceEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
        </Button>
      </div>
      
      {/* Character name */}
      <div className="text-center">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">Dr. AI Mentor</h3>
        <p className="text-sm text-gray-600 dark:text-gray-400">Your Medical Learning Guide</p>
      </div>
    </div>
  );
}

export interface VoiceInputProps {
  onTranscript: (text: string) => void;
  isActive?: boolean;
}

export function VoiceInput({ onTranscript, isActive = false }: VoiceInputProps) {
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState("");
  const recognitionRef = useRef<any>(null);

  useEffect(() => {
    if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
      const SpeechRecognition = (window as any).webkitSpeechRecognition || (window as any).SpeechRecognition;
      recognitionRef.current = new SpeechRecognition();
      recognitionRef.current.continuous = true;
      recognitionRef.current.interimResults = true;

      recognitionRef.current.onresult = (event: any) => {
        let interimTranscript = '';
        let finalTranscript = '';

        for (let i = event.resultIndex; i < event.results.length; i++) {
          const transcript = event.results[i][0].transcript;
          if (event.results[i].isFinal) {
            finalTranscript += transcript + ' ';
          } else {
            interimTranscript += transcript;
          }
        }

        setTranscript(finalTranscript || interimTranscript);
        
        if (finalTranscript) {
          onTranscript(finalTranscript.trim());
          setTranscript("");
        }
      };

      recognitionRef.current.onerror = (event: any) => {
        console.error('Speech recognition error:', event.error);
        setIsListening(false);
      };

      recognitionRef.current.onend = () => {
        setIsListening(false);
      };
    }

    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.stop();
      }
    };
  }, [onTranscript]);

  const toggleListening = () => {
    if (!recognitionRef.current) {
      alert('Speech recognition is not supported in your browser. Please use Chrome or Edge.');
      return;
    }

    if (isListening) {
      recognitionRef.current.stop();
      setIsListening(false);
    } else {
      recognitionRef.current.start();
      setIsListening(true);
    }
  };

  if (!isActive) return null;

  return (
    <div className="flex items-center space-x-2">
      <Button
        onClick={toggleListening}
        variant={isListening ? "destructive" : "outline"}
        size="sm"
        className="gap-2"
      >
        {isListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
        {isListening ? "Stop" : "Speak"}
      </Button>
      {transcript && (
        <span className="text-sm text-gray-600 dark:text-gray-400 italic">
          {transcript}
        </span>
      )}
    </div>
  );
}