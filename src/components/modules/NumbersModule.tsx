import React, { useState } from 'react';
import { RefreshCw, Volume2 } from 'lucide-react';
import { getEnglishNumberWord, getHindiNumberWord } from '../../data/curriculum';
import { AgeGroup, Language } from '../../types/learning';
import { playCelebrate, playGentleError, playPop, playSuccess, speakText } from '../../utils/audio';
import { CelebrationBanner, SectionHeader } from '../common/ToyUI';

interface NumbersModuleProps {
  language: Language;
  ageGroup: AgeGroup;
  stars: number;
  coins: number;
  learnedIds: string[];
  voiceEnabled: boolean;
  sfxEnabled: boolean;
  speechRate: number;
  onMarkLearned: (id: string, starReward?: number) => void;
  onRecordResult: (
    gameKey: string,
    score: number,
    starsEarned: number,
    coinsEarned: number,
    trophyId?: string
  ) => void;
  onBack: () => void;
}

type CountingTab =
  | 'board'
  | 'objects'
  | 'direction'
  | 'recognize'
  | 'before_after'
  | 'skip';

const BOARD_RANGES = [
  { id: '1-20', start: 1, end: 20, labelEn: '1–20', labelHi: '1–20' },
  { id: '21-50', start: 21, end: 50, labelEn: '21–50', labelHi: '21–50' },
  { id: '51-100', start: 51, end: 100, labelEn: '51–100', labelHi: '51–100' },
  { id: '101-200', start: 101, end: 200, labelEn: '101–200', labelHi: '101–200' },
  { id: '201-300', start: 201, end: 300, labelEn: '201–300', labelHi: '201–300' },
  { id: '301-400', start: 301, end: 400, labelEn: '301–400', labelHi: '301–400' },
  { id: '401-500', start: 401, end: 500, labelEn: '401–500', labelHi: '401–500' },
  { id: '501-600', start: 501, end: 600, labelEn: '501–600', labelHi: '501–600' },
  { id: '601-700', start: 601, end: 700, labelEn: '601–700', labelHi: '601–700' },
  { id: '701-800', start: 701, end: 800, labelEn: '701–800', labelHi: '701–800' },
  { id: '801-900', start: 801, end: 900, labelEn: '801–900', labelHi: '801–900' },
  { id: '901-1000', start: 901, end: 1000, labelEn: '901–1000', labelHi: '901–1000' },
];

const OBJECT_THEMES = [
  { emoji: '🍎', en: 'apples', hi: 'सेब', catEn: 'Fruits', catHi: 'फल' },
  { emoji: '🦁', en: 'lions', hi: 'शेर', catEn: 'Animals', catHi: 'जानवर' },
  { emoji: '🧸', en: 'teddy bears', hi: 'टेडी बियर', catEn: 'Toys', catHi: 'खिलौने' },
  { emoji: '🚀', en: 'rockets', hi: 'रॉकेट', catEn: 'Objects', catHi: 'वस्तुएँ' },
  { emoji: '🍓', en: 'strawberries', hi: 'स्ट्रॉबेरी', catEn: 'Fruits', catHi: 'फल' },
  { emoji: '🐘', en: 'elephants', hi: 'हाथी', catEn: 'Animals', catHi: 'जानवर' },
  { emoji: '⚽', en: 'footballs', hi: 'गेंदें', catEn: 'Toys', catHi: 'खिलौने' },
  { emoji: '⭐', en: 'stars', hi: 'तारे', catEn: 'Objects', catHi: 'वस्तुएँ' },
];

interface CountingChallenge {
  signature: string;
  promptEn: string;
  promptHi: string;
  speakEn: string;
  speakHi: string;
  visualEmoji?: string;
  visualCount?: number;
  sequenceDisplay?: (number | '?')[];
  targetWordEn?: string;
  targetWordHi?: string;
  answer: number;
  options: number[];
  hintEn: string;
  hintHi: string;
}

function makeNumericOptions(ans: number, maxBound = 1000, step = 1): number[] {
  const opts = new Set<number>([ans]);
  let guard = 0;
  while (opts.size < 4 && guard < 40) {
    guard++;
    const delta = (Math.floor(Math.random() * 5) - 2) * step || (Math.floor(Math.random() * 6) - 3);
    const cand = Math.min(maxBound, Math.max(1, ans + delta));
    opts.add(cand);
  }
  while (opts.size < 4) {
    opts.add(Math.min(maxBound, ans + opts.size * step));
  }
  return Array.from(opts).sort((a, b) => a - b);
}

function buildCountingChallenge(
  tab: Exclude<CountingTab, 'board'>,
  ageGroup: AgeGroup,
  prevSig?: string
): CountingChallenge {
  const maxNum = ageGroup === '2-4' ? 20 : ageGroup === '5-7' ? 120 : 1000;

  for (let i = 0; i < 8; i++) {
    let ch: CountingChallenge;
    if (tab === 'objects') {
      const theme = OBJECT_THEMES[Math.floor(Math.random() * OBJECT_THEMES.length)];
      const maxCount = ageGroup === '2-4' ? 7 : ageGroup === '5-7' ? 14 : 20;
      const count = Math.floor(Math.random() * (maxCount - 2)) + 2;
      ch = {
        signature: `obj:${theme.en}:${count}`,
        promptEn: `How many ${theme.en} (${theme.catEn}) do you see?`,
        promptHi: `यहाँ कितने ${theme.hi} (${theme.catHi}) हैं? गिनें!`,
        speakEn: `Count the ${theme.en}`,
        speakHi: `${theme.hi} गिनें`,
        visualEmoji: theme.emoji,
        visualCount: count,
        answer: count,
        options: makeNumericOptions(count, maxCount + 3),
        hintEn: `Tap each ${theme.emoji} one by one from left to right!`,
        hintHi: `बाएँ से दाएँ एक-एक करके ${theme.emoji} गिनें!`,
      };
    } else if (tab === 'direction') {
      const forward = Math.random() > 0.45;
      const start = forward
        ? Math.floor(Math.random() * (maxNum - 6)) + 1
        : Math.floor(Math.random() * (maxNum - 6)) + 6;
      const seq = forward
        ? [start, start + 1, start + 2, start + 3, start + 4]
        : [start, start - 1, start - 2, start - 3, start - 4];
      const blankIdx = Math.floor(Math.random() * 3) + 2;
      const answer = seq[blankIdx];
      const display: (number | '?')[] = seq.map((v, idx) => (idx === blankIdx ? '?' : v));
      ch = {
        signature: `dir:${forward ? 'f' : 'b'}:${start}:${blankIdx}`,
        promptEn: forward
          ? 'Forward Counting: Find the missing number!'
          : 'Backward Counting: Count down and fill the blank!',
        promptHi: forward
          ? 'आगे की गिनती: खाली जगह की संख्या चुनें!'
          : 'उल्टी गिनती: नीचे गिनें और खाली संख्या चुनें!',
        speakEn: forward ? 'Count forward to find the missing number' : 'Count backward to find the missing number',
        speakHi: forward ? 'आगे गिनती करके सही संख्या चुनें' : 'उल्टी गिनती करके सही संख्या चुनें',
        sequenceDisplay: display,
        answer,
        options: makeNumericOptions(answer, maxNum),
        hintEn: forward ? 'Add 1 each step as you go right!' : 'Subtract 1 each step as you count backward!',
        hintHi: forward ? 'हर कदम पर 1 बढ़ाएँ!' : 'उल्टी गिनती में हर कदम पर 1 घटाएँ!',
      };
    } else if (tab === 'recognize') {
      const target = Math.floor(Math.random() * maxNum) + 1;
      const enWord = getEnglishNumberWord(target);
      const hiWord = getHindiNumberWord(target);
      ch = {
        signature: `rec:${target}`,
        promptEn: `Tap the number for "${enWord}"`,
        promptHi: `"${hiWord}" कौन सी संख्या है?`,
        speakEn: `Find the number ${enWord}`,
        speakHi: `संख्या ${hiWord} चुनें`,
        targetWordEn: enWord,
        targetWordHi: hiWord,
        answer: target,
        options: makeNumericOptions(target, maxNum, target > 100 ? 10 : 2),
        hintEn: `Say "${enWord}" slowly and match the digits!`,
        hintHi: `"${hiWord}" को ध्यान से पढ़ें और सही अंक चुनें!`,
      };
    } else if (tab === 'before_after') {
      const isBefore = Math.random() > 0.5;
      const base = Math.floor(Math.random() * (maxNum - 3)) + 2;
      const answer = isBefore ? base - 1 : base + 1;
      ch = {
        signature: `ba:${isBefore ? 'b' : 'a'}:${base}`,
        promptEn: isBefore
          ? `What number comes just BEFORE ${base}?`
          : `What number comes just AFTER ${base}?`,
        promptHi: isBefore
          ? `${base} से ठीक पहले कौन सी संख्या आती है?`
          : `${base} के ठीक बाद कौन सी संख्या आती है?`,
        speakEn: isBefore ? `What comes before ${base}?` : `What comes after ${base}?`,
        speakHi: isBefore ? `${base} से पहले क्या आता है?` : `${base} के बाद क्या आता है?`,
        sequenceDisplay: isBefore ? ['?', base, base + 1] : [base - 1, base, '?'],
        answer,
        options: makeNumericOptions(answer, maxNum),
        hintEn: isBefore ? `Subtract 1 from ${base}!` : `Add 1 to ${base}!`,
        hintHi: isBefore ? `${base} से 1 कम गिनें!` : `${base} से 1 आगे गिनें!`,
      };
    } else {
      // Skip counting
      const stepChoices = ageGroup === '2-4' ? [2] : ageGroup === '5-7' ? [2, 5, 10] : [2, 3, 5, 10];
      const step = stepChoices[Math.floor(Math.random() * stepChoices.length)];
      const startMult = Math.floor(Math.random() * (ageGroup === '8-10' ? 12 : 5)) + 1;
      const start = startMult * step;
      const seq = [start, start + step, start + step * 2, start + step * 3, start + step * 4];
      const answer = seq[4];
      ch = {
        signature: `skip:${step}:${start}`,
        promptEn: `Skip Counting by ${step}s: What comes next?`,
        promptHi: `${step}-${step} छोड़कर गिनती: आगे क्या आएगा?`,
        speakEn: `Skip count by ${step}. Find the next number`,
        speakHi: `${step} जोड़कर अगली संख्या बताएं`,
        sequenceDisplay: [seq[0], seq[1], seq[2], seq[3], '?'],
        answer,
        options: makeNumericOptions(answer, 1000, step),
        hintEn: `Add +${step} to ${seq[3]}!`,
        hintHi: `${seq[3]} में +${step} जोड़ें!`,
      };
    }
    if (ch.signature !== prevSig) return ch;
  }

  return buildCountingChallenge(tab, ageGroup);
}

export const NumbersModule: React.FC<NumbersModuleProps> = ({
  language,
  ageGroup,
  stars,
  coins,
  learnedIds,
  voiceEnabled,
  sfxEnabled,
  speechRate,
  onMarkLearned,
  onRecordResult,
  onBack,
}) => {
  const [tab, setTab] = useState<CountingTab>('board');
  const [rangeId, setRangeId] = useState('1-20');
  const [selectedNumber, setSelectedNumber] = useState(1);

  const [challenge, setChallenge] = useState<CountingChallenge>(() =>
    buildCountingChallenge('objects', ageGroup)
  );
  const [score, setScore] = useState(0);
  const [count, setCount] = useState(0);
  const [feedback, setFeedback] = useState<'idle' | 'correct' | 'wrong'>('idle');
  const ROUND_LEN = 5;

  const activeRange = BOARD_RANGES.find((r) => r.id === rangeId) || BOARD_RANGES[0];
  const numbersList = Array.from(
    { length: activeRange.end - activeRange.start + 1 },
    (_, i) => activeRange.start + i
  );

  const enWord = getEnglishNumberWord(selectedNumber);
  const hiWord = getHindiNumberWord(selectedNumber);

  const handleNumberTap = (n: number) => {
    setSelectedNumber(n);
    playPop(sfxEnabled);
    const spoken = language === 'hi' ? getHindiNumberWord(n) : `${n}. ${getEnglishNumberWord(n)}`;
    speakText(spoken, language, voiceEnabled, speechRate);
    if (!learnedIds.includes(`num_${n}`)) {
      onMarkLearned(`num_${n}`, 1);
    }
  };

  const handleTabSwitch = (nextTab: CountingTab) => {
    playPop(sfxEnabled);
    setTab(nextTab);
    setScore(0);
    setCount(0);
    setFeedback('idle');
    if (nextTab !== 'board') {
      setChallenge(buildCountingChallenge(nextTab, ageGroup));
    }
  };

  const handleChallengePick = (opt: number) => {
    if (tab === 'board' || count >= ROUND_LEN || feedback === 'correct') return;
    if (opt === challenge.answer) {
      setFeedback('correct');
      const nextCount = count + 1;
      const nextScore = score + 1;
      setScore(nextScore);
      setCount(nextCount);

      if (nextCount >= ROUND_LEN) {
        playCelebrate(sfxEnabled);
        onRecordResult(`counting_${tab}`, nextScore, 3, 15, 'counting_king');
        speakText(
          language === 'hi' ? 'शाबाश! गिनती खेल पूरा हुआ!' : 'Bravo! Counting challenge complete!',
          language,
          voiceEnabled,
          speechRate
        );
      } else {
        playSuccess(sfxEnabled);
        speakText(
          language === 'hi'
            ? `सही! ${getHindiNumberWord(challenge.answer)}`
            : `Great! ${challenge.answer}`,
          language,
          voiceEnabled,
          speechRate
        );
        setTimeout(() => {
          setChallenge((prev) => buildCountingChallenge(tab, ageGroup, prev.signature));
          setFeedback('idle');
        }, 850);
      }
    } else {
      setFeedback('wrong');
      playGentleError(sfxEnabled);
      speakText(
        language === 'hi' ? 'फिर से गिनें!' : 'Try counting again!',
        language,
        voiceEnabled,
        speechRate
      );
    }
  };

  const roundComplete = tab !== 'board' && count >= ROUND_LEN;

  return (
    <div className="mx-auto max-w-6xl">
      <SectionHeader
        titleEn="Counting World (1–1000)"
        titleHi="गिनती की दुनिया (1–1000)"
        subtitleEn="Explore numbers up to 1000 & play counting games"
        subtitleHi="1000 तक गिनती सीखें और मज़ेदार खेल खेलें"
        language={language}
        stars={stars}
        coins={coins}
        accentBg="bg-sky-500"
        onBack={onBack}
        onSpeakPrompt={() =>
          speakText(
            tab === 'board'
              ? language === 'hi'
                ? hiWord
                : `${selectedNumber}. ${enWord}`
              : language === 'hi'
                ? challenge.speakHi
                : challenge.speakEn,
            language,
            voiceEnabled,
            speechRate
          )
        }
      />

      {/* Mode Tabs */}
      <div className="mb-6 flex flex-wrap gap-2">
        {(
          [
            { id: 'board', emoji: '🔢', en: '1–1000 Board', hi: '1–1000 चार्ट' },
            { id: 'objects', emoji: '🍎', en: 'Count Objects', hi: 'वस्तुएँ गिनें' },
            { id: 'direction', emoji: '↕️', en: 'Forward & Back', hi: 'आगे और उल्टी' },
            { id: 'recognize', emoji: '👀', en: 'Number Match', hi: 'संख्या पहचानें' },
            { id: 'before_after', emoji: '⏮️', en: 'Before & After', hi: 'पहले और बाद' },
            { id: 'skip', emoji: '🐇', en: 'Skip Counting', hi: 'कूदकर गिनती' },
          ] as const
        ).map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => handleTabSwitch(item.id)}
            className={`toy-btn-3d flex min-h-[46px] items-center gap-1.5 rounded-2xl border-2 border-b-4 px-4 py-2 text-sm font-extrabold whitespace-nowrap ${
              tab === item.id
                ? 'border-sky-700 bg-sky-500 text-white'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-sky-50'
            }`}
          >
            <span>{item.emoji}</span>
            <span>{language === 'hi' ? item.hi : item.en}</span>
          </button>
        ))}
      </div>

      {/* BOARD TAB (1-1000) */}
      {tab === 'board' && (
        <>
          <div className="mb-5 flex flex-wrap items-center gap-2">
            {BOARD_RANGES.map((r) => (
              <button
                key={r.id}
                type="button"
                onClick={() => {
                  playPop(sfxEnabled);
                  setRangeId(r.id);
                  setSelectedNumber(r.start);
                }}
                className={`toy-btn-3d min-h-[42px] rounded-2xl border-2 border-b-4 px-3.5 py-1.5 text-xs font-extrabold whitespace-nowrap ${
                  rangeId === r.id
                    ? 'border-sky-700 bg-sky-500 text-white'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                {language === 'hi' ? r.labelHi : r.labelEn}
              </button>
            ))}
          </div>

          {/* Spotlight Card */}
          <div className="mb-6 rounded-3xl border-2 border-sky-300 border-b-8 bg-sky-50 p-5 shadow-sm sm:p-7">
            <div className="flex flex-col justify-between gap-6 md:flex-row md:items-center">
              <div className="flex items-center gap-5">
                <button
                  type="button"
                  onClick={() => handleNumberTap(selectedNumber)}
                  className="toy-card flex h-28 min-w-[112px] shrink-0 items-center justify-center rounded-3xl border-2 border-sky-200 border-b-4 bg-white px-4 shadow-md sm:h-32 sm:min-w-[128px]"
                >
                  <span className="font-display text-4xl font-extrabold tabular-nums text-sky-600 sm:text-5xl">
                    {selectedNumber}
                  </span>
                </button>
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-sky-700">
                    {language === 'hi' ? 'संख्या और शब्द' : 'Number & Word'}
                  </p>
                  <h2 className="font-display mt-1 text-2xl font-extrabold text-slate-900 sm:text-4xl">
                    {language === 'hi' ? hiWord : enWord}
                  </h2>
                  <p className="mt-1 text-base font-bold text-slate-600">
                    {language === 'hi' ? `${enWord} (English)` : `${hiWord} (हिन्दी)`}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => handleNumberTap(selectedNumber)}
                className="toy-btn-3d flex min-h-[48px] items-center justify-center gap-2 rounded-2xl border-2 border-amber-500 border-b-4 bg-amber-400 px-5 py-2.5 text-sm font-extrabold text-slate-900 whitespace-nowrap"
              >
                <Volume2 className="h-5 w-5" />
                <span>{language === 'hi' ? 'संख्या सुनें' : 'Hear Number'}</span>
              </button>
            </div>

            {/* Place Value / Star Blocks */}
            <div className="mt-5 rounded-2xl border border-sky-200 bg-white/90 p-4">
              {selectedNumber <= 20 ? (
                <div>
                  <p className="mb-2 text-xs font-bold text-slate-500">
                    {language === 'hi'
                      ? `आइए ${selectedNumber} तारे गिनें:`
                      : `Count ${selectedNumber} bright stars:`}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {Array.from({ length: selectedNumber }, (_, i) => (
                      <button
                        key={i}
                        type="button"
                        onClick={() => {
                          playPop(sfxEnabled);
                          speakText(
                            language === 'hi' ? getHindiNumberWord(i + 1) : String(i + 1),
                            language,
                            voiceEnabled,
                            speechRate
                          );
                        }}
                        className="flex h-10 w-10 items-center justify-center rounded-xl border border-amber-300 bg-amber-100 text-lg font-bold text-amber-800 transition-transform active:scale-90"
                        aria-label={String(i + 1)}
                      >
                        ⭐
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="flex flex-wrap items-center gap-3 text-sm font-bold text-slate-700">
                  <span>
                    {language === 'hi'
                      ? `${Math.floor(selectedNumber / 100)} सैकड़ा + ${Math.floor((selectedNumber % 100) / 10)} दहाई + ${selectedNumber % 10} इकाई`
                      : `${Math.floor(selectedNumber / 100)} hundreds · ${Math.floor((selectedNumber % 100) / 10)} tens · ${selectedNumber % 10} ones`}
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {Array.from({ length: Math.floor(selectedNumber / 100) }, (_, h) => (
                      <span
                        key={`h_${h}`}
                        className="rounded-lg bg-emerald-100 px-2.5 py-1 text-xs font-extrabold text-emerald-800"
                      >
                        100
                      </span>
                    ))}
                    {Array.from({ length: Math.floor((selectedNumber % 100) / 10) }, (_, t) => (
                      <span
                        key={`t_${t}`}
                        className="rounded-lg bg-sky-100 px-2.5 py-1 text-xs font-extrabold text-sky-800"
                      >
                        10
                      </span>
                    ))}
                    {selectedNumber % 10 > 0 && (
                      <span className="rounded-lg bg-amber-100 px-2.5 py-1 text-xs font-extrabold text-amber-800">
                        +{selectedNumber % 10}
                      </span>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Grid */}
          <div className="grid grid-cols-4 gap-2.5 sm:grid-cols-6 md:grid-cols-8 lg:grid-cols-10">
            {numbersList.map((n) => {
              const active = n === selectedNumber;
              const colors = [
                'bg-rose-50 border-rose-200',
                'bg-amber-50 border-amber-200',
                'bg-emerald-50 border-emerald-200',
                'bg-sky-50 border-sky-200',
                'bg-orange-50 border-orange-200',
              ];
              const colorCls = colors[n % colors.length];
              return (
                <button
                  key={n}
                  type="button"
                  onClick={() => handleNumberTap(n)}
                  className={`toy-card flex min-h-[64px] flex-col items-center justify-center rounded-2xl border-2 border-b-4 p-2 font-display text-lg font-extrabold tabular-nums ${
                    active
                      ? 'border-sky-700 bg-sky-500 text-white shadow-md'
                      : `${colorCls} text-slate-900 hover:brightness-95`
                  }`}
                >
                  <span>{n}</span>
                  <span
                    className={`max-w-full truncate text-[10px] font-semibold ${
                      active ? 'text-sky-100' : 'text-slate-500'
                    }`}
                  >
                    {language === 'hi' ? getHindiNumberWord(n) : getEnglishNumberWord(n)}
                  </span>
                </button>
              );
            })}
          </div>
        </>
      )}

      {/* COUNTING GAMES */}
      {tab !== 'board' && (
        <div>
          <div className="mb-4 flex items-center justify-between text-sm font-extrabold text-slate-600">
            <span>
              {language === 'hi'
                ? `सवाल ${Math.min(count + 1, ROUND_LEN)} / ${ROUND_LEN}`
                : `Question ${Math.min(count + 1, ROUND_LEN)} of ${ROUND_LEN}`}
            </span>
            <span>
              {language === 'hi' ? `सही: ${score}` : `Score: ${score}`}
            </span>
          </div>

          <CelebrationBanner
            show={roundComplete}
            titleEn={`Counting Star! ${score}/${ROUND_LEN}`}
            titleHi={`गिनती चैंपियन! ${score}/${ROUND_LEN}`}
            starsEarned={3}
            coinsEarned={15}
            language={language}
            onContinue={() => handleTabSwitch(tab)}
          />

          {!roundComplete && (
            <div className="rounded-3xl border-2 border-sky-200 border-b-8 bg-white p-6 shadow-sm sm:p-8">
              <div className="mx-auto flex max-w-2xl flex-col items-center gap-6 text-center">
                <h2 className="font-display text-2xl font-extrabold text-slate-900 sm:text-3xl">
                  {language === 'hi' ? challenge.promptHi : challenge.promptEn}
                </h2>

                {/* Visual Objects for Counting */}
                {challenge.visualEmoji && challenge.visualCount && (
                  <div className="flex max-w-md flex-wrap justify-center gap-3 rounded-3xl border-2 border-amber-200 bg-amber-50 p-5">
                    {Array.from({ length: challenge.visualCount }, (_, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => {
                          playPop(sfxEnabled);
                          speakText(
                            language === 'hi' ? getHindiNumberWord(idx + 1) : String(idx + 1),
                            language,
                            voiceEnabled,
                            speechRate
                          );
                        }}
                        className="flex h-12 w-12 items-center justify-center rounded-2xl border border-amber-200 bg-white text-3xl shadow-xs transition-transform active:scale-90"
                      >
                        {challenge.visualEmoji}
                      </button>
                    ))}
                  </div>
                )}

                {/* Sequence Display (Forward/Backward, Before/After, Skip) */}
                {challenge.sequenceDisplay && (
                  <div className="flex flex-wrap items-center justify-center gap-3">
                    {challenge.sequenceDisplay.map((val, idx) => (
                      <div
                        key={idx}
                        className={`flex h-18 min-w-[74px] items-center justify-center rounded-2xl border-2 px-4 font-display text-3xl font-extrabold tabular-nums ${
                          val === '?'
                            ? 'border-dashed border-amber-400 bg-amber-50 text-amber-600'
                            : 'border-sky-200 bg-sky-50 text-sky-900'
                        }`}
                      >
                        {val === '?' && feedback === 'correct' ? challenge.answer : val}
                      </div>
                    ))}
                  </div>
                )}

                {/* Word Recognition Card */}
                {challenge.targetWordEn && (
                  <button
                    type="button"
                    onClick={() =>
                      speakText(
                        language === 'hi' ? challenge.targetWordHi! : challenge.targetWordEn!,
                        language,
                        voiceEnabled,
                        speechRate
                      )
                    }
                    className="toy-btn-3d flex items-center gap-3 rounded-3xl border-2 border-sky-300 border-b-4 bg-sky-50 px-8 py-4 text-sky-900"
                  >
                    <Volume2 className="h-6 w-6 text-sky-600" />
                    <span className="font-display text-2xl font-extrabold sm:text-3xl">
                      {language === 'hi' ? challenge.targetWordHi : challenge.targetWordEn}
                    </span>
                  </button>
                )}

                {/* Options */}
                <div className="grid w-full max-w-lg grid-cols-2 gap-3 sm:grid-cols-4">
                  {challenge.options.map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => handleChallengePick(opt)}
                      className={`toy-btn-3d flex min-h-[72px] items-center justify-center rounded-2xl border-2 border-b-4 font-display text-3xl font-extrabold tabular-nums ${
                        feedback === 'correct' && opt === challenge.answer
                          ? 'border-emerald-700 bg-emerald-500 text-white'
                          : 'border-sky-300 bg-sky-50 text-slate-900 hover:bg-sky-100'
                      }`}
                    >
                      {opt}
                    </button>
                  ))}
                </div>

                {feedback === 'wrong' && (
                  <p className="rounded-2xl border border-amber-300 bg-amber-50 px-4 py-2 text-sm font-bold text-amber-900">
                    💡 {language === 'hi' ? challenge.hintHi : challenge.hintEn}
                  </p>
                )}

                <button
                  type="button"
                  onClick={() => {
                    playPop(sfxEnabled);
                    setChallenge((prev) => buildCountingChallenge(tab, ageGroup, prev.signature));
                    setFeedback('idle');
                  }}
                  className="flex items-center gap-1.5 rounded-xl bg-slate-100 px-3.5 py-2 text-xs font-extrabold text-slate-700 hover:bg-slate-200"
                >
                  <RefreshCw className="h-4 w-4" />
                  <span>{language === 'hi' ? 'नया सवाल' : 'New Question'}</span>
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
