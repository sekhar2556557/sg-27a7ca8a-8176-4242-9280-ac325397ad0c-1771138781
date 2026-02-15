// DrZero Self-Evolving Learning Engine
// Implements proposer-solver architecture with mu
...
ute correct) {
            this.state.evolutionLevel++;
          }
        }

        // Add to history
        this.state.attemptHistory.push({
          questionId: question.id,
          correct,
          hops: question.hops,
          difficulty: question.difficulty,
          timestamp: new Date().toISOString()
        });

        // Keep only last 50 attempts
        if (this.state.attemptHistory.length > 50) {
          this.state.attemptHistory = this.state.attemptHistory.slice(-50);
        }
      }

      isReadyForNextEvolution(): boolean {
        return this.state.questionsAtCurrentLevel >= 5 && this.state.consecutiveCorrect >= 3;
      }

      getProposerState() {
        return {
          difficulty: this.state.currentDifficulty,
          performanceScore: this.state.performanceScore,
          mastery: this.state.masteryByHop,
          evolutionLevel: this.state.evolutionLevel
        };
      }

      getStats() {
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

    // Factory function
    export function createDrZeroEngine(userId: string, initialState?: Partial<LearningState>): DrZeroEngine {
      return new DrZeroEngine(userId, initialState);
    }