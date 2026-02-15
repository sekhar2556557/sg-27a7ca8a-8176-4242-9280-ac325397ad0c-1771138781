import { SEO } from "@/components/SEO";
import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Brain, CheckCircle, XCircle, ArrowRight, RotateCcw, TrendingUp } from "lucide-react";
import Link from "next/link";
import { medicalAPI, type QuizQuestion } from "@/lib/api";

export default function QuizPage() {
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState<string | null>(null);
  const [showResult, setShowResult] = useState(false);
  const [score, setScore] = useState(0);
  const [quizComplete, setQuizComplete] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [difficulty, setDifficulty] = useState<"beginner" | "intermediate" | "advanced">("intermediate");

  useEffect(() => {
    loadQuiz();
  }, [difficulty]);

  const loadQuiz = async () => {
    setIsLoading(true);
    try {
      const quizQuestions = await medicalAPI.generateQuiz({
        topic: "general",
        difficulty,
        count: 10
      });
      setQuestions(quizQuestions);
      setCurrentQuestion(0);
      setScore(0);
      setQuizComplete(false);
      setSelectedAnswer(null);
      setShowResult(false);
    } catch (error) {
      console.error("Error loading quiz:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleAnswerSelect = (answer: string) => {
    if (!showResult) {
      setSelectedAnswer(answer);
    }
  };

  const handleSubmit = () => {
    if (!selectedAnswer) return;
    
    const isCorrect = selectedAnswer === questions[currentQuestion].correctAnswer;
    if (isCorrect) {
      setScore(score + 1);
    }
    setShowResult(true);
  };

  const handleNext = () => {
    if (currentQuestion < questions.length - 1) {
      setCurrentQuestion(currentQuestion + 1);
      setSelectedAnswer(null);
      setShowResult(false);
    } else {
      setQuizComplete(true);
    }
  };

  const progress = questions.length > 0 ? ((currentQuestion + 1) / questions.length) * 100 : 0;
  const currentQ = questions[currentQuestion];

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-indigo-50 flex items-center justify-center">
        <div className="text-center">
          <Brain className="w-16 h-16 text-blue-600 animate-pulse mx-auto mb-4" />
          <p className="text-lg text-gray-600">Generating adaptive quiz questions...</p>
        </div>
      </div>
    );
  }

  if (quizComplete) {
    const percentage = Math.round((score / questions.length) * 100);
    return (
      <>
        <SEO title="Quiz Complete - Medical AI Tutor" />
        <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-indigo-50">
          <div className="container mx-auto px-4 py-16 max-w-2xl">
            <Card className="border-2 border-blue-200">
              <CardHeader className="text-center bg-gradient-to-r from-blue-50 to-indigo-50">
                <div className="w-20 h-20 bg-blue-600 rounded-full flex items-center justify-center mx-auto mb-4">
                  <TrendingUp className="w-10 h-10 text-white" />
                </div>
                <CardTitle className="text-3xl">Quiz Complete!</CardTitle>
                <CardDescription>
                  Here's how you performed
                </CardDescription>
              </CardHeader>
              <CardContent className="pt-6 space-y-6">
                <div className="text-center">
                  <div className="text-6xl font-bold text-blue-600 mb-2">
                    {percentage}%
                  </div>
                  <p className="text-gray-600">
                    {score} out of {questions.length} correct
                  </p>
                </div>

                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span>Performance</span>
                    <span className="font-medium">
                      {percentage >= 80 ? "Excellent" : percentage >= 60 ? "Good" : "Needs Improvement"}
                    </span>
                  </div>
                  <Progress value={percentage} className="h-3" />
                </div>

                <div className="grid grid-cols-3 gap-4 text-center">
                  <div className="p-4 bg-green-50 rounded-lg">
                    <div className="text-2xl font-bold text-green-600">{score}</div>
                    <div className="text-sm text-gray-600">Correct</div>
                  </div>
                  <div className="p-4 bg-red-50 rounded-lg">
                    <div className="text-2xl font-bold text-red-600">{questions.length - score}</div>
                    <div className="text-sm text-gray-600">Incorrect</div>
                  </div>
                  <div className="p-4 bg-blue-50 rounded-lg">
                    <div className="text-2xl font-bold text-blue-600">{questions.length}</div>
                    <div className="text-sm text-gray-600">Total</div>
                  </div>
                </div>

                <div className="pt-4 space-y-3">
                  <Button onClick={loadQuiz} className="w-full" size="lg">
                    <RotateCcw className="w-4 h-4 mr-2" />
                    Take Another Quiz
                  </Button>
                  <Link href="/dashboard">
                    <Button variant="outline" className="w-full" size="lg">
                      View Detailed Analytics
                    </Button>
                  </Link>
                  <Link href="/">
                    <Button variant="ghost" className="w-full">
                      Back to Home
                    </Button>
                  </Link>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </>
    );
  }

  return (
    <>
      <SEO 
        title="Medical Quiz - Adaptive Testing"
        description="Test your medical knowledge with AI-generated adaptive quizzes"
      />
      
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-indigo-50">
        <div className="container mx-auto px-4 py-8 max-w-4xl">
          {/* Header */}
          <div className="mb-6 flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold flex items-center gap-3">
                <Brain className="w-8 h-8 text-blue-600" />
                Adaptive Medical Quiz
              </h1>
              <p className="text-gray-600 mt-1">DrZero-powered adaptive difficulty</p>
            </div>
            <Link href="/">
              <Button variant="outline">Exit Quiz</Button>
            </Link>
          </div>

          {/* Progress */}
          <Card className="mb-6 border-2 border-blue-100">
            <CardContent className="pt-6">
              <div className="flex justify-between items-center mb-2">
                <span className="text-sm font-medium">Question {currentQuestion + 1} of {questions.length}</span>
                <Badge variant="secondary">{difficulty}</Badge>
              </div>
              <Progress value={progress} className="h-2" />
              <div className="flex justify-between items-center mt-2 text-sm text-gray-600">
                <span>Score: {score}/{currentQuestion + (showResult ? 1 : 0)}</span>
                <span>{Math.round(progress)}% Complete</span>
              </div>
            </CardContent>
          </Card>

          {/* Question Card */}
          {currentQ && (
            <Card className="border-2 border-blue-200">
              <CardHeader className="bg-gradient-to-r from-blue-50 to-indigo-50">
                <CardTitle className="text-xl">{currentQ.question}</CardTitle>
                {currentQ.context && (
                  <CardDescription className="mt-3 p-4 bg-white rounded-lg border">
                    <strong>Clinical Context:</strong> {currentQ.context}
                  </CardDescription>
                )}
              </CardHeader>
              <CardContent className="pt-6">
                <div className="space-y-3 mb-6">
                  {currentQ.options.map((option, index) => {
                    const isSelected = selectedAnswer === option;
                    const isCorrect = option === currentQ.correctAnswer;
                    const showCorrect = showResult && isCorrect;
                    const showIncorrect = showResult && isSelected && !isCorrect;

                    return (
                      <button
                        key={index}
                        onClick={() => handleAnswerSelect(option)}
                        disabled={showResult}
                        className={`w-full p-4 text-left rounded-lg border-2 transition-all ${
                          showCorrect
                            ? "border-green-500 bg-green-50"
                            : showIncorrect
                            ? "border-red-500 bg-red-50"
                            : isSelected
                            ? "border-blue-500 bg-blue-50"
                            : "border-gray-200 hover:border-blue-300 hover:bg-blue-50"
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-medium">{option}</span>
                          {showCorrect && <CheckCircle className="w-5 h-5 text-green-600" />}
                          {showIncorrect && <XCircle className="w-5 h-5 text-red-600" />}
                        </div>
                      </button>
                    );
                  })}
                </div>

                {showResult && (
                  <div className={`p-4 rounded-lg mb-4 ${
                    selectedAnswer === currentQ.correctAnswer
                      ? "bg-green-50 border-2 border-green-200"
                      : "bg-red-50 border-2 border-red-200"
                  }`}>
                    <div className="flex items-start gap-3">
                      {selectedAnswer === currentQ.correctAnswer ? (
                        <CheckCircle className="w-6 h-6 text-green-600 flex-shrink-0 mt-1" />
                      ) : (
                        <XCircle className="w-6 h-6 text-red-600 flex-shrink-0 mt-1" />
                      )}
                      <div>
                        <p className="font-semibold mb-2">
                          {selectedAnswer === currentQ.correctAnswer ? "Correct!" : "Incorrect"}
                        </p>
                        <p className="text-sm text-gray-700">{currentQ.explanation}</p>
                      </div>
                    </div>
                  </div>
                )}

                <div className="flex gap-3">
                  {!showResult ? (
                    <Button
                      onClick={handleSubmit}
                      disabled={!selectedAnswer}
                      className="flex-1"
                      size="lg"
                    >
                      Submit Answer
                    </Button>
                  ) : (
                    <Button onClick={handleNext} className="flex-1" size="lg">
                      {currentQuestion < questions.length - 1 ? (
                        <>
                          Next Question
                          <ArrowRight className="w-4 h-4 ml-2" />
                        </>
                      ) : (
                        "View Results"
                      )}
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Tips Card */}
          <Card className="mt-6 border-2 border-indigo-100">
            <CardContent className="pt-6">
              <div className="flex items-start gap-3">
                <Brain className="w-5 h-5 text-indigo-600 flex-shrink-0 mt-1" />
                <div>
                  <p className="font-semibold text-indigo-900 mb-1">Adaptive Learning Active</p>
                  <p className="text-sm text-gray-600">
                    The system adjusts question difficulty based on your performance. 
                    This ensures you're always learning at the optimal challenge level.
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </>
  );
}