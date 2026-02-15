import { SEO } from "@/components/SEO";
import { Navigation } from "@/components/Navigation";
import { useState, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Upload, Image as ImageIcon, Activity, Scan, AlertCircle, CheckCircle, XCircle } from "lucide-react";
import { api } from "@/lib/api";
import { useToast } from "@/hooks/use-toast";

interface Finding {
  finding: string;
  location?: string;
  severity?: "low" | "medium" | "high";
  confidence: number;
  description?: string;
  recommendation?: string;
}

interface ImageAnalysisResponse {
  findings: Finding[];
  differentialDiagnosis: string[];
  clinicalCorrelation: string;
  recommendations: string[];
  summary: string;
  related_conditions?: string[];
  uncertainty?: string;
  analysis?: string;
}

export default function MultiModalPage() {
  const { toast } = useToast();
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imageType, setImageType] = useState<"xray" | "ct" | "mri" | "dermatology" | "pathology" | "general">("general");
  const [question, setQuestion] = useState("");
  const [analysis, setAnalysis] = useState<ImageAnalysisResponse | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 10 * 1024 * 1024) {
        toast({
          title: "File too large",
          description: "Please upload an image smaller than 10MB",
          variant: "destructive",
        });
        return;
      }
      setImageFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setSelectedImage(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleAnalyze = async () => {
    if (!imageFile) {
      toast({
        title: "No image selected",
        description: "Please upload a medical image to analyze",
        variant: "destructive",
      });
      return;
    }

    setIsAnalyzing(true);
    try {
      const result = await api.analyzeMedicalImage(imageFile, question || "What can you observe in this image?", imageType);
      setAnalysis(result);
      toast({
        title: "Analysis Complete",
        description: `Found ${result.findings.length} findings`,
      });
    } catch (error) {
      toast({
        title: "Analysis Failed",
        description: error instanceof Error ? error.message : "Could not analyze image",
        variant: "destructive",
      });
    } finally {
      setIsAnalyzing(false);
    }
  };

  const getSeverityColor = (severity?: string) => {
    switch (severity) {
      case "high": return "bg-red-500";
      case "medium": return "bg-yellow-500";
      case "low": return "bg-green-500";
      default: return "bg-blue-500";
    }
  };

  const getSeverityBadge = (severity?: string) => {
    switch (severity) {
      case "high": return <Badge variant="destructive">High</Badge>;
      case "medium": return <Badge variant="default">Medium</Badge>;
      case "low": return <Badge variant="secondary">Low</Badge>;
      default: return <Badge variant="outline">Unknown</Badge>;
    }
  };

  return (
    <>
      <SEO title="Multi-Modal AI Analysis | MedAI Tutor" description="Analyze medical images with AI" />
      <Navigation />
      <div className="container mx-auto px-4 py-8">
        <div className="max-w-6xl mx-auto space-y-6">
          <div className="text-center space-y-2">
            <h1 className="text-3xl font-bold">Multi-Modal AI Analysis</h1>
            <p className="text-muted-foreground">Upload medical images for AI-powered analysis and interpretation</p>
          </div>

          <Tabs defaultValue="image" className="w-full">
            <TabsList className="grid w-full max-w-md mx-auto grid-cols-2">
              <TabsTrigger value="image">Image Analysis</TabsTrigger>
              <TabsTrigger value="ecg">ECG Analysis</TabsTrigger>
            </TabsList>

            <TabsContent value="image" className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Upload className="h-5 w-5" />
                    Upload Medical Image
                  </CardTitle>
                  <CardDescription>Supported formats: JPEG, PNG, DICOM. Max size: 10MB</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex flex-wrap gap-2">
                    {(["xray", "ct", "mri", "dermatology", "pathology", "general"] as const).map((type) => (
                      <Badge
                        key={type}
                        variant={imageType === type ? "default" : "outline"}
                        className="cursor-pointer capitalize"
                        onClick={() => setImageType(type)}
                      >
                        {type === "ct" ? "CT Scan" : type}
                      </Badge>
                    ))}
                  </div>

                  <div
                    onClick={() => fileInputRef.current?.click()}
                    className={`border-2 border-dashed rounded-lg p-8 text-center cursor-pointer transition-colors ${selectedImage ? "border-primary bg-primary/5" : "border-muted hover:border-primary/50"}`}
                  >
                    {selectedImage ? (
                      <div className="relative">
                        <img
                          src={selectedImage}
                          alt="Medical image preview"
                          className="max-h-64 mx-auto rounded-lg object-contain"
                        />
                        <Button
                          variant="destructive"
                          size="sm"
                          className="absolute top-2 right-2"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedImage(null);
                            setImageFile(null);
                            setAnalysis(null);
                          }}
                        >
                          Remove
                        </Button>
                      </div>
                    ) : (
                      <div className="space-y-2">
                        <ImageIcon className="h-12 w-12 mx-auto text-muted-foreground" />
                        <p className="text-muted-foreground">Click to upload or drag and drop</p>
                        <p className="text-sm text-muted-foreground">X-rays, CT scans, MRIs, dermatology images</p>
                      </div>
                    )}
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={handleImageUpload}
                    />
                  </div>

                  <textarea
                    className="w-full p-3 border rounded-lg resize-none"
                    rows={2}
                    placeholder="Ask a specific question about the image (optional)..."
                    value={question}
                    onChange={(e) => setQuestion(e.target.value)}
                  />

                  <Button onClick={handleAnalyze} disabled={!imageFile || isAnalyzing} className="w-full">
                    {isAnalyzing ? (
                      <>
                        <Activity className="mr-2 h-4 w-4 animate-spin" />
                        Analyzing...
                      </>
                    ) : (
                      <>
                        <Scan className="mr-2 h-4 w-4" />
                        Analyze Image
                      </>
                    )}
                  </Button>
                </CardContent>
              </Card>

              {analysis && (
                <Card>
                  <CardHeader>
                    <CardTitle>Analysis Results</CardTitle>
                    <CardDescription>{analysis.uncertainty || analysis.summary}</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div>
                      <h4 className="font-semibold mb-2">AI Interpretation</h4>
                      <p className="text-muted-foreground">{analysis.analysis || analysis.clinicalCorrelation}</p>
                    </div>

                    <div>
                      <h4 className="font-semibold mb-2">Key Findings ({analysis.findings.length})</h4>
                      <div className="space-y-2">
                        {analysis.findings.map((finding, index) => (
                          <div key={index} className="border rounded-lg p-3">
                            <div className="flex items-center justify-between mb-1">
                              <span className="font-medium">{finding.description || finding.finding}</span>
                              {getSeverityBadge(finding.severity)}
                            </div>
                            <Progress value={finding.confidence * 100} className="h-2" />
                            <p className="text-sm text-muted-foreground mt-1">
                              Confidence: {(finding.confidence * 100).toFixed(1)}%
                            </p>
                            {finding.recommendation && (
                              <div className="flex items-center gap-2 mt-2 text-sm text-blue-600">
                                <AlertCircle className="h-4 w-4" />
                                {finding.recommendation}
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>

                    <div>
                      <h4 className="font-semibold mb-2">Recommendations</h4>
                      <ul className="space-y-1">
                        {(analysis.recommendations || analysis.differentialDiagnosis).map((rec, index) => (
                          <li key={index} className="flex items-center gap-2 text-sm">
                            <CheckCircle className="h-4 w-4 text-green-500" />
                            {rec}
                          </li>
                        ))}
                      </ul>
                    </div>

                    {analysis.related_conditions && (
                      <div>
                        <h4 className="font-semibold mb-2">Related Conditions</h4>
                        <div className="flex flex-wrap gap-2">
                          {analysis.related_conditions.map((condition, index) => (
                            <Badge key={index} variant="outline">{condition}</Badge>
                          ))}
                        </div>
                      </div>
                    )}
                  </CardContent>
                </Card>
              )}
            </TabsContent>

            <TabsContent value="ecg" className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Activity className="h-5 w-5" />
                    ECG Analysis
                  </CardTitle>
                  <CardDescription>Upload ECG data for rhythm analysis</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="text-center py-12 text-muted-foreground">
                    <Activity className="h-16 w-16 mx-auto mb-4 opacity-50" />
                    <p>ECG analysis coming soon</p>
                    <p className="text-sm">Upload ECG files or connect to monitoring devices</p>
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