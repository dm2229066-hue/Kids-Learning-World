import React, { useMemo, useState } from 'react';
import { Award, Lock, Star, Trophy, Volume2 } from 'lucide-react';
import {
  ALPHABET_DATA,
  ANIMALS_BIRDS_DATA,
  BADGE_REWARDS,
  COLORS_DATA,
  FRUITS_VEG_DATA,
  getLevelInfo,
  HINDI_SWAR,
  LEVEL_TIERS,
  TROPHY_REWARDS,
} from '../../data/curriculum';
import { Language, LearningProgress } from '../../types/learning';
import { playCelebrate, playGentleError, playPop, playSuccess, speakText } from '../../utils/audio';
import { CelebrationBanner, SectionHeader } from '../common/ToyUI';

interface QuizRewardsModuleProps {
  language: Language;
  progress: LearningProgress;
  voiceEnabled: boolean;
  sfxEnabled: boolean;
  speechRate: number;
  onRecordQuizWin: (starsEarned: number) => void;
  onBack: () => void;
}

type QuizTopic = 'mixed' | 'abc' | 'hindi' | 'animals' | 'fruits' | 'colors';

interface QuizQuestion {
  promptEn: string;
  promptHi: string;
  speakEn: string;
  speakHi: string;
  options: { id: string; visual: string; labelEn: string; labelHi: string; hex?: string }[];
  correctId: string;
}

function pickRandom<T>(arr: T[], count: number): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy.slice(0, count);
}

function buildQuizRound(topic: QuizTopic): QuizQuestion[] {
  const topics: Exclude<QuizTopic, 'mixed'>[] =
    topic === 'mixed' ? ['abc', 'hindi', 'animals', 'fruits', 'colors'] : [topic];

  const questions: QuizQuestion[] = [];

  for (let i = 0; i < 5; i++) {
    const t = topics[i % topics.length];
    if (t === 'abc') {
      const picks = pickRandom(ALPHABET_DATA, 4);
      const target = picks[0];
      questions.push({
        promptEn: `Which picture starts with letter "${target.letter}"?`,
        promptHi: `अक्षर "${target.letter}" से कौन सा चित्र शुरू होता है?`,
        speakEn: `Find the picture for letter ${target.letter}`,
        speakHi: `अक्षर ${target.letter} का सही चित्र चुनें`,
        options: pickRandom(picks, 4).map((p) => ({
          id: p.letter,
          visual: p.emoji,
          labelEn: p.word,
          labelHi: p.hindiWord,
        })),
        correctId: target.letter,
      });
    } else if (t === 'hindi') {
      const picks = pickRandom(HINDI_SWAR, 4);
      const target = picks[0];
      questions.push({
        promptEn: `Find the picture for Hindi letter "${target.char}"`,
        promptHi: `"${target.char}" से क्या बनता है? सही चित्र चुनें`,
        speakEn: `Find Hindi letter ${target.translit}`,
        speakHi: `${target.char} से कौन सा चित्र है?`,
        options: pickRandom(picks, 4).map((p) => ({
          id: p.char,
          visual: p.emoji,
          labelEn: p.wordMeaning,
          labelHi: p.word,
        })),
        correctId: target.char,
      });
    } else if (t === 'animals') {
      const picks = pickRandom(ANIMALS_BIRDS_DATA, 4);
      const target = picks[0];
      questions.push({
        promptEn: `Tap the "${target.en}"!`,
        promptHi: `"${target.hi}" को पहचानें और दबाएँ!`,
        speakEn: `Where is the ${target.en}?`,
        speakHi: `${target.hi} कहाँ है?`,
        options: pickRandom(picks, 4).map((p) => ({
          id: p.id,
          visual: p.emoji,
          labelEn: p.en,
          labelHi: p.hi,
        })),
        correctId: target.id,
      });
    } else if (t === 'fruits') {
      const picks = pickRandom(FRUITS_VEG_DATA, 4);
      const target = picks[0];
      questions.push({
        promptEn: `Find the "${target.en}"!`,
        promptHi: `"${target.hi}" को चुनें!`,
        speakEn: `Find the ${target.en}`,
        speakHi: `${target.hi} ढूँढें`,
        options: pickRandom(picks, 4).map((p) => ({
          id: p.id,
          visual: p.emoji,
          labelEn: p.en,
          labelHi: p.hi,
        })),
        correctId: target.id,
      });
    } else {
      const picks = pickRandom(COLORS_DATA, 4);
      const target = picks[0];
      questions.push({
        promptEn: `Which color is "${target.en}"?`,
        promptHi: `"${target.hi}" रंग कौन सा है?`,
        speakEn: `Tap the color ${target.en}`,
        speakHi: `${target.hi} रंग दबाएँ`,
        options: pickRandom(picks, 4).map((p) => ({
          id: p.id,
          visual: p.emoji,
          labelEn: p.en,
          labelHi: p.hi,
          hex: p.hex,
        })),
        correctId: target.id,
      });
    }
  }

  return questions;
}

export const QuizRewardsModule: React.FC<QuizRewardsModuleProps> = ({
  language,
  progress,
  voiceEnabled,
  sfxEnabled,
  speechRate,
  onRecordQuizWin,
  onBack,
}) => {
  const [topic, setTopic] = useState<QuizTopic>('mixed');
  const [questions, setQuestions] = useState<QuizQuestion[]>(() => buildQuizRound('mixed'));
  const [qIndex, setQIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [finished, setFinished] = useState(false);
  const [feedback, setFeedback] = useState<'idle' | 'correct' | 'wrong'>('idle');

  const current = questions[qIndex];
  const levelInfo = useMemo(() => getLevelInfo(progress.stars), [progress.stars]);

  const startNewRound = (nextTopic: QuizTopic = topic) => {
    playPop(sfxEnabled);
    setTopic(nextTopic);
    setQuestions(buildQuizRound(nextTopic));
    setQIndex(0);
    setScore(0);
    setFinished(false);
    setFeedback('idle');
  };

  const handlePick = (optionId: string) => {
    if (finished || feedback === 'correct') return;
    if (optionId === current.correctId) {
      setFeedback('correct');
      const nextScore = score + 1;
      setScore(nextScore);

      if (qIndex + 1 >= questions.length) {
        setFinished(true);
        playCelebrate(sfxEnabled);
        speakText(
          language === 'hi' ? 'शाबाश! क्विज़ पूरा हुआ!' : 'Bravo! Quiz complete!',
          language,
          voiceEnabled,
          speechRate
        );
        onRecordQuizWin(nextScore);
      } else {
        playSuccess(sfxEnabled);
        speakText(
          language === 'hi' ? 'सही जवाब!' : 'Correct!',
          language,
          voiceEnabled,
          speechRate
        );
        setTimeout(() => {
          setQIndex((i) => i + 1);
          setFeedback('idle');
        }, 750);
      }
    } else {
      setFeedback('wrong');
      playGentleError(sfxEnabled);
      speakText(
        language === 'hi' ? 'फिर से कोशिश करें' : 'Try again!',
        language,
        voiceEnabled,
        speechRate
      );
    }
  };

  const unlockedCount = useMemo(
    () => BADGE_REWARDS.filter((b) => progress.stars >= b.requiredStars).length,
    [progress.stars]
  );

  const totalCompletedGames =
    progress.quizzesCompleted + progress.gamesWon + progress.puzzlesSolved;

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <SectionHeader
        titleEn="Quiz, Levels & Rewards"
        titleHi="क्विज़, लेवल और पुरस्कार"
        subtitleEn="Collect stars & educational game coins to unlock levels, badges & trophies"
        subtitleHi="लेवल, बैज और ट्रॉफी अनलॉक करने के लिए स्टार और गेम सिक्के जीतें"
        language={language}
        stars={progress.stars}
        coins={progress.coins}
        accentBg="bg-amber-500"
        onBack={onBack}
        onSpeakPrompt={() =>
          speakText(
            language === 'hi' ? current.speakHi : current.speakEn,
            language,
            voiceEnabled,
            speechRate
          )
        }
      />

      {/* Level & Stats Dashboard */}
      <div className="grid gap-4 md:grid-cols-12">
        <div className="rounded-3xl border-2 border-amber-300 bg-amber-50 p-5 md:col-span-7">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white text-3xl shadow-xs">
                {levelInfo.current.emoji}
              </div>
              <div>
                <p className="text-xs font-extrabold uppercase tracking-wider text-amber-800">
                  {language === 'hi'
                    ? `स्तर ${levelInfo.current.level} · अनलॉक`
                    : `Level ${levelInfo.current.level}`}
                </p>
                <h2 className="font-display text-xl font-extrabold text-slate-900">
                  {language === 'hi' ? levelInfo.current.titleHi : levelInfo.current.titleEn}
                </h2>
              </div>
            </div>
            <div className="text-right">
              <p className="font-display text-lg font-extrabold text-amber-950 tabular-nums">
                🪙 {progress.coins}
              </p>
              <p className="text-[11px] font-bold text-amber-800">
                {language === 'hi'
                  ? 'केवल खेल पुरस्कार (असली पैसे नहीं)'
                  : 'Educational Game Coins'}
              </p>
            </div>
          </div>

          <div className="mt-4">
            <div className="mb-1 flex justify-between text-xs font-bold text-amber-900">
              <span>
                {levelInfo.next
                  ? language === 'hi'
                    ? `अगला स्तर: ${levelInfo.next.titleHi} (${levelInfo.next.minStars} ⭐)`
                    : `Next: ${levelInfo.next.titleEn} (${levelInfo.next.minStars} ⭐)`
                  : language === 'hi'
                    ? 'अधिकतम स्तर प्राप्त!'
                    : 'Max Level Reached!'}
              </span>
              <span>{levelInfo.progressPct}%</span>
            </div>
            <div className="h-3 w-full overflow-hidden rounded-full bg-white">
              <div
                className="h-full rounded-full bg-amber-500 transition-all"
                style={{ width: `${levelInfo.progressPct}%` }}
              />
            </div>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-3 md:col-span-5">
          <div className="rounded-3xl border-2 border-sky-200 bg-sky-50 p-4 text-center">
            <p className="text-xs font-bold text-sky-800">
              {language === 'hi' ? 'पूर्ण खेल' : 'Games Won'}
            </p>
            <p className="font-display mt-1 text-2xl font-extrabold tabular-nums text-sky-950">
              {totalCompletedGames}
            </p>
          </div>
          <div className="rounded-3xl border-2 border-emerald-200 bg-emerald-50 p-4 text-center">
            <p className="text-xs font-bold text-emerald-800">
              {language === 'hi' ? 'तेज़ मैथ बेस्ट' : 'Fast Math Best'}
            </p>
            <p className="font-display mt-1 text-2xl font-extrabold tabular-nums text-emerald-950">
              {progress.bestScores.math_fast ?? 0}
            </p>
          </div>
          <div className="rounded-3xl border-2 border-indigo-200 bg-indigo-50 p-4 text-center">
            <p className="text-xs font-bold text-indigo-800">
              {language === 'hi' ? 'पहाड़ा बेस्ट' : 'Tables Best'}
            </p>
            <p className="font-display mt-1 text-2xl font-extrabold tabular-nums text-indigo-950">
              {progress.bestScores.tables_timed ?? 0}
            </p>
          </div>
        </div>
      </div>

      {/* Topic Selector */}
      <div className="flex flex-wrap gap-2">
        {(
          [
            { id: 'mixed', en: 'Mixed Fun', hi: 'मिक्स क्विज़' },
            { id: 'abc', en: 'ABCD', hi: 'ABCD' },
            { id: 'hindi', en: 'Hindi', hi: 'हिन्दी' },
            { id: 'animals', en: 'Animals', hi: 'जानवर' },
            { id: 'fruits', en: 'Fruits & Veg', hi: 'फल और सब्ज़ी' },
            { id: 'colors', en: 'Colors', hi: 'रंग' },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => startNewRound(t.id)}
            className={`toy-btn-3d min-h-[44px] rounded-2xl border-2 border-b-4 px-4 py-2 text-sm font-extrabold whitespace-nowrap ${
              topic === t.id
                ? 'border-amber-600 bg-amber-400 text-slate-900'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            {language === 'hi' ? t.hi : t.en}
          </button>
        ))}
      </div>

      <CelebrationBanner
        show={finished}
        titleEn={`Quiz Champion! ${score}/5 Correct`}
        titleHi={`क्विज़ विजेता! ${score}/5 सही`}
        starsEarned={score}
        coinsEarned={score * 5}
        language={language}
        actionLabelEn="Play New Quiz"
        actionLabelHi="नया क्विज़ खेलें"
        onContinue={() => startNewRound(topic)}
      />

      {/* Active Quiz Card */}
      {!finished && current && (
        <div className="rounded-3xl border-2 border-amber-200 border-b-8 bg-white p-6 shadow-sm sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-extrabold uppercase tracking-wider text-slate-500">
            <span>
              {language === 'hi'
                ? `सवाल ${qIndex + 1} / ${questions.length}`
                : `Question ${qIndex + 1} of ${questions.length}`}
            </span>
            <button
              type="button"
              onClick={() =>
                speakText(
                  language === 'hi' ? current.speakHi : current.speakEn,
                  language,
                  voiceEnabled,
                  speechRate
                )
              }
              className="flex items-center gap-1 rounded-xl bg-sky-100 px-3 py-1.5 text-sky-800 hover:bg-sky-200"
            >
              <Volume2 className="h-4 w-4" />
              <span>{language === 'hi' ? 'सवाल सुनें' : 'Read Aloud'}</span>
            </button>
          </div>

          <h2 className="font-display mt-3 text-2xl font-extrabold text-slate-900 sm:text-3xl">
            {language === 'hi' ? current.promptHi : current.promptEn}
          </h2>

          <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-4">
            {current.options.map((opt) => {
              const isCorrect = feedback === 'correct' && opt.id === current.correctId;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => handlePick(opt.id)}
                  style={opt.hex ? { backgroundColor: opt.hex } : undefined}
                  className={`toy-card flex min-h-[140px] flex-col items-center justify-center rounded-3xl border-2 border-b-6 p-4 text-center ${
                    isCorrect
                      ? 'border-emerald-600 bg-emerald-50 ring-4 ring-emerald-300'
                      : opt.hex
                        ? 'border-slate-900/20 text-white shadow-sm'
                        : 'border-slate-200 bg-slate-50 text-slate-900 hover:bg-sky-50'
                  }`}
                >
                  <span className="text-5xl leading-none">{opt.visual}</span>
                  <span
                    className={`font-display mt-3 text-base font-extrabold ${
                      opt.hex && opt.id === 'yellow' ? 'text-slate-900' : ''
                    }`}
                  >
                    {language === 'hi' ? opt.labelHi : opt.labelEn}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Trophies Shelf */}
      <div className="rounded-3xl border-2 border-slate-200 bg-white p-6 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Trophy className="h-6 w-6 text-amber-500" />
            <h3 className="font-display text-xl font-extrabold text-slate-900">
              {language === 'hi' ? 'चैंपियन ट्रॉफी संग्रह' : 'Champion Trophy Cabinet'}
            </h3>
          </div>
          <span className="text-sm font-bold text-slate-600 tabular-nums">
            {progress.trophies.length}/{TROPHY_REWARDS.length}{' '}
            {language === 'hi' ? 'ट्रॉफी जीतीं' : 'Trophies Earned'}
          </span>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-3">
          {TROPHY_REWARDS.map((tr) => {
            const unlocked = progress.trophies.includes(tr.id);
            return (
              <div
                key={tr.id}
                className={`flex items-center gap-3 rounded-2xl border-2 p-4 ${
                  unlocked
                    ? 'border-amber-300 bg-amber-50 text-slate-900'
                    : 'border-slate-200 bg-slate-50 text-slate-400'
                }`}
              >
                <div className="relative flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white text-2xl shadow-xs">
                  <span className={unlocked ? '' : 'grayscale opacity-40'}>{tr.emoji}</span>
                  {!unlocked && (
                    <Lock className="absolute -right-1 -bottom-1 h-4 w-4 rounded-full bg-slate-200 p-0.5 text-slate-600" />
                  )}
                </div>
                <div className="min-w-0">
                  <p className="font-display truncate text-sm font-extrabold">
                    {language === 'hi' ? tr.titleHi : tr.titleEn}
                  </p>
                  <p className="text-xs font-medium">
                    {language === 'hi' ? tr.descHi : tr.descEn}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Reward Stars & Animal Sticker Badges + Level Roadmap */}
      <div className="rounded-3xl border-2 border-slate-200 bg-white p-6 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Award className="h-6 w-6 text-amber-500" />
            <h3 className="font-display text-xl font-extrabold text-slate-900">
              {language === 'hi' ? 'मेरा स्टार, लेवल और बैज संग्रह' : 'Sticker Badges & Level Roadmap'}
            </h3>
          </div>
          <span className="text-sm font-bold text-slate-600 tabular-nums">
            {unlockedCount}/{BADGE_REWARDS.length} {language === 'hi' ? 'बैज अनलॉक' : 'Unlocked'} ·{' '}
            {progress.quizzesCompleted} {language === 'hi' ? 'क्विज़ पूरे' : 'Quizzes Done'}
          </span>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-3.5 sm:grid-cols-3 md:grid-cols-6">
          {BADGE_REWARDS.map((badge) => {
            const unlocked = progress.stars >= badge.requiredStars;
            return (
              <div
                key={badge.id}
                className={`flex flex-col items-center rounded-2xl border-2 p-4 text-center ${
                  unlocked
                    ? 'border-amber-300 bg-amber-50 text-slate-900'
                    : 'border-slate-200 bg-slate-50 text-slate-400'
                }`}
              >
                <div className="relative flex h-14 w-14 items-center justify-center rounded-2xl bg-white text-3xl shadow-xs">
                  <span className={unlocked ? '' : 'grayscale opacity-40'}>{badge.emoji}</span>
                  {!unlocked && (
                    <Lock className="absolute -right-1 -bottom-1 h-5 w-5 rounded-full bg-slate-200 p-1 text-slate-600" />
                  )}
                </div>
                <span className="font-display mt-2.5 text-sm font-extrabold">
                  {language === 'hi' ? badge.titleHi : badge.titleEn}
                </span>
                <span className="mt-0.5 flex items-center gap-1 text-xs font-bold tabular-nums">
                  <Star className={`h-3.5 w-3.5 ${unlocked ? 'fill-amber-400 text-amber-500' : ''}`} />
                  {badge.requiredStars}
                </span>
              </div>
            );
          })}
        </div>

        <div className="mt-6 border-t border-slate-200 pt-5">
          <p className="mb-3 text-xs font-extrabold uppercase tracking-wider text-slate-500">
            {language === 'hi' ? 'अनलॉक होने वाले स्तर (Levels 1–8)' : 'Unlockable Kid Levels (1–8)'}
          </p>
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:grid-cols-8">
            {LEVEL_TIERS.map((lvl) => {
              const unlocked = progress.stars >= lvl.minStars;
              return (
                <div
                  key={lvl.level}
                  className={`rounded-2xl border p-3 text-center ${
                    unlocked
                      ? 'border-emerald-300 bg-emerald-50 text-emerald-950'
                      : 'border-slate-200 bg-slate-50 text-slate-400'
                  }`}
                >
                  <div className={`text-2xl ${unlocked ? '' : 'grayscale opacity-40'}`}>{lvl.emoji}</div>
                  <p className="font-display mt-1 text-xs font-extrabold">L{lvl.level}</p>
                  <p className="truncate text-[11px] font-bold">
                    {language === 'hi' ? lvl.titleHi : lvl.titleEn}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
