// API client for medical AI tutor backend with all enhancements

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

// Types
export interface Message {
  role: "user" | "assistant" | "system";
  content: string;
}

export interface QuizQuestion {
  id: string;
  question: string;
  options: string[];
  correctAnswer: string;
  explanation: string;
  difficulty: "beginner" | "intermediate" | "advanced";
  category: string;
  subcategory: string;
}

export interface ReasoningStep {
  step: number;
  title: string;
  content: string;
  key_points?: string[];
  questions_to_consider?: string[];
}

export interface ReasoningChainResponse {
  case_description: string;
  reasoning_type: string;
  steps: ReasoningStep[];
  final_conclusion: string;
  suggested_resources: string[];
}

export interface SocraticResponse {
  dialogue_id: string;
  tutor_response: string;
  guiding_questions: string[];
  hints?: string[];
  current_difficulty: string;
  expected_learning_outcome: string;
  session_summary?: {
    total_exchanges: number;
    key_concepts_discussed: string[];
    student_confidence_estimate: number;
    next_topics_to_explore: string[];
  };
}

export interface ImageAnalysisResponse {
  findings: Array<{
    finding: string;
    location?: string;
    severity?: "low" | "medium" | "high";
    confidence: number;
    description?: string;
    recommendation?: string;
  }>;
  differentialDiagnosis: string[];
  clinicalCorrelation: string;
  recommendations: string[];
  summary: string;
  related_conditions?: string[];
  uncertainty?: string;
  analysis?: string;
}

export interface RLRecommendation {
  difficulty: "beginner" | "intermediate" | "advanced";
  targetHops: number;
  message: string;
  emotion: "neutral" | "happy" | "thinking" | "encouraging" | "concerned";
  algorithm?: string;
}

export interface TrainingStats {
  totalAttempts: number;
  correctAttempts: number;
  accuracy: number;
  currentDifficulty: string;
  performanceScore: number;
  evolutionLevel: number;
  consecutiveCorrect: number;
  masteredTopics: number;
  averageHops: number;
  explorationRate: number;
  policyUpdates: number;
  averageReward: number;
}

export interface KnowledgeState {
  userId: string;
  predictedMastery: number;
  topicMastery: Record<string, number>;
  weakAreas: string[];
  strengthAreas: string[];
  learningVelocity: number;
  lastUpdated: string;
}

export interface CurriculumPhase {
  name: string;
  description: string;
  progress: number;
  recommendedDifficulty: "beginner" | "intermediate" | "advanced";
  targetHops: number;
  completedModules: string[];
  currentModule: string;
  upcomingModules: string[];
  estimatedCompletionDate?: string;
  rlAlgorithm?: string;
}

export interface VoiceSession {
  session_id: string;
  status: "active" | "ended";
  messages: Message[];
}

export interface VoiceResponse {
  text: string;
  audio_url?: string;
  emotion: string;
}

export interface User {
  id: number;
  username: string;
  email: string;
  is_active: boolean;
}

export interface TokenResponse {
  access_token: string;
  refresh_token: string;
  token_type: string;
}

class MedAITutorAPI {
  private async request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
    const url = `${API_BASE_URL}${endpoint}`;
    
    const defaultHeaders: Record<string, string> = {
      "Content-Type": "application/json",
    };
    
    const token = localStorage.getItem("access_token");
    if (token) {
      defaultHeaders["Authorization"] = `Bearer ${token}`;
    }
    
    const response = await fetch(url, {
      ...options,
      headers: {
        ...defaultHeaders,
        ...options.headers,
      },
    });
    
    if (!response.ok) {
      const error = await response.json().catch(() => ({ detail: "Unknown error" }));
      throw new Error(error.detail || `HTTP error! status: ${response.status}`);
    }
    
    return response.json();
  }

  // Auth
  async register(username: string, email: string, password: string): Promise<User> {
    return this.request("/api/auth/register", {
      method: "POST",
      body: JSON.stringify({ username, email, password }),
    });
  }

  async login(username: string, password: string): Promise<TokenResponse> {
    const formData = new URLSearchParams();
    formData.append("username", username);
    formData.append("password", password);
    
    const response = await fetch(`${API_BASE_URL}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: formData,
    });
    
    if (!response.ok) {
      throw new Error("Login failed");
    }
    
    const data = await response.json();
    localStorage.setItem("access_token", data.access_token);
    localStorage.setItem("refresh_token", data.refresh_token);
    return data;
  }

  // Tutor Chat
  async chat(messages: Message[]): Promise<{ response: string; emotion?: string }> {
    return this.request("/api/tutor/chat", {
      method: "POST",
      body: JSON.stringify({ messages }),
    });
  }

  // Quiz
  async getQuizQuestions(category?: string, difficulty?: string, limit: number = 5): Promise<QuizQuestion[]> {
    const params = new URLSearchParams();
    if (category) params.append("category", category);
    if (difficulty) params.append("difficulty", difficulty);
    params.append("limit", limit.toString());
    return this.request(`/api/tutor/quiz/questions?${params}`);
  }

  async submitQuizAnswer(questionId: string, answer: string): Promise<{
    correct: boolean;
    explanation: string;
    correctAnswer: string;
  }> {
    return this.request("/api/tutor/quiz/submit", {
      method: "POST",
      body: JSON.stringify({ question_id: questionId, answer }),
    });
  }

  // Reasoning Chains
  async socraticDialogue(topic: string, context?: string): Promise<SocraticResponse> {
    return this.request("/api/reasoning/socratic", {
      method: "POST",
      body: JSON.stringify({ topic, context }),
    });
  }

  async continueSocraticDialogue(dialogueId: string, userResponse: string): Promise<SocraticResponse> {
    return this.request("/api/reasoning/socratic/continue", {
      method: "POST",
      body: JSON.stringify({ dialogue_id: dialogueId, user_response: userResponse }),
    });
  }

  // Multi-Modal
  async analyzeMedicalImage(file: File, question: string, imageType: string): Promise<ImageAnalysisResponse> {
    const formData = new FormData();
    formData.append("file", file);
    formData.append("question", question);
    formData.append("image_type", imageType);
    
    const response = await fetch(`${API_BASE_URL}/api/multimodal/analyze`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${localStorage.getItem("access_token") || ""}`,
      },
      body: formData,
    });
    
    if (!response.ok) {
      const error = await response.json().catch(() => ({ detail: "Unknown error" }));
      throw new Error(error.detail || "Image analysis failed");
    }
    
    return response.json();
  }

  // RL Training
  async getTrainingStats(): Promise<TrainingStats> {
    return this.request("/api/rl/stats");
  }

  async getKnowledgeState(): Promise<KnowledgeState> {
    return this.request("/api/rl/knowledge-state");
  }

  async getCurrentCurriculumPhase(): Promise<CurriculumPhase> {
    return this.request("/api/rl/curriculum/current");
  }

  async generateQuestion(difficulty: string, hops: number, category?: string): Promise<string> {
    const response = await this.request<{ question: string }>("/api/rl/generate-question", {
      method: "POST",
      body: JSON.stringify({ difficulty, hops, category }),
    });
    return response.question;
  }

  async evaluateAnswer(question: string, answer: string): Promise<{ isCorrect: boolean; feedback: string }> {
    return this.request("/api/rl/evaluate", {
      method: "POST",
      body: JSON.stringify({ question, answer }),
    });
  }

  async getHint(question: string, hintLevel: number): Promise<string> {
    const response = await this.request<{ hint: string }>("/api/rl/hint", {
      method: "POST",
      body: JSON.stringify({ question, hint_level: hintLevel }),
    });
    return response.hint;
  }

  // Voice
  private voiceWs: WebSocket | null = null;
  private voiceCallbacks: Map<string, (data: any) => void> = new Map();

  connectVoice(userId: string, onMessage: (data: any) => void): void {
    const wsUrl = API_BASE_URL.replace("http", "ws");
    this.voiceWs = new WebSocket(`${wsUrl}/api/voice/chat/${userId}`);
    
    this.voiceWs.onopen = () => {
      console.log("Voice connection established");
    };
    
    this.voiceWs.onmessage = (event) => {
      const data = JSON.parse(event.data);
      onMessage(data);
    };
    
    this.voiceWs.onerror = (error) => {
      console.error("Voice WebSocket error:", error);
    };
    
    this.voiceWs.onclose = () => {
      console.log("Voice connection closed");
    };
  }

  disconnectVoice(): void {
    if (this.voiceWs) {
      this.voiceWs.close();
      this.voiceWs = null;
    }
  }

  sendVoiceMessage(audioBase64: string): void {
    if (this.voiceWs && this.voiceWs.readyState === WebSocket.OPEN) {
      this.voiceWs.send(JSON.stringify({
        type: "audio",
        audio: audioBase64,
      }));
    }
  }

  sendVoiceText(text: string): void {
    if (this.voiceWs && this.voiceWs.readyState === WebSocket.OPEN) {
      this.voiceWs.send(JSON.stringify({
        type: "text",
        message: text,
      }));
    }
  }

  // PubMed
  async searchPubMed(query: string, maxResults: number = 10): Promise<{
    query: string;
    results: Array<{
      pmid: string;
      title: string;
      abstract?: string;
      authors: string[];
      publication_date?: string;
      journal?: string;
      doi?: string;
      url: string;
    }>;
    total_count: number;
  }> {
    return this.request("/api/pubmed/search", {
      method: "POST",
      body: JSON.stringify({ query, max_results: maxResults }),
    });
  }

  async getArticleDetails(pmid: string): Promise<any> {
    return this.request(`/api/pubmed/article/${pmid}`);
  }

  // Utils
  logout(): void {
    localStorage.removeItem("access_token");
    localStorage.removeItem("refresh_token");
  }
}

export const api = new MedAITutorAPI();