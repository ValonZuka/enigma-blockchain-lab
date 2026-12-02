import { useLab, type Question } from "@/lib/enigma/store";
import { Button } from "@/components/ui/button";
import { BrainCircuit, Check, X } from "lucide-react";
import { quizQuestions } from "@/lib/enigma/quiz-questions";

export function Quiz({ labId }: { labId: string }) {
  const { data, profile, updateProfile } = useLab();
  const defaults: Question[] = quizQuestions[labId] ?? [];
  const questions = [...defaults, ...data.questions.filter((question) => question.lab === labId)];
  const answers = profile.quizzes[labId] ?? [];
  const isAnswered = (value: number | null | undefined) => typeof value === "number";

  function answer(index: number, value: number) {
    updateProfile((current) => {
      if (isAnswered(current.quizzes[labId]?.[index])) return current;
      const answers = [...(current.quizzes[labId] ?? [])];
      answers[index] = value;
      const question = questions[index];
      return {
        ...current,
        quizzes: { ...current.quizzes, [labId]: answers },
        xp: current.xp + (question?.answer === value && index < defaults.length ? 1 : 0),
        activity: [...(current.activity ?? []), new Date().toISOString()].slice(-10_000),
      };
    });
  }

  return (
    <section className="tool-card">
      <h2>
        <BrainCircuit /> Kuizi i seancës
      </h2>
      <span className="eyebrow">
        {defaults.length} PYETJE TEORIKE · +1 XP PËR PËRGJIGJE TË SAKTË
      </span>
      {questions.length > defaults.length && (
        <p className="muted-text">
          Pyetjet shtesë të ligjëruesit janë për praktikë dhe nuk japin XP.
        </p>
      )}
      {questions.map((question, index) => {
        const selected = answers[index];
        const answered = isAnswered(selected);
        const isOfficialQuestion = index < defaults.length;
        return (
          <div className="quiz-question" key={question.id}>
            <h3>
              {index + 1}. {question.text}
            </h3>
            {question.options.map((option, optionIndex) => (
              <Button
                key={option}
                variant="outline"
                className={`quiz-option ${answered && optionIndex === question.answer ? "correct" : selected === optionIndex ? "incorrect" : ""}`}
                disabled={answered}
                onClick={() => answer(index, optionIndex)}
              >
                <span>{String.fromCharCode(65 + optionIndex)}.</span>
                {option}
                {selected === optionIndex && (optionIndex === question.answer ? <Check /> : <X />)}
              </Button>
            ))}
            {answered && (
              <p className="feedback">
                {selected === question.answer && isOfficialQuestion
                  ? "Saktë! +1 XP"
                  : selected === question.answer
                    ? "Saktë! Pyetje shtesë nga ligjëruesi."
                    : `Përgjigjja e saktë: ${question.options[question.answer]}`}
              </p>
            )}
          </div>
        );
      })}
    </section>
  );
}
