import { SEO } from "@/components/SEO";
import { Navigation } from "@/components/Navigation";
import { useState, useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { AICharacter } from "@/components/AICharacter";
import { api, RLRecommendation, TrainingStats, KnowledgeState, CurriculumPhase } from "@/lib/api";
import { useToast } from "@/hooks/use-toast";
import { Brain, Target, Clock, RotateCcw, Play, Lightbulb, Send, Sparkles, TrendingUp, BookOpen, Award } from "lucide-react";

export default function TrainingPage() {
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(false);
  const [userId, setUserId] = useState<string>("demo-user");
  const [currentQuestion, setCurrentQuestion] = useState<string>("");
  const [userAnswer, setUserAnswer] = useState("");
  const [feedback, setFeedback] = useState<string>("");
  const [isCorrect, setIsCorrect] = useState<boolean | null>(null);
  const [hintsUsed, setHintsUsed] = useState(0);
  const [showHint, setShowHint] = useState(false);
  const [recommendation, setRecommendation] = useState<RLRecommendation | null>(null);
  const [stats, setStats] = useState<TrainingStats | null>(null);
  const [knowledgeState, setKnowledgeState] = useState<KnowledgeState | null>(null);
  const [curriculumPhase, setCurriculumPhase] = useState<CurriculumPhase | null>(null);
  const [sessionTime, setSessionTime] = useState(0);
  const [isSessionActive, setIsSessionActive] = useState(false);
  const [emotion, setEmotion] = useState<"neutral" | "happy" | "thinking" | "encouraging" | "concerned">("neutral");
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [sessionStats, setSessionStats] = useState({
    questionsAnswered: 0,
    correctAnswers: 0,
    averageTime: 0,
  });
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  const loadInitialData = async (uid: string) => {
    try {
      await Promise.all([
        loadStats(),
        loadKnowledgeState(),
        loadCurriculum()
      ]);
    } catch (error) {
      console.error("Failed to load initial data:", error);
    }
  };

  useEffect(() => {
    const token = localStorage.getItem("access_token");
    const storedUserId = localStorage.getItem("user_id");
    
    // Use stored user ID or fallback to a default for demo
    const effectiveUserId = storedUserId || "demo-user";
    setUserId(effectiveUserId);
    
    loadInitialData(effectiveUserId);
  }, []);

  useEffect(() => {
    if (isSessionActive) {
      timerRef.current = setInterval(() => {
        setSessionTime((prev) => prev + 1);
      }, 1000);
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isSessionActive]);

  const loadStats = async () => {
    try {
      const data = await api.getTrainingStats();
      setStats(data);
    } catch (error) {
      console.error("Failed to load stats:", error);
    }
  };

  const loadKnowledgeState = async () => {
    try {
      const state = await api.getKnowledgeState();
      setKnowledgeState(state);
    } catch (error) {
      console.error("Failed to load knowledge state:", error);
    }
  };

  const loadCurriculum = async () => {
    try {
      const phase = await api.getCurrentCurriculumPhase();
      setCurriculumPhase(phase);
      setRecommendation({
        difficulty: phase.recommendedDifficulty,
        targetHops: phase.targetHops,
        message: phase.description,
        emotion: "neutral",
        algorithm: phase.rlAlgorithm
      });
    } catch (error) {
      console.error("Failed to load curriculum:", error);
    }
  };

  const generateQuestion = async () => {
    setIsLoading(true);
    try {
      const question = await api.generateQuestion(
        recommendation?.difficulty || "intermediate",
        recommendation?.targetHops || 2,
        undefined
      );
      setCurrentQuestion(question);
      setUserAnswer("");
      setFeedback("");
      setIsCorrect(null);
      setHintsUsed(0);
      setShowHint(false);
      setIsSessionActive(true);
      speakText(question);
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to generate question",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const submitAnswer = async () => {
    if (!userAnswer.trim()) return;
    setIsLoading(true);
    try {
      const result = await api.evaluateAnswer(currentQuestion, userAnswer);
      setFeedback(result.feedback);
      setIsCorrect(result.isCorrect);
      setSessionStats((prev) => ({
        questionsAnswered: prev.questionsAnswered + 1,
        correctAnswers: prev.correctAnswers + (result.isCorrect ? 1 : 0),
        averageTime: (prev.averageTime * prev.questionsAnswered + sessionTime) / (prev.questionsAnswered + 1),
      }));
      speakText(result.feedback);
      setEmotion(result.isCorrect ? "happy" : "encouraging");
      await loadStats();
      await loadKnowledgeState();
      await loadCurriculum();
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to evaluate answer",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const getHint = async () => {
    setIsLoading(true);
    try {
      const hint = await api.getHint(currentQuestion, hintsUsed);
      setFeedback(hint);
      setHintsUsed((prev) => prev + 1);
      setShowHint(true);
      speakText(hint);
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to get hint",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const speakText = (text: string) => {
    if ("speechSynthesis" in window) {
      setIsSpeaking(true);
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = 1;
      utterance.pitch = 1;
      utterance.onend = () => setIsSpeaking(false);
      window.speechSynthesis.speak(utterance);
    }
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, "0")}`;
  };

  const accuracy = sessionStats.questionsAnswered > 0
    ? (sessionStats.correctAnswers / sessionStats.questionsAnswered) * 100
    : 0;

  const getAlgorithmColor = (algorithm?: string) => {
    switch (algorithm) {
      case "ppo": return "bg-purple-500";
      case "sac": return "bg-indigo-500";
      case "dqn": return "bg-blue-500";
      default: return "bg-gray-500";
    }
  };

  return (
    <>
      <SEO title="AI Training | MedAI Tutor" description="Train with AI-powered adaptive learning" />
      <Navigation />
      <div className="container mx-auto px-4 py-8">
        <div className="max-w-7xl mx-auto space-y-6">
          <div className="text-center space-y-2">
            <h1 className="text-4xl font-bold tracking-tight">AI Training Session</h1>
            <p className="text-muted-foreground">Adaptive learning powered by DrZero RL Engine with PPO/SAC</p>
          </div>

          <div className="grid lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 space-y-6">
              <Card>
                <CardHeader className="flex flex-row items-center justify-between">
                  <div>
                    <CardTitle className="flex items-center gap-2">
                      <Brain className="h-5 w-5" />
                      Question
                    </CardTitle>
                    <CardDescription>
                      Difficulty: {recommendation?.difficulty || "adaptive"} | 
                      Reasoning Depth: {recommendation?.targetHops || 2} hops |
                      Algorithm: {recommendation?.algorithm?.toUpperCase() || "PPO"}
                    </CardDescription>
                  </div>
                  <div className="flex items-center gap-2">
                    <Clock className="h-4 w-4 text-muted-foreground" />
                    <span className="text-sm font-mono">{formatTime(sessionTime)}</span>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  {!currentQuestion ? (
                    <div className="text-center py-12">
                      <Brain className="h-16 w-16 mx-auto text-muted-foreground mb-4" />
                      <p className="text-muted-foreground mb-4">Ready to start your training session?</p>
                      <Button onClick={generateQuestion} size="lg" disabled={isLoading}>
                        <Play className="h-4 w-4 mr-2" />
                        {isLoading ? "Generating..." : "Start Training"}
                      </Button>
                    </div>
                  ) : (
                    <>
                      <div className="p-4 bg-muted rounded-lg">
                        <p className="text-lg leading-relaxed">{currentQuestion}</p>
                      </div>
                      <Textarea
                        placeholder="Type your answer here..."
                        value={userAnswer}
                        onChange={(e) => setUserAnswer(e.target.value)}
                        rows={4}
                        disabled={isLoading || isCorrect !== null}
                      />
                      <div className="flex gap-2">
                        <Button 
                          onClick={submitAnswer} 
                          disabled={!userAnswer.trim() || isLoading || isCorrect !== null}
                          className="flex-1"
                        >
                          <Send className="h-4 w-4 mr-2" />
                          Submit Answer
                        </Button>
                        <Button
                          variant="outline"
                          onClick={getHint}
                          disabled={isLoading || hintsUsed >= 3 || isCorrect !== null}
                        >
                          <Lightbulb className="h-4 w-4 mr-2" />
                          Hint ({3 - hintsUsed})
                        </Button>
                      </div>
                      {feedback && (
                        <div className={`p-4 rounded-lg ${isCorrect === true ? "bg-green-100" : isCorrect === false ? "bg-red-100" : "bg-blue-100"}`}>
                          <p className="text-sm font-medium mb-1">
                            {isCorrect === true ? "Correct!" : isCorrect === false ? "Incorrect" : "Hint"}
                          </p>
                          <p className="text-sm">{feedback}</p>
                        </div>
                      )}
                      <div className="flex justify-between">
                        <Button variant="ghost" onClick={generateQuestion} disabled={isLoading}>
                          <RotateCcw className="h-4 w-4 mr-2" />
                          Next Question
                        </Button>
                      </div>
                    </>
                  )}
                </CardContent>
              </Card>

              <Tabs defaultValue="stats">
                <TabsList className="grid w-full grid-cols-4">
                  <TabsTrigger value="stats">Session Stats</TabsTrigger>
                  <TabsTrigger value="knowledge">Knowledge State</TabsTrigger>
                  <TabsTrigger value="curriculum">Curriculum</TabsTrigger>
                  <TabsTrigger value="rl">RL Status</TabsTrigger>
                </TabsList>
                
                <TabsContent value="stats">
                  <Card>
                    <CardContent className="pt-6">
                      <div className="grid grid-cols-3 gap-4">
                        <div className="text-center">
                          <p className="text-2xl font-bold">{sessionStats.questionsAnswered}</p>
                          <p className="text-xs text-muted-foreground">Questions</p>
                        </div>
                        <div className="text-center">
                          <p className="text-2xl font-bold text-green-600">{sessionStats.correctAnswers}</p>
                          <p className="text-xs text-muted-foreground">Correct</p>
                        </div>
                        <div className="text-center">
                          <p className="text-2xl font-bold text-blue-600">{accuracy.toFixed(0)}%</p>
                          <p className="text-xs text-muted-foreground">Accuracy</p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </TabsContent>

                <TabsContent value="knowledge">
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-sm flex items-center gap-2">
                        <BookOpen className="h-4 w-4" />
                        Knowledge Mastery by Topic
                      </CardTitle>
                      <CardDescription>
                        Predicted mastery: {(knowledgeState?.predictedMastery || 0).toFixed(1)}%
                      </CardDescription>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-3">
                        {knowledgeState?.topicMastery && Object.entries(knowledgeState.topicMastery).length > 0 ? (
                          Object.entries(knowledgeState.topicMastery).map(([topic, mastery]) => (
                            <div key={topic} className="space-y-1">
                              <div className="flex justify-between text-sm">
                                <span className="capitalize">{topic.replace(/_/g, " ")}</span>
                                <span>{(mastery * 100).toFixed(0)}%</span>
                              </div>
                              <Progress value={mastery * 100} className="h-2" />
                            </div>
                          ))
                        ) : (
                          <p className="text-muted-foreground text-sm">Complete questions to build your knowledge profile</p>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                </TabsContent>

                <TabsContent value="curriculum">
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-sm flex items-center gap-2">
                        <TrendingUp className="h-4 w-4" />
                        Curriculum Progress
                      </CardTitle>
                      <CardDescription>
                        Phase: {curriculumPhase?.name || "Loading..."}
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <Progress value={curriculumPhase?.progress || 0} className="h-3" />
                      <div className="grid grid-cols-2 gap-4 text-center">
                        <div className="p-3 bg-muted rounded-lg">
                          <p className="text-lg font-semibold">{recommendation?.difficulty || "N/A"}</p>
                          <p className="text-xs text-muted-foreground">Current Level</p>
                        </div>
                        <div className="p-3 bg-muted rounded-lg">
                          <p className="text-lg font-semibold">{recommendation?.targetHops || 2}</p>
                          <p className="text-xs text-muted-foreground">Reasoning Depth</p>
                        </div>
                      </div>
                      {curriculumPhase?.description && (
                        <p className="text-sm text-muted-foreground border-t pt-2">
                          {curriculumPhase.description}
                        </p>
                      )}
                    </CardContent>
                  </Card>
                </TabsContent>

                <TabsContent value="rl">
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-sm flex items-center gap-2">
                        <Brain className="h-4 w-4" />
                        RL Agent Status
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-muted-foreground">Algorithm</span>
                        <Badge className={getAlgorithmColor(curriculumPhase?.rlAlgorithm)}>
                          {curriculumPhase?.rlAlgorithm?.toUpperCase() || "PPO"}
                        </Badge>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-muted-foreground">Exploration Rate</span>
                        <span className="text-sm font-mono">{(stats?.explorationRate || 0.1).toFixed(2)}</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-muted-foreground">Policy Updates</span>
                        <span className="text-sm font-mono">{stats?.policyUpdates || 0}</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-muted-foreground">Average Reward</span>
                        <span className="text-sm font-mono">{(stats?.averageReward || 0).toFixed(2)}</span>
                      </div>
                    </CardContent>
                  </Card>
                </TabsContent>
              </Tabs>
            </div>

            <div className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle>AI Tutor</CardTitle>
                </CardHeader>
                <CardContent>
                  <AICharacter 
                    emotion={emotion} 
                    isSpeaking={isSpeaking}
                  />
                </CardContent>
              </Card>

              {recommendation && (
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-sm">
                      <Sparkles className="h-4 w-4" />
                      RL Recommendation
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-muted-foreground">Algorithm</span>
                      <Badge variant="outline">{recommendation.algorithm?.toUpperCase() || "PPO"}</Badge>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-muted-foreground">Difficulty</span>
                      <Badge>{recommendation.difficulty}</Badge>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-muted-foreground">Target Hops</span>
                      <Badge variant="secondary">{recommendation.targetHops}</Badge>
                    </div>
                    <p className="text-sm text-muted-foreground pt-2 border-t">
                      {recommendation.message}
                    </p>
                  </CardContent>
                </Card>
              )}

              {stats && (
                <Card>
                  <CardHeader>
                    <CardTitle className="text-sm flex items-center gap-2">
                      <Award className="h-4 w-4" />
                      Overall Progress
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div className="space-y-1">
                      <div className="flex justify-between text-sm">
                        <span>Performance Score</span>
                        <span>{(stats.performanceScore * 100).toFixed(0)}%</span>
                      </div>
                      <Progress value={stats.performanceScore * 100} className="h-2" />
                    </div>
                    <div className="space-y-1">
                      <div className="flex justify-between text-sm">
                        <span>Evolution Level</span>
                        <span>Level {stats.evolutionLevel}</span>
                      </div>
                      <Progress value={(stats.evolutionLevel / 10) * 100} className="h-2" />
                    </div>
                    <div className="grid grid-cols-2 gap-2 pt-2">
                      <div className="text-center p-2 bg-muted rounded">
                        <p className="text-lg font-semibold">{stats.totalAttempts}</p>
                        <p className="text-xs text-muted-foreground">Total Attempts</p>
                      </div>
                      <div className="text-center p-2 bg-muted rounded">
                        <p className="text-lg font-semibold">{stats.masteredTopics}</p>
                        <p className="text-xs text-muted-foreground">Mastered Topics</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}