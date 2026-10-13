
import { useCallback, useEffect, useReducer } from "react";
import questionsData from "./questions.json";

const STORAGE_KEY = "react-assessment-state";
const TIME_LIMIT = 10 * 60;

function createInitialState() {
  return {
    questions: questionsData,
    currentQuestion: 0,
    answers: {},
    timeLeft: TIME_LIMIT,
    deadline: null,
    status: "not-started",
    score: 0
  };
}

function getInitialState() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);

    if (saved) {
      const parsed = JSON.parse(saved);

      if (
        Array.isArray(parsed.questions) &&
        parsed.questions.length === questionsData.length &&
        parsed.questions.every(
          (q, i) => q.id === questionsData[i].id
        ) &&
        ["not-started", "in-progress", "submitted"].includes(
          parsed.status
        ) &&
        parsed.answers &&
        typeof parsed.answers === "object" &&
        !Array.isArray(parsed.answers) &&
        Number.isFinite(parsed.timeLeft) &&
        Number.isInteger(parsed.currentQuestion) &&
        parsed.currentQuestion >= 0 &&
        parsed.currentQuestion < questionsData.length
      ) {
        const answers = {};

        for (const question of questionsData) {
          const answer = parsed.answers[question.id];

          if (
            answer === null ||
            answer === undefined ||
            question.options.includes(answer)
          ) {
            if (answer != null) {
              answers[question.id] = answer;
            }
          }
        }

        if (parsed.status === "in-progress") {
          const remaining = parsed.deadline
            ? Math.ceil(
                (parsed.deadline - Date.now()) / 1000
              )
            : Math.floor(parsed.timeLeft);

          if (remaining <= 0) {
            return calculateResult({
              ...createInitialState(),
              answers,
              timeLeft: 0,
              status: "in-progress"
            });
          }

          return {
            ...createInitialState(),
            currentQuestion: parsed.currentQuestion,
            answers,
            timeLeft: Math.min(TIME_LIMIT, remaining),
            deadline: parsed.deadline,
            status: "in-progress"
          };
        }

        if (parsed.status === "submitted") {
          return calculateResult({
            ...createInitialState(),
            currentQuestion: parsed.currentQuestion,
            answers,
            timeLeft: Math.max(
              0,
              Math.min(TIME_LIMIT, parsed.timeLeft)
            ),
            status: "submitted"
          });
        }

        return createInitialState();
      }
    }
  } catch (error) {
    console.error("Could not restore assessment:", error);
  }

  return createInitialState();
}

function calculateResult(state) {
  const score = state.questions.reduce((total, question) => {
    return total + (
      state.answers[question.id] === question.correctAnswer ? 1 : 0
    );
  }, 0);

  return {
    ...state,
    score,
    timeLeft: Math.max(0, state.timeLeft),
    deadline: null,
    status: "submitted"
  };
}

function reducer(state, action) {
  switch (action.type) {
    case "START":
      if (state.status !== "not-started") return state;

      return {
        ...state,
        status: "in-progress",
        timeLeft: TIME_LIMIT,
        deadline: Date.now() + TIME_LIMIT * 1000
      };

    case "SELECT_ANSWER":
      if (state.status !== "in-progress") return state;

      return {
        ...state,
        answers: {
          ...state.answers,
          [action.questionId]: action.answer
        }
      };

    case "GO_TO":
      if (state.status !== "in-progress") return state;

      return {
        ...state,
        currentQuestion: Math.max(
          0,
          Math.min(state.questions.length - 1, action.index)
        )
      };

    case "TICK": {
      if (state.status !== "in-progress") return state;

      const timeLeft = Math.max(
        0,
        Math.ceil((state.deadline - action.now) / 1000)
      );

      if (timeLeft === 0) {
        return calculateResult({ ...state, timeLeft: 0 });
      }

      return { ...state, timeLeft };
    }

    case "SUBMIT":
      if (state.status !== "in-progress") return state;
      return calculateResult(state);

    case "RESTART":
      return createInitialState();

    default:
      return state;
  }
}

function formatTime(seconds) {
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = seconds % 60;

  return `${String(minutes).padStart(2, "0")}:${String(
    remainingSeconds
  ).padStart(2, "0")}`;
}

function App() {
  const [state, dispatch] = useReducer(
    reducer,
    undefined,
    getInitialState
  );

  const {
    questions,
    currentQuestion,
    answers,
    timeLeft,
    status,
    score
  } = state;

  const question = questions[currentQuestion];
  const selectedAnswer = answers[question.id];
  const percentage = Math.round((score / questions.length) * 100);
  const answeredCount = Object.keys(answers).length;

  // Persist all assessment state, including answers and deadline.
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (error) {
      console.error("Could not save assessment:", error);
    }
  }, [state]);

  // The persisted deadline means time continues to elapse
  // while the browser is refreshed or temporarily closed.
  useEffect(() => {
    if (status !== "in-progress") return;

    const tick = () => {
      dispatch({ type: "TICK", now: Date.now() });
    };

    tick();
    const interval = setInterval(tick, 250);

    return () => clearInterval(interval);
  }, [status]);

  const submitAssessment = useCallback(() => {
    if (window.confirm("Are you sure you want to submit?")) {
      dispatch({ type: "SUBMIT" });
    }
  }, []);

  function restartAssessment() {
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch (error) {
      console.error("Could not clear saved assessment:", error);
    }

    dispatch({ type: "RESTART" });
  }

  const buttonPrimary =
    "inline-flex items-center justify-center rounded-xl bg-indigo-600 " +
    "px-5 py-3 text-sm font-semibold text-white transition " +
    "hover:bg-indigo-700 disabled:cursor-not-allowed " +
    "disabled:opacity-40 focus-visible:outline-2 " +
    "focus-visible:outline-offset-2 focus-visible:outline-indigo-600";

  const buttonSecondary =
    "inline-flex items-center justify-center rounded-xl border " +
    "border-slate-300 bg-white px-5 py-3 text-sm font-semibold " +
    "text-slate-700 transition hover:bg-slate-50 " +
    "disabled:cursor-not-allowed disabled:opacity-40";

  return (
    <main className="min-h-screen px-4 py-6 sm:px-6 sm:py-10">
      <div className="mx-auto max-w-4xl">
        <header className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-sm font-semibold uppercase tracking-widest text-indigo-600">
              Learning Portal
            </p>
            <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              React Assessment
            </h1>
            <p className="mt-2 text-sm text-slate-500">
              Test your JavaScript and React knowledge.
            </p>
          </div>

          {status === "in-progress" && (
            <div
              className={`rounded-xl border px-4 py-3 ${
                timeLeft <= 60
                  ? "border-red-200 bg-red-50 text-red-700"
                  : "border-slate-200 bg-white text-slate-800"
              }`}
              aria-live="polite"
            >
              <p className="text-xs font-medium">Time remaining</p>
              <p className="text-2xl font-bold tabular-nums">
                {formatTime(timeLeft)}
              </p>
            </div>
          )}
        </header>

        {status === "not-started" && (
          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-10">
            <div className="mb-6 flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-50 text-2xl">
              📝
            </div>

            <h2 className="text-2xl font-bold text-slate-900">
              Ready to begin?
            </h2>
            <p className="mt-2 max-w-xl text-sm leading-6 text-slate-600">
              Answer all the questions before the timer expires.
              Your progress will be saved automatically.
            </p>

            <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="rounded-xl bg-slate-50 p-5">
                <p className="text-sm text-slate-500">
                  Total questions
                </p>
                <p className="mt-2 text-3xl font-bold text-slate-900">
                  {questions.length}
                </p>
              </div>

              <div className="rounded-xl bg-slate-50 p-5">
                <p className="text-sm text-slate-500">Time limit</p>
                <p className="mt-2 text-3xl font-bold text-slate-900">
                  10 minutes
                </p>
              </div>
            </div>

            <button
              className={`${buttonPrimary} mt-8 w-full sm:w-auto`}
              onClick={() => dispatch({ type: "START" })}
            >
              Start Assessment →
            </button>
          </section>
        )}

        {status === "in-progress" && (
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-8">
            <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm font-medium text-slate-500">
                Question {currentQuestion + 1} of {questions.length}
              </p>
              <p className="text-sm font-medium text-slate-500">
                {answeredCount}/{questions.length} answered
              </p>
            </div>

            <div
              className="mb-8 h-2 overflow-hidden rounded-full bg-slate-100"
              role="progressbar"
              aria-label="Assessment progress"
              aria-valuemin={0}
              aria-valuemax={questions.length}
              aria-valuenow={currentQuestion + 1}
            >
              <div
                className="h-full rounded-full bg-indigo-600 transition-all"
                style={{
                  width: `${
                    ((currentQuestion + 1) / questions.length) * 100
                  }%`
                }}
              />
            </div>

            <h2 className="text-xl font-semibold leading-8 text-slate-900 sm:text-2xl">
              {question.question}
            </h2>

            <div className="mt-6 space-y-3">
              {question.options.map((option, index) => {
                const isSelected = selectedAnswer === option;

                return (
                  <label
                    key={option}
                    className={`flex cursor-pointer items-start gap-3 rounded-xl border p-4 transition ${
                      isSelected
                        ? "border-indigo-500 bg-indigo-50 ring-1 ring-indigo-500"
                        : "border-slate-200 hover:border-indigo-300 hover:bg-slate-50"
                    }`}
                  >
                    <input
                      type="radio"
                      name={`question-${question.id}`}
                      value={option}
                      checked={isSelected}
                      onChange={() =>
                        dispatch({
                          type: "SELECT_ANSWER",
                          questionId: question.id,
                          answer: option
                        })
                      }
                      className="mt-1 h-4 w-4 shrink-0 accent-indigo-600"
                    />

                    <span className="flex min-w-0 gap-3 text-sm leading-6 text-slate-700 sm:text-base">
                      <span className="font-semibold text-slate-400">
                        {String.fromCharCode(65 + index)}.
                      </span>
                      <span className="break-words">{option}</span>
                    </span>
                  </label>
                );
              })}
            </div>

            <div className="mt-8 flex flex-col gap-3 border-t border-slate-100 pt-6 sm:flex-row sm:items-center sm:justify-between">
              <button
                className={buttonSecondary}
                disabled={currentQuestion === 0}
                onClick={() =>
                  dispatch({
                    type: "GO_TO",
                    index: currentQuestion - 1
                  })
                }
              >
                ← Previous
              </button>

              <div className="grid grid-cols-1 gap-3 sm:flex">
                <button
                  className={buttonSecondary}
                  disabled={currentQuestion === questions.length - 1}
                  onClick={() =>
                    dispatch({
                      type: "GO_TO",
                      index: currentQuestion + 1
                    })
                  }
                >
                  Next →
                </button>

                <button
                  className={buttonPrimary}
                  onClick={submitAssessment}
                >
                  Submit Assessment
                </button>
              </div>
            </div>
          </section>
        )}

        {status === "submitted" && (
          <>
            <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-10">
              <div className="text-center">
                <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-indigo-50 text-3xl">
                  {percentage >= 70 ? "🎉" : "📋"}
                </div>

                <h2 className="mt-5 text-2xl font-bold text-slate-900 sm:text-3xl">
                  Assessment Completed
                </h2>
                <p className="mt-2 text-sm text-slate-500">
                  Here is your assessment result.
                </p>

                <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <div className="rounded-xl bg-indigo-50 p-5">
                    <p className="text-sm text-indigo-700">Your score</p>
                    <p className="mt-2 text-3xl font-bold text-indigo-900">
                      {score}/{questions.length}
                    </p>
                  </div>

                  <div className="rounded-xl bg-slate-50 p-5">
                    <p className="text-sm text-slate-500">
                      Total questions
                    </p>
                    <p className="mt-2 text-3xl font-bold text-slate-900">
                      {questions.length}
                    </p>
                  </div>

                  <div className="rounded-xl bg-slate-50 p-5">
                    <p className="text-sm text-slate-500">Percentage</p>
                    <p className="mt-2 text-3xl font-bold text-slate-900">
                      {percentage}%
                    </p>
                  </div>
                </div>

                <p className="mt-6 text-sm font-medium text-slate-600">
                  {score} correct · {questions.length - score} incorrect or unanswered
                </p>

                <button
                  className={`${buttonPrimary} mt-6 w-full sm:w-auto`}
                  onClick={restartAssessment}
                >
                  Restart Assessment
                </button>
              </div>
            </section>

            <section className="mt-8">
              <h2 className="text-xl font-bold text-slate-900 sm:text-2xl">
                Answer Review
              </h2>
              <p className="mt-2 text-sm text-slate-500">
                Review your responses and compare them with the correct answers.
              </p>

              <div className="mt-5 space-y-4">
                {questions.map((item, index) => {
                  const userAnswer = answers[item.id];
                  const isCorrect = userAnswer === item.correctAnswer;

                  return (
                    <article
                      key={item.id}
                      className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <h3 className="min-w-0 flex-1 text-base font-semibold leading-7 text-slate-900">
                          <span className="mr-2 text-indigo-600">
                            Q{index + 1}.
                          </span>
                          {item.question}
                        </h3>

                        <span
                          className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold ${
                            isCorrect
                              ? "bg-emerald-50 text-emerald-700"
                              : "bg-red-50 text-red-700"
                          }`}
                        >
                          {isCorrect ? "Correct" : "Incorrect"}
                        </span>
                      </div>

                      <div className="mt-4 space-y-2 text-sm leading-6">
                        <p className="break-words text-slate-600">
                          <span className="font-semibold text-slate-800">
                            Your answer:{" "}
                          </span>
                          {userAnswer ?? "Not answered"}
                        </p>

                        <p className="break-words text-slate-600">
                          <span className="font-semibold text-slate-800">
                            Correct answer:{" "}
                          </span>
                          {item.correctAnswer}
                        </p>
                      </div>
                    </article>
                  );
                })}
              </div>

              <button
                className={`${buttonPrimary} mt-6 w-full sm:w-auto`}
                onClick={restartAssessment}
              >
                Restart Assessment
              </button>
            </section>
          </>
        )}

        <footer className="py-8 text-center text-xs text-slate-400">
          React Assessment App · Progress saved locally in your browser
        </footer>
      </div>
    </main>
  );
}

export default App;
