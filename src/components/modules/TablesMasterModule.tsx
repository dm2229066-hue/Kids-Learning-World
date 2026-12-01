import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { Play, RefreshCw, Square, Timer, Trophy, Volume2 } from 'lucide-react';
import { AgeGroup, Language } from '../../types/learning';
import {
  playCelebrate,
  playGentleError,
  playPop,
  playSuccess,
  speakText,
  stopSpeaking,
} from '../../utils/audio';
import { CelebrationBanner, SectionHeader } from '../common/ToyUI';

interface TablesMasterModuleProps {
  language: Language;
  ageGroup: AgeGroup;
  stars: number;
  coins: number;
  bestScore: number;
  voiceEnabled: boolean;
  sfxEnabled: boolean;
  speechRate: number;
  onRecordResult: (
    gameKey: string,
    score: number,
    starsEarned: number,
    coinsEarned: number,
    trophyId?: string
  ) => void;
  onBack: () => void;
}

type TablesMode = 'learn' | 'fill' | 'quiz' | 'timed';

interface TableQuestion {
  table: number;
  multiplier: number;
  answer: number;
  options: number[];
  signature: string;
}

const TABLES_LIST = Array.from({ length: 19 }, (_, i) => i + 2); // 2 to 20

const ROW_COLORS = [
  'bg-rose-50 border-rose-200 text-rose-900',
  'bg-amber-50 border-amber-200 text-amber-900',
  'bg-emerald-50 border-emerald-200 text-emerald-900',
  'bg-sky-50 border-sky-200 text-sky-900',
  'bg-indigo-50 border-indigo-200 text-indigo-900',
];

function makeTableQuestion(
  tablePool: number[],
  prevSig?: string
): TableQuestion {
  for (let i = 0; i < 8; i++) {
    const table = tablePool[Math.floor(Math.random() * tablePool.length)];
    const multiplier = Math.floor(Math.random() * 10) + 1;
    const answer = table * multiplier;
    const signature = `${table}x${multiplier}`;
    if (signature === prevSig) continue;
    const opts = new Set<number>([answer]);
    while (opts.size < 4) {
      const offset = (Math.floor(Math.random() * 5) - 2) * table || Math.floor(Math.random() * 7) - 3;
      const cand = Math.max(2, answer + offset);
      opts.add(cand);
    }
    return {
      table,
      multiplier,
      answer,
      options: Array.from(opts).sort((a, b) => a - b),
      signature,
    };
  }
  const table = tablePool[0];
  const multiplier = 2;
  const answer = table * multiplier;
  return {
    table,
    multiplier,
    answer,
    options: [answer - table, answer, answer + table, answer + 2].sort((a, b) => a - b),
    signature: `${table}x${multiplier}`,
  };
}

export const TablesMasterModule: React.FC<TablesMasterModuleProps> = ({
  language,
  ageGroup,
  stars,
  coins,
  bestScore,
  voiceEnabled,
  sfxEnabled,
  speechRate,
  onRecordResult,
  onBack,
}) => {
  const defaultTable = ageGroup === '2-4' ? 2 : ageGroup === '5-7' ? 5 : 12;
  const [selectedTable, setSelectedTable] = useState(defaultTable);
  const [mode, setMode] = useState<TablesMode>('learn');
  const [activeRow, setActiveRow] = useState<number | null>(null);
  const [isPlayingAll, setIsPlayingAll] = useState(false);

  // Practice & Quiz state
  const [question, setQuestion] = useState<TableQuestion>(() =>
    makeTableQuestion([defaultTable])
  );
  const [fillInput, setFillInput] = useState('');
  const [feedback, setFeedback] = useState<'idle' | 'correct' | 'wrong'>('idle');
  const [roundScore, setRoundScore] = useState(0);
  const [roundCount, setRoundCount] = useState(0);

  // Timed Test state
  const [timeLeft, setTimeLeft] = useState(40);
  const [timedRunning, setTimedRunning] = useState(false);
  const [timedFinished, setTimedFinished] = useState(false);

  const playTimerRef = useRef<number | null>(null);
  const countdownRef = useRef<number | null>(null);
  const ROUND_LEN = 6;

  useEffect(() => {
    return () => {
      if (playTimerRef.current) window.clearInterval(playTimerRef.current);
      if (countdownRef.current) window.clearInterval(countdownRef.current);
      stopSpeaking();
    };
  }, []);

  useEffect(() => {
    if (mode !== 'timed' || !timedRunning) return;
    countdownRef.current = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          if (countdownRef.current) window.clearInterval(countdownRef.current);
          setTimedRunning(false);
          setTimedFinished(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => {
      if (countdownRef.current) window.clearInterval(countdownRef.current);
    };
  }, [mode, timedRunning]);

  useEffect(() => {
    if (mode === 'timed' && timedFinished) {
      playCelebrate(sfxEnabled);
      const earnedStars = Math.max(1, Math.min(8, Math.ceil(roundScore / 2)));
      const earnedCoins = Math.max(5, roundScore * 4);
      onRecordResult('tables_timed', roundScore, earnedStars, earnedCoins, 'tables_master');
      speakText(
        language === 'hi'
          ? `टेबल टेस्ट पूरा! आपने ${roundScore} सही उत्तर दिए!`
          : `Tables challenge complete! You answered ${roundScore} correctly!`,
        language,
        voiceEnabled,
        speechRate
      );
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [timedFinished]);

  const stopAutoPlay = () => {
    if (playTimerRef.current) {
      window.clearInterval(playTimerRef.current);
      playTimerRef.current = null;
    }
    setIsPlayingAll(false);
    setActiveRow(null);
    stopSpeaking();
  };

  const speakRow = (table: number, mult: number) => {
    const product = table * mult;
    const text =
      language === 'hi'
        ? `${table} गुणा ${mult} बराबर ${product}`
        : `${table} times ${mult} equals ${product}`;
    speakText(text, language, voiceEnabled, speechRate);
  };

  const handlePlayWholeTable = () => {
    if (isPlayingAll) {
      stopAutoPlay();
      return;
    }
    playPop(sfxEnabled);
    setIsPlayingAll(true);
    let currentMult = 1;
    setActiveRow(1);
    speakRow(selectedTable, 1);

    playTimerRef.current = window.setInterval(() => {
      currentMult += 1;
      if (currentMult > 10) {
        stopAutoPlay();
        return;
      }
      setActiveRow(currentMult);
      speakRow(selectedTable, currentMult);
    }, 1900);
  };

  const getPool = () =>
    mode === 'timed'
      ? ageGroup === '2-4'
        ? [2, 3, 4, 5]
        : ageGroup === '5-7'
          ? [2, 3, 4, 5, 6, 7, 8, 9, 10]
          : TABLES_LIST
      : [selectedTable];

  const switchMode = (nextMode: TablesMode) => {
    stopAutoPlay();
    if (countdownRef.current) window.clearInterval(countdownRef.current);
    playPop(sfxEnabled);
    setMode(nextMode);
    setFeedback('idle');
    setFillInput('');
    setRoundScore(0);
    setRoundCount(0);
    setTimedFinished(false);
    setTimeLeft(40);
    setTimedRunning(nextMode === 'timed');
    const pool =
      nextMode === 'timed'
        ? ageGroup === '2-4'
          ? [2, 3, 4, 5]
          : ageGroup === '5-7'
            ? [2, 3, 4, 5, 6, 7, 8, 9, 10]
            : TABLES_LIST
        : [selectedTable];
    setQuestion(makeTableQuestion(pool));
  };

  const handleSelectTable = (t: number) => {
    stopAutoPlay();
    playPop(sfxEnabled);
    setSelectedTable(t);
    setFeedback('idle');
    setFillInput('');
    setRoundScore(0);
    setRoundCount(0);
    setQuestion(makeTableQuestion([t]));
    speakText(
      language === 'hi' ? `${t} का पहाड़ा` : `Table of ${t}`,
      language,
      voiceEnabled,
      speechRate
    );
  };

  const handleCheckAnswer = (val: number) => {
    if (mode === 'timed' && timedFinished) return;
    if (mode !== 'timed' && roundCount >= ROUND_LEN) return;
    if (feedback === 'correct' && mode !== 'timed') return;

    if (val === question.answer) {
      setFeedback('correct');
      const nextScore = roundScore + 1;
      const nextCount = roundCount + 1;
      setRoundScore(nextScore);
      setRoundCount(nextCount);

      if (mode === 'timed') {
        playSuccess(sfxEnabled);
        setTimeout(() => {
          setQuestion((prev) => makeTableQuestion(getPool(), prev.signature));
          setFeedback('idle');
        }, 250);
        return;
      }

      if (nextCount >= ROUND_LEN) {
        playCelebrate(sfxEnabled);
        onRecordResult(`tables_${mode}`, nextScore, 3, 15, 'tables_master');
        speakText(
          language === 'hi' ? 'वाह! पहाड़ा अभ्यास पूरा हुआ!' : 'Super! Table practice complete!',
          language,
          voiceEnabled,
          speechRate
        );
      } else {
        playSuccess(sfxEnabled);
        speakRow(question.table, question.multiplier);
        setTimeout(() => {
          setQuestion((prev) => makeTableQuestion([selectedTable], prev.signature));
          setFillInput('');
          setFeedback('idle');
        }, 900);
      }
    } else {
      setFeedback('wrong');
      playGentleError(sfxEnabled);
      speakText(
        language === 'hi' ? 'फिर से गिनें!' : 'Try again!',
        language,
        voiceEnabled,
        speechRate
      );
    }
  };

  const handleFillKey = (digit: string) => {
    playPop(sfxEnabled);
    if (digit === 'clear') {
      setFillInput('');
      setFeedback('idle');
      return;
    }
    if (digit === 'submit') {
      if (!fillInput) return;
      handleCheckAnswer(Number(fillInput));
      return;
    }
    if (fillInput.length < 3) {
      setFillInput((prev) => prev + digit);
    }
  };

  const roundComplete = mode === 'timed' ? timedFinished : (mode === 'fill' || mode === 'quiz') && roundCount >= ROUND_LEN;

  return (
    <div className="mx-auto max-w-6xl">
      <SectionHeader
        titleEn="Tables Master (2 to 20)"
        titleHi="पहाड़े मास्टर (2 से 20)"
        subtitleEn="Learn with voice, fill missing answers & beat the timed challenge"
        subtitleHi="आवाज़ से पहाड़े सीखें, खाली स्थान भरें और तेज़ टेस्ट जीतें"
        language={language}
        stars={stars}
        coins={coins}
        accentBg="bg-indigo-500"
        onBack={() => {
          stopAutoPlay();
          onBack();
        }}
        onSpeakPrompt={() =>
          speakText(
            language === 'hi'
              ? `${selectedTable} का पहाड़ा सीखें और खेलें`
              : `Learn and master the multiplication table of ${selectedTable}`,
            language,
            voiceEnabled,
            speechRate
          )
        }
      />

      {/* Mode Tabs */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {(
            [
              { id: 'learn', emoji: '🎵', en: 'Learn & Listen', hi: 'सीखें और सुनें' },
              { id: 'fill', emoji: '✏️', en: 'Fill Missing', hi: 'खाली जगह भरें' },
              { id: 'quiz', emoji: '🎯', en: 'Table Quiz', hi: 'पहाड़ा क्विज़' },
              { id: 'timed', emoji: '⏱️', en: 'Timed Test', hi: 'टाइम्ड टेस्ट' },
            ] as const
          ).map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => switchMode(m.id)}
              className={`toy-btn-3d flex min-h-[46px] items-center gap-2 rounded-2xl border-2 border-b-4 px-4 py-2 text-sm font-extrabold whitespace-nowrap ${
                mode === m.id
                  ? 'border-indigo-700 bg-indigo-500 text-white'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-indigo-50'
              }`}
            >
              <span>{m.emoji}</span>
              <span>{language === 'hi' ? m.hi : m.en}</span>
            </button>
          ))}
        </div>

        <div className="flex items-center gap-3 text-sm font-extrabold tabular-nums">
          {mode === 'timed' ? (
            <>
              <span className={`flex items-center gap-1 ${timeLeft <= 10 ? 'text-rose-600' : 'text-sky-700'}`}>
                <Timer className="h-4 w-4" />
                {timeLeft}s
              </span>
              <span className="text-emerald-700">
                {language === 'hi' ? `स्कोर: ${roundScore}` : `Score: ${roundScore}`}
              </span>
              <span className="flex items-center gap-1 text-amber-600">
                <Trophy className="h-4 w-4" />
                {bestScore}
              </span>
            </>
          ) : mode !== 'learn' ? (
            <span className="text-slate-600">
              {language === 'hi' ? `प्रगति: ${roundCount} / ${ROUND_LEN}` : `Progress: ${roundCount} / ${ROUND_LEN}`}
            </span>
          ) : null}
        </div>
      </div>

      {/* Table Selector 2..20 (hidden only in mixed timed mode? Keep visible except clarify) */}
      {mode !== 'timed' && (
        <div className="mb-6 rounded-3xl border-2 border-indigo-200 bg-white p-4 shadow-xs">
          <p className="mb-2.5 text-xs font-extrabold uppercase tracking-wider text-indigo-700">
            {language === 'hi' ? 'पहाड़ा चुनें (2 से 20):' : 'Choose Table (2 to 20):'}
          </p>
          <div className="grid grid-cols-5 gap-2 sm:grid-cols-10">
            {TABLES_LIST.map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => handleSelectTable(t)}
                className={`toy-btn-3d min-h-[44px] rounded-xl border-2 border-b-4 font-display text-base font-extrabold tabular-nums ${
                  selectedTable === t
                    ? 'border-indigo-700 bg-indigo-500 text-white'
                    : 'border-slate-200 bg-slate-50 text-slate-800 hover:bg-indigo-50'
                }`}
              >
                {t}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Mode 1: Learn & Listen with Colorful Animations */}
      {mode === 'learn' && (
        <div className="rounded-3xl border-2 border-indigo-200 border-b-8 bg-white p-5 shadow-sm sm:p-7">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-2xl font-extrabold text-slate-900">
                {language === 'hi' ? `${selectedTable} का पहाड़ा` : `Table of ${selectedTable}`}
              </h2>
              <p className="text-xs font-semibold text-slate-500">
                {language === 'hi'
                  ? 'सुनने के लिए किसी भी लाइन को दबाएँ या पूरा पहाड़ा चलाएँ'
                  : 'Tap any row to hear it, or play the full table aloud'}
              </p>
            </div>

            <button
              type="button"
              onClick={handlePlayWholeTable}
              className={`toy-btn-3d flex min-h-[48px] items-center gap-2 rounded-2xl border-2 border-b-4 px-5 py-2 text-sm font-extrabold whitespace-nowrap ${
                isPlayingAll
                  ? 'border-rose-700 bg-rose-500 text-white'
                  : 'border-amber-600 bg-amber-400 text-slate-900'
              }`}
            >
              {isPlayingAll ? <Square className="h-4 w-4 fill-current" /> : <Play className="h-4 w-4 fill-current" />}
              <span>
                {isPlayingAll
                  ? language === 'hi'
                    ? 'रोकें'
                    : 'Stop'
                  : language === 'hi'
                    ? 'पूरा पहाड़ा सुनें'
                    : 'Listen Full Table'}
              </span>
            </button>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            {Array.from({ length: 10 }, (_, idx) => {
              const mult = idx + 1;
              const product = selectedTable * mult;
              const isHighlighted = activeRow === mult;
              const colorCls = ROW_COLORS[idx % ROW_COLORS.length];
              return (
                <motion.button
                  key={mult}
                  type="button"
                  animate={isHighlighted ? { scale: 1.03 } : { scale: 1 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => {
                    playPop(sfxEnabled);
                    setActiveRow(mult);
                    speakRow(selectedTable, mult);
                  }}
                  className={`flex min-h-[60px] items-center justify-between rounded-2xl border-2 border-b-4 px-5 py-3 text-left transition-all ${
                    isHighlighted
                      ? 'border-indigo-600 bg-indigo-500 text-white shadow-md'
                      : colorCls
                  }`}
                >
                  <span className="font-display text-xl font-extrabold tabular-nums sm:text-2xl">
                    {selectedTable} × {mult} = {product}
                  </span>
                  <Volume2 className={`h-5 w-5 shrink-0 ${isHighlighted ? 'text-white' : 'opacity-70'}`} />
                </motion.button>
              );
            })}
          </div>
        </div>
      )}

      {/* Celebration Banner for Practice / Quiz / Timed */}
      <CelebrationBanner
        show={roundComplete}
        titleEn={
          mode === 'timed'
            ? `Tables Speed Star! ${roundScore} Solved!`
            : `Table of ${selectedTable} Complete! ${roundScore}/${ROUND_LEN}`
        }
        titleHi={
          mode === 'timed'
            ? `पहाड़ा स्पीड स्टार! ${roundScore} सही!`
            : `${selectedTable} का पहाड़ा पूरा! ${roundScore}/${ROUND_LEN}`
        }
        starsEarned={mode === 'timed' ? Math.max(1, Math.min(8, Math.ceil(roundScore / 2))) : 3}
        coinsEarned={mode === 'timed' ? Math.max(5, roundScore * 4) : 15}
        language={language}
        onContinue={() => switchMode(mode)}
      />

      {/* Mode 2: Fill in the Missing Answer */}
      {mode === 'fill' && !roundComplete && (
        <div className="rounded-3xl border-2 border-indigo-200 border-b-8 bg-white p-6 shadow-sm sm:p-8">
          <div className="mx-auto flex max-w-md flex-col items-center gap-6">
            <div className="flex items-center gap-4">
              <span className="font-display text-4xl font-extrabold text-slate-900 sm:text-5xl">
                {question.table} × {question.multiplier} =
              </span>
              <div className="flex h-20 min-w-[96px] items-center justify-center rounded-2xl border-2 border-dashed border-indigo-400 bg-indigo-50 px-4 font-display text-4xl font-extrabold tabular-nums text-indigo-700">
                {fillInput || '?'}
              </div>
            </div>

            {feedback === 'wrong' && (
              <p className="rounded-2xl border border-amber-300 bg-amber-50 px-4 py-2 text-center text-xs font-bold text-amber-900">
                💡{' '}
                {language === 'hi'
                  ? `संकेत: ${question.table} को ${question.multiplier} बार जोड़ें!`
                  : `Hint: Add ${question.table} together ${question.multiplier} times!`}
              </p>
            )}

            {/* Kid-friendly 0-9 Number Keypad */}
            <div className="grid w-full grid-cols-3 gap-2.5">
              {['1', '2', '3', '4', '5', '6', '7', '8', '9', 'clear', '0', 'submit'].map((k) => {
                const isSubmit = k === 'submit';
                const isClear = k === 'clear';
                return (
                  <button
                    key={k}
                    type="button"
                    onClick={() => handleFillKey(k)}
                    className={`toy-btn-3d flex min-h-[58px] items-center justify-center rounded-2xl border-2 border-b-4 font-display text-xl font-extrabold ${
                      isSubmit
                        ? 'border-emerald-700 bg-emerald-500 text-white'
                        : isClear
                          ? 'border-rose-300 bg-rose-50 text-rose-700 text-sm'
                          : 'border-slate-200 bg-slate-50 text-slate-900 hover:bg-sky-50'
                    }`}
                  >
                    {isSubmit
                      ? language === 'hi'
                        ? 'जाँचें ✓'
                        : 'Check ✓'
                      : isClear
                        ? language === 'hi'
                          ? 'साफ़'
                          : 'Clear'
                        : k}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Mode 3 & 4: Multiple Choice Table Quiz & Timed Challenge */}
      {(mode === 'quiz' || mode === 'timed') && !roundComplete && (
        <div className="rounded-3xl border-2 border-indigo-200 border-b-8 bg-white p-6 shadow-sm sm:p-8">
          <div className="mx-auto flex max-w-lg flex-col items-center gap-6">
            <div className="rounded-3xl border-2 border-indigo-200 bg-indigo-50 px-8 py-5 text-center">
              <p className="text-xs font-extrabold uppercase tracking-wider text-indigo-700">
                {mode === 'timed'
                  ? language === 'hi'
                    ? 'तेज़ पहाड़ा चुनौती'
                    : 'Fast Table Challenge'
                  : language === 'hi'
                    ? `${question.table} का पहाड़ा`
                    : `Table of ${question.table}`}
              </p>
              <div className="font-display mt-1 text-5xl font-extrabold tabular-nums text-slate-900">
                {question.table} × {question.multiplier} = ?
              </div>
            </div>

            <div className="grid w-full grid-cols-2 gap-3 sm:grid-cols-4">
              {question.options.map((opt) => (
                <button
                  key={opt}
                  type="button"
                  onClick={() => handleCheckAnswer(opt)}
                  className={`toy-btn-3d flex min-h-[72px] items-center justify-center rounded-2xl border-2 border-b-4 font-display text-3xl font-extrabold tabular-nums ${
                    feedback === 'correct' && opt === question.answer
                      ? 'border-emerald-700 bg-emerald-500 text-white'
                      : 'border-sky-300 bg-sky-50 text-slate-900 hover:bg-sky-100'
                  }`}
                >
                  {opt}
                </button>
              ))}
            </div>

            <div className="flex w-full items-center justify-between text-xs font-bold text-slate-500">
              <span>
                {feedback === 'wrong'
                  ? language === 'hi'
                    ? `संकेत: ${question.table} × ${question.multiplier - 1} = ${question.table * (question.multiplier - 1)}`
                    : `Hint: ${question.table} × ${question.multiplier - 1} = ${question.table * (question.multiplier - 1)}`
                  : language === 'hi'
                    ? 'सही उत्तर दबाएँ'
                    : 'Tap the correct product'}
              </span>
              <button
                type="button"
                onClick={() => {
                  playPop(sfxEnabled);
                  setQuestion((prev) => makeTableQuestion(getPool(), prev.signature));
                  setFeedback('idle');
                }}
                className="flex items-center gap-1 rounded-xl bg-slate-100 px-3 py-1.5 text-slate-700 hover:bg-slate-200"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                <span>{language === 'hi' ? 'बदलें' : 'Next'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
