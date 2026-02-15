import { SEO } from "@/components/SEO";
import { Navigation } from "@/components/Navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Brain, BookOpen, Activity, Target, TrendingUp, MessageSquare, Sparkles, GraduationCap, Search } from "lucide-react";
import Link from "next/link";

export default function Home() {
  return (
    <>
      <SEO 
        title="MedAI Tutor - AI-Powered Medical Education for Students"
        description="Master medical concepts with self-evolving AI tutor inspired by DrZero. Multi-hop reasoning, case-based learning, and personalized study paths."
      />
      
      <Navigation />
      
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-indigo-50">
        {/* Hero Section */}
        <div className="container mx-auto px-4 py-16">
          <div className="text-center mb-16">
            <div className="inline-flex items-center gap-2 bg-blue-100 text-blue-700 px-4 py-2 rounded-full mb-6 font-medium">
              <Sparkles className="w-4 h-4" />
              <span>Powered by DrZero Self-Evolving Framework</span>
            </div>
            <h1 className="text-5xl md:text-6xl font-bold mb-6 bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">
              Master Medicine with AI
            </h1>
            <p className="text-xl text-gray-600 max-w-3xl mx-auto mb-8">
              Advanced AI tutor that adapts to your learning pace. Practice complex medical cases, 
              sharpen diagnostic reasoning, and ace your exams with personalized guidance.
            </p>
            <div className="flex flex-wrap gap-4 justify-center">
              <Link href="/tutor">
                <Button size="lg" className="bg-blue-600 hover:bg-blue-700 text-lg px-8 py-6">
                  <Brain className="w-5 h-5 mr-2" />
                  Start Learning
                </Button>
              </Link>
              <Link href="/cases">
                <Button size="lg" variant="outline" className="text-lg px-8 py-6">
                  <Activity className="w-5 h-5 mr-2" />
                  Browse Cases
                </Button>
              </Link>
            </div>
          </div>

          {/* DrZero Framework Features */}
          <div className="mb-16">
            <h2 className="text-3xl font-bold text-center mb-8">DrZero-Inspired Learning System</h2>
            <div className="grid md:grid-cols-3 gap-6">
              <Card className="border-2 border-blue-100 hover:border-blue-300 transition-colors">
                <CardHeader>
                  <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center mb-4">
                    <TrendingUp className="w-6 h-6 text-blue-600" />
                  </div>
                  <CardTitle>Self-Evolving Curriculum</CardTitle>
                  <CardDescription>
                    AI generates increasingly challenging questions based on your performance, 
                    creating a personalized learning path that evolves with you.
                  </CardDescription>
                </CardHeader>
              </Card>

              <Card className="border-2 border-indigo-100 hover:border-indigo-300 transition-colors">
                <CardHeader>
                  <div className="w-12 h-12 bg-indigo-100 rounded-lg flex items-center justify-center mb-4">
                    <Search className="w-6 h-6 text-indigo-600" />
                  </div>
                  <CardTitle>Multi-Hop Reasoning</CardTitle>
                  <CardDescription>
                    Practice complex diagnostic chains requiring multiple reasoning steps, 
                    just like real clinical scenarios you'll face in practice.
                  </CardDescription>
                </CardHeader>
              </Card>

              <Card className="border-2 border-purple-100 hover:border-purple-300 transition-colors">
                <CardHeader>
                  <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center mb-4">
                    <Brain className="w-6 h-6 text-purple-600" />
                  </div>
                  <CardTitle>Adaptive Intelligence</CardTitle>
                  <CardDescription>
                    Proposer-solver architecture analyzes your responses and adjusts difficulty 
                    automatically to keep you in the optimal learning zone.
                  </CardDescription>
                </CardHeader>
              </Card>
            </div>
          </div>

          {/* Core Features */}
          <div className="mb-16">
            <h2 className="text-3xl font-bold text-center mb-8">Comprehensive Learning Tools</h2>
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              <Card className="hover:shadow-lg transition-shadow">
                <CardHeader>
                  <MessageSquare className="w-8 h-8 text-blue-600 mb-3" />
                  <CardTitle>AI Tutor Chat</CardTitle>
                  <CardDescription>
                    24/7 interactive tutor powered by advanced medical AI. Ask questions, 
                    discuss cases, and get instant explanations.
                  </CardDescription>
                </CardHeader>
              </Card>

              <Card className="hover:shadow-lg transition-shadow">
                <CardHeader>
                  <Activity className="w-8 h-8 text-red-600 mb-3" />
                  <CardTitle>Clinical Cases</CardTitle>
                  <CardDescription>
                    Real-world medical scenarios with patient presentations, lab results, 
                    and imaging studies for hands-on practice.
                  </CardDescription>
                </CardHeader>
              </Card>

              <Card className="hover:shadow-lg transition-shadow">
                <CardHeader>
                  <Target className="w-8 h-8 text-green-600 mb-3" />
                  <CardTitle>Diagnostic Practice</CardTitle>
                  <CardDescription>
                    Sharpen your clinical reasoning with systematic approaches to 
                    differential diagnosis and treatment planning.
                  </CardDescription>
                </CardHeader>
              </Card>

              <Card className="hover:shadow-lg transition-shadow">
                <CardHeader>
                  <BookOpen className="w-8 h-8 text-purple-600 mb-3" />
                  <CardTitle>Study Resources</CardTitle>
                  <CardDescription>
                    Curated flashcards, notes, and high-yield topics organized by 
                    subject and difficulty level.
                  </CardDescription>
                </CardHeader>
              </Card>

              <Card className="hover:shadow-lg transition-shadow">
                <CardHeader>
                  <TrendingUp className="w-8 h-8 text-orange-600 mb-3" />
                  <CardTitle>Progress Analytics</CardTitle>
                  <CardDescription>
                    Track your performance across topics, identify weak areas, 
                    and monitor improvement over time.
                  </CardDescription>
                </CardHeader>
              </Card>

              <Card className="hover:shadow-lg transition-shadow">
                <CardHeader>
                  <GraduationCap className="w-8 h-8 text-indigo-600 mb-3" />
                  <CardTitle>Exam Preparation</CardTitle>
                  <CardDescription>
                    USMLE-style questions with detailed explanations and 
                    performance-based difficulty adjustment.
                  </CardDescription>
                </CardHeader>
              </Card>
            </div>
          </div>

          {/* How It Works */}
          <div className="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-2xl p-8 mb-16">
            <h2 className="text-3xl font-bold text-center mb-8">How the AI Tutor Works</h2>
            <div className="grid md:grid-cols-4 gap-6">
              <div className="text-center">
                <div className="w-16 h-16 bg-blue-600 text-white rounded-full flex items-center justify-center text-2xl font-bold mx-auto mb-4">
                  1
                </div>
                <h3 className="font-semibold mb-2">Initial Assessment</h3>
                <p className="text-sm text-gray-600">
                  AI evaluates your current knowledge level across medical topics
                </p>
              </div>
              <div className="text-center">
                <div className="w-16 h-16 bg-indigo-600 text-white rounded-full flex items-center justify-center text-2xl font-bold mx-auto mb-4">
                  2
                </div>
                <h3 className="font-semibold mb-2">Adaptive Learning</h3>
                <p className="text-sm text-gray-600">
                  System generates personalized questions matching your skill level
                </p>
              </div>
              <div className="text-center">
                <div className="w-16 h-16 bg-purple-600 text-white rounded-full flex items-center justify-center text-2xl font-bold mx-auto mb-4">
                  3
                </div>
                <h3 className="font-semibold mb-2">Performance Analysis</h3>
                <p className="text-sm text-gray-600">
                  AI analyzes your responses and reasoning patterns
                </p>
              </div>
              <div className="text-center">
                <div className="w-16 h-16 bg-pink-600 text-white rounded-full flex items-center justify-center text-2xl font-bold mx-auto mb-4">
                  4
                </div>
                <h3 className="font-semibold mb-2">Continuous Evolution</h3>
                <p className="text-sm text-gray-600">
                  Curriculum evolves based on your progress and mastery
                </p>
              </div>
            </div>
          </div>

          {/* CTA Section */}
          <div className="text-center bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-2xl p-12">
            <h2 className="text-3xl font-bold mb-4">Ready to Transform Your Medical Education?</h2>
            <p className="text-xl mb-8 opacity-90">
              Join thousands of medical students mastering medicine with AI-powered learning
            </p>
            <Link href="/tutor">
              <Button size="lg" variant="secondary" className="text-lg px-8 py-6">
                <Brain className="w-5 h-5 mr-2" />
                Start Your First Session
              </Button>
            </Link>
          </div>
        </div>
      </div>
    </>
  );
}