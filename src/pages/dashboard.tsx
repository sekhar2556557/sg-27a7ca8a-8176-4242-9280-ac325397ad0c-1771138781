import { SEO } from "@/components/SEO";
import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { TrendingUp, Brain, Target, Clock, Award, BookOpen, Activity } from "lucide-react";
import Link from "next/link";

export default function DashboardPage() {
  const [stats, setStats] = useState({
    sessionsToday: 3,
    topicsMastered: 12,
    currentLevel: "Intermediate",
    averageScore: 78,
    totalStudyTime: 45, // hours
    streak: 7 // days
  });

  const [recentActivity, setRecentActivity] = useState([
    { topic: "Cardiovascular Physiology", score: 85, time: "2 hours ago" },
    { topic: "Respiratory Disorders", score: 72, time: "5 hours ago" },
    { topic: "Pharmacology Basics", score: 90, time: "Yesterday" }
  ]);

  const [topicProgress, setTopicProgress] = useState([
    { topic: "Cardiology", proficiency: 85, hopsCompleted: 45 },
    { topic: "Neurology", proficiency: 62, hopsCompleted: 28 },
    { topic: "Pharmacology", proficiency: 78, hopsCompleted: 38 },
    { topic: "Pathophysiology", proficiency: 71, hopsCompleted: 32 },
    { topic: "Immunology", proficiency: 55, hopsCompleted: 20 }
  ]);

  const [strengths, setStrengths] = useState([
    "Diagnostic reasoning",
    "Pathophysiology",
    "Clinical correlation"
  ]);

  const [weaknesses, setWeaknesses] = useState([
    "Pharmacology",
    "Neurology",
    "Biostatistics"
  ]);

  return (
    <>
      <SEO 
        title="Learning Dashboard - Track Your Progress"
        description="Monitor your medical education progress with AI-powered analytics and personalized insights."
      />
      
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-indigo-50">
        <div className="container mx-auto px-4 py-8">
          {/* Header */}
          <div className="mb-8 flex items-center justify-between">
            <div>
              <h1 className="text-4xl font-bold mb-2">Learning Dashboard</h1>
              <p className="text-gray-600">Track your progress and optimize your study strategy</p>
            </div>
            <Link href="/">
              <Button variant="outline">Back to Home</Button>
            </Link>
          </div>

          {/* Key Metrics */}
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-medium text-gray-600">Sessions Today</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex items-center gap-2">
                  <Clock className="w-5 h-5 text-blue-600" />
                  <span className="text-3xl font-bold">{stats.sessionsToday}</span>
                </div>
                <p className="text-sm text-gray-500 mt-2">+2 from yesterday</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-medium text-gray-600">Topics Mastered</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex items-center gap-2">
                  <Brain className="w-5 h-5 text-indigo-600" />
                  <span className="text-3xl font-bold">{stats.topicsMastered}</span>
                </div>
                <p className="text-sm text-gray-500 mt-2">Proficiency ≥ 80%</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-medium text-gray-600">Average Score</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex items-center gap-2">
                  <Target className="w-5 h-5 text-green-600" />
                  <span className="text-3xl font-bold">{stats.averageScore}%</span>
                </div>
                <p className="text-sm text-gray-500 mt-2">Last 30 days</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-medium text-gray-600">Study Streak</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex items-center gap-2">
                  <Award className="w-5 h-5 text-orange-600" />
                  <span className="text-3xl font-bold">{stats.streak}</span>
                  <span className="text-lg text-gray-600">days</span>
                </div>
                <p className="text-sm text-gray-500 mt-2">Keep it up!</p>
              </CardContent>
            </Card>
          </div>

          {/* Main Content Tabs */}
          <Tabs defaultValue="progress" className="space-y-6">
            <TabsList className="grid w-full grid-cols-3 max-w-md">
              <TabsTrigger value="progress">Progress</TabsTrigger>
              <TabsTrigger value="activity">Activity</TabsTrigger>
              <TabsTrigger value="insights">Insights</TabsTrigger>
            </TabsList>

            {/* Progress Tab */}
            <TabsContent value="progress" className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <TrendingUp className="w-5 h-5 text-blue-600" />
                    Topic Proficiency
                  </CardTitle>
                  <CardDescription>
                    Your mastery level across medical subjects (DrZero adaptive learning)
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  {topicProgress.map((topic) => (
                    <div key={topic.topic} className="space-y-2">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="font-medium">{topic.topic}</p>
                          <p className="text-sm text-gray-500">{topic.hopsCompleted} multi-hop questions completed</p>
                        </div>
                        <Badge variant={topic.proficiency >= 80 ? "default" : "secondary"}>
                          {topic.proficiency}%
                        </Badge>
                      </div>
                      <Progress value={topic.proficiency} className="h-2" />
                    </div>
                  ))}
                </CardContent>
              </Card>

              <div className="grid md:grid-cols-2 gap-6">
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">Strengths 💪</CardTitle>
                    <CardDescription>Areas where you excel</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-2">
                      {strengths.map((strength) => (
                        <div key={strength} className="flex items-center gap-2 p-3 bg-green-50 rounded-lg">
                          <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                          <span className="text-sm font-medium">{strength}</span>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">Focus Areas 🎯</CardTitle>
                    <CardDescription>Topics needing more practice</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-2">
                      {weaknesses.map((weakness) => (
                        <div key={weakness} className="flex items-center justify-between p-3 bg-orange-50 rounded-lg">
                          <div className="flex items-center gap-2">
                            <div className="w-2 h-2 bg-orange-500 rounded-full"></div>
                            <span className="text-sm font-medium">{weakness}</span>
                          </div>
                          <Button size="sm" variant="ghost" className="h-7 text-xs">
                            Practice
                          </Button>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              </div>
            </TabsContent>

            {/* Activity Tab */}
            <TabsContent value="activity" className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Activity className="w-5 h-5 text-indigo-600" />
                    Recent Activity
                  </CardTitle>
                  <CardDescription>Your latest learning sessions</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {recentActivity.map((activity, idx) => (
                      <div key={idx} className="flex items-center justify-between p-4 border rounded-lg hover:bg-gray-50 transition-colors">
                        <div className="flex items-center gap-4">
                          <div className={`w-12 h-12 rounded-full flex items-center justify-center ${
                            activity.score >= 80 ? "bg-green-100 text-green-700" :
                            activity.score >= 60 ? "bg-blue-100 text-blue-700" :
                            "bg-orange-100 text-orange-700"
                          }`}>
                            <span className="font-bold">{activity.score}</span>
                          </div>
                          <div>
                            <p className="font-medium">{activity.topic}</p>
                            <p className="text-sm text-gray-500">{activity.time}</p>
                          </div>
                        </div>
                        <Button variant="ghost" size="sm">
                          Review
                        </Button>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Study Time This Week</CardTitle>
                  <CardDescription>Daily breakdown of your study sessions</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((day, idx) => {
                      const hours = Math.floor(Math.random() * 4) + 1;
                      return (
                        <div key={day} className="flex items-center gap-3">
                          <span className="w-12 text-sm font-medium">{day}</span>
                          <div className="flex-1">
                            <div className="h-8 bg-blue-100 rounded" style={{ width: `${(hours / 4) * 100}%` }}>
                              <div className="h-full bg-blue-500 rounded flex items-center justify-center text-white text-sm font-medium">
                                {hours}h
                              </div>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            {/* Insights Tab */}
            <TabsContent value="insights" className="space-y-6">
              <Card className="bg-gradient-to-br from-blue-50 to-indigo-50">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Brain className="w-6 h-6 text-blue-600" />
                    AI-Powered Insights
                  </CardTitle>
                  <CardDescription>
                    DrZero adaptive learning recommendations
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="p-4 bg-white rounded-lg border-l-4 border-blue-500">
                    <h4 className="font-semibold mb-2">🎯 Optimal Learning Zone</h4>
                    <p className="text-sm text-gray-700">
                      You're currently performing best with 2-3 hop questions in Cardiology. 
                      The system will continue to present similar complexity to maintain your engagement.
                    </p>
                  </div>

                  <div className="p-4 bg-white rounded-lg border-l-4 border-green-500">
                    <h4 className="font-semibold mb-2">📈 Performance Trend</h4>
                    <p className="text-sm text-gray-700">
                      Your diagnostic reasoning scores have improved by 15% over the past two weeks. 
                      Great progress! Continue practicing with multi-hop clinical cases.
                    </p>
                  </div>

                  <div className="p-4 bg-white rounded-lg border-l-4 border-orange-500">
                    <h4 className="font-semibold mb-2">⚡ Focus Recommendation</h4>
                    <p className="text-sm text-gray-700">
                      Your Pharmacology proficiency is below target. Spend 30 minutes daily on 
                      drug mechanism questions to improve. The system will adapt difficulty as you progress.
                    </p>
                  </div>

                  <div className="p-4 bg-white rounded-lg border-l-4 border-purple-500">
                    <h4 className="font-semibold mb-2">🧠 Multi-Hop Mastery</h4>
                    <p className="text-sm text-gray-700">
                      You've successfully completed 127 multi-hop reasoning questions. 
                      You're ready for 4-hop advanced scenarios in your strong topics.
                    </p>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Recommended Next Steps</CardTitle>
                  <CardDescription>Personalized study plan based on your performance</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    <Link href="/tutor">
                      <Button className="w-full justify-start" variant="outline">
                        <BookOpen className="w-4 h-4 mr-2" />
                        Review Pharmacology concepts (Weakness area)
                      </Button>
                    </Link>
                    <Link href="/cases">
                      <Button className="w-full justify-start" variant="outline">
                        <Activity className="w-4 h-4 mr-2" />
                        Practice 3-hop Cardiology cases (Strength area)
                      </Button>
                    </Link>
                    <Button className="w-full justify-start" variant="outline">
                      <Target className="w-4 h-4 mr-2" />
                      Take adaptive quiz on Neurology
                    </Button>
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