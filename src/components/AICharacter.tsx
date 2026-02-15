import { useState, useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Volume2, VolumeX, Mic, MicOff } from "lucide-react";

export interface AICharacterProps {
  message?: string;
  emotion?: "neutral" | "happy" | "thinking" | "encouraging" | "explaining" | "concerned";
  isSpeaking?: boolean;
  onSpeechComplete?: () => void;
  onVoiceInput?: (text: string) => void;
}

export function AICharacter({ 
  message, 
  emotion = "neutral", 
  isSpeaking: externalIsSpeaking,
  onSpeechComplete 
}: AICharacterProps) {
  const [internalIsSpeaking, setInternalIsSpeaking] = useState(false);
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [lipSyncPhase, setLipSyncPhase] = useState(0);
  const [blinkState, setBlinkState] = useState(false);
  const [headTilt, setHeadTilt] = useState(0);
  
  const speechSynthesisRef = useRef<SpeechSynthesisUtterance | null>(null);
  const lipSyncIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const blinkIntervalRef = useRef<NodeJS.Timeout | null>(null);

  const isSpeaking = externalIsSpeaking || internalIsSpeaking;

  // Natural blinking animation
  useEffect(() => {
    const blink = () => {
      setBlinkState(true);
      setTimeout(() => setBlinkState(false), 150);
    };

    blinkIntervalRef.current = setInterval(() => {
      if (Math.random() > 0.7) {
        blink();
      }
    }, 3000);

    return () => {
      if (blinkIntervalRef.current) {
        clearInterval(blinkIntervalRef.current);
      }
    };
  }, []);

  // Subtle head movements
  useEffect(() => {
    const moveHead = () => {
      setHeadTilt(Math.sin(Date.now() / 2000) * 2);
    };

    const interval = setInterval(moveHead, 50);
    return () => clearInterval(interval);
  }, []);

  // Speak message with lip sync
  useEffect(() => {
    if (message && voiceEnabled && externalIsSpeaking) {
      speakMessage(message);
    } else if (!externalIsSpeaking) {
      window.speechSynthesis.cancel();
      stopLipSync();
      setInternalIsSpeaking(false);
    }
  }, [message, voiceEnabled, externalIsSpeaking]);

  const speakMessage = (text: string) => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      // Cancel any ongoing speech
      window.speechSynthesis.cancel();

      const utterance = new SpeechSynthesisUtterance(text);
      
      // Select a natural female voice
      const voices = window.speechSynthesis.getVoices();
      const femaleVoice = voices.find(voice => 
        voice.name.includes('Female') || 
        voice.name.includes('Samantha') ||
        voice.name.includes('Victoria') ||
        voice.name.includes('Karen') ||
        voice.name.includes('Zira') ||
        (voice.name.includes('Google') && voice.name.includes('US'))
      ) || voices.find(voice => voice.lang.startsWith('en'));

      if (femaleVoice) {
        utterance.voice = femaleVoice;
      }

      utterance.rate = 0.95;
      utterance.pitch = 1.1;
      utterance.volume = 1.0;

      utterance.onstart = () => {
        setInternalIsSpeaking(true);
        startLipSync();
      };

      utterance.onend = () => {
        setInternalIsSpeaking(false);
        stopLipSync();
        onSpeechComplete?.();
      };

      speechSynthesisRef.current = utterance;
      window.speechSynthesis.speak(utterance);
    }
  };

  const startLipSync = () => {
    lipSyncIntervalRef.current = setInterval(() => {
      setLipSyncPhase(prev => (prev + 1) % 8);
    }, 100);
  };

  const stopLipSync = () => {
    if (lipSyncIntervalRef.current) {
      clearInterval(lipSyncIntervalRef.current);
      setLipSyncPhase(0);
    }
  };

  const toggleVoice = () => {
    if (isSpeaking) {
      window.speechSynthesis.cancel();
      stopLipSync();
      setInternalIsSpeaking(false);
    }
    setVoiceEnabled(!voiceEnabled);
  };

  // Get mouth shape based on lip sync phase
  const getMouthPath = () => {
    if (!isSpeaking) {
      return "M 40 55 Q 50 58 60 55"; // Closed mouth
    }
    
    const shapes = [
      "M 40 55 Q 50 60 60 55", // Open
      "M 40 55 Q 50 62 60 55", // More open
      "M 40 55 Q 50 58 60 55", // Closing
      "M 40 55 Q 50 56 60 55", // Almost closed
      "M 40 55 Q 50 60 60 55", // Open again
      "M 40 55 Q 50 63 60 55", // Wide open
      "M 40 55 Q 50 59 60 55", // Medium
      "M 40 55 Q 50 56 60 55", // Closing
    ];
    
    return shapes[lipSyncPhase];
  };

  // Get eye state based on emotion and blinking
  const getEyeState = () => {
    if (blinkState) {
      return { leftY: 35, rightY: 35, height: 2 };
    }
    
    switch (emotion) {
      case "happy":
        return { leftY: 34, rightY: 34, height: 8 };
      case "thinking":
        return { leftY: 33, rightY: 35, height: 6 };
      case "encouraging":
        return { leftY: 33, rightY: 33, height: 9 };
      case "concerned":
        return { leftY: 32, rightY: 32, height: 7 };
      default:
        return { leftY: 34, rightY: 34, height: 7 };
    }
  };

  const eyeState = getEyeState();

  return (
    <div className="flex flex-col items-center space-y-4">
      {/* Realistic Human Avatar */}
      <div className="relative">
        <svg
          width="200"
          height="280"
          viewBox="0 0 100 140"
          className="drop-shadow-2xl"
          style={{ transform: `rotate(${headTilt}deg)` }}
        >
          {/* Background glow */}
          <defs>
            <radialGradient id="glow" cx="50%" cy="40%">
              <stop offset="0%" stopColor="#60A5FA" stopOpacity="0.3" />
              <stop offset="100%" stopColor="#60A5FA" stopOpacity="0" />
            </radialGradient>
            
            <linearGradient id="skinTone" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#FFD4B2" />
              <stop offset="100%" stopColor="#FFCBA4" />
            </linearGradient>
            
            <linearGradient id="hairShine" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#4A3728" />
              <stop offset="50%" stopColor="#3D2817" />
              <stop offset="100%" stopColor="#2A1810" />
            </linearGradient>

            <filter id="shadow">
              <feDropShadow dx="0" dy="2" stdDeviation="2" floodOpacity="0.3"/>
            </filter>
          </defs>

          {isSpeaking && (
            <circle cx="50" cy="50" r="45" fill="url(#glow)" className="animate-pulse" />
          )}

          {/* Neck and shoulders */}
          <path
            d="M 35 85 L 30 110 L 20 130 L 80 130 L 70 110 L 65 85 Z"
            fill="#E8E8E8"
            filter="url(#shadow)"
          />

          {/* Lab coat collar */}
          <path
            d="M 30 90 L 28 100 L 32 105 L 50 95 L 68 105 L 72 100 L 70 90 Z"
            fill="white"
            stroke="#D1D1D1"
            strokeWidth="0.5"
          />

          {/* Stethoscope */}
          <circle cx="38" cy="115" r="3" fill="#2563EB" stroke="#1E40AF" strokeWidth="1" />
          <path
            d="M 38 112 Q 35 105 35 95"
            stroke="#2563EB"
            strokeWidth="1.5"
            fill="none"
          />

          {/* Hair - long and professional */}
          <ellipse cx="50" cy="25" rx="28" ry="32" fill="url(#hairShine)" />
          <path
            d="M 25 30 Q 20 50 22 70 L 28 72 Q 26 50 28 35 Z"
            fill="url(#hairShine)"
          />
          <path
            d="M 75 30 Q 80 50 78 70 L 72 72 Q 74 50 72 35 Z"
            fill="url(#hairShine)"
          />

          {/* Face */}
          <ellipse cx="50" cy="50" rx="22" ry="26" fill="url(#skinTone)" filter="url(#shadow)" />

          {/* Ears */}
          <ellipse cx="28" cy="50" rx="4" ry="6" fill="#FFCBA4" />
          <ellipse cx="72" cy="50" rx="4" ry="6" fill="#FFCBA4" />

          {/* Eyebrows */}
          <path
            d={emotion === "thinking" ? "M 35 32 Q 38 30 42 31" : emotion === "concerned" ? "M 35 30 Q 38 29 42 30" : "M 35 32 Q 38 31 42 32"}
            stroke="#3D2817"
            strokeWidth="2"
            fill="none"
            strokeLinecap="round"
          />
          <path
            d={emotion === "thinking" ? "M 58 31 Q 62 30 65 32" : emotion === "concerned" ? "M 58 30 Q 62 29 65 30" : "M 58 32 Q 62 31 65 32"}
            stroke="#3D2817"
            strokeWidth="2"
            fill="none"
            strokeLinecap="round"
          />

          {/* Eyes with realistic details */}
          <ellipse 
            cx="38" 
            cy={eyeState.leftY} 
            rx="5" 
            ry={eyeState.height} 
            fill="white" 
          />
          <circle cx="38" cy="36" r="3" fill="#4A3728" />
          <circle cx="39" cy="35" r="1.5" fill="black" />
          <circle cx="39.5" cy="34.5" r="0.7" fill="white" />

          <ellipse 
            cx="62" 
            cy={eyeState.rightY} 
            rx="5" 
            ry={eyeState.height} 
            fill="white" 
          />
          <circle cx="62" cy="36" r="3" fill="#4A3728" />
          <circle cx="63" cy="35" r="1.5" fill="black" />
          <circle cx="63.5" cy="34.5" r="0.7" fill="white" />

          {/* Nose */}
          <path
            d="M 50 45 L 48 50 M 50 45 L 52 50"
            stroke="#FFCBA4"
            strokeWidth="1"
            fill="none"
            opacity="0.6"
          />

          {/* Mouth with lip sync */}
          <path
            d={getMouthPath()}
            stroke="#C97B7B"
            strokeWidth="2"
            fill={isSpeaking && lipSyncPhase > 3 ? "#FFE5E5" : "none"}
            strokeLinecap="round"
          />

          {/* Smile lines when happy */}
          {emotion === "happy" && (
            <>
              <path d="M 36 56 Q 38 58 40 56" stroke="#FFD4B2" strokeWidth="0.5" fill="none" opacity="0.5" />
              <path d="M 60 56 Q 62 58 64 56" stroke="#FFD4B2" strokeWidth="0.5" fill="none" opacity="0.5" />
            </>
          )}

          {/* Cheek blush when encouraging or happy */}
          {(emotion === "encouraging" || emotion === "happy") && (
            <>
              <ellipse cx="33" cy="52" rx="6" ry="4" fill="#FFB3BA" opacity="0.3" />
              <ellipse cx="67" cy="52" rx="6" ry="4" fill="#FFB3BA" opacity="0.3" />
            </>
          )}

          {/* Name tag */}
          <rect x="40" y="100" width="20" height="8" rx="1" fill="white" stroke="#2563EB" strokeWidth="0.5" />
          <text x="50" y="105" fontSize="3" fill="#2563EB" textAnchor="middle" fontWeight="bold">
            Dr. AI
          </text>
        </svg>

        {/* Speaking indicator */}
        {isSpeaking && (
          <div className="absolute -bottom-2 left-1/2 transform -translate-x-1/2 flex space-x-1">
            <div className="w-2 h-2 bg-blue-500 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></div>
            <div className="w-2 h-2 bg-blue-500 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></div>
            <div className="w-2 h-2 bg-blue-500 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></div>
          </div>
        )}
      </div>

      {/* Controls */}
      <div className="flex space-x-2">
        <Button
          variant="outline"
          size="sm"
          onClick={toggleVoice}
          className={voiceEnabled ? "bg-blue-50 dark:bg-blue-950" : ""}
        >
          {voiceEnabled ? <Volume2 className="h-4 w-4 mr-1" /> : <VolumeX className="h-4 w-4 mr-1" />}
          {voiceEnabled ? "Voice On" : "Voice Off"}
        </Button>
      </div>
    </div>
  );
}

// Separate component for Voice Input handling
export function VoiceInput({ onTranscript, isActive }: { onTranscript: (text: string) => void, isActive: boolean }) {
  const recognitionRef = useRef<any>(null);
  const [isListening, setIsListening] = useState(false);
  const [interimTranscript, setInterimTranscript] = useState("");

  useEffect(() => {
    if (typeof window !== 'undefined' && 'webkitSpeechRecognition' in window) {
      const SpeechRecognition = (window as any).webkitSpeechRecognition;
      recognitionRef.current = new SpeechRecognition();
      recognitionRef.current.continuous = true;
      recognitionRef.current.interimResults = true;

      recognitionRef.current.onresult = (event: any) => {
        const current = event.resultIndex;
        const transcriptText = event.results[current][0].transcript;
        
        if (event.results[current].isFinal) {
          onTranscript(transcriptText);
          setInterimTranscript("");
        } else {
          setInterimTranscript(transcriptText);
        }
      };

      recognitionRef.current.onerror = (event: any) => {
        console.error("Speech recognition error:", event.error);
        setIsListening(false);
      };

      recognitionRef.current.onend = () => {
        // Auto-restart if should be active
        if (isActive && !isListening) {
          try {
            recognitionRef.current.start();
          } catch (e) {
            // Ignore if already started
          }
        } else {
          setIsListening(false);
        }
      };
    }

    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.stop();
      }
    };
  }, [onTranscript]);

  useEffect(() => {
    if (isActive) {
      try {
        recognitionRef.current?.start();
        setIsListening(true);
      } catch (e) {
        // Already started
      }
    } else {
      recognitionRef.current?.stop();
      setIsListening(false);
    }
  }, [isActive]);

  if (!isActive) return null;

  return (
    <div className="flex items-center gap-2 text-sm text-blue-600 animate-pulse">
      <Mic className="h-4 w-4" />
      <span>Listening... {interimTranscript}</span>
    </div>
  );
}