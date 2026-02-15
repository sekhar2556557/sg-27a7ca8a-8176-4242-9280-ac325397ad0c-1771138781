import { SEO } from "@/components/SEO";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { BookOpen, Search, Star, TrendingUp, Brain, FileText, Video, Headphones } from "lucide-react";
import Link from "next/link";

export default function ResourcesPage() {
  const [searchQuery, setSearchQuery] = useState("");

  const flashcardDecks = [
    {
      id: 1,
      title: "Cardiovascular Pathophysiology",
      cards: 150,
      mastered: 89,
      difficulty: "Intermediate",
      category: "Cardiology"
    },
    {
      id: 2,
      title: "Pharmacology: Beta Blockers",
      cards: 45,
      mastered: 32,
      difficulty: "Advanced",
      category: "Pharmacology"
    },
    {
      id: 3,
      title: "Respiratory System Anatomy",
      cards: 75,
      mastered: 60,
      difficulty: "Beginner",
      category: "Anatomy"
    },
    {
      id: 4,
      title: "Neurology: Cranial Nerves",
      cards: 60,
      mastered: 45,
      difficulty: "Intermediate",
      category: "Neurology"
    }
  ];

  const studyGuides = [
    {
      id: 1,
      title: "Complete Guide to Heart Failure",
      type: "PDF",
      pages: 45,
      readTime: "2 hours",
      category: "Cardiology",
      difficulty: "Intermediate"
    },
    {
      id: 2,
      title: "USMLE Step 1: High-Yield Topics",
      type: "PDF",
      pages: 120,
      readTime: "6 hours",
      category: "Exam Prep",
      difficulty: "Advanced"
    },
    {
      id: 3,
      title: "Clinical Skills: Physical Examination",
      type: "Video",
      duration: "45 min",
      category: "Clinical Skills",
      difficulty: "Beginner"
    },
    {
      id: 4,
      title: "Pharmacology Mechanisms Explained",
      type: "Audio",
      duration: "90 min",
      category: "Pharmacology",
      difficulty: "Intermediate"
    }
  ];

  const topics = [
    { name: "Cardiology", questions: 450, avgScore: 78 },
    { name: "Neurology", questions: 320, avgScore: 72 },
    { name: "Pharmacology", questions: 580, avgScore: 85 },
    { name: "Pathophysiology", questions: 410, avgScore: 80 },
    { name: "Immunology", questions: 290, avgScore: 68 },
    { name: "Microbiology", questions: 340, avgScore: 75 }
  ];

  return (
    <>
      <SEO 
        title="Study Resources - Medical Learning Materials"
        description="Access comprehensive study resources including flashcards, study guides, and high-yield medical topics."
      />
      
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-indigo-50">
        <div className="container mx-auto px-4 py-8">
          {/* Header */}
          <div className="mb-8">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h1 className="text-4xl font-bold mb-2">Study Resources</h1>
                <p className="text-gray-600">Comprehensive learning materials powered by AI</p>
              </div>
              <Link href="/">
                <Button variant="outline">Back to Home</Button>
              </Link>
            </div>

            {/* Search Bar */}
            <div className="relative max-w-2xl">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
              <Input
                placeholder="Search topics, flashcards, or study guides..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
              />
            </div>
          </div>

          <Tabs defaultValue="flashcards" className="space-y-6">
            <TabsList className="grid w-full grid-cols-3 max-w-md">
              <TabsTrigger value="flashcards">Flashcards</TabsTrigger>
              <TabsTrigger value="guides">Study Guides</TabsTrigger>
              <TabsTrigger value="topics">Topics</TabsTrigger>
            </TabsList>

            {/* Flashcards Tab */}
            <TabsContent value="flashcards" className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <BookOpen className="w-5 h-5 text-blue-600" />
                    Flashcard Decks
                  </CardTitle>
                  <CardDescription>
                    Spaced repetition learning with AI-generated flashcards
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="grid md:grid-cols-2 gap-4">
                    {flashcardDecks.map((deck) => (
                      <Card key={deck.id} className="hover:shadow-md transition-shadow">
                        <CardHeader>
                          <div className="flex items-start justify-between">
                            <div className="flex-1">
                              <CardTitle className="text-lg mb-2">{deck.title}</CardTitle>
                              <div className="flex gap-2 mb-3">
                                <Badge variant="secondary">{deck.category}</Badge>
                                <Badge variant={
                                  deck.difficulty === "Beginner" ? "outline" :
                                  deck.difficulty === "Intermediate" ? "default" : "destructive"
                                }>
                                  {deck.difficulty}
                                </Badge>
                              </div>
                            </div>
                            <Star className="w-5 h-5 text-yellow-500 fill-yellow-500" />
                          </div>
                        </CardHeader>
                        <CardContent>
                          <div className="space-y-3">
                            <div className="flex justify-between text-sm">
                              <span className="text-gray-600">Progress</span>
                              <span className="font-medium">{deck.mastered}/{deck.cards} cards</span>
                            </div>
                            <div className="w-full bg-gray-200 rounded-full h-2">
                              <div
                                className="bg-blue-600 h-2 rounded-full"
                                style={{ width: `${(deck.mastered / deck.cards) * 100}%` }}
                              />
                            </div>
                            <Button className="w-full mt-2">
                              Study Now
                            </Button>
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                </CardContent>
              </Card>

              <Card className="bg-gradient-to-r from-blue-50 to-indigo-50">
                <CardHeader>
                  <CardTitle>AI-Generated Flashcards</CardTitle>
                  <CardDescription>
                    Create custom flashcard decks on any medical topic using AI
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <Button className="w-full md:w-auto">
                    <Brain className="w-4 h-4 mr-2" />
                    Generate Custom Deck
                  </Button>
                </CardContent>
              </Card>
            </TabsContent>

            {/* Study Guides Tab */}
            <TabsContent value="guides" className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <FileText className="w-5 h-5 text-indigo-600" />
                    Study Guides & Materials
                  </CardTitle>
                  <CardDescription>
                    Comprehensive guides and multimedia learning resources
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {studyGuides.map((guide) => (
                      <Card key={guide.id} className="hover:shadow-md transition-shadow">
                        <CardContent className="pt-6">
                          <div className="flex items-start gap-4">
                            <div className="w-12 h-12 rounded-lg bg-gradient-to-br from-blue-100 to-indigo-100 flex items-center justify-center flex-shrink-0">
                              {guide.type === "PDF" && <FileText className="w-6 h-6 text-blue-600" />}
                              {guide.type === "Video" && <Video className="w-6 h-6 text-indigo-600" />}
                              {guide.type === "Audio" && <Headphones className="w-6 h-6 text-purple-600" />}
                            </div>
                            <div className="flex-1">
                              <h3 className="font-semibold text-lg mb-2">{guide.title}</h3>
                              <div className="flex flex-wrap gap-2 mb-3">
                                <Badge variant="secondary">{guide.category}</Badge>
                                <Badge variant="outline">{guide.difficulty}</Badge>
                                <Badge variant="outline">{guide.type}</Badge>
                              </div>
                              <p className="text-sm text-gray-600">
                                {"pages" in guide ? `${guide.pages} pages • ${guide.readTime}` : `Duration: ${guide.duration}`}
                              </p>
                            </div>
                            <Button>View</Button>
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            {/* Topics Tab */}
            <TabsContent value="topics" className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <TrendingUp className="w-5 h-5 text-green-600" />
                    High-Yield Topics
                  </CardTitle>
                  <CardDescription>
                    Practice questions organized by medical specialty
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {topics.map((topic) => (
                      <Card key={topic.name} className="hover:shadow-md transition-shadow cursor-pointer">
                        <CardContent className="pt-6">
                          <h3 className="font-semibold text-lg mb-3">{topic.name}</h3>
                          <div className="space-y-2">
                            <div className="flex justify-between text-sm">
                              <span className="text-gray-600">Questions</span>
                              <span className="font-medium">{topic.questions}</span>
                            </div>
                            <div className="flex justify-between text-sm">
                              <span className="text-gray-600">Avg Score</span>
                              <span className={`font-medium ${
                                topic.avgScore >= 80 ? "text-green-600" :
                                topic.avgScore >= 70 ? "text-blue-600" : "text-orange-600"
                              }`}>
                                {topic.avgScore}%
                              </span>
                            </div>
                            <Button className="w-full mt-3" variant="outline">
                              Practice Questions
                            </Button>
                          </div>
                        </CardContent>
                      </Card>
                    ))}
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