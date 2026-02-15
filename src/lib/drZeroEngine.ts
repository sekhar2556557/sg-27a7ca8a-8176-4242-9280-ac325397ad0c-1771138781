// DrZero Self-Evolving Learning Engine
// Implements proposer-solver architecture with multi-hop reasoning

export type Difficulty = "beginner" | "intermediate" | "advanced";
export type Emotion = "neutral" | "happy" | "thinking" | "encouraging" | "concerned";

export interface LearningState {
  userId: string;
  currentDifficulty: Difficulty;
  performanceScore: number;
  questionsAtCurrentLevel: number;
  consecutiveCorrect: number;
  evolutionLevel: number;
  masteryByHop: Record<number, number>;
  attemptHistory: AttemptRecord[];
  totalQuestionsAttempted: number;
  totalCorrect: number;
  currentStreak: number;
}

export interface AttemptRecord {
  questionId: string;
  correct: boolean;
  hops: number;
  difficulty: Difficulty;
  timestamp: string;
}

export interface Question {
  id: string;
  question: string;
  options: string[];
  correctAnswer: string;
  explanation: string;
  hints: string[];
  difficulty: Difficulty;
  hops: number;
  category: string;
  subcategory: string;
  tags: string[];
}

export interface DrZeroRecommendation {
  difficulty: Difficulty;
  targetHops: number;
  emotion: Emotion;
  message: string;
}

export class DrZeroEngine {
  private state: LearningState;

  constructor(userId: string, initialState?: Partial<LearningState>) {
    this.state = {
      userId,
      currentDifficulty: initialState?.currentDifficulty || "beginner",
      performanceScore: initialState?.performanceScore || 0.5,
      questionsAtCurrentLevel: initialState?.questionsAtCurrentLevel || 0,
      consecutiveCorrect: initialState?.consecutiveCorrect || 0,
      evolutionLevel: initialState?.evolutionLevel || 1,
      masteryByHop: initialState?.masteryByHop || {},
      attemptHistory: initialState?.attemptHistory || [],
      totalQuestionsAttempted: initialState?.totalQuestionsAttempted || 0,
      totalCorrect: initialState?.totalCorrect || 0,
      currentStreak: initialState?.currentStreak || 0,
      ...initialState
    };
  }

  getState(): LearningState {
    return { ...this.state };
  }

  proposeDifficulty(): DrZeroRecommendation {
    const recentAttempts = this.state.attemptHistory.slice(-5);
    const recentAccuracy = recentAttempts.length > 0
      ? recentAttempts.filter(a => a.correct).length / recentAttempts.length
      : 0.5;

    const avgHops = recentAttempts.length > 0
      ? recentAttempts.reduce((sum, a) => sum + a.hops, 0) / recentAttempts.length
      : 1;

    let difficulty: Difficulty = this.state.currentDifficulty;
    let emotion: Emotion = "neutral";
    let message: string;

    if (recentAccuracy >= 0.8 && this.state.consecutiveCorrect >= 3) {
      if (this.state.currentDifficulty === "beginner") {
        difficulty = "intermediate";
        emotion = "encouraging";
        message = "Excellent work! You're ready for more challenging questions.";
      } else if (this.state.currentDifficulty === "intermediate") {
        difficulty = "advanced";
        emotion = "encouraging";
        message = "Outstanding! Let's tackle advanced medical cases.";
      } else {
        emotion = "happy";
        message = "Masterful performance! You're excelling at the highest level.";
      }
    } else if (recentAccuracy < 0.4) {
      if (this.state.currentDifficulty === "advanced") {
        difficulty = "intermediate";
        emotion = "concerned";
        message = "Let's build back up with some intermediate questions.";
      } else if (this.state.currentDifficulty === "intermediate") {
        difficulty = "beginner";
        emotion = "thinking";
        message = "Let's reinforce the fundamentals first.";
      } else {
        emotion = "thinking";
        message = "Keep practicing - mastery comes with repetition.";
      }
    } else {
      emotion = "neutral";
      message = "Good progress. Let's continue at your current level.";
    }

    const targetHops = Math.min(4, Math.max(1, Math.floor(avgHops) + (recentAccuracy > 0.7 ? 1 : 0)));

    return {
      difficulty,
      targetHops,
      emotion,
      message
    };
  }

  recordAttempt(question: Question, correct: boolean): void {
    this.state.totalQuestionsAttempted++;
    if (correct) {
      this.state.totalCorrect++;
      this.state.consecutiveCorrect++;
      this.state.currentStreak++;
    } else {
      this.state.consecutiveCorrect = 0;
      this.state.currentStreak = 0;
    }

    const difficultyMultiplier = question.difficulty === "beginner" ? 1 : question.difficulty === "intermediate" ? 1.5 : 2;
    const hopsMultiplier = question.hops * 0.5;
    const performanceDelta = correct ? 0.1 * difficultyMultiplier : -0.05;

    this.state.performanceScore = Math.max(0, Math.min(1, this.state.performanceScore + performanceDelta));
    this.state.questionsAtCurrentLevel++;

    if (!this.state.masteryByHop[question.hops]) {
      this.state.masteryByHop[question.hops] = 0;
    }
    this.state.masteryByHop[question.hops] += correct ? 0.2 : -0.1;
    this.state.masteryByHop[question.hops] = Math.max(0, Math.min(1, this.state.masteryByHop[question.hops]));

    if (this.isReadyForNextEvolution() && correct) {
      this.state.evolutionLevel++;
    }

    this.state.attemptHistory.push({
      questionId: question.id,
      correct,
      hops: question.hops,
      difficulty: question.difficulty,
      timestamp: new Date().toISOString()
    });

    if (this.state.attemptHistory.length > 50) {
      this.state.attemptHistory = this.state.attemptHistory.slice(-50);
    }
  }

  isReadyForNextEvolution(): boolean {
    return this.state.questionsAtCurrentLevel >= 5 && this.state.consecutiveCorrect >= 3;
  }

  getProposerState(): {
    difficulty: Difficulty;
    performanceScore: number;
    mastery: Record<number, number>;
    evolutionLevel: number;
  } {
    return {
      difficulty: this.state.currentDifficulty,
      performanceScore: this.state.performanceScore,
      mastery: this.state.masteryByHop,
      evolutionLevel: this.state.evolutionLevel
    };
  }

  getStats(): {
    totalAttempts: number;
    correctAttempts: number;
    accuracy: number;
    averageHops: number;
    currentDifficulty: Difficulty;
    performanceScore: number;
    evolutionLevel: number;
    consecutiveCorrect: number;
    masteredTopics: number;
  } {
    const totalAttempts = this.state.attemptHistory.length;
    const correctAttempts = this.state.attemptHistory.filter(a => a.correct).length;

    return {
      totalAttempts,
      correctAttempts,
      accuracy: totalAttempts > 0 ? (correctAttempts / totalAttempts) * 100 : 0,
      averageHops: totalAttempts > 0
        ? this.state.attemptHistory.reduce((sum, a) => sum + a.hops, 0) / totalAttempts
        : 0,
      currentDifficulty: this.state.currentDifficulty,
      performanceScore: this.state.performanceScore,
      evolutionLevel: this.state.evolutionLevel,
      consecutiveCorrect: this.state.consecutiveCorrect,
      masteredTopics: Object.keys(this.state.masteryByHop).length
    };
  }
}

export function createDrZeroEngine(userId: string, initialState?: Partial<LearningState>): DrZeroEngine {
  return new DrZeroEngine(userId, initialState);
}