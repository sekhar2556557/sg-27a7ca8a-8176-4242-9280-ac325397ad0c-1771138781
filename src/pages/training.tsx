import { SEO } from "@/components/SEO";
import { Navigation } from "@/components/Navigation";
import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Textarea } from "@/components/ui/textarea";
import { AICharacter, VoiceInput } from "@/components/AICharacter";
import { DrZeroEngine, createDrZeroEngine, Question, DrZeroRecommendation } from "@/lib/drZeroEngine";
import { Brain, TrendingUp, Target, CheckCircle2, XCircle, Lightbulb, ArrowRight, Mic } from "lucide-react";

interface TrainingQuestion {
  id: string;
  question: string;
  hops: number;
  difficulty: "beginner" | "intermediate" | "advanced";
  category: string;
  correctAnswer: string;
  explanation: string;
  hints: string[];
}

export default function Training() {
  const [drZeroEngine] = useState<DrZeroEngine>(() => createDrZeroEngine("demo-student"));
  const [currentQuestion, setCurrentQuestion] = useState<TrainingQuestion | null>(null);
  const [studentAnswer, setStudentAnswer] = useState("");
  const [isAnswering, setIsAnswering] = useState(false);
  const [showFeedback, setShowFeedback] = useState(false);
  const [feedback, setFeedback] = useState<{
    isCorrect: boolean;
    message: string;
    explanation: string;
  } | null>(null);
  const [characterMessage, setCharacterMessage] = useState("Hello! I'm Dr. AI Mentor. I'll be your guide in this adaptive medical training session.");
  const [characterEmotion, setCharacterEmotion] = useState<"neutral" | "happy" | "thinking" | "encouraging" | "concerned">("neutral");
  const [isSpeaking, setIsSpeaking] = useState(true);
  const [sessionStats, setSessionStats] = useState({
    questionsAttempted: 0,
    correctAnswers: 0,
    currentStreak: 0,
    averageHops: 0
  });
  const [showHint, setShowHint] = useState(false);
  const [currentHintIndex, setCurrentHintIndex] = useState(0);
  const [startTime, setStartTime] = useState<number>(Date.now());
  const [voiceInputEnabled, setVoiceInputEnabled] = useState(false);
  const [currentRecommendation, setCurrentRecommendation] = useState<DrZeroRecommendation | null>(null);

  // Generate initial question using DrZero proposer
  useEffect(() => {
    generateNextQuestion();
  }, []);

  const generateNextQuestion = () => {
    setShowFeedback(false);
    setFeedback(null);
    setStudentAnswer("");
    setShowHint(false);
    setCurrentHintIndex(0);
    setStartTime(Date.now());

    // Use DrZero engine to propose next question
    const recommendation = drZeroEngine.proposeDifficulty();
    setCurrentRecommendation(recommendation);
    
    // Generate question based on proposer logic
    const state = drZeroEngine.getState();
    const masteredTopics = Object.keys(state.masteryByHop).filter(
      hop => state.masteryByHop[parseInt(hop)] > 0.7
    );
    
    const question = generateProposerQuestion(recommendation.difficulty, masteredTopics);
    setCurrentQuestion(question);

    // Update character
    setCharacterEmotion(recommendation.emotion);
    const difficultyText = recommendation.difficulty === "beginner" ? "an introductory" : 
                          recommendation.difficulty === "intermediate" ? "a moderate" : "a challenging";
    setCharacterMessage(`${recommendation.message} Let's work on ${difficultyText} question with ${question.hops}-hop reasoning. Take your time and think through each step.`);
    setIsSpeaking(true);
  };

  const generateProposerQuestion = (
    difficulty: "beginner" | "intermediate" | "advanced",
    masteredTopics: string[]
  ): TrainingQuestion => {
    // Proposer generates questions based on difficulty and student progress
    const categories = ["Cardiology", "Neurology", "Pulmonology", "Gastroenterology", "Endocrinology"];
    const availableCategories = categories.filter(c => !masteredTopics.includes(c));
    const category = availableCategories.length > 0 
      ? availableCategories[Math.floor(Math.random() * availableCategories.length)]
      : categories[Math.floor(Math.random() * categories.length)];

    const hops = difficulty === "beginner" ? 1 : difficulty === "intermediate" ? 2 : Math.floor(Math.random() * 2) + 3;

    // Sample questions with multi-hop reasoning
    const questionBank: Record<string, TrainingQuestion[]> = {
      "Cardiology": [
        {
          id: "card-1",
          question: "A 65-year-old patient presents with chest pain radiating to the left arm and jaw. What is the most likely diagnosis and what is the primary enzyme marker you would check within the first 3-6 hours?",
          hops: 2,
          difficulty: "intermediate",
          category: "Cardiology",
          correctAnswer: "Myocardial infarction (MI); Troponin I or Troponin T",
          explanation: "This is classic angina symptoms suggesting MI. Troponins are the gold standard markers for MI, rising within 3-4 hours and remaining elevated for days.",
          hints: [
            "Think about acute coronary syndrome presentations",
            "Consider which cardiac biomarkers rise earliest",
            "Troponins are more specific than CK-MB"
          ]
        },
        {
          id: "card-2",
          question: "A patient with newly diagnosed atrial fibrillation has a CHA2DS2-VASc score of 4. What anticoagulation therapy would you recommend and what is the target INR range if using warfarin?",
          hops: 3,
          difficulty: "advanced",
          category: "Cardiology",
          correctAnswer: "Anticoagulation is indicated; INR target 2.0-3.0",
          explanation: "CHA2DS2-VASc ≥2 requires anticoagulation. For warfarin, the therapeutic INR range for AF is 2.0-3.0. DOACs are alternatives.",
          hints: [
            "CHA2DS2-VASc score determines stroke risk",
            "Score ≥2 requires anticoagulation",
            "Remember the therapeutic window for warfarin in AF"
          ]
        }
      ],
      "Neurology": [
        {
          id: "neuro-1",
          question: "A 70-year-old develops sudden right-sided weakness and speech difficulties. CT shows no hemorrhage. If the symptom onset was 2 hours ago, what treatment should be initiated and within what time window?",
          hops: 2,
          difficulty: "intermediate",
          category: "Neurology",
          correctAnswer: "IV thrombolysis with tPA; within 4.5 hours of symptom onset",
          explanation: "This is likely an ischemic stroke. tPA (alteplase) should be given within 4.5 hours, ideally within 3 hours. CT ruled out hemorrhagic stroke.",
          hints: [
            "Consider acute ischemic stroke protocol",
            "What is the time window for thrombolysis?",
            "tPA is the standard thrombolytic agent"
          ]
        }
      ],
      "Pulmonology": [
        {
          id: "pulm-1",
          question: "A COPD patient presents with FEV1/FVC ratio of 0.65 and FEV1 of 45% predicted. According to GOLD criteria, what stage is this and what is the first-line pharmacological treatment?",
          hops: 2,
          difficulty: "intermediate",
          category: "Pulmonology",
          correctAnswer: "GOLD Stage 3 (Severe); Long-acting bronchodilator (LABA or LAMA)",
          explanation: "FEV1 30-50% predicted = GOLD Stage 3. First-line treatment includes long-acting bronchodilators (LABA/LAMA).",
          hints: [
            "Review GOLD staging criteria for COPD",
            "FEV1 percentage determines severity",
            "LABAs and LAMAs are first-line for moderate-severe COPD"
          ]
        }
      ]
    };

    const questionsForCategory = questionBank[category] || questionBank["Cardiology"];
    const filteredQuestions = questionsForCategory.filter(q => 
      q.difficulty === difficulty && q.hops === hops
    );
    
    return filteredQuestions.length > 0
      ? filteredQuestions[Math.floor(Math.random() * filteredQuestions.length)]
      : questionsForCategory[0];
  };

  const handleSubmitAnswer = () => {
    if (!currentQuestion || !studentAnswer.trim()) return;

    setIsAnswering(true);
    const timeSpent = (Date.now() - startTime) / 1000;

    // Solver evaluation - check student's answer
    setTimeout(() => {
      const isCorrect = evaluateAnswer(studentAnswer, currentQuestion.correctAnswer);
      
      // Create Question object for DrZero engine
      const questionForEngine: Question = {
        id: currentQuestion.id,
        question: currentQuestion.question,
        options: [],
        correctAnswer: currentQuestion.correctAnswer,
        explanation: currentQuestion.explanation,
        hints: currentQuestion.hints,
        difficulty: currentQuestion.difficulty,
        hops: currentQuestion.hops,
        category: currentQuestion.category,
        subcategory: "",
        tags: []
      };
      
      // Update DrZero engine with result
      drZeroEngine.recordAttempt(questionForEngine, isCorrect);

      // Update session stats
      setSessionStats(prev => ({
        questionsAttempted: prev.questionsAttempted + 1,
        correctAnswers: prev.correctAnswers + (isCorrect ? 1 : 0),
        currentStreak: isCorrect ? prev.currentStreak + 1 : 0,
        averageHops: ((prev.averageHops * prev.questionsAttempted) + currentQuestion.hops) / (prev.questionsAttempted + 1)
      }));

      // Generate feedback
      const feedbackMessage = generateFeedback(isCorrect, currentQuestion, studentAnswer);
      setFeedback({
        isCorrect,
        message: feedbackMessage,
        explanation: currentQuestion.explanation
      });

      // Update character
      if (isCorrect) {
        setCharacterEmotion("happy");
        setCharacterMessage("Excellent work! Your reasoning was spot on. Let's build on this success!");
      } else {
        setCharacterEmotion("encouraging");
        setCharacterMessage("Not quite right, but that's okay! Let's review the correct approach together. Learning from mistakes is how we improve!");
      }
      setIsSpeaking(true);

      setShowFeedback(true);
      setIsAnswering(false);
    }, 1000);
  };

  const evaluateAnswer = (studentAns: string, correctAns: string): boolean => {
    // Simple evaluation - in production, use more sophisticated NLP
    const normalize = (text: string) => text.toLowerCase().replace(/[^\w\s]/g, '').trim();
    const studentNorm = normalize(studentAns);
    const correctNorm = normalize(correctAns);
    
    // Check for key terms
    const correctTerms = correctNorm.split(/\s+/);
    const matchedTerms = correctTerms.filter(term => 
      term.length > 3 && studentNorm.includes(term)
    );
    
    return matchedTerms.length / correctTerms.length > 0.6;
  };

  const generateFeedback = (isCorrect: boolean, question: TrainingQuestion, answer: string): string => {
    if (isCorrect) {
      return `Correct! You successfully navigated all ${question.hops} reasoning steps. Your understanding of ${question.category} is improving!`;
    } else {
      return `Your answer needs some refinement. Let's break down the ${question.hops}-hop reasoning process together.`;
    }
  };

  const handleGetHint = () => {
    if (!currentQuestion) return;
    
    setShowHint(true);
    setCharacterEmotion("thinking");
    setCharacterMessage(`Here's a hint: ${currentQuestion.hints[currentHintIndex]}`);
    setIsSpeaking(true);
    setCurrentHintIndex(prev => (prev + 1) % currentQuestion.hints.length);
  };

  const handleVoiceTranscript = (text: string) => {
    setStudentAnswer(prev => prev + " " + text);
  };

  const state = drZeroEngine.getState();
  const stats = drZeroEngine.getStats();
  const progress = (sessionStats.correctAnswers / Math.max(sessionStats.questionsAttempted, 1)) * 100;

  return (
    <>
      <SEO 
        title="Adaptive Training - DrZero Medical AI Tutor"
        description="Interactive voice-enabled medical training with adaptive AI mentor using proposer-solver architecture"
      />
      
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-indigo-50 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900">
        <Navigation />
        
        <div className="container mx-auto px-4 py-8 max-w-7xl">
          {/* Header */}
          <div className="text-center mb-8">
            <h1 className="text-4xl font-bold text-gray-900 dark:text-white mb-2">
              Adaptive Medical Training
            </h1>
            <p className="text-lg text-gray-600 dark:text-gray-400">
              DrZero-Powered Proposer-Solver Learning System
            </p>
          </div>

          <div className="grid lg:grid-cols-3 gap-6">
            {/* Main Training Area */}
            <div className="lg:col-span-2 space-y-6">
              {/* AI Character */}
              <Card className="border-2 border-blue-200 dark:border-blue-800">
                <CardContent className="p-6">
                  <div className="flex flex-col md:flex-row gap-6 items-center">
                    <AICharacter 
                      message={characterMessage}
                      emotion={characterEmotion}
                      isSpeaking={isSpeaking}
                      onSpeechComplete={() => setIsSpeaking(false)}
                    />
                    
                    <div className="flex-1 space-y-4">
                      <div className="bg-blue-50 dark:bg-blue-900/20 rounded-lg p-4 border border-blue-200 dark:border-blue-800">
                        <p className="text-gray-700 dark:text-gray-300">{characterMessage}</p>
                      </div>
                      
                      <div className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400">
                        <Brain className="w-4 h-4" />
                        <span>DrZero Adaptive Difficulty: {state.currentDifficulty}</span>
                        <Badge variant="outline" className="ml-2">
                          {currentQuestion?.hops || 0}-hop reasoning
                        </Badge>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Question Card */}
              {currentQuestion && (
                <Card className="border-2 border-indigo-200 dark:border-indigo-800">
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-2xl">Clinical Question</CardTitle>
                      <div className="flex items-center gap-2">
                        <Badge variant="secondary">{currentQuestion.category}</Badge>
                        <Badge 
                          variant={currentQuestion.difficulty === "advanced" ? "destructive" : "default"}
                        >
                          {currentQuestion.difficulty}
                        </Badge>
                      </div>
                    </div>
                    <CardDescription>
                      This question requires {currentQuestion.hops}-hop reasoning
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="bg-indigo-50 dark:bg-indigo-900/20 rounded-lg p-4 border border-indigo-200 dark:border-indigo-800">
                      <p className="text-gray-800 dark:text-gray-200 leading-relaxed">
                        {currentQuestion.question}
                      </p>
                    </div>

                    {showHint && (
                      <div className="bg-yellow-50 dark:bg-yellow-900/20 rounded-lg p-4 border border-yellow-200 dark:border-yellow-800 flex items-start gap-3">
                        <Lightbulb className="w-5 h-5 text-yellow-600 dark:text-yellow-400 flex-shrink-0 mt-0.5" />
                        <div>
                          <p className="font-medium text-yellow-900 dark:text-yellow-100 mb-1">Hint:</p>
                          <p className="text-yellow-800 dark:text-yellow-200">
                            {currentQuestion.hints[currentHintIndex]}
                          </p>
                        </div>
                      </div>
                    )}

                    {!showFeedback ? (
                      <div className="space-y-4">
                        <div>
                          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                            Your Answer:
                          </label>
                          <Textarea
                            value={studentAnswer}
                            onChange={(e) => setStudentAnswer(e.target.value)}
                            placeholder="Type your answer here or use voice input..."
                            className="min-h-32 resize-none"
                            disabled={isAnswering}
                          />
                        </div>

                        <div className="flex items-center gap-2 flex-wrap">
                          <Button
                            onClick={handleSubmitAnswer}
                            disabled={!studentAnswer.trim() || isAnswering}
                            className="gap-2"
                          >
                            {isAnswering ? "Evaluating..." : "Submit Answer"}
                            <ArrowRight className="w-4 h-4" />
                          </Button>
                          
                          <Button
                            onClick={handleGetHint}
                            variant="outline"
                            className="gap-2"
                          >
                            <Lightbulb className="w-4 h-4" />
                            Get Hint
                          </Button>

                          <Button
                            onClick={() => setVoiceInputEnabled(!voiceInputEnabled)}
                            variant={voiceInputEnabled ? "default" : "outline"}
                            size="sm"
                            className="gap-2"
                          >
                            <Mic className="w-4 h-4" />
                            {voiceInputEnabled ? "Disable Voice" : "Enable Voice"}
                          </Button>
                          
                          <VoiceInput 
                            onTranscript={handleVoiceTranscript}
                            isActive={voiceInputEnabled}
                          />
                        </div>
                      </div>
                    ) : (
                      <div className="space-y-4">
                        {/* Feedback */}
                        <div className={`rounded-lg p-4 border-2 ${
                          feedback?.isCorrect 
                            ? 'bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-800'
                            : 'bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-800'
                        }`}>
                          <div className="flex items-start gap-3">
                            {feedback?.isCorrect ? (
                              <CheckCircle2 className="w-6 h-6 text-green-600 dark:text-green-400 flex-shrink-0" />
                            ) : (
                              <XCircle className="w-6 h-6 text-red-600 dark:text-red-400 flex-shrink-0" />
                            )}
                            <div className="flex-1">
                              <p className={`font-semibold mb-2 ${
                                feedback?.isCorrect 
                                  ? 'text-green-900 dark:text-green-100'
                                  : 'text-red-900 dark:text-red-100'
                              }`}>
                                {feedback?.message}
                              </p>
                              <div className="mt-3 pt-3 border-t border-gray-200 dark:border-gray-700">
                                <p className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                                  Explanation:
                                </p>
                                <p className="text-sm text-gray-600 dark:text-gray-400">
                                  {feedback?.explanation}
                                </p>
                              </div>
                              <div className="mt-3 pt-3 border-t border-gray-200 dark:border-gray-700">
                                <p className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                                  Correct Answer:
                                </p>
                                <p className="text-sm text-gray-600 dark:text-gray-400">
                                  {currentQuestion.correctAnswer}
                                </p>
                              </div>
                            </div>
                          </div>
                        </div>

                        <Button onClick={generateNextQuestion} className="w-full gap-2">
                          Next Question
                          <ArrowRight className="w-4 h-4" />
                        </Button>
                      </div>
                    )}
                  </CardContent>
                </Card>
              )}
            </div>

            {/* Sidebar - Stats & Progress */}
            <div className="space-y-6">
              {/* Session Stats */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Target className="w-5 h-5" />
                    Session Stats
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <div className="flex justify-between text-sm mb-1">
                      <span className="text-gray-600 dark:text-gray-400">Success Rate</span>
                      <span className="font-semibold">{Math.round(progress)}%</span>
                    </div>
                    <Progress value={progress} className="h-2" />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="bg-blue-50 dark:bg-blue-900/20 rounded-lg p-3">
                      <p className="text-2xl font-bold text-blue-600 dark:text-blue-400">
                        {sessionStats.questionsAttempted}
                      </p>
                      <p className="text-xs text-gray-600 dark:text-gray-400">Questions</p>
                    </div>
                    <div className="bg-green-50 dark:bg-green-900/20 rounded-lg p-3">
                      <p className="text-2xl font-bold text-green-600 dark:text-green-400">
                        {sessionStats.correctAnswers}
                      </p>
                      <p className="text-xs text-gray-600 dark:text-gray-400">Correct</p>
                    </div>
                    <div className="bg-purple-50 dark:bg-purple-900/20 rounded-lg p-3">
                      <p className="text-2xl font-bold text-purple-600 dark:text-purple-400">
                        {sessionStats.currentStreak}
                      </p>
                      <p className="text-xs text-gray-600 dark:text-gray-400">Streak</p>
                    </div>
                    <div className="bg-indigo-50 dark:bg-indigo-900/20 rounded-lg p-3">
                      <p className="text-2xl font-bold text-indigo-600 dark:text-indigo-400">
                        {sessionStats.averageHops.toFixed(1)}
                      </p>
                      <p className="text-xs text-gray-600 dark:text-gray-400">Avg Hops</p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* DrZero Engine Status */}
              <Card className="border-2 border-purple-200 dark:border-purple-800">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Brain className="w-5 h-5" />
                    DrZero Engine
                  </CardTitle>
                  <CardDescription>Adaptive Learning Status</CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-gray-600 dark:text-gray-400">Current Difficulty</span>
                    <Badge>{state.currentDifficulty}</Badge>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-gray-600 dark:text-gray-400">Performance</span>
                    <span className="text-sm font-semibold">{(state.performanceScore * 100).toFixed(0)}%</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-gray-600 dark:text-gray-400">Evolution Level</span>
                    <span className="text-sm font-semibold">{state.evolutionLevel}</span>
                  </div>
                  
                  <div className="pt-3 border-t border-gray-200 dark:border-gray-700">
                    <p className="text-xs text-gray-500 dark:text-gray-400 mb-2">Mastered Hops:</p>
                    <div className="flex flex-wrap gap-1">
                      {Object.keys(state.masteryByHop).length > 0 ? (
                        Object.entries(state.masteryByHop)
                          .filter(([_, mastery]) => mastery > 0.7)
                          .map(([hop, mastery]) => (
                            <Badge key={hop} variant="secondary" className="text-xs">
                              {hop}-hop ({(mastery * 100).toFixed(0)}%)
                            </Badge>
                          ))
                      ) : (
                        <span className="text-xs text-gray-400">None yet</span>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Tips */}
              <Card className="bg-gradient-to-br from-blue-50 to-indigo-50 dark:from-blue-900/20 dark:to-indigo-900/20 border-2 border-blue-200 dark:border-blue-800">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-blue-900 dark:text-blue-100">
                    <TrendingUp className="w-5 h-5" />
                    Training Tips
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <ul className="space-y-2 text-sm text-blue-800 dark:text-blue-200">
                    <li className="flex items-start gap-2">
                      <span className="text-blue-500">•</span>
                      <span>Break down multi-hop questions into steps</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="text-blue-500">•</span>
                      <span>Use voice input for hands-free learning</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="text-blue-500">•</span>
                      <span>Request hints when stuck</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="text-blue-500">•</span>
                      <span>Learn from incorrect answers</span>
                    </li>
                  </ul>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}