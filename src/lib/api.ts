// API client for medical AI tutor backend with all enhancements

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

// Types
export interface RLRecommendation {
  difficulty: "beginner" | "intermediate" | "advanced";
  targetHops: number;
  category?: string;
  message: string;
  emotion?: "neutral" | "happy" | "thinking" | "encouraging" | "concerned";
  algorithm?: "ppo" | "sac" | "dqn";
  curriculumPhase?: string;
}

export interface TrainingStats {
  totalAttempts: number;
  correctAttempts: number;
  accuracy: number;
  averageHops: number;
  currentDifficulty: string;
  performanceScore: number;
  evolutionLevel: number;
  consecutiveCorrect: number;
  masteredTopics: number;
  explorationRate: number;
  policyUpdates: number;
  averageReward: number;
  curriculumProgress: number;
  knowledgeState: Record<string, number>;
}

export interface KnowledgeState {
  predictedMastery: number;
  topicMastery: Record<string, number>;
}

export interface CurriculumPhase {
  name: string;
  description: string;
  progress: number;
  recommendedDifficulty: "beginner" | "intermediate" | "advanced";
  targetHops: number;
  rlAlgorithm: "ppo" | "sac" | "dqn";
}

export interface EvaluateAnswerResponse {
  feedback: string;
  isCorrect: boolean;
}

export interface ImageAnalysisResponse {
  findings: Array<{
    finding: string;
    location?: string;
    severity?: "low" | "medium" | "high";
    confidence: number;
  }>;
  differentialDiagnosis: string[];
  clinicalCorrelation: string;
  recommendations: string[];
  summary: string;
}

export interface ReasoningChainResponse {
  caseText: string;
  steps: Array<{
    step: number;
    title: string;
    content: string;
    questions?: string[];
  }>;
  finalAnswer: string;
  confidence: number;
  timeTaken: number;
}

export interface TutorResponse {
  response: string;
  sources?: Array<{
    title: string;
    authors: string[];
    journal: string;
    year: number;
    pmid: string;
    url: string;
  }>;
  confidence?: number;
  followUpQuestions?: string[];
}

export interface User {
  id: number;
  username: string;
  email: string;
  created_at: string;
}

export interface TokenResponse {
  access_token: string;
  refresh_token: string;
  token_type: string;
}

export interface PubMedSearchResponse {
  query: string;
  total_results: number;
  articles: Array<{
    pmid: string;
    title: string;
    abstract: string;
    authors: string[];
    journal: string;
    publication_date: string;
    url: string;
  }>;
}

export interface RLProgressResponse {
  total_episodes: number;
  average_reward: number;
  best_reward: number;
  policy_loss: number;
  value_loss: number;
  entropy: number;
  epsilon: number;
}

export interface CurriculumPath {
  phase: string;
  topics: string[];
  prerequisites: string[];
  difficulty: string;
  estimated_time: number;
}

class MedAITutorAPI {
  private baseUrl: string;
  private token: string | null;

  constructor() {
    this.baseUrl = API_BASE_URL;
    this.token = typeof window !== "undefined" ? localStorage.getItem("token") : null;
  }

  private async fetch(endpoint: string, options: RequestInit = {}): Promise<any> {
    const url = `${this.baseUrl}${endpoint}`;
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
      ...options.headers as Record<string, string>,
    };

    if (this.token) {
      headers["Authorization"] = `Bearer ${this.token}`;
    }

    const response = await fetch(url, {
      ...options,
      headers,
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({ detail: "Unknown error" }));
      throw new Error(error.detail || `HTTP ${response.status}`);
    }

    return response.json();
  }

  // Authentication
  async login(username: string, password: string): Promise<TokenResponse> {
    const formData = new URLSearchParams();
    formData.append("username", username);
    formData.append("password", password);

    const response = await fetch(`${this.baseUrl}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: formData,
    });

    if (!response.ok) {
      throw new Error("Login failed");
    }

    const data = await response.json();
    this.token = data.access_token;
    if (typeof window !== "undefined") {
      localStorage.setItem("token", data.access_token);
      localStorage.setItem("refresh_token", data.refresh_token);
    }
    return data;
  }

  async register(username: string, email: string, password: string): Promise<User> {
    return this.fetch("/api/auth/register", {
      method: "POST",
      body: JSON.stringify({ username, email, password }),
    });
  }

  async getCurrentUser(): Promise<User> {
    return this.fetch("/api/auth/me");
  }

  // RL and Training
  async getRLRecommendation(): Promise<RLRecommendation> {
    return this.fetch("/api/rl/recommendation");
  }

  async getTrainingStats(): Promise<TrainingStats> {
    return this.fetch("/api/rl/stats");
  }

  async getKnowledgeState(): Promise<KnowledgeState> {
    return this.fetch("/api/rl/knowledge-state");
  }

  async getCurrentCurriculumPhase(): Promise<CurriculumPhase> {
    return this.fetch("/api/rl/curriculum-phase");
  }

  // Questions
  async generateQuestion(difficulty: string, hops: number, category?: string): Promise<string> {
    const params = new URLSearchParams({ difficulty, hops: hops.toString() });
    if (category) params.append("category", category);
    return this.fetch(`/api/tutor/generate-question?${params}`);
  }

  async evaluateAnswer(question: string, answer: string): Promise<EvaluateAnswerResponse> {
    return this.fetch("/api/tutor/evaluate-answer", {
      method: "POST",
      body: JSON.stringify({ question, answer }),
    });
  }

  async getHint(question: string, hintLevel: number): Promise<string> {
    return this.fetch("/api/tutor/get-hint", {
      method: "POST",
      body: JSON.stringify({ question, hint_level: hintLevel }),
    });
  }

  // Multi-modal AI
  async analyzeMedicalImage(image: File, question: string, imageType: string): Promise<ImageAnalysisResponse> {
    const formData = new FormData();
    formData.append("image", image);
    formData.append("question", question);
    formData.append("image_type", imageType);

    const response = await fetch(`${this.baseUrl}/api/multimodal/analyze`, {
      method: "POST",
      headers: this.token ? { Authorization: `Bearer ${this.token}` } : {},
      body: formData,
    });

    if (!response.ok) {
      throw new Error("Image analysis failed");
    }

    return response.json();
  }

  // Reasoning Chains
  async generateReasoningChain(caseText: string, method: string): Promise<ReasoningChainResponse> {
    return this.fetch("/api/reasoning/generate", {
      method: "POST",
      body: JSON.stringify({ case_text: caseText, method }),
    });
  }

  async getSocraticQuestion(caseText: string, previousAnswers: string[]): Promise<string> {
    return this.fetch("/api/reasoning/socratic", {
      method: "POST",
      body: JSON.stringify({ case_text: caseText, previous_answers: previousAnswers }),
    });
  }

  // Tutor Chat
  async chatWithTutor(message: string, conversationHistory?: Array<{ role: string; content: string }>): Promise<TutorResponse> {
    return this.fetch("/api/tutor/chat", {
      method: "POST",
      body: JSON.stringify({
        messages: conversationHistory ? [...conversationHistory, { role: "user", content: message }] : [{ role: "user", content: message }],
      }),
    });
  }

  // PubMed Search
  async searchPubMed(query: string, maxResults: number = 10): Promise<PubMedSearchResponse> {
    return this.fetch("/api/pubmed/search", {
      method: "POST",
      body: JSON.stringify({ query, max_results: maxResults }),
    });
  }

  // RL Training Progress
  async getTrainingProgress(userId: number): Promise<RLProgressResponse> {
    return this.fetch(`/api/rl/train/${userId}`);
  }

  // Curriculum
  async getCurriculumPath(specialty: string): Promise<CurriculumPath[]> {
    const params = new URLSearchParams({ specialty });
    return this.fetch(`/api/rl/curriculum-path?${params}`);
  }

  setToken(token: string) {
    this.token = token;
    if (typeof window !== "undefined") {
      localStorage.setItem("token", token);
    }
  }

  logout() {
    this.token = null;
    if (typeof window !== "undefined") {
      localStorage.removeItem("token");
      localStorage.removeItem("refresh_token");
    }
  }
}

export const api = new MedAITutorAPI();