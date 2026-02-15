// DrZero Self-Evolving Learning Engine
// Implements proposer-solver architecture with multi-hop reasoning

export interface LearningState {
  userId: string;
  currentLevel: number; // 1-10 difficulty scale
  topicProficiency: Record<string, number>; // topic -> proficiency score (0-100)
  learningHistory: SessionRecord[];
  strengths: string[];
  weaknesses: string[];
  evolutionLevel: number; // Global iteration of the solver/proposer loop
}

export interface SessionRecord {
  timestamp: string;
  topic: string;
  difficulty: number;
  score: number;
  hops: number;
  timeSpent: number; // seconds
}

export interface DrZeroState {
  difficulty: "beginner" | "intermediate" | "advanced";
  performanceScore: number;
  evolutionLevel: number;
  masteredTopics: string[];
}

export class DrZeroEngine {
  private learningState: LearningState;

  constructor(userId: string, initialState?: Partial<LearningState>) {
    this.learningState = {
      userId,
      currentLevel: initialState?.currentLevel || 3,
      topicProficiency: initialState?.topicProficiency || {},
      learningHistory: initialState?.learningHistory || [],
      strengths: initialState?.strengths || [],
      weaknesses: initialState?.weaknesses || [],
      evolutionLevel: initialState?.evolutionLevel || 1
    };
  }

  // Public API for UI components
  
  getState(): DrZeroState {
    const score = this.calculateOverallPerformance();
    const mastered = Object.entries(this.learningState.topicProficiency)
      .filter(([_, prof]) => prof > 80)
      .map(([topic]) => topic);

    return {
      difficulty: this.mapLevelToDifficulty(this.learningState.currentLevel),
      performanceScore: score,
      evolutionLevel: this.learningState.evolutionLevel,
      masteredTopics: mastered
    };
  }

  proposeDifficulty(): "beginner" | "intermediate" | "advanced" {
    // Proposer Logic: Determine next optimal difficulty based on recent performance
    // Using HRPO-inspired logic (Hop-grouped Relative Policy Optimization)
    // to find the "zone of proximal development"
    
    // In a real implementation, this would use the Proposer network
    // For now, we map the current level directly
    return this.mapLevelToDifficulty(this.learningState.currentLevel);
  }

  recordAttempt(questionId: string, hops: number, isCorrect: boolean, timeSpent: number): void {
    // Update internal state based on Solver (student) attempt
    const score = this.calculateAttemptScore(isCorrect, timeSpent, hops);
    
    this.learningState.learningHistory.push({
      timestamp: new Date().toISOString(),
      topic: "General", // simplified
      difficulty: this.learningState.currentLevel,
      score,
      hops,
      timeSpent
    });

    // Self-Evolution: Update difficulty/level based on outcome
    this.evolveState(isCorrect, hops);
  }

  // Internal Logic

  private mapLevelToDifficulty(level: number): "beginner" | "intermediate" | "advanced" {
    if (level <= 3) return "beginner";
    if (level <= 7) return "intermediate";
    return "advanced";
  }

  private calculateOverallPerformance(): number {
    if (this.learningState.learningHistory.length === 0) return 50;
    const recent = this.learningState.learningHistory.slice(-10);
    return recent.reduce((sum, r) => sum + r.score, 0) / recent.length;
  }

  private calculateAttemptScore(isCorrect: boolean, timeSpent: number, hops: number): number {
    let score = isCorrect ? 70 : 30; // Base score
    
    // Bonus for complex multi-hop reasoning
    score += hops * 5;
    
    // Time efficiency bonus (if correct)
    if (isCorrect && timeSpent < 60 * hops) {
      score += 10;
    }
    
    return Math.min(100, Math.max(0, score));
  }

  private evolveState(isCorrect: boolean, hops: number): void {
    // Difficulty adjustment logic
    if (isCorrect) {
      // If consistently correct, evolve up
      const recentCorrect = this.learningState.learningHistory
        .slice(-3)
        .every(r => r.score > 70);
        
      if (recentCorrect && this.learningState.currentLevel < 10) {
        this.learningState.currentLevel += 1;
        this.learningState.evolutionLevel += 0.1; // Micro-evolution
      }
    } else {
      // If failing, may need to step back
      const recentFailures = this.learningState.learningHistory
        .slice(-3)
        .every(r => r.score < 50);
        
      if (recentFailures && this.learningState.currentLevel > 1) {
        this.learningState.currentLevel -= 1;
      }
    }
  }

  // Original methods kept for compatibility
  getLearningState(): LearningState {
    return { ...this.learningState };
  }
}

export function createDrZeroEngine(userId: string, initialState?: Partial<LearningState>): DrZeroEngine {
  return new DrZeroEngine(userId, initialState);
}