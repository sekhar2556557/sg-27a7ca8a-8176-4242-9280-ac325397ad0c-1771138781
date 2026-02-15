import { SEO } from "@/components/SEO";
import { Navigation } from "@/components/Navigation";
import { useState, useRef, useEffect, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Mic, MicOff, Volume2, VolumeX, Phone, PhoneOff, MessageSquare, Activity } from "lucide-react";
import { AICharacter } from "@/components/AICharacter";
import { api } from "@/lib/api";
import { useToast } from "@/hooks/use-toast";

export default function VoicePage() {
  const { toast } = useToast();
  const [isConnected, setIsConnected] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [aiResponse, setAiResponse] = useState("");
  const [emotion, setEmotion] = useState<"neutral" | "happy" | "thinking" | "encouraging" | "concerned">("neutral");
  const [conversation, setConversation] = useState<Array<{ role: "user" | "assistant"; content: string }>>([]);
  const [useVoiceOutput, setUseVoiceOutput] = useState(true);
  
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const wsRef = useRef<WebSocket | null>(null);

  const connectVoice = useCallback(() => {
    const userId = "user_" + Math.random().toString(36).substr(2, 9);
    
    try {
      api.connectVoice(
        userId,
        (data) => {
          setAiResponse(data.ai_response);
          setEmotion(data.emotion);
          setIsSpeaking(true);
          setConversation(prev => [...prev, { role: "assistant", content: data.ai_response }]);
          
          if (useVoiceOutput && 'speechSynthesis' in window) {
            const utterance = new SpeechSynthesisUtterance(data.ai_response);
            utterance.rate = 1.0;
            utterance.pitch = 1.0;
            utterance.onend = () => setIsSpeaking(false);
            window.speechSynthesis.speak(utterance);
          } else {
            setTimeout(() => setIsSpeaking(false), 2000);
          }
        },
        (error) => {
          toast({
            title: "Connection Error",
            description: error.message,
            variant: "destructive",
          });
          setIsConnected(false);
        }
      );
      
      setIsConnected(true);
      toast({
        title: "Connected",
        description: "Voice chat is now active",
      });
    } catch (error) {
      toast({
        title: "Connection Failed",
        description: "Could not connect to voice service",
        variant: "destructive",
      });
    }
  }, [toast, useVoiceOutput]);

  const disconnectVoice = () => {
    api.disconnectVoice();
    setIsConnected(false);
    setIsRecording(false);
    setIsSpeaking(false);
    toast({
      title: "Disconnected",
      description: "Voice chat ended",
    });
  };

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      audioChunksRef.current = [];

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = async () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/wav' });
        const reader = new FileReader();
        reader.onloadend = () => {
          const base64Audio = (reader.result as string).split(',')[1];
          api.sendVoiceMessage(base64Audio);
        };
        reader.readAsDataURL(audioBlob);
        
        stream.getTracks().forEach(track => track.stop());
      };

      mediaRecorder.start();
      setIsRecording(true);
      
      // Auto-stop after 10 seconds
      setTimeout(() => {
        if (mediaRecorder.state === 'recording') {
          stopRecording();
        }
      }, 10000);
      
    } catch (error) {
      toast({
        title: "Microphone Error",
        description: "Please allow microphone access",
        variant: "destructive",
      });
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
  };

  const handleTextSubmit = () => {
    if (!transcript.trim()) return;
    
    setConversation(prev => [...prev, { role: "user", content: transcript }]);
    api.sendVoiceText(transcript);
    setTranscript("");
  };

  const getEmotionLabel = () => {
    const labels = {
      neutral: "Neutral",
      happy: "Happy",
      thinking: "Thinking",
      encouraging: "Encouraging",
      concerned: "Concerned"
    };
    return labels[emotion];
  };

  return (
    <>
      <SEO title="Voice AI Tutor | MedAI Tutor" description="Real-time voice conversations with AI medical tutor" />
      <Navigation />
      <div className="container mx-auto px-4 py-8">
        <div className="max-w-4xl mx-auto space-y-6">
          <div className="text-center space-y-2">
            <h1 className="text-3xl font-bold">Voice AI Tutor</h1>
            <p className="text-muted-foreground">Have natural voice conversations with your AI medical tutor</p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-1">
              <Card className="h-full">
                <CardContent className="p-6">
                  <div className="flex flex-col items-center space-y-4">
                    <AICharacter 
                      emotion={emotion} 
                      isSpeaking={isSpeaking}
                      size="lg"
                    />
                    
                    <Badge variant={isConnected ? "default" : "secondary"} className="text-sm">
                      {isConnected ? "Connected" : "Disconnected"}
                    </Badge>
                    
                    {isConnected && (
                      <Badge variant="outline" className="text-xs">
                        {getEmotionLabel()}
                      </Badge>
                    )}
                    
                    <div className="flex gap-2">
                      {!isConnected ? (
                        <Button onClick={connectVoice} className="w-full">
                          <Phone className="mr-2 h-4 w-4" />
                          Connect
                        </Button>
                      ) : (
                        <Button onClick={disconnectVoice} variant="destructive" className="w-full">
                          <PhoneOff className="mr-2 h-4 w-4" />
                          Disconnect
                        </Button>
                      )}
                    </div>
                    
                    {isConnected && (
                      <div className="flex gap-2 w-full">
                        <Button
                          variant={useVoiceOutput ? "default" : "outline"}
                          size="sm"
                          onClick={() => setUseVoiceOutput(!useVoiceOutput)}
                          className="flex-1"
                        >
                          {useVoiceOutput ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
                        </Button>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            </div>

            <div className="lg:col-span-2 space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <MessageSquare className="h-5 w-5" />
                    Conversation
                  </CardTitle>
                  <CardDescription>
                    {isConnected ? "Speak or type your medical question" : "Connect to start conversation"}
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="h-64 overflow-y-auto border rounded-lg p-4 space-y-3 bg-muted/50">
                    {conversation.length === 0 ? (
                      <p className="text-center text-muted-foreground text-sm">
                        No messages yet. Start the conversation!
                      </p>
                    ) : (
                      conversation.map((msg, index) => (
                        <div
                          key={index}
                          className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}
                        >
                          <div
                            className={`max-w-[80%] px-4 py-2 rounded-lg ${
                              msg.role === "user"
                                ? "bg-primary text-primary-foreground"
                                : "bg-secondary"
                            }`}
                          >
                            {msg.content}
                          </div>
                        </div>
                      ))
                    )}
                    {isRecording && (
                      <div className="flex justify-center">
                        <Badge variant="secondary" className="animate-pulse">
                          <Activity className="mr-2 h-3 w-3" />
                          Recording...
                        </Badge>
                      </div>
                    )}
                    {isSpeaking && (
                      <div className="flex justify-center">
                        <Badge variant="default" className="animate-pulse">
                          <Volume2 className="mr-2 h-3 w-3" />
                          Speaking...
                        </Badge>
                      </div>
                    )}
                  </div>

                  {isConnected && (
                    <div className="flex gap-2">
                      <input
                        type="text"
                        className="flex-1 p-2 border rounded-lg"
                        placeholder="Type your question..."
                        value={transcript}
                        onChange={(e) => setTranscript(e.target.value)}
                        onKeyPress={(e) => e.key === 'Enter' && handleTextSubmit()}
                      />
                      <Button 
                        onClick={handleTextSubmit} 
                        disabled={!transcript.trim()}
                      >
                        Send
                      </Button>
                      <Button
                        variant={isRecording ? "destructive" : "default"}
                        onClick={isRecording ? stopRecording : startRecording}
                        disabled={!isConnected}
                      >
                        {isRecording ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
                      </Button>
                    </div>
                  )}
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Quick Topics</CardTitle>
                  <CardDescription>Try asking about these medical topics</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="flex flex-wrap gap-2">
                    {[
                      "Cardiac arrest management",
                      "Diabetes treatment guidelines",
                      "Stroke assessment",
                      "Antibiotic selection",
                      "Pain management",
                      "Hypertension therapy"
                    ].map((topic) => (
                      <Button
                        key={topic}
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setTranscript(topic);
                          if (isConnected) {
                            setConversation(prev => [...prev, { role: "user", content: topic }]);
                            api.sendVoiceText(topic);
                            setTranscript("");
                          }
                        }}
                      >
                        {topic}
                      </Button>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}