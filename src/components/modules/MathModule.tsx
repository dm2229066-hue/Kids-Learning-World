import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Flame, HelpCircle, RefreshCw, Sparkles, Timer, Trophy } from 'lucide-react';
import { AgeGroup, Language } from '../../types/learning';
import { playCelebrate, playGentleError, playPop, playSuccess, speakText } from '../../utils/audio';
import { CelebrationBanner, SectionHeader } from '../common/ToyUI';

interface MathModuleProps {
  language: Language;
  ageGroup: AgeGroup;
  stars: number;
  coins: number;
  bestScore: number;
  voiceEnabled: boolean;
  sfxEnabled: boolean;
  speechRate: number;
  onAddStars: (amount: number) => void;
  onRecordResult: (
    gameKey: string,
    score: number,
    starsEarned: number,
    coinsEarned: number,
    trophyId?: string
  ) => void;
  onBack: () => void;
}

type MathGameMode =
  | 'add'
  | 'sub'
  | 'mul'
  | 'div'
  | 'compare'
  | 'missing'
  | 'mental'
  | 'fast';

interface MathModeMeta {
  id: MathGameMode;
  emoji: string;
  en: string;
  hi: string;
  descEn: string;
  descHi: string;
}

const MATH_MODES: MathModeMeta[] = [
  { id: 'add', emoji: '➕', en: 'Addition', hi: 'जोड़', descEn: 'Count & add together', descHi: 'जोड़ना सीखें' },
  { id: 'sub', emoji: '➖', en: 'Subtraction', hi: 'घटाव', descEn: 'Take away & find left', descHi: 'घटाना सीखें' },
  { id: 'mul', emoji: '✖️', en: 'Multiply', hi: 'गुणा', descEn: 'Groups & times tables', descHi: 'गुणा करना सीखें' },
  { id: 'div', emoji: '➗', en: 'Division', hi: 'भाग', descEn: 'Share equally', descHi: 'बराबर बाँटें' },
  { id: 'compare', emoji: '⚖️', en: 'Compare', hi: 'तुलना (< = >)', descEn: 'Greater, smaller or equal', descHi: 'बड़ा, छोटा या बराबर' },
  { id: 'missing', emoji: '❓', en: 'Missing No.', hi: 'लुप्त संख्या', descEn: 'Find the hidden number', descHi: 'गायब संख्या ढूँढें' },
  { id: 'mental', emoji: '🧠', en: 'Mental Math', hi: 'दिमागी गणित', descEn: 'Two-step brain sums', descHi: 'तेज़ दिमागी सवाल' },
  { id: 'fast', emoji: '⚡', en: 'Fast Challenge', hi: 'तेज़ चुनौती', descEn: '45s speed calculation!', descHi: '45 सेकंड स्पीड टेस्ट!' },
];

interface GeneratedMathProblem {
  signature: string;
  leftVisualCount?: number;
  rightVisualCount?: number;
  displayParts: string[];
  answer: string;
  options: string[];
  hintEn: string;
  hintHi: string;
  speakEn: string;
  speakHi: string;
}

function buildOptionsNumber(answer: number, spread = 6): string[] {
  const opts = new Set<number>([answer]);
  let attempts = 0;
  while (opts.size < 4 && attempts < 40) {
    attempts++;
    const delta = Math.floor(Math.random() * (spread * 2 + 1)) - spread;
    const candidate = Math.max(0, answer + delta);
    opts.add(candidate);
  }
  while (opts.size < 4) {
    opts.add(answer + opts.size + 1);
  }
  return Array.from(opts)
    .sort((a, b) => a - b)
    .map(String);
}

function generateMathProblem(
  mode: MathGameMode,
  ageGroup: AgeGroup,
  previousSig?: string
): GeneratedMathProblem {
  for (let attempt = 0; attempt < 8; attempt++) {
    const p = createSingleMathProblem(mode, ageGroup);
    if (p.signature !== previousSig) return p;
  }
  return createSingleMathProblem(mode, ageGroup);
}

function createSingleMathProblem(
  mode: MathGameMode,
  ageGroup: AgeGroup
): GeneratedMathProblem {
  const actualMode: Exclude<MathGameMode, 'fast'> =
    mode === 'fast'
      ? (['add', 'sub', 'mul', 'div'][
          Math.floor(Math.random() * (ageGroup === '2-4' ? 2 : 4))
        ] as Exclude<MathGameMode, 'fast'>)
      : mode;

  if (actualMode === 'add') {
    const max = ageGroup === '2-4' ? 5 : ageGroup === '5-7' ? 15 : 45;
    const a = Math.floor(Math.random() * max) + 1;
    const b = Math.floor(Math.random() * max) + 1;
    const ans = a + b;
    return {
      signature: `add:${a}+${b}`,
      leftVisualCount: a <= 10 ? a : undefined,
      rightVisualCount: b <= 10 ? b : undefined,
      displayParts: [String(a), '+', String(b), '=', '?'],
      answer: String(ans),
      options: buildOptionsNumber(ans, ageGroup === '2-4' ? 3 : 7),
      hintEn: `Start at ${a} and count forward ${b} steps!`,
      hintHi: `${a} से शुरू करें और ${b} कदम आगे गिनें!`,
      speakEn: `${a} plus ${b} equals what?`,
      speakHi: `${a} जोड़ ${b} कितना होता है?`,
    };
  }

  if (actualMode === 'sub') {
    const max = ageGroup === '2-4' ? 6 : ageGroup === '5-7' ? 18 : 50;
    let a = Math.floor(Math.random() * max) + 2;
    let b = Math.floor(Math.random() * max) + 1;
    if (b > a) [a, b] = [b, a];
    const ans = a - b;
    return {
      signature: `sub:${a}-${b}`,
      leftVisualCount: a <= 10 ? a : undefined,
      rightVisualCount: b <= 10 ? b : undefined,
      displayParts: [String(a), '-', String(b), '=', '?'],
      answer: String(ans),
      options: buildOptionsNumber(ans, ageGroup === '2-4' ? 3 : 6),
      hintEn: `Take ${b} away from ${a}. Count how many remain!`,
      hintHi: `${a} में से ${b} निकालें और बची हुई गिनती गिनें!`,
      speakEn: `${a} minus ${b} equals what?`,
      speakHi: `${a} घटाव ${b} कितना होता है?`,
    };
  }

  if (actualMode === 'mul') {
    const maxA = ageGroup === '2-4' ? 3 : ageGroup === '5-7' ? 6 : 12;
    const maxB = ageGroup === '2-4' ? 4 : ageGroup === '5-7' ? 8 : 12;
    const a = Math.floor(Math.random() * maxA) + 1;
    const b = Math.floor(Math.random() * maxB) + 1;
    const ans = a * b;
    return {
      signature: `mul:${a}x${b}`,
      displayParts: [String(a), '×', String(b), '=', '?'],
      answer: String(ans),
      options: buildOptionsNumber(ans, ageGroup === '8-10' ? 12 : 6),
      hintEn: `Think of ${a} groups of ${b} (add ${b} exactly ${a} times).`,
      hintHi: `${b} को ${a} बार जोड़ने पर सही जवाब मिलेगा।`,
      speakEn: `${a} times ${b} equals what?`,
      speakHi: `${a} गुणा ${b} कितना होता है?`,
    };
  }

  if (actualMode === 'div') {
    const maxDivisor = ageGroup === '2-4' ? 3 : ageGroup === '5-7' ? 6 : 12;
    const maxQuotient = ageGroup === '2-4' ? 4 : ageGroup === '5-7' ? 8 : 12;
    const divisor = Math.floor(Math.random() * (maxDivisor - 1)) + 2;
    const quotient = Math.floor(Math.random() * maxQuotient) + 1;
    const dividend = divisor * quotient;
    return {
      signature: `div:${dividend}/${divisor}`,
      displayParts: [String(dividend), '÷', String(divisor), '=', '?'],
      answer: String(quotient),
      options: buildOptionsNumber(quotient, 5),
      hintEn: `Share ${dividend} cookies equally among ${divisor} friends!`,
      hintHi: `${dividend} चीज़ों को ${divisor} दोस्तों में बराबर बाँटें!`,
      speakEn: `${dividend} divided by ${divisor} equals what?`,
      speakHi: `${dividend} भाग ${divisor} कितना होगा?`,
    };
  }

  if (actualMode === 'compare') {
    const max = ageGroup === '2-4' ? 10 : ageGroup === '5-7' ? 40 : 120;
    const a = Math.floor(Math.random() * max) + 1;
    const forceEqual = Math.random() < 0.2;
    const b = forceEqual ? a : Math.floor(Math.random() * max) + 1;
    const ans = a > b ? '>' : a < b ? '<' : '=';
    return {
      signature: `cmp:${a}:${b}`,
      displayParts: [String(a), '?', String(b)],
      answer: ans,
      options: ['<', '=', '>'],
      hintEn:
        a === b
          ? 'Both numbers have the exact same value!'
          : `The alligator mouth ( > or < ) always eats the bigger number (${Math.max(a, b)})!`,
      hintHi:
        a === b
          ? 'दोनों संख्याएँ एक जैसी हैं, इसलिए "=" चुनें!'
          : `बड़ी संख्या (${Math.max(a, b)}) की तरफ खुला मुँह रखें!`,
      speakEn: `Compare ${a} and ${b}`,
      speakHi: `${a} और ${b} की तुलना करें`,
    };
  }

  if (actualMode === 'missing') {
    const max = ageGroup === '2-4' ? 5 : ageGroup === '5-7' ? 12 : 25;
    const isAdd = Math.random() > 0.4;
    if (isAdd) {
      const a = Math.floor(Math.random() * max) + 1;
      const missing = Math.floor(Math.random() * max) + 1;
      const total = a + missing;
      return {
        signature: `mis:${a}+?=${total}`,
        displayParts: [String(a), '+', '?', '=', String(total)],
        answer: String(missing),
        options: buildOptionsNumber(missing, 5),
        hintEn: `How many more do you add to ${a} to reach ${total}? (${total} - ${a})`,
        hintHi: `${a} में कितना जोड़ें कि ${total} बन जाए? (${total} - ${a})`,
        speakEn: `${a} plus what equals ${total}?`,
        speakHi: `${a} में क्या जोड़ें कि ${total} हो जाए?`,
      };
    }
    const missing = Math.floor(Math.random() * max) + 1;
    const b = Math.floor(Math.random() * max) + 1;
    const a = missing + b;
    return {
      signature: `mis:${a}-?=${b}`,
      displayParts: [String(a), '-', '?', '=', String(b)],
      answer: String(missing),
      options: buildOptionsNumber(missing, 5),
      hintEn: `Subtract ${b} from ${a} to find the missing number!`,
      hintHi: `${a} में से ${b} घटाकर गायब संख्या खोजें!`,
      speakEn: `${a} minus what equals ${b}?`,
      speakHi: `${a} में से क्या घटाएँ कि ${b} बचे?`,
    };
  }

  // Mental math (2-step friendly sums)
  const stepMax = ageGroup === '2-4' ? 4 : ageGroup === '5-7' ? 9 : 15;
  const a = Math.floor(Math.random() * stepMax) + 2;
  const b = Math.floor(Math.random() * stepMax) + 1;
  const c = Math.floor(Math.random() * Math.min(a + b - 1, stepMax)) + 1;
  const ans = a + b - c;
  return {
    signature: `men:${a}+${b}-${c}`,
    displayParts: [String(a), '+', String(b), '-', String(c), '=', '?'],
    answer: String(ans),
    options: buildOptionsNumber(ans, 6),
    hintEn: `First add ${a} + ${b} = ${a + b}, then subtract ${c}!`,
    hintHi: `पहले ${a} + ${b} = ${a + b} करें, फिर ${c} घटाएँ!`,
    speakEn: `${a} plus ${b} minus ${c}`,
    speakHi: `${a} जोड़ ${b} घटाव ${c}`,
  };
}

export const MathModule: React.FC<MathModuleProps> = ({
  language,
  ageGroup,
  stars,
  coins,
  bestScore,
  voiceEnabled,
  sfxEnabled,
  speechRate,
  onAddStars,
  onRecordResult,
  onBack,
}) => {
  const [mode, setMode] = useState<MathGameMode>('add');
  const [question, setQuestion] = useState<GeneratedMathProblem>(() =>
    generateMathProblem('add', ageGroup)
  );
  const [roundScore, setRoundScore] = useState(0);
  const [roundCount, setRoundCount] = useState(0);
  const [feedback, setFeedback] = useState<'idle' | 'correct' | 'wrong'>('idle');
  const [selectedChoice, setSelectedChoice] = useState<string | null>(null);
  const [showHint, setShowHint] = useState(false);

  // Fast Calculation Challenge timer state
  const [timeLeft, setTimeLeft] = useState(45);
  const [fastRunning, setFastRunning] = useState(false);
  const [fastFinished, setFastFinished] = useState(false);
  const [fastCorrect, setFastCorrect] = useState(0);
  const [fastStreak, setFastStreak] = useState(0);
  const timerRef = useRef<number | null>(null);

  const ROUND_LENGTH = 6;
  const isFastMode = mode === 'fast';
  const roundComplete = isFastMode ? fastFinished : roundCount >= ROUND_LENGTH;

  useEffect(() => {
    if (!isFastMode || !fastRunning) return;
    timerRef.current = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          if (timerRef.current) window.clearInterval(timerRef.current);
          setFastRunning(false);
          setFastFinished(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
    };
  }, [isFastMode, fastRunning]);

  useEffect(() => {
    if (fastFinished && isFastMode) {
      playCelebrate(sfxEnabled);
      const earnedStars = Math.max(1, Math.min(8, Math.ceil(fastCorrect / 2)));
      const earnedCoins = Math.max(5, fastCorrect * 4);
      onRecordResult('math_fast', fastCorrect, earnedStars, earnedCoins, 'math_wizard');
      speakText(
        language === 'hi'
          ? `समय पूरा! आपने ${fastCorrect} सही जवाब दिए!`
          : `Time is up! You solved ${fastCorrect} problems!`,
        language,
        voiceEnabled,
        speechRate
      );
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fastFinished]);

  const activeMeta = useMemo(
    () => MATH_MODES.find((m) => m.id === mode) ?? MATH_MODES[0],
    [mode]
  );

  const nextQuestion = (targetMode = mode) => {
    setQuestion((prev) => generateMathProblem(targetMode, ageGroup, prev.signature));
    setFeedback('idle');
    setSelectedChoice(null);
    setShowHint(false);
  };

  const handleModeChange = (nextMode: MathGameMode) => {
    if (timerRef.current) window.clearInterval(timerRef.current);
    playPop(sfxEnabled);
    setMode(nextMode);
    setRoundScore(0);
    setRoundCount(0);
    setFastFinished(false);
    setFastCorrect(0);
    setFastStreak(0);
    setTimeLeft(45);
    setFastRunning(nextMode === 'fast');
    nextQuestion(nextMode);
  };

  const handleAnswer = (choice: string) => {
    if (roundComplete || (feedback === 'correct' && !isFastMode)) return;
    setSelectedChoice(choice);

    if (choice === question.answer) {
      setFeedback('correct');

      if (isFastMode) {
        const nextStreak = fastStreak + 1;
        setFastStreak(nextStreak);
        setFastCorrect((c) => c + 1);
        playSuccess(sfxEnabled);
        setTimeout(() => {
          nextQuestion('fast');
        }, 280);
        return;
      }

      const nextCount = roundCount + 1;
      const nextScore = roundScore + 1;
      setRoundScore(nextScore);
      setRoundCount(nextCount);
      onAddStars(1);

      if (nextCount >= ROUND_LENGTH) {
        playCelebrate(sfxEnabled);
        onRecordResult(`math_${mode}`, nextScore, 2, 15, 'math_wizard');
        speakText(
          language === 'hi' ? 'शाबाश! गणित राउंड पूरा हुआ!' : 'Awesome! Math round complete!',
          language,
          voiceEnabled,
          speechRate
        );
      } else {
        playSuccess(sfxEnabled);
        speakText(
          language === 'hi' ? `सही जवाब! ${question.answer}` : `Correct! ${question.answer}`,
          language,
          voiceEnabled,
          speechRate
        );
        setTimeout(() => {
          nextQuestion();
        }, 850);
      }
    } else {
      setFeedback('wrong');
      if (isFastMode) setFastStreak(0);
      playGentleError(sfxEnabled);
      speakText(
        language === 'hi' ? 'फिर से सोचें!' : 'Try again!',
        language,
        voiceEnabled,
        speechRate
      );
    }
  };

  const handleRestartRound = () => {
    playPop(sfxEnabled);
    setRoundScore(0);
    setRoundCount(0);
    setFastFinished(false);
    setFastCorrect(0);
    setFastStreak(0);
    setTimeLeft(45);
    setFastRunning(isFastMode);
    nextQuestion(mode);
  };

  return (
    <div className="mx-auto max-w-5xl">
      <SectionHeader
        titleEn="Mathematics World"
        titleHi="गणित की दुनिया"
        subtitleEn={`Ages ${ageGroup} · 8 fun interactive math games`}
        subtitleHi={`आयु ${ageGroup} · 8 मज़ेदार गणित के खेल`}
        language={language}
        stars={stars}
        coins={coins}
        accentBg="bg-emerald-500"
        onBack={onBack}
        onSpeakPrompt={() =>
          speakText(
            language === 'hi' ? question.speakHi : question.speakEn,
            language,
            voiceEnabled,
            speechRate
          )
        }
      />

      {/* 8 Math Game Modes Grid */}
      <div className="mb-6 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        {MATH_MODES.map((m) => {
          const active = mode === m.id;
          return (
            <button
              key={m.id}
              type="button"
              onClick={() => handleModeChange(m.id)}
              className={`toy-btn-3d flex min-h-[56px] items-center gap-2.5 rounded-2xl border-2 border-b-4 px-3.5 py-2 text-left ${
                active
                  ? 'border-emerald-700 bg-emerald-500 text-white'
                  : 'border-slate-200 bg-white text-slate-800 hover:bg-emerald-50'
              }`}
            >
              <span className="text-2xl leading-none">{m.emoji}</span>
              <div className="min-w-0">
                <p className="font-display truncate text-sm font-extrabold">
                  {language === 'hi' ? m.hi : m.en}
                </p>
                <p className={`truncate text-[11px] font-semibold ${active ? 'text-emerald-100' : 'text-slate-500'}`}>
                  {language === 'hi' ? m.descHi : m.descEn}
                </p>
              </div>
            </button>
          );
        })}
      </div>

      {/* Mode Banner Stats */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-2.5">
        <div className="flex items-center gap-2 text-sm font-extrabold text-slate-800">
          <span>{activeMeta.emoji}</span>
          <span>{language === 'hi' ? activeMeta.hi : activeMeta.en}</span>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-sm font-extrabold tabular-nums">
          {isFastMode ? (
            <>
              <span className={`flex items-center gap-1.5 ${timeLeft <= 10 ? 'text-rose-600' : 'text-sky-700'}`}>
                <Timer className="h-4 w-4" />
                {timeLeft}s
              </span>
              <span className="flex items-center gap-1 text-amber-600">
                <Flame className="h-4 w-4" />
                {language === 'hi' ? `स्कोर: ${fastCorrect}` : `Solved: ${fastCorrect}`}
              </span>
              <span className="flex items-center gap-1 text-emerald-700">
                <Trophy className="h-4 w-4" />
                {language === 'hi' ? `बेस्ट: ${bestScore}` : `Best: ${bestScore}`}
              </span>
            </>
          ) : (
            <span className="text-slate-600">
              {language === 'hi'
                ? `सवाल: ${roundCount} / ${ROUND_LENGTH}`
                : `Progress: ${roundCount} / ${ROUND_LENGTH}`}
            </span>
          )}
        </div>
      </div>

      <CelebrationBanner
        show={roundComplete}
        titleEn={
          isFastMode
            ? `Speed Genius! Solved ${fastCorrect} Problems!`
            : `Math Star! Score: ${roundScore}/${ROUND_LENGTH}`
        }
        titleHi={
          isFastMode
            ? `तेज़ जीनियस! ${fastCorrect} सवाल हल किए!`
            : `गणित चैंपियन! स्कोर: ${roundScore}/${ROUND_LENGTH}`
        }
        starsEarned={isFastMode ? Math.max(1, Math.min(8, Math.ceil(fastCorrect / 2))) : roundScore + 2}
        coinsEarned={isFastMode ? Math.max(5, fastCorrect * 4) : 15}
        language={language}
        onContinue={handleRestartRound}
      />

      {/* Active Math Stage */}
      {!roundComplete && (
        <div className="rounded-3xl border-2 border-emerald-200 border-b-8 bg-white p-6 shadow-sm sm:p-8">
          <div className="flex flex-col items-center justify-center gap-6">
            {/* Visual Apples for young ages when available */}
            {question.leftVisualCount && question.rightVisualCount && (
              <div className="flex flex-wrap items-center justify-center gap-4">
                <div className="flex max-w-[180px] flex-wrap justify-center gap-1 rounded-2xl border border-rose-200 bg-rose-50 px-3 py-2">
                  {Array.from({ length: question.leftVisualCount }, (_, i) => (
                    <span key={i} className="text-xl leading-none">
                      🍎
                    </span>
                  ))}
                </div>
                <span className="font-display text-2xl font-extrabold text-slate-600">
                  {question.displayParts[1]}
                </span>
                <div className="flex max-w-[180px] flex-wrap justify-center gap-1 rounded-2xl border border-sky-200 bg-sky-50 px-3 py-2">
                  {Array.from({ length: question.rightVisualCount }, (_, i) => (
                    <span key={i} className="text-xl leading-none">
                      {question.displayParts[1] === '+' ? '🍏' : '✂️'}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Big Equation Tiles */}
            <div className="flex flex-wrap items-center justify-center gap-3 sm:gap-5">
              {question.displayParts.map((part, idx) => {
                const isBlank = part === '?';
                const isOperator = ['+', '-', '×', '÷', '='].includes(part);
                if (isBlank) {
                  return (
                    <div
                      key={idx}
                      className="flex h-20 min-w-[84px] items-center justify-center rounded-2xl border-2 border-dashed border-amber-400 bg-amber-50 px-4 font-display text-4xl font-extrabold text-amber-600 sm:text-5xl"
                    >
                      {feedback === 'correct' ? question.answer : '?'}
                    </div>
                  );
                }
                if (isOperator) {
                  return (
                    <span
                      key={idx}
                      className="font-display text-4xl font-extrabold text-slate-700 sm:text-5xl"
                    >
                      {part}
                    </span>
                  );
                }
                return (
                  <div
                    key={idx}
                    className="flex h-20 min-w-[84px] items-center justify-center rounded-2xl border-2 border-sky-200 bg-sky-50 px-5 font-display text-4xl font-extrabold tabular-nums text-sky-800 sm:text-5xl"
                  >
                    {part}
                  </div>
                );
              })}
            </div>

            {/* Answer Buttons */}
            <div
              className={`grid w-full max-w-xl gap-3 ${
                question.options.length === 3 ? 'grid-cols-3' : 'grid-cols-2 sm:grid-cols-4'
              }`}
            >
              {question.options.map((opt) => {
                const isSelected = selectedChoice === opt;
                const isCorrectChoice = feedback === 'correct' && opt === question.answer;
                const isWrongChoice = feedback === 'wrong' && isSelected;
                return (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => handleAnswer(opt)}
                    className={`toy-btn-3d flex min-h-[72px] items-center justify-center rounded-2xl border-2 border-b-4 font-display text-3xl font-extrabold tabular-nums ${
                      isCorrectChoice
                        ? 'border-emerald-700 bg-emerald-500 text-white'
                        : isWrongChoice
                          ? 'border-rose-600 bg-rose-100 text-rose-800'
                          : 'border-sky-300 bg-sky-50 text-slate-900 hover:bg-sky-100'
                    }`}
                  >
                    {opt}
                  </button>
                );
              })}
            </div>

            {/* Friendly Hint + Feedback Row */}
            {(feedback === 'wrong' || showHint) && (
              <div className="w-full max-w-xl rounded-2xl border border-amber-300 bg-amber-50 px-4 py-3 text-center text-sm font-bold text-amber-900">
                💡 {language === 'hi' ? question.hintHi : question.hintEn}
              </div>
            )}

            <div className="flex w-full flex-wrap items-center justify-between gap-3 pt-2">
              <p className="flex items-center gap-1.5 text-sm font-bold text-slate-600">
                <Sparkles className="h-4 w-4 text-amber-500" />
                {feedback === 'correct'
                  ? language === 'hi'
                    ? 'बहुत बढ़िया! सही उत्तर!'
                    : 'Awesome! Right answer!'
                  : feedback === 'wrong'
                    ? language === 'hi'
                      ? 'कोई बात नहीं, नीचे संकेत देखें!'
                      : 'Almost! Check the friendly hint above!'
                    : language === 'hi'
                      ? 'सही उत्तर पर टैप करें'
                      : 'Tap the correct answer'}
              </p>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    playPop(sfxEnabled);
                    setShowHint((h) => !h);
                  }}
                  className="toy-btn-3d flex min-h-[44px] items-center gap-1.5 rounded-xl border-2 border-amber-300 border-b-4 bg-amber-50 px-3.5 py-2 text-xs font-extrabold text-amber-900 whitespace-nowrap"
                >
                  <HelpCircle className="h-4 w-4" />
                  <span>{language === 'hi' ? 'संकेत' : 'Hint'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => nextQuestion()}
                  className="toy-btn-3d flex min-h-[44px] items-center gap-1.5 rounded-xl border-2 border-slate-300 border-b-4 bg-slate-100 px-3.5 py-2 text-xs font-extrabold text-slate-700 whitespace-nowrap"
                >
                  <RefreshCw className="h-4 w-4" />
                  <span>{language === 'hi' ? 'नया सवाल' : 'Skip'}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
