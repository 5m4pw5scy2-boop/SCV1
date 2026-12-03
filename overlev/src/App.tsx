import { MotionConfig } from 'framer-motion';
import { useCallback, useMemo, useState } from 'react';
import { Course } from './components/Course';
import { EndScreen } from './components/EndScreen';
import { LifeBar } from './components/LifeBar';
import { QuestionScreen } from './components/QuestionScreen';
import { RevealScreen } from './components/RevealScreen';
import { StartScreen } from './components/StartScreen';
import { useGame } from './game/useGame';
import { BANK, HISTORY } from './lib/bank';
import { gameNumber as getGameNumber, getDailyQuestions } from './lib/daily';
import { severity } from './lib/damage';
import { isValidDate, stockholmDate } from './lib/date';

/** I dev-läge går det att testa andra datum med ?datum=ÅÅÅÅ-MM-DD. */
function initialDate(): string {
  if (import.meta.env.DEV) {
    const param = new URLSearchParams(location.search).get('datum');
    if (param && isValidDate(param)) return param;
  }
  return stockholmDate();
}

export default function App() {
  const [date, setDate] = useState(initialDate);
  const questions = useMemo(() => getDailyQuestions(date, BANK, HISTORY), [date]);
  const number = getGameNumber(date);
  const { state, start, answer, next } = useGame(date, questions);

  const onNewDay = useCallback(() => setDate(stockholmDate()), []);

  let content: React.ReactNode;
  if (!state) {
    return (
      <MotionConfig reducedMotion="user">
        <StartScreen date={date} gameNumber={number} questionCount={questions.length} onStart={start} />
      </MotionConfig>
    );
  }

  const current = questions[state.index];
  const lastRecord = state.answers.at(-1);
  const done = state.answers.map((a) => severity(a.outcome));
  const died = state.lives <= 0;

  if (state.phase === 'done') {
    content = <EndScreen state={state} questions={questions} gameNumber={number} onNewDay={onNewDay} />;
  } else if (state.phase === 'reveal' && current && lastRecord) {
    content = (
      <RevealScreen
        key={`r${state.index}`}
        question={current}
        record={lastRecord}
        isLast={state.index + 1 >= questions.length}
        onNext={next}
      />
    );
  } else if (state.phase === 'question' && current && state.deadline) {
    content = <QuestionScreen key={`q${state.index}`} question={current} index={state.index} deadline={state.deadline} onAnswer={answer} />;
  }

  const revealing = state.phase === 'reveal' && lastRecord;

  return (
    <MotionConfig reducedMotion="user">
      <div className="mx-auto flex min-h-dvh max-w-md flex-col px-5 pt-[max(0.75rem,env(safe-area-inset-top))] pb-[max(1.5rem,env(safe-area-inset-bottom))]">
        <header className="pb-3">
          <LifeBar
            key={revealing ? `l${state.index}` : 'live'}
            lives={state.lives}
            from={revealing ? lastRecord.livesBefore : undefined}
          />
          <div className="mt-1 flex items-center justify-between gap-3">
            <p className="min-w-0 truncate text-sm font-semibold text-contour">
              {state.phase === 'question' && current
                ? `Fråga ${state.index + 1}, ${current.kategori.toLowerCase()}`
                : `Överlev, bana ${number}`}
            </p>
            <Course
              done={done}
              current={state.phase === 'question' ? state.index : null}
              total={questions.length}
              died={died}
            />
          </div>
        </header>
        <main className="flex-1">{content}</main>
      </div>
    </MotionConfig>
  );
}
