import { SEO } from "@/components/SEO";
import { Navigation } from "@/components/Navigation";
import { useState, useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Brain, Send, Sparkles, BookOpen, Activity, TrendingUp, Loader2 } from "lucide-react";
import Link from "next/link";
import { api } from "@/lib/api";
import type { Message } from "@/lib/api";

interface MessageWithTimestamp extends Message {
  timestamp?: string;
}

export default function TutorPage() {
  const [messages, setMessages] = useState<MessageWithTimestamp[]>([
    {
      role: "assistant",
      content: "Hello! I'm your AI medical tutor powered by the DrZero self-evolving framework. I use multi-hop reasoning to help you master complex medical concepts.\n\nI can help you with:\n📚 Medical concepts and pathophysiology\n🏥 Clinical case analysis\n💊 Pharmacology and treatment\n🧬 Diagnostic reasoning\n📝 USMLE-style questions\n\nWhat would you like to learn about today?",
      timestamp: new Date().toISOString()
    }
  ]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [stats, setStats] = useState({
    sessionsToday: 3,
    topicsMastered: 12,
    currentLevel: "Intermediate",
    questionsAnswered: 45
  });
  
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSend = async () => {
    if (!input.trim() || isLoading) return;

    const userMessage: MessageWithTimestamp = { 
      role: "user", 
      content: input,
      timestamp: new Date().toISOString()
    };
    
    setMessages(prev => [...prev, userMessage]);
    setInput("");
    setIsLoading(true);

    try {
      // Call the medical API
      const response = await api.chatWithTutor(messages.filter(m => !m.timestamp).map(m => ({ role: m.role, content: m.content })));
      
      const aiResponse: MessageWithTimestamp = {
        role: "assistant",
        content: response.response,
        timestamp: new Date().toISOString()
      };
      
      setMessages(prev => [...prev, aiResponse]);
      
      // Update stats
      setStats(prev => ({
        ...prev,
        questionsAnswered: prev.questionsAnswered + 1
      }));
    } catch (error) {
      console.error("Error sending message:", error);
      const errorMessage: MessageWithTimestamp = {
        role: "assistant",
        content: "I apologize, but I encountered an error. Please try again.",
        timestamp: new Date().toISOString()
      };
      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleQuickAction = (question: string) => {
    setInput(question);
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <>
      <SEO 
        title="AI Medical Tutor - Interactive Learning"
        description="Chat with your AI medical tutor for personalized learning, case discussions, and exam preparation powered by DrZero framework."
      />
      
      <Navigation />

      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-indigo-50 pt-20">
        <div className="container mx-auto px-4 py-8 max-w-7xl">
          {/* Header */}
          <div className="mb-6 flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold flex items-center gap-3">
                <Brain className="w-8 h-8 text-blue-600" />
                AI Medical Tutor
              </h1>
              <p className="text-gray-600 mt-1">Multi-hop reasoning • Adaptive difficulty • Self-evolving curriculum</p>
            </div>
            <div className="flex gap-3">
              <Link href="/dashboard">
                <Button variant="outline">
                  <TrendingUp className="w-4 h-4 mr-2" />
                  Dashboard
                </Button>
              </Link>
              <Link href="/">
                <Button variant="outline">Back to Home</Button>
              </Link>
            </div>
          </div>

          <div className="grid lg:grid-cols-3 gap-6">
            {/* Chat Interface */}
            <div className="lg:col-span-2">
              <Card className="h-[calc(100vh-200px)] flex flex-col">
                <CardHeader className="border-b bg-gradient-to-r from-blue-50 to-indigo-50">
                  <CardTitle className="flex items-center gap-2">
                    <Sparkles className="w-5 h-5 text-blue-600" />
                    Interactive Learning Session
                    <Badge variant="secondary" className="ml-auto">
                      {stats.questionsAnswered} questions
                    </Badge>
                  </CardTitle>
                </CardHeader>
                <CardContent className="flex-1 overflow-y-auto p-6 space-y-4">
                  {messages.map((msg, idx) => (
                    <div
                      key={idx}
                      className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}
                    >
                      <div
                        className={`max-w-[85%] rounded-2xl px-4 py-3 ${
                          msg.role === "user"
                            ? "bg-blue-600 text-white"
                            : "bg-white border-2 border-gray-100 text-gray-900"
                        }`}
                      >
                        {msg.role === "assistant" && (
                          <div className="flex items-center gap-2 mb-2">
                            <Brain className="w-4 h-4 text-blue-600" />
                            <span className="text-xs font-semibold text-blue-600">DrZero AI</span>
                          </div>
                        )}
                        <p className="whitespace-pre-wrap text-sm leading-relaxed">{msg.content}</p>
                        {msg.timestamp && (
                          <span className="text-xs opacity-70 mt-2 block">
                            {new Date(msg.timestamp).toLocaleTimeString()}
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                  {isLoading && (
                    <div className="flex justify-start">
                      <div className="bg-white border-2 border-gray-100 rounded-2xl px-4 py-3">
                        <div className="flex items-center gap-2">
                          <Loader2 className="w-4 h-4 animate-spin text-blue-600" />
                          <span className="text-sm text-gray-600">Thinking...</span>
                        </div>
                      </div>
                    </div>
                  )}
                  <div ref={messagesEndRef} />
                </CardContent>
                <div className="border-t p-4 bg-gray-50">
                  <div className="flex gap-2">
                    <Input
                      value={input}
                      onChange={(e) => setInput(e.target.value)}
                      onKeyDown={handleKeyPress}
                      placeholder="Ask about medical concepts, request cases, or take a quiz..."
                      className="flex-1"
                      disabled={isLoading}
                    />
                    <Button onClick={handleSend} disabled={isLoading || !input.trim()}>
                      {isLoading ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Send className="w-4 h-4" />
                      )}
                    </Button>
                  </div>
                  <p className="text-xs text-gray-500 mt-2">
                    Press Enter to send • Shift+Enter for new line
                  </p>
                </div>
              </Card>
            </div>

            {/* Sidebar */}
            <div className="space-y-4">
              {/* Quick Actions */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Quick Actions</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  <Button
                    variant="outline"
                    className="w-full justify-start"
                    onClick={() => handleQuickAction("Explain the pathophysiology of heart failure with multi-hop reasoning")}
                  >
                    <Brain className="w-4 h-4 mr-2" />
                    Learn a Concept
                  </Button>
                  <Button
                    variant="outline"
                    className="w-full justify-start"
                    onClick={() => handleQuickAction("Give me a complex clinical case about acute chest pain requiring 3-hop diagnosis")}
                  >
                    <Activity className="w-4 h-4 mr-2" />
                    Practice Case
                  </Button>
                  <Button
                    variant="outline"
                    className="w-full justify-start"
                    onClick={() => handleQuickAction("Quiz me on cardiology with adaptive difficulty")}
                  >
                    <BookOpen className="w-4 h-4 mr-2" />
                    Take a Quiz
                  </Button>
                </CardContent>
              </Card>

              {/* Popular Topics */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Popular Topics</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  {[
                    "Cardiovascular System",
                    "Respiratory Disorders",
                    "Pharmacology",
                    "Infectious Diseases",
                    "Neurology",
                    "Endocrinology",
                    "Gastroenterology"
                  ].map((topic) => (
                    <Button
                      key={topic}
                      variant="ghost"
                      size="sm"
                      className="w-full justify-start text-sm"
                      onClick={() => handleQuickAction(`Teach me about ${topic} using multi-hop examples`)}
                    >
                      {topic}
                    </Button>
                  ))}
                </CardContent>
              </Card>

              {/* Session Stats */}
              <Card className="bg-gradient-to-br from-blue-50 to-indigo-50">
                <CardHeader>
                  <CardTitle className="text-lg">Session Stats</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div>
                    <p className="text-sm text-gray-600">Questions Answered</p>
                    <p className="text-2xl font-bold text-blue-600">{stats.questionsAnswered}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">Sessions Today</p>
                    <p className="text-2xl font-bold text-indigo-600">{stats.sessionsToday}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">Current Level</p>
                    <Badge variant="secondary" className="text-sm">
                      {stats.currentLevel}
                    </Badge>
                  </div>
                </CardContent>
              </Card>

              {/* DrZero Info */}
              <Card className="border-2 border-blue-200">
                <CardHeader>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <Sparkles className="w-5 h-5 text-blue-600" />
                    DrZero Framework
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-gray-700">
                    This AI tutor uses self-evolving algorithms to adapt to your learning style. 
                    Questions automatically adjust in difficulty based on your performance.
                  </p>
                  <div className="mt-3 space-y-1 text-xs text-gray-600">
                    <p>✓ Multi-hop reasoning</p>
                    <p>✓ Adaptive difficulty</p>
                    <p>✓ Personalized curriculum</p>
                    <p>✓ Performance tracking</p>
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