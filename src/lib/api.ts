// API client for medical AI tutor backend with all enhancements

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

// Types
export interface Message {
  role: "user" | "assistant";
  content: string;
}

export interface TutorRequest {
  messages: Message[];
}

export interface TutorResponse {
  response: string;
  emotion?: string;
  suggested_topics?: string[];
}

export interface User {
  id: number;
  username: string;
  email: string;
  full_name?: string;
  current_difficulty: "beginner" | "intermediate" | "advanced";
  total_questions_attempted: number;
  total_correct: number;
  current_streak: number;
  longest_streak: number;
  evolution_level: number;
  performance_score: number;
  created_at: string;
}

export interface LoginRequest {
  username: string;
  password: string;
}

export interface RegisterRequest {
  username: string;
  email: string;
  password: string;
  full_name?: string;
}

export interface TokenResponse {
  access_token: string;
  refresh_token: string;
  token_type: string;
}

export interface PubMedArticle {
  pmid: string;
  title: string;
  abstract?: string;
  authors: string[];
  journal?: string;
  publication_date?: string;
  url: string;
}

export interface PubMedSearchResponse {
  query: string;
  total_count: number;
  articles: PubMedArticle[];
  search_date: string;
  cached: boolean;
}

// Multi-Modal Types
export interface ImageAnalysisRequest {
  image: File;
  question: string;
  image_type: "xray" | "ct" | "mri" | "dermatology" | "pathology" | "general";
}

export interface ImageAnalysisResponse {
  analysis: string;
  findings: Array<{
    description: string;
    confidence: number;
    severity?: "low" | "medium" | "high";
    recommendation?: string;
  }>;
  recommendations: string[];
  related_conditions: string[];
  uncertainty: string;
}

// Reasoning Types
export interface ReasoningStep {
  step: number;
  title: string;
  content: string;
  key_points: string[];
  questions_to_consider: string[];
}

export interface ReasoningChainRequest {
  case_description: string;
  reasoning_type: "cot" | "socratic" | "diagnostic" | "treatment";
  max_steps?: number;
}

export interface ReasoningChainResponse {
  case_description: string;
  reasoning_type: string;
  steps: ReasoningStep[];
  final_conclusion: string;
  confidence: number;
  suggested_resources: string[];
}

// Voice Types
export interface VoiceConversationResponse {
  transcribed_text: string;
  ai_response: string;
  audio_response?: string;
  emotion: "neutral" | "happy" | "thinking" | "encouraging" | "concerned";
}

// Knowledge Tracing Types
export interface KnowledgeState {
  user_id: number;
  skill_mastery: Record<string, number>;
  weak_areas: string[];
  strong_areas: string[];
  learning_trajectory: "improving" | "stable" | "declining";
  predicted_mastery_date: string;
  recommended_focus: string[];
}

// Curriculum Types
export interface CurriculumPath {
  user_id: number;
  current_difficulty: string;
  target_difficulty: string;
  total_progress: number;
  modules: Array<{
    name: string;
    difficulty: string;
    status: "locked" | "available" | "in_progress" | "completed";
    progress: number;
    estimated_time: number;
    prerequisites: string[];
    unlocks: string[];
  }>;
}

// PPO/SAC Types
export interface PPOTrainingResponse {
  algorithm: "ppo";
  episodes_completed: number;
  average_reward: number;
  best_reward: number;
  policy_loss: number;
  value_loss: number;
  entropy: number;
  training_time: number;
}

export interface SACTrainingResponse {
  algorithm: "sac";
  episodes_completed: number;
  average_reward: number;
  actor_loss: number;
  critic_loss: number;
  alpha_loss: number;
  training_time: number;
}

export interface RLRecommendation {
  action_type: "decrease_difficulty" | "same" | "increase_difficulty";
  new_difficulty: "beginner" | "intermediate" | "advanced";
  question_id?: number;
  confidence: number;
  reasoning: string;
}

export interface RLStatsResponse {
  trained: boolean;
  algorithm?: "dqn" | "ppo" | "sac";
  total_episodes?: number;
  total_steps?: number;
  average_reward?: number;
  best_reward?: number;
  learning_rate?: number;
  gamma?: number;
  epsilon?: number;
  updated_at?: string;
  message?: string;
}

// Quiz Types
export interface QuizQuestion {
  id: string;
  question: string;
  options: string[];
  correct_answer: string;
  explanation: string;
  hints: string[];
  difficulty: "beginner" | "intermediate" | "advanced";
  hops: number;
  category: string;
  subcategory: string;
  tags: string[];
}

// API Client Class
class MedAITutorAPI {
  private token: string | null = null;
  private ws: WebSocket | null = null;
  private voiceCallbacks: Map<string, (data: any) => void> = new Map();

  constructor() {
    if (typeof window !== 'undefined') {
      this.token = localStorage.getItem('access_token');
    }
  }

  private async request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
    const url = `${API_BASE_URL}${endpoint}`;
    const headers: HeadersInit = {
      'Content-Type': 'application/json',
      ...options.headers,
    };

    if (this.token) {
      (headers as Record<string, string>)['Authorization'] = `Bearer ${this.token}`;
    }

    const response = await fetch(url, {
      ...options,
      headers,
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({ detail: 'Unknown error' }));
      throw new Error(error.detail || `HTTP ${response.status}`);
    }

    return response.json();
  }

  // Authentication
  async login(credentials: LoginRequest): Promise<TokenResponse> {
    const data = await this.request<TokenResponse>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(credentials),
    });
    this.token = data.access_token;
    if (typeof window !== 'undefined') {
      localStorage.setItem('access_token', data.access_token);
      localStorage.setItem('refresh_token', data.refresh_token);
    }
    return data;
  }

  async register(userData: RegisterRequest): Promise<User> {
    return this.request<User>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(userData),
    });
  }

  async getCurrentUser(): Promise<User> {
    return this.request<User>('/api/auth/me');
  }

  async refreshToken(): Promise<TokenResponse> {
    const refreshToken = typeof window !== 'undefined' ? localStorage.getItem('refresh_token') : null;
    const data = await this.request<TokenResponse>('/api/auth/refresh', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${refreshToken}`,
      },
    });
    this.token = data.access_token;
    if (typeof window !== 'undefined') {
      localStorage.setItem('access_token', data.access_token);
      localStorage.setItem('refresh_token', data.refresh_token);
    }
    return data;
  }

  logout() {
    this.token = null;
    if (typeof window !== 'undefined') {
      localStorage.removeItem('access_token');
      localStorage.removeItem('refresh_token');
    }
    this.disconnectVoice();
  }

  // AI Tutor
  async chatWithTutor(messages: Message[]): Promise<TutorResponse> {
    return this.request<TutorResponse>('/api/tutor/chat', {
      method: 'POST',
      body: JSON.stringify({ messages }),
    });
  }

  async generateQuestion(category: string, difficulty: string, hops: number) {
    return this.request('/api/tutor/generate-question', {
      method: 'POST',
      body: JSON.stringify({ category, difficulty, hops }),
    });
  }

  async evaluateAnswer(question: string, studentAnswer: string, correctAnswer: string) {
    return this.request('/api/tutor/evaluate-answer', {
      method: 'POST',
      body: JSON.stringify({ question, student_answer: studentAnswer, correct_answer: correctAnswer }),
    });
  }

  // Multi-Modal AI
  async analyzeMedicalImage(image: File, question: string, imageType: string): Promise<ImageAnalysisResponse> {
    const formData = new FormData();
    formData.append('image', image);
    formData.append('question', question);
    formData.append('image_type', imageType);

    const response = await fetch(`${API_BASE_URL}/api/multimodal/analyze-image`, {
      method: 'POST',
      headers: {
        'Authorization': this.token ? `Bearer ${this.token}` : '',
      },
      body: formData,
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({ detail: 'Unknown error' }));
      throw new Error(error.detail || `HTTP ${response.status}`);
    }

    return response.json();
  }

  async analyzeECG(ecgData: number[], samplingRate: number = 250): Promise<{
    rhythm: string;
    rate: number;
    intervals: Record<string, number>;
    abnormalities: string[];
    clinical_significance: string;
  }> {
    return this.request('/api/multimodal/analyze-ecg', {
      method: 'POST',
      body: JSON.stringify({ ecg_data: ecgData, sampling_rate: samplingRate }),
    });
  }

  // Reasoning Chains
  async generateReasoningChain(caseDescription: string, reasoningType: string = "cot"): Promise<ReasoningChainResponse> {
    return this.request<ReasoningChainResponse>('/api/reasoning/generate-chain', {
      method: 'POST',
      body: JSON.stringify({ case_description: caseDescription, reasoning_type: reasoningType }),
    });
  }

  async socraticDialogue(topic: string, studentLevel: string = "intermediate"): Promise<{
    dialogue: Array<{ role: "tutor" | "student"; content: string; question_type?: string }>;
    insights: string[];
    follow_up_questions: string[];
  }> {
    return this.request('/api/reasoning/socratic-dialogue', {
      method: 'POST',
      body: JSON.stringify({ topic, student_level: studentLevel }),
    });
  }

  // Voice WebSocket
  connectVoice(userId: string, onMessage: (data: VoiceConversationResponse) => void, onError?: (error: Error) => void) {
    if (typeof window === 'undefined') return;

    const wsUrl = `${API_BASE_URL.replace('http', 'ws')}/api/voice/chat/${userId}`;
    this.ws = new WebSocket(wsUrl);

    this.ws.onopen = () => {
      console.log('Voice WebSocket connected');
    };

    this.ws.onmessage = (event) => {
      const data = JSON.parse(event.data);
      if (data.type === 'response') {
        onMessage(data);
      } else if (data.type === 'error' && onError) {
        onError(new Error(data.message));
      }
    };

    this.ws.onerror = (error) => {
      console.error('Voice WebSocket error:', error);
      if (onError) onError(new Error('WebSocket error'));
    };

    this.ws.onclose = () => {
      console.log('Voice WebSocket closed');
    };
  }

  sendVoiceMessage(audioBase64: string) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({ type: 'audio', audio: audioBase64 }));
    }
  }

  sendVoiceText(message: string) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({ type: 'text', message }));
    }
  }

  disconnectVoice() {
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
  }

  // PubMed
  async searchPubMed(query: string, maxResults: number = 10): Promise<PubMedSearchResponse> {
    return this.request<PubMedSearchResponse>('/api/pubmed/search', {
      method: 'POST',
      body: JSON.stringify({ query, max_results: maxResults }),
    });
  }

  async getArticleAbstract(pmid: string): Promise<{ pmid: string; abstract: string; url: string }> {
    return this.request(`/api/pubmed/article/${pmid}`);
  }

  // RL Training - Advanced Algorithms
  async getRLRecommendation(userId: number, state: {
    current_difficulty: string;
    performance_score: number;
    recent_accuracy: number;
    streak: number;
    avg_hops: number;
    time_since_last: number;
  }): Promise<RLRecommendation> {
    return this.request<RLRecommendation>(`/api/rl/recommend/${userId}`, {
      method: 'POST',
      body: JSON.stringify(state),
    });
  }

  async trainPPO(userId: number, episodes: number = 50): Promise<PPOTrainingResponse> {
    return this.request<PPOTrainingResponse>(`/api/rl/train-ppo/${userId}`, {
      method: 'POST',
      body: JSON.stringify({ episodes }),
    });
  }

  async trainSAC(userId: number, episodes: number = 50): Promise<SACTrainingResponse> {
    return this.request<SACTrainingResponse>(`/api/rl/train-sac/${userId}`, {
      method: 'POST',
      body: JSON.stringify({ episodes }),
    });
  }

  async getRLStats(userId: number): Promise<RLStatsResponse> {
    return this.request<RLStatsResponse>(`/api/rl/stats/${userId}`);
  }

  // Knowledge Tracing
  async getKnowledgeState(userId: number): Promise<KnowledgeState> {
    return this.request<KnowledgeState>(`/api/rl/knowledge-state/${userId}`);
  }

  async predictPerformance(userId: number, skill: string): Promise<{
    mastery_probability: number;
    expected_accuracy: number;
    time_to_master: number;
  }> {
    return this.request(`/api/rl/predict-performance/${userId}?skill=${skill}`);
  }

  // Curriculum Learning
  async getCurriculumPath(userId: number): Promise<CurriculumPath> {
    return this.request<CurriculumPath>(`/api/rl/curriculum/${userId}`);
  }

  async updateCurriculumProgress(userId: number, moduleName: string, progress: number): Promise<{
    success: boolean;
    new_unlocks: string[];
    message: string;
  }> {
    return this.request('/api/rl/curriculum-progress', {
      method: 'POST',
      body: JSON.stringify({ user_id: userId, module_name: moduleName, progress }),
    });
  }

  // Quiz
  async getQuizQuestions(filters?: { difficulty?: string; category?: string; hops?: number }): Promise<QuizQuestion[]> {
    const questions: QuizQuestion[] = [
      {
        id: "1",
        question: "A 45-year-old male presents with chest pain radiating to the left arm. ECG shows ST elevation in leads V1-V4. Troponin is elevated. What is the most likely diagnosis?",
        options: [
          "Stable angina",
          "Non-ST elevation MI (NSTEMI)",
          "ST elevation MI (STEMI)",
          "Unstable angina"
        ],
        correct_answer: "ST elevation MI (STEMI)",
        explanation: "ST elevation in contiguous leads (V1-V4) with elevated troponin is diagnostic of STEMI affecting the anterior wall. This requires emergent reperfusion therapy.",
        hints: [
          "Look at the ECG changes pattern",
          "Consider the cardiac territory affected",
          "Elevated troponin indicates myocardial necrosis"
        ],
        difficulty: "intermediate",
        hops: 2,
        category: "Cardiology",
        subcategory: "Acute Coronary Syndrome",
        tags: ["STEMI", "ECG", "chest pain", "troponin"]
      },
      {
        id: "2",
        question: "A patient with a history of atrial fibrillation on warfarin presents with acute stroke symptoms. CT shows no hemorrhage. INR is 2.5. What is the next best step in management?",
        options: [
          "Immediate thrombolysis with tPA",
          "Hold warfarin and give vitamin K",
          "Consider mechanical thrombectomy if within window",
          "Start aspirin immediately"
        ],
        correct_answer: "Consider mechanical thrombectomy if within window",
        explanation: "In warfarin-treated patients with therapeutic INR, IV tPA is contraindicated. Mechanical thrombectomy should be considered if within the appropriate time window (up to 24 hours in selected patients).",
        hints: [
          "Check the INR value - is it therapeutic?",
          "What are the contraindications to tPA?",
          "Consider alternative reperfusion strategies"
        ],
        difficulty: "advanced",
        hops: 3,
        category: "Neurology",
        subcategory: "Stroke",
        tags: ["stroke", "warfarin", "thrombectomy", "contraindications"]
      },
      {
        id: "3",
        question: "A 28-year-old female presents with fatigue, joint pain, and a butterfly rash on her face. Labs show positive ANA, anti-dsDNA, and low complement levels. What is the most likely diagnosis?",
        options: [
          "Rheumatoid arthritis",
          "Systemic lupus erythematosus (SLE)",
          "Sjögren syndrome",
          "Scleroderma"
        ],
        correct_answer: "Systemic lupus erythematosus (SLE)",
        explanation: "The classic triad of malar rash, positive ANA and anti-dsDNA, plus low complement levels is diagnostic of SLE. Fatigue and joint pain are common constitutional symptoms.",
        hints: [
          "Consider the characteristic facial rash",
          "Look at the specific autoantibody pattern",
          "Low complement suggests immune complex disease"
        ],
        difficulty: "beginner",
        hops: 1,
        category: "Rheumatology",
        subcategory: "Autoimmune Disease",
        tags: ["SLE", "lupus", "ANA", "butterfly rash"]
      }
    ];

    if (!filters) return questions;
    
    return questions.filter(q => {
      if (filters.difficulty && q.difficulty !== filters.difficulty) return false;
      if (filters.category && q.category !== filters.category) return false;
      return true;
    });
  }
}

export const api = new MedAITutorAPI();