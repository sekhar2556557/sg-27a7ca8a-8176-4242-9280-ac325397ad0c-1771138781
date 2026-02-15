import { SEO } from "@/components/SEO";
import { Navigation } from "@/components/Navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Brain, MessageCircle, Activity, Lightbulb, ArrowRight, CheckCircle, HelpCircle } from "lucide-react";
import { api, ReasoningChainResponse, ReasoningStep } from "@/lib/api";
import { useToast } from "@/hooks/use-toast";

export default function ReasoningPage() {
  const { toast } = useToast();
  const [caseDescription, setCaseDescription] = useState("");
  const [reasoningType, setReasoningType] = useState<"cot" | "socratic" | "diagnostic" | "treatment">("cot");
  const [isGenerating, setIsGenerating] = useState(false);
  const [reasoningChain, setReasoningChain] = useState<ReasoningChainResponse | null>(null);
  const [socraticTopic, setSocraticTopic] = useState("");
  const [socraticLevel, setSocraticLevel] = useState("intermediate");
  const [socraticDialogue, setSocraticDialogue] = useState<any>(null);

  const handleGenerateChain = async () => {
    if (!caseDescription.trim()) {
      toast({
        title: "No case description",
        description: "Please enter a medical case to analyze",
        variant: "destructive",
      });
      return;
    }

    setIsGenerating(true);
    try {
      const result = await api.generateReasoningChain(caseDescription, reasoningType);
      setReasoningChain(result);
      toast({
        title: "Reasoning chain generated",
        description: `Generated ${result.steps.length} reasoning steps`,
      });
    } catch (error) {
      toast({
        title: "Generation failed",
        description: error instanceof Error ? error.message : "Could not generate reasoning chain",
        variant: "destructive",
      });
    } finally {
      setIsGenerating(false);
    }
  };

  const handleSocraticDialogue = async () => {
    if (!socraticTopic.trim()) {
      toast({
        title: "No topic entered",
        description: "Please enter a topic for Socratic dialogue",
        variant: "destructive",
      });
      return;
    }

    setIsGenerating(true);
    try {
      const result = await api.socraticDialogue(socraticTopic, socraticLevel);
      setSocraticDialogue(result);
      toast({
        title: "Dialogue generated",
        description: "Socratic dialogue created successfully",
      });
    } catch (error) {
      toast({
        title: "Generation failed",
        description: error instanceof Error ? error.message : "Could not generate dialogue",
        variant: "destructive",
      });
    } finally {
      setIsGenerating(false);
    }
  };

  const getReasoningTypeLabel = (type: string) => {
    switch (type) {
      case "cot": return "Chain-of-Thought";
      case "socratic": return "Socratic Method";
      case "diagnostic": return "Diagnostic Reasoning";
      case "treatment": return "Treatment Planning";
      default: return type;
    }
  };

  return (
    <>
      <SEO title="Advanced Reasoning | MedAI Tutor" description="AI-powered medical reasoning chains" />
      <Navigation />
      <div className="container mx-auto px-4 py-8">
        <div className="max-w-6xl mx-auto space-y-6">
          <div className="text-center space-y-2">
            <h1 className="text-3xl font-bold">Advanced Medical Reasoning</h1>
            <p className="text-muted-foreground">AI-powered reasoning chains for clinical decision-making</p>
          </div>

          <Tabs defaultValue="chain" className="w-full">
            <TabsList className="grid w-full max-w-md mx-auto grid-cols-2">
              <TabsTrigger value="chain">Reasoning Chains</TabsTrigger>
              <TabsTrigger value="socratic">Socratic Dialogue</TabsTrigger>
            </TabsList>

            <TabsContent value="chain" className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Brain className="h-5 w-5" />
                    Generate Reasoning Chain
                  </CardTitle>
                  <CardDescription>Enter a medical case and select reasoning type</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                    {(["cot", "socratic", "diagnostic", "treatment"] as const).map((type) => (
                      <Button
                        key={type}
                        variant={reasoningType === type ? "default" : "outline"}
                        onClick={() => setReasoningType(type)}
                        className="text-xs"
                      >
                        {getReasoningTypeLabel(type)}
                      </Button>
                    ))}
                  </div>

                  <textarea
                    className="w-full p-4 border rounded-lg resize-none min-h-[120px]"
                    placeholder="Describe a medical case (e.g., 'A 45-year-old male presents with chest pain...')"
                    value={caseDescription}
                    onChange={(e) => setCaseDescription(e.target.value)}
                  />

                  <Button
                    onClick={handleGenerateChain}
                    disabled={isGenerating || !caseDescription.trim()}
                    className="w-full"
                  >
                    {isGenerating ? (
                      <>
                        <Activity className="mr-2 h-4 w-4 animate-spin" />
                        Generating...
                      </>
                    ) : (
                      <>
                        <Brain className="mr-2 h-4 w-4" />
                        Generate Reasoning Chain
                      </>
                    )}
                  </Button>
                </CardContent>
              </Card>

              {reasoningChain && (
                <div className="space-y-4">
                  <Card className="bg-primary/5">
                    <CardHeader>
                      <CardTitle>Case Summary</CardTitle>
                      <CardDescription>{reasoningChain.case_description}</CardDescription>
                    </CardHeader>
                    <CardContent>
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <Badge>{getReasoningTypeLabel(reasoningChain.reasoning_type)}</Badge>
                          <Badge variant="outline">Confidence: {(reasoningChain.confidence * 100).toFixed(0)}%</Badge>
                        </div>
                      </div>
                    </CardContent>
                  </Card>

                  <div className="space-y-4">
                    {reasoningChain.steps.map((step, index) => (
                      <Card key={index} className="border-l-4 border-l-primary">
                        <CardHeader className="pb-2">
                          <div className="flex items-center gap-2">
                            <div className="w-8 h-8 rounded-full bg-primary text-primary-foreground flex items-center justify-center text-sm font-bold">
                              {step.step}
                            </div>
                            <CardTitle className="text-lg">{step.title}</CardTitle>
                          </div>
                        </CardHeader>
                        <CardContent className="space-y-3">
                          <p className="text-muted-foreground">{step.content}</p>
                          
                          {step.key_points.length > 0 && (
                            <div>
                              <h5 className="text-sm font-semibold mb-2 flex items-center gap-2">
                                <Lightbulb className="h-4 w-4" />
                                Key Points
                              </h5>
                              <ul className="space-y-1">
                                {step.key_points.map((point, i) => (
                                  <li key={i} className="text-sm flex items-start gap-2">
                                    <CheckCircle className="h-4 w-4 text-green-500 mt-0.5 shrink-0" />
                                    {point}
                                  </li>
                                ))}
                              </ul>
                            </div>
                          )}

                          {step.questions_to_consider.length > 0 && (
                            <div>
                              <h5 className="text-sm font-semibold mb-2 flex items-center gap-2">
                                <HelpCircle className="h-4 w-4" />
                                Questions to Consider
                              </h5>
                              <ul className="space-y-1">
                                {step.questions_to_consider.map((q, i) => (
                                  <li key={i} className="text-sm text-muted-foreground flex items-start gap-2">
                                    <ArrowRight className="h-4 w-4 text-blue-500 mt-0.5 shrink-0" />
                                    {q}
                                  </li>
                                ))}
                              </ul>
                            </div>
                          )}
                        </CardContent>
                      </Card>
                    ))}
                  </div>

                  <Card>
                    <CardHeader>
                      <CardTitle>Final Conclusion</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <p className="text-lg font-medium">{reasoningChain.final_conclusion}</p>
                    </CardContent>
                  </Card>

                  {reasoningChain.suggested_resources.length > 0 && (
                    <Card>
                      <CardHeader>
                        <CardTitle>Suggested Resources</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <ul className="space-y-2">
                          {reasoningChain.suggested_resources.map((resource, i) => (
                            <li key={i} className="text-sm text-blue-600 hover:underline cursor-pointer">
                              {resource}
                            </li>
                          ))}
                        </ul>
                      </CardContent>
                    </Card>
                  )}
                </div>
              )}
            </TabsContent>

            <TabsContent value="socratic" className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <MessageCircle className="h-5 w-5" />
                    Socratic Dialogue
                  </CardTitle>
                  <CardDescription>AI-guided questioning to deepen understanding</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex gap-2">
                    {(["beginner", "intermediate", "advanced"] as const).map((level) => (
                      <Button
                        key={level}
                        variant={socraticLevel === level ? "default" : "outline"}
                        onClick={() => setSocraticLevel(level)}
                        className="capitalize"
                      >
                        {level}
                      </Button>
                    ))}
                  </div>

                  <input
                    type="text"
                    className="w-full p-4 border rounded-lg"
                    placeholder="Enter a medical topic (e.g., 'mechanism of action of beta-blockers')"
                    value={socraticTopic}
                    onChange={(e) => setSocraticTopic(e.target.value)}
                  />

                  <Button
                    onClick={handleSocraticDialogue}
                    disabled={isGenerating || !socraticTopic.trim()}
                    className="w-full"
                  >
                    {isGenerating ? (
                      <>
                        <Activity className="mr-2 h-4 w-4 animate-spin" />
                        Generating...
                      </>
                    ) : (
                      <>
                        <MessageCircle className="mr-2 h-4 w-4" />
                        Start Socratic Dialogue
                      </>
                    )}
                  </Button>
                </CardContent>
              </Card>

              {socraticDialogue && (
                <div className="space-y-4">
                  <Card>
                    <CardHeader>
                      <CardTitle>Dialogue on: {socraticTopic}</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      {socraticDialogue.dialogue.map((entry: any, index: number) => (
                        <div
                          key={index}
                          className={`flex gap-4 ${
                            entry.role === "tutor" ? "flex-row" : "flex-row-reverse"
                          }`}
                        >
                          <div
                            className={`max-w-[80%] p-4 rounded-lg ${
                              entry.role === "tutor"
                                ? "bg-primary text-primary-foreground"
                                : "bg-muted"
                            }`}
                          >
                            <p className="text-sm font-semibold mb-1">
                              {entry.role === "tutor" ? "AI Tutor" : "Student"}
                            </p>
                            <p>{entry.content}</p>
                            {entry.question_type && (
                              <Badge variant="outline" className="mt-2 text-xs">
                                {entry.question_type}
                              </Badge>
                            )}
                          </div>
                        </div>
                      ))}
                    </CardContent>
                  </Card>

                  {socraticDialogue.insights.length > 0 && (
                    <Card>
                      <CardHeader>
                        <CardTitle>Key Insights</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <ul className="space-y-2">
                          {socraticDialogue.insights.map((insight: string, i: number) => (
                            <li key={i} className="flex items-start gap-2">
                              <Lightbulb className="h-4 w-4 text-yellow-500 mt-0.5 shrink-0" />
                              {insight}
                            </li>
                          ))}
                        </ul>
                      </CardContent>
                    </Card>
                  )}

                  {socraticDialogue.follow_up_questions.length > 0 && (
                    <Card>
                      <CardHeader>
                        <CardTitle>Follow-up Questions</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <ul className="space-y-2">
                          {socraticDialogue.follow_up_questions.map((q: string, i: number) => (
                            <li key={i} className="flex items-start gap-2 text-muted-foreground">
                              <ArrowRight className="h-4 w-4 text-blue-500 mt-0.5 shrink-0" />
                              {q}
                            </li>
                          ))}
                        </ul>
                      </CardContent>
                    </Card>
                  )}
                </div>
              )}
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </>
  );
}