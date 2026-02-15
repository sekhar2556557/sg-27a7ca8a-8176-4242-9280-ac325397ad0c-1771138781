import { SEO } from "@/components/SEO";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Activity, Clock, TrendingUp, Brain, Search, Filter } from "lucide-react";
import Link from "next/link";
import { Navigation } from "@/components/Navigation";

const medicalCases = [
  {
    id: 1,
    title: "Acute Chest Pain in Emergency Department",
    description: "55-year-old male presents with sudden onset chest pain and diaphoresis",
    difficulty: "Intermediate",
    category: "Cardiology",
    hops: 2,
    duration: "15 min",
    color: "red",
    tags: ["Emergency", "Acute Care", "Diagnostics"]
  },
  {
    id: 2,
    title: "Pediatric Fever and Rash",
    description: "3-year-old with high fever and generalized maculopapular rash",
    difficulty: "Beginner",
    category: "Pediatrics",
    hops: 1,
    duration: "10 min",
    color: "blue",
    tags: ["Pediatrics", "Infectious Disease"]
  },
  {
    id: 3,
    title: "Progressive Neurological Symptoms",
    description: "42-year-old female with weakness, numbness, and visual disturbances",
    difficulty: "Advanced",
    category: "Neurology",
    hops: 4,
    duration: "25 min",
    color: "purple",
    tags: ["Neurology", "Complex Diagnosis"]
  },
  {
    id: 4,
    title: "Respiratory Distress Post-Surgery",
    description: "Post-operative patient developing shortness of breath and hypoxia",
    difficulty: "Intermediate",
    category: "Pulmonology",
    hops: 3,
    duration: "20 min",
    color: "green",
    tags: ["Pulmonology", "Post-operative"]
  },
  {
    id: 5,
    title: "Acute Abdominal Pain",
    description: "28-year-old with right lower quadrant pain, nausea, and fever",
    difficulty: "Beginner",
    category: "Surgery",
    hops: 2,
    duration: "12 min",
    color: "orange",
    tags: ["Surgery", "Emergency"]
  },
  {
    id: 6,
    title: "Complex Multi-System Disorder",
    description: "Patient with joint pain, skin changes, and kidney dysfunction",
    difficulty: "Advanced",
    category: "Rheumatology",
    hops: 4,
    duration: "30 min",
    color: "indigo",
    tags: ["Rheumatology", "Multi-system"]
  },
  {
    id: 7,
    title: "Diabetic Ketoacidosis",
    description: "Type 1 diabetic with altered mental status and fruity breath odor",
    difficulty: "Intermediate",
    category: "Endocrinology",
    hops: 2,
    duration: "18 min",
    color: "yellow",
    tags: ["Endocrinology", "Emergency"]
  },
  {
    id: 8,
    title: "Septic Shock Management",
    description: "Elderly patient with hypotension, fever, and suspected infection",
    difficulty: "Advanced",
    category: "Critical Care",
    hops: 3,
    duration: "22 min",
    color: "red",
    tags: ["Critical Care", "Emergency"]
  }
];

const difficultyColors = {
  "Beginner": "bg-green-100 text-green-700",
  "Intermediate": "bg-yellow-100 text-yellow-700",
  "Advanced": "bg-red-100 text-red-700"
};

export default function CasesPage() {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedDifficulty, setSelectedDifficulty] = useState<string>("all");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");

  const filteredCases = medicalCases.filter((medCase) => {
    const matchesSearch = medCase.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         medCase.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         medCase.tags.some(tag => tag.toLowerCase().includes(searchQuery.toLowerCase()));
    const matchesDifficulty = selectedDifficulty === "all" || medCase.difficulty === selectedDifficulty;
    const matchesCategory = selectedCategory === "all" || medCase.category === selectedCategory;
    return matchesSearch && matchesDifficulty && matchesCategory;
  });

  const categories = ["all", ...Array.from(new Set(medicalCases.map(c => c.category)))];

  return (
    <>
      <SEO 
        title="Medical Cases - Practice Clinical Reasoning"
        description="Practice with real-world medical cases. Multi-hop diagnostic reasoning inspired by DrZero framework."
      />
      
      <Navigation />
      
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-indigo-50">
        <div className="container mx-auto px-4 py-8">
          {/* Header */}
          <div className="mb-8">
            <h1 className="text-4xl font-bold mb-2">Clinical Cases</h1>
            <p className="text-gray-600">Practice diagnostic reasoning with multi-hop medical scenarios</p>
          </div>

          {/* DrZero Info Card */}
          <Card className="mb-8 bg-gradient-to-r from-blue-50 to-indigo-50 border-2 border-blue-200">
            <CardContent className="pt-6">
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 bg-blue-600 rounded-lg flex items-center justify-center flex-shrink-0">
                  <Brain className="w-6 h-6 text-white" />
                </div>
                <div>
                  <h3 className="font-semibold text-lg mb-2">DrZero Multi-Hop Reasoning</h3>
                  <p className="text-sm text-gray-700 mb-3">
                    Each case requires multiple reasoning steps (hops) to reach the diagnosis. 
                    The AI tracks your diagnostic process and provides feedback on your clinical reasoning chain.
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <Badge variant="secondary">1-hop: Direct diagnosis</Badge>
                    <Badge variant="secondary">2-hop: Single intermediary step</Badge>
                    <Badge variant="secondary">3-4 hop: Complex multi-step reasoning</Badge>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Filters */}
          <Card className="mb-6">
            <CardContent className="pt-6">
              <div className="flex flex-col md:flex-row gap-4">
                <div className="flex-1 relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                  <Input
                    placeholder="Search cases, symptoms, or specialties..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-10"
                  />
                </div>
                <div className="flex gap-3">
                  <Select value={selectedDifficulty} onValueChange={setSelectedDifficulty}>
                    <SelectTrigger className="w-[180px]">
                      <Filter className="w-4 h-4 mr-2" />
                      <SelectValue placeholder="Difficulty" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Difficulties</SelectItem>
                      <SelectItem value="Beginner">Beginner</SelectItem>
                      <SelectItem value="Intermediate">Intermediate</SelectItem>
                      <SelectItem value="Advanced">Advanced</SelectItem>
                    </SelectContent>
                  </Select>
                  <Select value={selectedCategory} onValueChange={setSelectedCategory}>
                    <SelectTrigger className="w-[180px]">
                      <SelectValue placeholder="Category" />
                    </SelectTrigger>
                    <SelectContent>
                      {categories.map(cat => (
                        <SelectItem key={cat} value={cat}>
                          {cat === "all" ? "All Categories" : cat}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Cases Grid */}
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 mb-12">
            {filteredCases.map((medCase) => (
              <Card key={medCase.id} className="hover:shadow-lg transition-all duration-300 border-2 hover:border-blue-300">
                <CardHeader>
                  <div className="flex items-start justify-between mb-3">
                    <Badge className={difficultyColors[medCase.difficulty as keyof typeof difficultyColors]}>
                      {medCase.difficulty}
                    </Badge>
                    <Badge variant="outline" className="flex items-center gap-1">
                      <TrendingUp className="w-3 h-3" />
                      {medCase.hops} hops
                    </Badge>
                  </div>
                  <CardTitle className="text-xl mb-2">{medCase.title}</CardTitle>
                  <CardDescription className="text-sm">{medCase.description}</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    <div className="flex flex-wrap gap-2">
                      {medCase.tags.map((tag, idx) => (
                        <Badge key={idx} variant="secondary" className="text-xs">
                          {tag}
                        </Badge>
                      ))}
                    </div>
                    <div className="flex items-center gap-4 text-sm text-gray-600">
                      <div className="flex items-center gap-1">
                        <Activity className={`w-4 h-4 text-${medCase.color}-600`} />
                        <span>{medCase.category}</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <Clock className="w-4 h-4" />
                        <span>{medCase.duration}</span>
                      </div>
                    </div>
                    <Button className="w-full mt-4">
                      Start Case
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          {filteredCases.length === 0 && (
            <div className="text-center py-12">
              <p className="text-gray-500">No cases match your filters. Try adjusting your search.</p>
            </div>
          )}

          {/* Info Section */}
          <div className="mt-12 grid md:grid-cols-3 gap-6">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">What are Hops?</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-gray-600">
                  Hops represent the number of reasoning steps required to reach the diagnosis. 
                  More hops mean more complex cases requiring deeper clinical thinking.
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Adaptive Difficulty</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-gray-600">
                  The AI adjusts case difficulty based on your performance, ensuring you're always 
                  challenged at the right level for optimal learning.
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Detailed Feedback</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-gray-600">
                  After each case, receive comprehensive feedback on your diagnostic reasoning, 
                  including alternative approaches and key learning points.
                </p>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </>
  );
}