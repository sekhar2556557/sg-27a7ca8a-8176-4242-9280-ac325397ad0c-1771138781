// API client for medical AI tutor backend

export interface Message {
  role: "user" | "assistant";
  content: string;
  timestamp?: string;
}

export interface MedicalCase {
  id: string;
  title: string;
  description: string;
  difficulty: "Beginner" | "Intermediate" | "Advanced";
  category: string;
  hops: number;
  duration: string;
  patientInfo?: {
    age: number;
    gender: string;
    chiefComplaint: string;
  };
  labResults?: Record<string, string>;
  images?: string[];
  correctDiagnosis: string;
  explanation?: string;
  tags?: string[];
  color?: string;
}

export interface StudySession {
  id: string;
  userId: string;
  startTime: string;
  endTime?: string;
  messagesCount: number;
  topicsCovered: string[];
  performance: number;
}

export interface UserProgress {
  userId: string;
  totalSessions: number;
  topicsMastered: string[];
  currentLevel: "Beginner" | "Intermediate" | "Advanced";
  strengths: string[];
  weaknesses: string[];
  averageScore: number;
  quizScores: number[];
  casesCompleted: number;
}

export interface QuizQuestion {
  id: string;
  question: string;
  options: string[];
  correctAnswer: string;
  explanation: string;
  context?: string;
  difficulty: "beginner" | "intermediate" | "advanced";
  topic: string;
}

// Simulated API calls - Replace with actual backend endpoints
export const medicalAPI = {
  // Chat with AI tutor
  async sendMessage(message: string, conversationHistory: Message[]): Promise<string> {
    // Simulate API delay
    await new Promise(resolve => setTimeout(resolve, 1500));
    
    return generateMedicalResponse(message, conversationHistory);
  },

  // Get medical cases based on difficulty and topic
  async getCases(filters?: { difficulty?: string; category?: string }): Promise<MedicalCase[]> {
    await new Promise(resolve => setTimeout(resolve, 500));
    return getMedicalCases(filters);
  },

  // Submit case diagnosis
  async submitDiagnosis(caseId: string, diagnosis: string, reasoning: string[]): Promise<{
    correct: boolean;
    feedback: string;
    score: number;
  }> {
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    return {
      correct: Math.random() > 0.5,
      feedback: "Your reasoning shows good understanding of the pathophysiology. Consider the patient's age and risk factors in your differential diagnosis.",
      score: Math.floor(Math.random() * 30) + 70
    };
  },

  // Get user progress
  async getUserProgress(userId: string): Promise<UserProgress> {
    await new Promise(resolve => setTimeout(resolve, 300));
    
    return {
      userId,
      totalSessions: Math.floor(Math.random() * 50) + 10,
      topicsMastered: ["Cardiology Basics", "Respiratory Physiology", "Pharmacology"],
      currentLevel: "Intermediate",
      strengths: ["Diagnostic reasoning", "Pathophysiology"],
      weaknesses: ["Pharmacology", "Neurology"],
      averageScore: 78,
      quizScores: [85, 92, 78, 88, 95],
      casesCompleted: 12
    };
  },

  // Generate adaptive quiz
  async generateQuiz(params: { topic: string; difficulty: string; count: number }): Promise<QuizQuestion[]> {
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    const questions: QuizQuestion[] = [];
    for (let i = 0; i < params.count; i++) {
      questions.push({
        id: `q-${i}`,
        question: `Sample medical question ${i + 1} regarding ${params.topic}`,
        options: [
          "Option A: Most likely diagnosis",
          "Option B: Differential diagnosis 1",
          "Option C: Differential diagnosis 2",
          "Option D: Incorrect distractor"
        ],
        correctAnswer: "Option A: Most likely diagnosis",
        explanation: "This is the correct answer because of the specific clinical presentation matches the pathophysiology.",
        difficulty: params.difficulty as "beginner" | "intermediate" | "advanced",
        topic: params.topic,
        context: i % 3 === 0 ? "A 45-year-old patient presents with symptoms..." : undefined
      });
    }
    return questions;
  },

  // Generate adaptive questions based on user performance (DrZero style)
  async generateQuestion(topic: string, difficulty: string, userHistory: any): Promise<{
    question: string;
    options: string[];
    correctAnswer: string;
    explanation: string;
    hops: number;
  }> {
    await new Promise(resolve => setTimeout(resolve, 800));
    
    return {
      question: "A 55-year-old male presents with crushing chest pain radiating to the left arm. ECG shows ST elevation in leads II, III, and aVF. What is the most likely diagnosis?",
      options: [
        "Anterior wall MI",
        "Inferior wall MI",
        "Lateral wall MI",
        "Posterior wall MI"
      ],
      correctAnswer: "Inferior wall MI",
      explanation: "ST elevation in leads II, III, and aVF indicates inferior wall myocardial infarction, typically caused by right coronary artery occlusion.",
      hops: 2
    };
  }
};

// Helper function to generate contextual medical responses
function generateMedicalResponse(message: string, history: Message[]): string {
  const lowerMessage = message.toLowerCase();
  
  if (lowerMessage.includes("heart") || lowerMessage.includes("cardiac") || lowerMessage.includes("cardiovascular")) {
    return "The cardiovascular system is fascinating! Let me explain the key concepts:\n\n**Heart Failure Pathophysiology:**\nHeart failure occurs when the heart cannot pump sufficient blood to meet the body's needs. This can result from:\n\n1. **Systolic dysfunction**: Reduced contractility (EF < 40%)\n2. **Diastolic dysfunction**: Impaired relaxation and filling\n\nKey compensatory mechanisms include:\n- Sympathetic activation\n- RAAS activation\n- Ventricular remodeling\n\nWould you like me to elaborate on any specific aspect?";
  }
  
  if (lowerMessage.includes("case") || lowerMessage.includes("patient")) {
    return "Let me present a clinical case for you:\n\n**Case Presentation:**\nA 68-year-old female with a history of hypertension and diabetes presents to the ED with sudden onset shortness of breath and bilateral leg swelling.\n\n**Vital Signs:**\n- BP: 160/95 mmHg\n- HR: 110 bpm\n- RR: 28/min\n- O2 Sat: 88% on room air\n\n**Physical Exam:**\n- Jugular venous distension\n- Bilateral crackles on lung auscultation\n- 3+ pitting edema of lower extremities\n\nWhat is your differential diagnosis and initial management approach?";
  }
  
  if (lowerMessage.includes("quiz") || lowerMessage.includes("test") || lowerMessage.includes("question")) {
    return "Great! Let's test your knowledge with some questions:\n\n**Question 1:**\nWhich of the following is the first-line treatment for acute ST-elevation myocardial infarction (STEMI)?\n\nA) Aspirin\nB) Primary PCI\nC) Thrombolytic therapy\nD) Beta-blockers\n\nTake your time to think through the answer, considering current guidelines and the patient's presentation.";
  }
  
  if (lowerMessage.includes("explain") || lowerMessage.includes("what is") || lowerMessage.includes("how does")) {
    return "I'd be happy to explain that concept in detail!\n\nLet me break it down using the DrZero multi-hop reasoning approach:\n\n**Step 1: Foundation**\nFirst, let's establish the basic mechanism...\n\n**Step 2: Clinical Correlation**\nNow, let's see how this manifests clinically...\n\n**Step 3: Diagnostic Approach**\nHere's how we diagnose this condition...\n\n**Step 4: Treatment**\nFinally, let's discuss management strategies...\n\nWhich step would you like me to elaborate on?";
  }
  
  return "I'm your AI medical tutor powered by the DrZero self-evolving framework. I can help you with:\n\n📚 **Medical Concepts**: Pathophysiology, pharmacology, clinical medicine\n🏥 **Clinical Cases**: Practice with real-world scenarios\n📝 **Exam Prep**: USMLE-style questions with detailed explanations\n🧠 **Diagnostic Reasoning**: Multi-hop clinical thinking\n\nWhat would you like to learn about today? You can ask me about specific topics, request practice cases, or take quizzes to test your knowledge.";
}

// Helper function to get medical cases
function getMedicalCases(filters?: { difficulty?: string; category?: string }): MedicalCase[] {
  const allCases: MedicalCase[] = [
    {
      id: "case-001",
      title: "Acute Myocardial Infarction",
      description: "55-year-old male with crushing chest pain, diaphoresis, and ST elevation on ECG",
      difficulty: "Intermediate",
      category: "Cardiology",
      hops: 3,
      duration: "20 min",
      patientInfo: {
        age: 55,
        gender: "Male",
        chiefComplaint: "Crushing chest pain radiating to left arm"
      },
      correctDiagnosis: "Anterior STEMI",
      explanation: "ST elevation in V1-V4 indicates anterior wall MI due to LAD occlusion",
      tags: ["Cardiology", "Emergency"],
      color: "red"
    },
    {
      id: "case-002",
      title: "Pediatric Meningitis",
      description: "3-year-old with fever, neck stiffness, and altered mental status",
      difficulty: "Advanced",
      category: "Pediatrics",
      hops: 4,
      duration: "25 min",
      patientInfo: {
        age: 3,
        gender: "Female",
        chiefComplaint: "High fever and irritability"
      },
      correctDiagnosis: "Bacterial meningitis",
      explanation: "CSF analysis showing elevated WBC, low glucose, and high protein confirms bacterial meningitis",
      tags: ["Pediatrics", "Infectious Disease"],
      color: "blue"
    },
    {
      id: "case-003",
      title: "Diabetic Ketoacidosis",
      description: "28-year-old with polyuria, polydipsia, and fruity breath odor",
      difficulty: "Intermediate",
      category: "Endocrinology",
      hops: 3,
      duration: "18 min",
      patientInfo: {
        age: 28,
        gender: "Female",
        chiefComplaint: "Excessive thirst and urination"
      },
      correctDiagnosis: "DKA",
      explanation: "Hyperglycemia, metabolic acidosis, and ketonuria/ketonemia confirm DKA",
      tags: ["Endocrinology", "Emergency"],
      color: "yellow"
    },
    {
      id: "case-004",
      title: "Acute Appendicitis",
      description: "18-year-old with RLQ pain, fever, and rebound tenderness",
      difficulty: "Beginner",
      category: "Surgery",
      hops: 2,
      duration: "15 min",
      patientInfo: {
        age: 18,
        gender: "Male",
        chiefComplaint: "Right lower quadrant abdominal pain"
      },
      correctDiagnosis: "Acute appendicitis",
      explanation: "Classic presentation with migration of pain to RLQ and positive McBurney's point",
      tags: ["Surgery", "Abdominal Pain"],
      color: "green"
    },
    {
      id: "case-005",
      title: "Stroke Assessment",
      description: "72-year-old with sudden onset right-sided weakness and speech difficulty",
      difficulty: "Advanced",
      category: "Neurology",
      hops: 4,
      duration: "30 min",
      patientInfo: {
        age: 72,
        gender: "Male",
        chiefComplaint: "Sudden weakness and slurred speech"
      },
      correctDiagnosis: "Acute ischemic stroke (left MCA territory)",
      explanation: "Right hemiparesis and aphasia suggest left hemisphere involvement, likely MCA stroke",
      tags: ["Neurology", "Stroke"],
      color: "purple"
    }
  ];

  if (!filters) return allCases;

  return allCases.filter(c => {
    if (filters.difficulty && c.difficulty !== filters.difficulty) return false;
    if (filters.category && c.category !== filters.category) return false;
    return true;
  });
}