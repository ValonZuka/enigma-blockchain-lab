import { describe, expect, it } from "vitest";
import { labs } from "@/lib/enigma/labs";
import { quizQuestions } from "@/lib/enigma/quiz-questions";

describe("theory quizzes", () => {
  it("provides at least five valid, lab-specific questions for every session", () => {
    for (const lab of labs) {
      const questions = quizQuestions[lab.id] ?? [];
      expect(questions.length, lab.id).toBeGreaterThanOrEqual(5);
      expect(new Set(questions.map((question) => question.id)).size).toBe(questions.length);
      for (const item of questions) {
        expect(item.lab).toBe(lab.id);
        expect(item.answer).toBeGreaterThanOrEqual(0);
        expect(item.answer).toBeLessThan(item.options.length);
      }
    }
  });
});
