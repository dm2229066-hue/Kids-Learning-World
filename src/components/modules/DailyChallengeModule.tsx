import React, { useMemo, useState } from 'react';
import { Calendar, CheckCircle2, Flame } from 'lucide-react';
import { getTodayDateString } from '../../hooks/useLearningProgress';
import { AgeGroup, Language } from '../../types/learning';
import { playCelebrate, playGentleError, playPop, speakText } from '../../utils/audio';
import { CelebrationBanner, SectionHeader } from '../common/ToyUI';

interface DailyChallengeModuleProps {
  language: Language;
  ageGroup: AgeGroup;
  stars: number;
  coins: number;
  dailyTasksCompleted: string[];
  dailyStreak: number;
  voiceEnabled: boolean;
  sfxEnabled: boolean;
  speechRate: number;
  onCompleteDailyTask: (taskId: string, starsEarned: number, coinsEarned: number) => void;
  onBack: () => void;
}

type DailyTaskId = 'daily_puzzle' | 'daily_math' | 'daily_counting' | 'daily_brain';

function seededRand(seed: number): number {
  const x = Math.sin(seed) * 10000;
  return x - Math.floor(x);
}

export const DailyChallengeModule: React.FC<DailyChallengeModuleProps> = ({
  language,
  ageGroup,
  stars,
  coins,
  dailyTasksCompleted,
  dailyStreak,
  voiceEnabled,
  sfxEnabled,
  speechRate,
  onCompleteDailyTask,
  onBack,
}) => {
  const today = getTodayDateString();
  const dateSeed = useMemo(
    () => Number(today.replace(/-/g, '')) + (ageGroup === '2-4' ? 1 : ageGroup === '5-7' ? 2 : 3),
    [today, ageGroup]
  );

  const [selectedTask, setSelectedTask] = useState<DailyTaskId>('daily_puzzle');
  const [feedback, setFeedback] = useState<'idle' | 'correct' | 'wrong'>('idle');
  const [justCompletedTask, setJustCompletedTask] = useState<string | null>(null);

  const dailyChallenges = useMemo(() => {
    const r1 = seededRand(dateSeed + 11);
    const r2 = seededRand(dateSeed + 23);
    const r3 = seededRand(dateSeed + 37);
    const r4 = seededRand(dateSeed + 51);

    // 1. Daily Puzzle (sequence)
    const step = ageGroup === '2-4' ? 1 : ageGroup === '5-7' ? 2 : 4;
    const pStart = Math.floor(r1 * 10) + 2;
    const pAns = pStart + step * 4;

    // 2. Daily Maths
    const maxM = ageGroup === '2-4' ? 5 : ageGroup === '5-7' ? 15 : 30;
    const mA = Math.floor(r2 * maxM) + 2;
    const mB = Math.floor(r3 * maxM) + 1;
    const mAns = mA + mB;

    // 3. Daily Counting
    const cCount = Math.floor(r3 * (ageGroup === '2-4' ? 6 : 12)) + 3;
    const cEmojis = ['🍓', '🦋', '🌟', '🦆'];
    const cEmoji = cEmojis[Math.floor(r1 * cEmojis.length)];

    // 4. Daily Brain Test
    const brainPool = [
      {
        qEn: 'Which animal is tallest? Giraffe, Cat, or Mouse?',
        qHi: 'सबसे लंबा जानवर कौन है? जिराफ़, बिल्ली या चूहा?',
        ans: '🦒 Giraffe / जिराफ़',
        opts: ['🐱 Cat / बिल्ली', '🦒 Giraffe / जिराफ़', '🐭 Mouse / चूहा', '🐸 Frog / मेंढक'],
      },
      {
        qEn: 'How many legs do 2 cows have altogether?',
        qHi: '2 गायों के कुल कितने पैर होते हैं?',
        ans: '8',
        opts: ['4', '6', '8', '10'],
      },
      {
        qEn: 'Which one gives us shade and oxygen?',
        qHi: 'हमें छाया और ऑक्सीजन कौन देता है?',
        ans: '🌳 Tree / पेड़',
        opts: ['🚗 Car / कार', '🌳 Tree / पेड़', '📺 TV / टीवी', '👟 Shoe / जूता'],
      },
    ];
    const pickedBrain = brainPool[Math.floor(r4 * brainPool.length)];

    return {
      daily_puzzle: {
        id: 'daily_puzzle' as DailyTaskId,
        emoji: '🧩',
        titleEn: 'Daily Puzzle',
        titleHi: 'आज की पहेली',
        promptEn: `Solve today's pattern: ${pStart}, ${pStart + step}, ${pStart + step * 2}, ${pStart + step * 3}, ?`,
        promptHi: `आज का पैटर्न हल करें: ${pStart}, ${pStart + step}, ${pStart + step * 2}, ${pStart + step * 3}, ?`,
        answer: String(pAns),
        options: [pAns - step, pAns, pAns + 1, pAns + step].sort((a, b) => a - b).map(String),
        stars: 3,
        coins: 15,
      },
      daily_math: {
        id: 'daily_math' as DailyTaskId,
        emoji: '🧮',
        titleEn: 'Daily Maths',
        titleHi: 'आज का गणित',
        promptEn: `Solve: ${mA} + ${mB} = ?`,
        promptHi: `हल करें: ${mA} + ${mB} = ?`,
        answer: String(mAns),
        options: [mAns - 2, mAns, mAns + 1, mAns + 3].sort((a, b) => a - b).map(String),
        stars: 3,
        coins: 15,
      },
      daily_counting: {
        id: 'daily_counting' as DailyTaskId,
        emoji: '🔢',
        titleEn: 'Daily Counting',
        titleHi: 'आज की गिनती',
        promptEn: `Count all the ${cEmoji} items below!`,
        promptHi: `नीचे दिए गए सभी ${cEmoji} गिनें!`,
        visualEmoji: cEmoji,
        visualCount: cCount,
        answer: String(cCount),
        options: [cCount - 1, cCount, cCount + 1, cCount + 2].map(String),
        stars: 3,
        coins: 15,
      },
      daily_brain: {
        id: 'daily_brain' as DailyTaskId,
        emoji: '🧠',
        titleEn: 'Daily Brain Test',
        titleHi: 'आज का ब्रेन टेस्ट',
        promptEn: pickedBrain.qEn,
        promptHi: pickedBrain.qHi,
        answer: pickedBrain.ans,
        options: pickedBrain.opts,
        stars: 4,
        coins: 20,
      },
    };
  }, [dateSeed, ageGroup]);

  const active = dailyChallenges[selectedTask];
  const isAlreadyDone = dailyTasksCompleted.includes(selectedTask);
  const allFourDone = dailyTasksCompleted.length === 4;

  const handleAnswer = (opt: string) => {
    if (feedback === 'correct') return;
    if (opt === active.answer) {
      setFeedback('correct');
      setJustCompletedTask(selectedTask);
      playCelebrate(sfxEnabled);
      onCompleteDailyTask(selectedTask, active.stars, active.coins);
      speakText(
        language === 'hi' ? 'शाबाश! आज की चुनौती पूरी हुई!' : 'Awesome! Daily challenge complete!',
        language,
        voiceEnabled,
        speechRate
      );
    } else {
      setFeedback('wrong');
      playGentleError(sfxEnabled);
      speakText(
        language === 'hi' ? 'फिर से सोचें!' : 'Try again!',
        language,
        voiceEnabled,
        speechRate
      );
    }
  };

  return (
    <div className="mx-auto max-w-5xl">
      <SectionHeader
        titleEn="Daily Challenge"
        titleHi="दैनिक चुनौती"
        subtitleEn="Complete today's 4 challenges for bonus stars & coins!"
        subtitleHi="बोनस स्टार और गेम सिक्कों के लिए आज के 4 खेल पूरे करें!"
        language={language}
        stars={stars}
        coins={coins}
        accentBg="bg-orange-500"
        onBack={onBack}
        onSpeakPrompt={() =>
          speakText(
            language === 'hi' ? active.promptHi : active.promptEn,
            language,
            voiceEnabled,
            speechRate
          )
        }
      />

      {/* Date & Streak Bar */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-3xl border-2 border-orange-200 bg-orange-50 p-4">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-orange-500 text-white">
            <Calendar className="h-6 w-6" />
          </div>
          <div>
            <p className="text-xs font-extrabold uppercase tracking-wider text-orange-800">
              {today}
            </p>
            <h2 className="font-display text-lg font-extrabold text-slate-900">
              {allFourDone
                ? language === 'hi'
                  ? 'आज के सभी 4 मिशन पूरे! +5 बोनस स्टार!'
                  : 'All 4 Daily Missions Complete! +5 Bonus Stars!'
                : language === 'hi'
                  ? `${dailyTasksCompleted.length} / 4 मिशन पूरे`
                  : `${dailyTasksCompleted.length} / 4 Completed Today`}
            </h2>
          </div>
        </div>

        <div className="flex items-center gap-2 rounded-2xl border-2 border-amber-300 bg-white px-4 py-2 text-sm font-extrabold text-amber-900">
          <Flame className="h-5 w-5 text-orange-500" />
          <span>
            {language === 'hi' ? `लगातार दिन: ${dailyStreak}` : `Streak: ${dailyStreak} days`}
          </span>
        </div>
      </div>

      {/* 4 Daily Mission Cards */}
      <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {(Object.values(dailyChallenges) as (typeof dailyChallenges)[DailyTaskId][]).map((t) => {
          const done = dailyTasksCompleted.includes(t.id);
          const isCurrent = selectedTask === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                playPop(sfxEnabled);
                setSelectedTask(t.id);
                setFeedback('idle');
                setJustCompletedTask(null);
              }}
              className={`toy-btn-3d relative flex min-h-[82px] flex-col items-center justify-center rounded-2xl border-2 border-b-4 p-3 text-center ${
                isCurrent
                  ? 'border-orange-600 bg-orange-500 text-white'
                  : done
                    ? 'border-emerald-300 bg-emerald-50 text-emerald-950'
                    : 'border-slate-200 bg-white text-slate-800'
              }`}
            >
              {done && (
                <CheckCircle2
                  className={`absolute top-2 right-2 h-4 w-4 ${
                    isCurrent ? 'text-white' : 'text-emerald-600'
                  }`}
                />
              )}
              <span className="text-2xl">{t.emoji}</span>
              <span className="font-display mt-1 text-sm font-extrabold">
                {language === 'hi' ? t.titleHi : t.titleEn}
              </span>
            </button>
          );
        })}
      </div>

      <CelebrationBanner
        show={feedback === 'correct' && justCompletedTask === selectedTask}
        titleEn={`${active.titleEn} Cleared!`}
        titleHi={`${active.titleHi} पूरी हुई!`}
        starsEarned={active.stars}
        coinsEarned={active.coins}
        language={language}
        actionLabelEn="Try Next Mission"
        actionLabelHi="अगला मिशन चुनें"
        onContinue={() => {
          const order: DailyTaskId[] = ['daily_puzzle', 'daily_math', 'daily_counting', 'daily_brain'];
          const next = order[(order.indexOf(selectedTask) + 1) % order.length];
          setSelectedTask(next);
          setFeedback('idle');
          setJustCompletedTask(null);
        }}
      />

      {/* Active Challenge Card */}
      <div className="rounded-3xl border-2 border-orange-200 border-b-8 bg-white p-6 shadow-sm sm:p-8">
        <div className="mx-auto flex max-w-xl flex-col items-center gap-6 text-center">
          {isAlreadyDone && feedback !== 'correct' && (
            <div className="rounded-2xl border border-emerald-300 bg-emerald-50 px-4 py-2 text-xs font-extrabold text-emerald-800">
              ✅{' '}
              {language === 'hi'
                ? 'आप यह मिशन आज पहले ही जीत चुके हैं! अभ्यास के लिए फिर खेल सकते हैं।'
                : 'Completed for today! You can still practice for fun.'}
            </div>
          )}

          <h3 className="font-display text-2xl font-extrabold text-slate-900">
            {language === 'hi' ? active.promptHi : active.promptEn}
          </h3>

          {'visualEmoji' in active && active.visualEmoji && active.visualCount && (
            <div className="flex max-w-md flex-wrap justify-center gap-2.5 rounded-3xl border-2 border-amber-200 bg-amber-50 p-4">
              {Array.from({ length: active.visualCount }, (_, i) => (
                <span key={i} className="text-3xl">
                  {active.visualEmoji}
                </span>
              ))}
            </div>
          )}

          <div className="grid w-full grid-cols-2 gap-3">
            {active.options.map((opt) => (
              <button
                key={opt}
                type="button"
                onClick={() => handleAnswer(opt)}
                className={`toy-btn-3d flex min-h-[72px] items-center justify-center rounded-2xl border-2 border-b-4 px-3 font-display text-xl font-extrabold ${
                  feedback === 'correct' && opt === active.answer
                    ? 'border-emerald-700 bg-emerald-500 text-white'
                    : 'border-orange-200 bg-orange-50 text-slate-900 hover:bg-orange-100'
                }`}
              >
                {opt}
              </button>
            ))}
          </div>

          {feedback === 'wrong' && (
            <p className="text-sm font-bold text-rose-600">
              {language === 'hi' ? 'फिर से कोशिश करें! आप कर सकते हैं!' : 'Almost! Give it another try!'}
            </p>
          )}
        </div>
      </div>
    </div>
  );
};
