import { AnimatePresence, MotionConfig, motion, type Variants } from 'framer-motion';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Course } from './components/Course';
import { EndScreen } from './components/EndScreen';
import { LifeBar } from './components/LifeBar';
import { QuestionScreen } from './components/QuestionScreen';
import { RevealScreen } from './components/RevealScreen';
import { Starfield, warp } from './components/Starfield';
import { StartScreen } from './components/StartScreen';
import { averageError, survivedCount, useGame } from './game/useGame';
import { BANK, HISTORY } from './lib/bank';
import { gameNumber as getGameNumber, getDailyQuestions } from './lib/daily';
import { severity } from './lib/damage';
import { isValidDate, stockholmDate } from './lib/date';
import { getDeviceId, loadGame, type Phase } from './lib/storage';
import { submitResult, supabaseEnabled } from './lib/supabase';

/** I dev-läge går det att testa andra datum med ?datum=ÅÅÅÅ-MM-DD. */
function initialDate(): string {
  if (import.meta.env.DEV) {
    const param = new URLSearchParams(location.search).get('datum');
    if (param && isValidDate(param)) return param;
  }
  return stockholmDate();
}

/**
 * Övergångar mellan skärmarna. En ny fråga skjuter ut den förra åt vänster,
 * som en karusell. Svaret glider upp ur frågan som tonar bort.
 * `custom` är fasen för skärmen som kommer in.
 */
const PUSH = { duration: 0.5, ease: [0.65, 0, 0.35, 1] } as const;
const SCREEN: Variants = {
  enter: (phase: Phase) =>
    phase === 'question' ? { opacity: 0.4, x: '115%' } : { opacity: 0, y: 36, scale: 0.97, filter: 'blur(4px)' },
  center: (phase: Phase) => ({
    opacity: 1,
    x: 0,
    y: 0,
    scale: 1,
    filter: 'blur(0px)',
    transition: phase === 'question' ? PUSH : { type: 'spring', stiffness: 240, damping: 28, mass: 0.9 },
  }),
  exit: (phase: Phase) =>
    phase === 'reveal'
      ? { opacity: 0, y: -28, scale: 0.97, filter: 'blur(4px)', transition: { duration: 0.22 } }
      : { opacity: 0.4, x: '-115%', transition: PUSH },
};

export default function App() {
  const [date, setDate] = useState(initialDate);
  const questions = useMemo(() => getDailyQuestions(date, BANK, HISTORY), [date]);
  const number = getGameNumber(date);
  const { state, start, answer, next, markSubmitted } = useGame(date, questions);
  // Startsidan visas också efter spelet, med nedräkning till nästa omgång.
  const [home, setHome] = useState(() => loadGame(date)?.phase === 'done');

  // Skicka resultatet anonymt när spelet är slut (en gång per dag och enhet).
  // Misslyckas det försöker spelet igen nästa gång sidan öppnas.
  const [attempted, setAttempted] = useState(false);
  const pending = state?.phase === 'done' && !state.submitted;
  useEffect(() => {
    if (!pending || !state) return;
    if (!supabaseEnabled) {
      setAttempted(true);
      return;
    }
    let cancelled = false;
    submitResult({
      datum: state.date,
      enhets_id: getDeviceId(),
      overlevda: survivedCount(state),
      snittfel: averageError(state),
    }).then((ok) => {
      if (cancelled) return;
      if (ok) markSubmitted();
      setAttempted(true);
    });
    return () => {
      cancelled = true;
    };
  }, [pending, state, markSubmitted]);

  const onNewDay = useCallback(() => setDate(stockholmDate()), []);
  const goNext = useCallback(() => {
    warp();
    next();
  }, [next]);

  const showStart = !state || (state.phase === 'done' && home);
  const screenKey = showStart || !state ? 'start' : state.phase === 'done' ? 'done' : `${state.phase}${state.index}`;
  const begin = useCallback(() => {
    setHome(false);
    start();
  }, [start]);
  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [screenKey]);

  if (showStart || !state) {
    return (
      <MotionConfig reducedMotion="user">
        <Starfield />
        <StartScreen
          key={date}
          date={date}
          gameNumber={number}
          questionCount={questions.length}
          onStart={begin}
          played={state?.phase === 'done' ? { survived: survivedCount(state) } : null}
          onShowResult={() => setHome(false)}
          onNewDay={onNewDay}
        />
      </MotionConfig>
    );
  }

  const current = questions[state.index];
  const lastRecord = state.answers.at(-1);
  const done = state.answers.map((a) => severity(a.outcome));
  const died = state.lives <= 0;

  let content: React.ReactNode = null;
  if (state.phase === 'done') {
    content = (
      <EndScreen
        state={state}
        questions={questions}
        gameNumber={number}
        resultSent={state.submitted || attempted}
        onNewDay={onNewDay}
        onHome={() => setHome(true)}
      />
    );
  } else if (state.phase === 'reveal' && current && lastRecord) {
    content = (
      <RevealScreen
        question={current}
        record={lastRecord}
        isLast={state.index + 1 >= questions.length}
        onNext={goNext}
      />
    );
  } else if (state.phase === 'question' && current && state.deadline) {
    content = <QuestionScreen question={current} index={state.index} total={questions.length} deadline={state.deadline} onAnswer={answer} />;
  }

  const revealing = state.phase === 'reveal' && lastRecord;

  return (
    <MotionConfig reducedMotion="user">
      <Starfield />
      <div className="mx-auto flex min-h-dvh max-w-md flex-col overflow-x-clip px-5 pt-[max(0.9rem,env(safe-area-inset-top))] pb-[max(1.5rem,env(safe-area-inset-bottom))]">
        <motion.header
          className="pb-5"
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
        >
          <LifeBar
            key={revealing ? `l${state.index}` : 'live'}
            lives={state.lives}
            from={revealing ? lastRecord.livesBefore : undefined}
          />
          <div className="mt-2 flex items-center justify-between gap-3">
            <p className="min-w-0 truncate text-sm font-medium text-dim">
              {state.phase === 'question' && current ? (
                <>
                  <span className="text-star">Fråga {state.index + 1}</span>
                  <span className="text-dim"> av {questions.length}, {current.kategori.toLowerCase()}</span>
                </>
              ) : (
                `Fermi, omgång ${number}`
              )}
            </p>
            <Course
              done={done}
              current={state.phase === 'question' ? state.index : null}
              total={questions.length}
              died={died}
            />
          </div>
        </motion.header>
        <main className="relative flex-1">
          <AnimatePresence mode="popLayout" custom={state.phase}>
            <motion.div
              key={screenKey}
              custom={state.phase}
              variants={SCREEN}
              initial="enter"
              animate="center"
              exit="exit"
            >
              {content}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>
    </MotionConfig>
  );
}
