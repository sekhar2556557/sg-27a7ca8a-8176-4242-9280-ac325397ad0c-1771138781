import { SEO } from "@/components/SEO";
import { Navigation } from "@/components/Navigation";
import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  Brain, 
  Target, 
  TrendingUp, 
  Award, 
  Clock, 
  BookOpen,
  Activity,
  Zap,
  CheckCircle2,
  AlertCircle
} from "lucide-react";
import Link from "next/link";
import { api } from "@/lib/api";

interface UserProgress {
  totalSessions: number;
  averageScore: number;
  casesCompleted: number;
  currentLevel: string;
  quizScores: number[];
  strengths: string[];
  weaknesses: string[];
  topicsMastered: string[];
}

export default function DashboardPage() {
  const [progress, setProgress] = useState<UserProgress | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadProgress();
  }, []);

  const loadProgress = async () => {
    setIsLoading(true);
    try {
      // Mock data for now - would fetch from backend in production
      const mockProgress: UserProgress = {
        totalSessions: 12,
        averageScore: 78,
        casesCompleted: 8,
        currentLevel: "Intermediate",
        quizScores: [65, 72, 78, 85, 80, 88],
        strengths: ["Cardiology", "General Medicine", "Patient Communication"],
        weaknesses: ["Pharmacology Calculations", "Rare Diseases"],
        topicsMastered: ["Hypertension Management", "Diabetes Care", "ECG Interpretation"]
      };
      setProgress(mockProgress);
    } catch (error) {
      console.error("Error loading progress:", error);
    } finally {
      setIsLoading(false);
    }
  };

  if (isLoading || !progress) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-indigo-50 flex items-center justify-center">
        <div className="text-center">
          <Brain className="w-16 h-16 text-blue-600 animate-pulse mx-auto mb-4" />
          <p className="text-lg text-gray-600">Loading your learning analytics...</p>
        </div>
      </div>
    );
  }

  return (
    <>
      <SEO 
        title="Learning Dashboard - Medical AI Tutor"
        description="Track your medical education progress with AI-powered analytics"
      />
      
      <Navigation />

      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-indigo-50 pt-20">
        <div className="container mx-auto px-4 py-8 max-w-7xl">
          {/* Header */}
          <div className="mb-8">
            <h1 className="text-4xl font-bold mb-2 flex items-center gap-3">
              <Activity className="w-10 h-10 text-blue-600" />
              Your Learning Dashboard
            </h1>
            <p className="text-gray-600 text-lg">
              Powered by DrZero self-evolving AI framework
            </p>
          </div>

          {/* Quick Stats */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
            <Card className="border-2 border-blue-200">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-medium text-gray-600">Total Sessions</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex items-center justify-between">
                  <div className="text-3xl font-bold text-blue-600">{progress.totalSessions}</div>
                  <Clock className="w-8 h-8 text-blue-400" />
                </div>
                <p className="text-sm text-gray-500 mt-2">Learning sessions completed</p>
              </CardContent>
            </Card>

            <Card className="border-2 border-green-200">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-medium text-gray-600">Average Score</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex items-center justify-between">
                  <div className="text-3xl font-bold text-green-600">{progress.averageScore}%</div>
                  <Target className="w-8 h-8 text-green-400" />
                </div>
                <p className="text-sm text-gray-500 mt-2">Across all assessments</p>
              </CardContent>
            </Card>

            <Card className="border-2 border-purple-200">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-medium text-gray-600">Cases Completed</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex items-center justify-between">
                  <div className="text-3xl font-bold text-purple-600">{progress.casesCompleted}</div>
                  <BookOpen className="w-8 h-8 text-purple-400" />
                </div>
                <p className="text-sm text-gray-500 mt-2">Clinical scenarios solved</p>
              </CardContent>
            </Card>

            <Card className="border-2 border-orange-200">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-medium text-gray-600">Current Level</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex items-center justify-between">
                  <div className="text-3xl font-bold text-orange-600">{progress.currentLevel}</div>
                  <Award className="w-8 h-8 text-orange-400" />
                </div>
                <p className="text-sm text-gray-500 mt-2">DrZero adaptive level</p>
              </CardContent>
            </Card>
          </div>

          {/* Main Content Tabs */}
          <Tabs defaultValue="performance" className="space-y-6">
            <TabsList className="grid w-full grid-cols-3 lg:w-[600px]">
              <TabsTrigger value="performance">Performance</TabsTrigger>
              <TabsTrigger value="topics">Topics Mastered</TabsTrigger>
              <TabsTrigger value="insights">AI Insights</TabsTrigger>
            </TabsList>

            {/* Performance Tab */}
            <TabsContent value="performance" className="space-y-6">
              <div className="grid md:grid-cols-2 gap-6">
                {/* Quiz Performance */}
                <Card className="border-2 border-blue-100">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <TrendingUp className="w-5 h-5 text-blue-600" />
                      Quiz Performance Trend
                    </CardTitle>
                    <CardDescription>Your recent quiz scores</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      {progress.quizScores.map((score, index) => (
                        <div key={index} className="space-y-2">
                          <div className="flex justify-between text-sm">
                            <span className="font-medium">Quiz {index + 1}</span>
                            <span className="text-blue-600 font-bold">{score}%</span>
                          </div>
                          <Progress value={score} className="h-2" />
                        </div>
                      ))}
                    </div>
                    <div className="mt-6 p-4 bg-blue-50 rounded-lg">
                      <p className="text-sm text-gray-700">
                        <strong>Improvement:</strong> +{Math.max(...progress.quizScores) - Math.min(...progress.quizScores)}% from lowest to highest score
                      </p>
                    </div>
                  </CardContent>
                </Card>

                {/* Strengths & Weaknesses */}
                <Card className="border-2 border-purple-100">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Zap className="w-5 h-5 text-purple-600" />
                      Performance Analysis
                    </CardTitle>
                    <CardDescription>AI-identified patterns</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-6">
                    <div>
                      <h3 className="font-semibold text-green-700 mb-3 flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4" />
                        Strengths
                      </h3>
                      <div className="space-y-2">
                        {progress.strengths.map((strength, index) => (
                          <Badge key={index} variant="secondary" className="mr-2 bg-green-100 text-green-800">
                            {strength}
                          </Badge>
                        ))}
                      </div>
                    </div>
                    <div>
                      <h3 className="font-semibold text-orange-700 mb-3 flex items-center gap-2">
                        <AlertCircle className="w-4 h-4" />
                        Areas for Improvement
                      </h3>
                      <div className="space-y-2">
                        {progress.weaknesses.map((weakness, index) => (
                          <Badge key={index} variant="secondary" className="mr-2 bg-orange-100 text-orange-800">
                            {weakness}
                          </Badge>
                        ))}
                      </div>
                    </div>
                    <div className="pt-4 border-t">
                      <Link href="/resources">
                        <Button className="w-full" variant="outline">
                          View Targeted Resources
                        </Button>
                      </Link>
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Learning Recommendations */}
              <Card className="border-2 border-indigo-100">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Brain className="w-5 h-5 text-indigo-600" />
                    DrZero Recommendations
                  </CardTitle>
                  <CardDescription>Personalized next steps based on your progress</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="grid md:grid-cols-3 gap-4">
                    <div className="p-4 bg-gradient-to-br from-blue-50 to-indigo-50 rounded-lg border border-blue-200">
                      <h4 className="font-semibold text-blue-900 mb-2">Focus on {progress.weaknesses[0]}</h4>
                      <p className="text-sm text-gray-700 mb-3">
                        Complete 3 more cases in this area to improve
                      </p>
                      <Link href="/cases">
                        <Button size="sm" className="w-full">Start Cases</Button>
                      </Link>
                    </div>
                    <div className="p-4 bg-gradient-to-br from-green-50 to-emerald-50 rounded-lg border border-green-200">
                      <h4 className="font-semibold text-green-900 mb-2">Practice Quiz</h4>
                      <p className="text-sm text-gray-700 mb-3">
                        Take an adaptive quiz to test your knowledge
                      </p>
                      <Link href="/quiz">
                        <Button size="sm" className="w-full" variant="outline">Take Quiz</Button>
                      </Link>
                    </div>
                    <div className="p-4 bg-gradient-to-br from-purple-50 to-pink-50 rounded-lg border border-purple-200">
                      <h4 className="font-semibold text-purple-900 mb-2">Review Materials</h4>
                      <p className="text-sm text-gray-700 mb-3">
                        Study flashcards on key concepts
                      </p>
                      <Link href="/resources">
                        <Button size="sm" className="w-full" variant="outline">View Resources</Button>
                      </Link>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            {/* Topics Mastered Tab */}
            <TabsContent value="topics" className="space-y-6">
              <Card className="border-2 border-green-100">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Award className="w-5 h-5 text-green-600" />
                    Mastered Topics
                  </CardTitle>
                  <CardDescription>Medical topics you&apos;ve successfully learned</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="grid md:grid-cols-2 gap-4">
                    {progress.topicsMastered.map((topic, index) => (
                      <div key={index} className="p-4 bg-gradient-to-br from-green-50 to-emerald-50 rounded-lg border-2 border-green-200">
                        <div className="flex items-start justify-between mb-2">
                          <h3 className="font-semibold text-green-900">{topic}</h3>
                          <CheckCircle2 className="w-5 h-5 text-green-600 flex-shrink-0" />
                        </div>
                        <p className="text-sm text-gray-600 mb-3">Completed with 85%+ accuracy</p>
                        <Progress value={100} className="h-2" />
                      </div>
                    ))}
                  </div>
                  <div className="mt-6 p-4 bg-green-50 rounded-lg border border-green-200">
                    <p className="text-sm text-gray-700">
                      <strong>Great progress!</strong> You&apos;ve mastered {progress.topicsMastered.length} topics. 
                      Keep learning to unlock more advanced content through the DrZero adaptive curriculum.
                    </p>
                  </div>
                </CardContent>
              </Card>

              {/* Next Topics to Master */}
              <Card className="border-2 border-blue-100">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Target className="w-5 h-5 text-blue-600" />
                    Recommended Next Topics
                  </CardTitle>
                  <CardDescription>Based on your learning trajectory</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {["Advanced Pharmacology", "Critical Care Medicine", "Surgical Procedures"].map((topic, index) => (
                      <div key={index} className="p-4 bg-gray-50 rounded-lg border-2 border-gray-200 hover:border-blue-300 transition-colors">
                        <div className="flex items-center justify-between mb-3">
                          <h3 className="font-semibold text-gray-900">{topic}</h3>
                          <Badge variant="secondary">In Progress</Badge>
                        </div>
                        <Progress value={Math.random() * 50} className="h-2 mb-2" />
                        <div className="flex justify-between items-center text-sm text-gray-600">
                          <span>{Math.floor(Math.random() * 5) + 1} lessons remaining</span>
                          <Link href="/tutor">
                            <Button size="sm" variant="link" className="h-auto p-0">
                              Continue Learning →
                            </Button>
                          </Link>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            {/* AI Insights Tab */}
            <TabsContent value="insights" className="space-y-6">
              <Card className="border-2 border-purple-100">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Brain className="w-5 h-5 text-purple-600" />
                    DrZero AI Analysis
                  </CardTitle>
                  <CardDescription>Self-evolving insights from your learning patterns</CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="p-6 bg-gradient-to-br from-purple-50 to-pink-50 rounded-lg border-2 border-purple-200">
                    <h3 className="font-bold text-purple-900 mb-3 text-lg">Multi-Hop Reasoning Performance</h3>
                    <p className="text-gray-700 mb-4">
                      Your ability to solve complex, multi-step clinical problems has improved by <strong>23%</strong> over the past 2 weeks.
                      The DrZero framework has adapted to provide you with increasingly challenging scenarios.
                    </p>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="p-3 bg-white rounded-lg">
                        <div className="text-sm text-gray-600 mb-1">1-Hop Questions</div>
                        <div className="text-2xl font-bold text-green-600">92%</div>
                      </div>
                      <div className="p-3 bg-white rounded-lg">
                        <div className="text-sm text-gray-600 mb-1">2-Hop Questions</div>
                        <div className="text-2xl font-bold text-blue-600">85%</div>
                      </div>
                      <div className="p-3 bg-white rounded-lg">
                        <div className="text-sm text-gray-600 mb-1">3-Hop Questions</div>
                        <div className="text-2xl font-bold text-orange-600">78%</div>
                      </div>
                      <div className="p-3 bg-white rounded-lg">
                        <div className="text-sm text-gray-600 mb-1">4+ Hop Questions</div>
                        <div className="text-2xl font-bold text-red-600">65%</div>
                      </div>
                    </div>
                  </div>

                  <div className="p-6 bg-gradient-to-br from-blue-50 to-indigo-50 rounded-lg border-2 border-blue-200">
                    <h3 className="font-bold text-blue-900 mb-3 text-lg">Proposer-Solver Dynamics</h3>
                    <p className="text-gray-700 mb-4">
                      The AI proposer has generated <strong>147 questions</strong> tailored to your skill level.
                      As you improve, questions automatically become more challenging to maintain optimal learning difficulty.
                    </p>
                    <div className="space-y-3">
                      <div>
                        <div className="flex justify-between text-sm mb-1">
                          <span>Question Difficulty Match</span>
                          <span className="font-semibold">88%</span>
                        </div>
                        <Progress value={88} className="h-2" />
                      </div>
                      <div>
                        <div className="flex justify-between text-sm mb-1">
                          <span>Solver Success Rate</span>
                          <span className="font-semibold">76%</span>
                        </div>
                        <Progress value={76} className="h-2" />
                      </div>
                    </div>
                  </div>

                  <div className="p-6 bg-gradient-to-br from-green-50 to-emerald-50 rounded-lg border-2 border-green-200">
                    <h3 className="font-bold text-green-900 mb-3 text-lg">Learning Velocity</h3>
                    <p className="text-gray-700 mb-4">
                      Your learning speed has accelerated by <strong>31%</strong> compared to initial sessions.
                      The self-evolving curriculum is working effectively for your learning style.
                    </p>
                    <div className="flex items-center gap-3 text-sm text-gray-700">
                      <Zap className="w-5 h-5 text-green-600" />
                      <span>Average time to mastery: <strong>18 days</strong> per topic</span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </>
  );
}