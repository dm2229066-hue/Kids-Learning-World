import React, { useState } from 'react';
import { Eye, RotateCcw } from 'lucide-react';
import { AgeGroup, Language } from '../../types/learning';
import { playCelebrate, playPop, speakText } from '../../utils/audio';
import { CelebrationBanner, SectionHeader } from '../common/ToyUI';

interface PicturePuzzleGameProps {
  language: Language;
  ageGroup: AgeGroup;
  stars: number;
  coins: number;
  voiceEnabled: boolean;
  sfxEnabled: boolean;
  speechRate: number;
  onRecordSolve: (starsEarned?: number, coinsEarned?: number) => void;
  onBack: () => void;
}

interface JigsawItem {
  id: string;
  categoryEn: string;
  categoryHi: string;
  titleEn: string;
  titleHi: string;
  emoji: string;
  image: string;
}

const JIGSAW_PUZZLES: JigsawItem[] = [
  {
    id: 'animals',
    categoryEn: 'Animals',
    categoryHi: 'जानवर',
    titleEn: 'Jungle Friends',
    titleHi: 'जंगल के दोस्त',
    emoji: '🦁',
    image: '/src/assets/images/puzzle_jungle_friends_1795690972915.jpg',
  },
  {
    id: 'birds',
    categoryEn: 'Birds',
    categoryHi: 'पक्षी',
    titleEn: 'Colorful Birds',
    titleHi: 'रंग-बिरंगे पक्षी',
    emoji: '🦜',
    image: '/src/assets/images/puzzle_colorful_birds_1796102817677.jpg',
  },
  {
    id: 'vehicles',
    categoryEn: 'Vehicles',
    categoryHi: 'वाहन',
    titleEn: 'Train, Bus & Plane',
    titleHi: 'गाड़ियाँ और विमान',
    emoji: '🚂',
    image: '/src/assets/images/puzzle_happy_vehicles_1796102816665.jpg',
  },
  {
    id: 'nature',
    categoryEn: 'Nature',
    categoryHi: 'प्रकृति',
    titleEn: 'Rainbow Waterfall',
    titleHi: 'इंद्रधनुष झरना',
    emoji: '🌈',
    image: '/src/assets/images/puzzle_sunny_nature_1796102818624.jpg',
  },
  {
    id: 'space',
    categoryEn: 'Space',
    categoryHi: 'अंतरिक्ष',
    titleEn: 'Space Rocket',
    titleHi: 'अंतरिक्ष रॉकेट',
    emoji: '🚀',
    image: '/src/assets/images/puzzle_space_rocket_1795690973440.jpg',
  },
  {
    id: 'fruits',
    categoryEn: 'Fruits',
    categoryHi: 'फल',
    titleEn: 'Happy Fruit Basket',
    titleHi: 'खुशहाल फलों की टोकरी',
    emoji: '🍎',
    image: '/src/assets/images/puzzle_happy_fruits_1796102818607.jpg',
  },
  {
    id: 'cartoon',
    categoryEn: 'Cartoon',
    categoryHi: 'कार्टून शिक्षा',
    titleEn: 'ABC Playroom',
    titleHi: 'कार्टून स्कूल',
    emoji: '📚',
    image: '/src/assets/images/puzzle_cartoon_classroom_1796102819706.jpg',
  },
  {
    id: 'farm',
    categoryEn: 'Farm Animals',
    categoryHi: 'खेत के दोस्त',
    titleEn: 'Sunnyside Farm',
    titleHi: 'प्यारा खेत',
    emoji: '🐮',
    image: '/src/assets/images/puzzle_farm_barn_1795690974747.jpg',
  },
];

function createShuffledBoard(gridSize: number): number[] {
  const total = gridSize * gridSize;
  const arr = Array.from({ length: total }, (_, i) => i);
  do {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
  } while (arr.every((v, idx) => v === idx));
  return arr;
}

export const PicturePuzzleGame: React.FC<PicturePuzzleGameProps> = ({
  language,
  ageGroup,
  stars,
  coins,
  voiceEnabled,
  sfxEnabled,
  speechRate,
  onRecordSolve,
  onBack,
}) => {
  const defaultGrid: 2 | 3 | 4 = ageGroup === '2-4' ? 2 : ageGroup === '5-7' ? 3 : 4;
  const [puzzleIdx, setPuzzleIdx] = useState(0);
  const [gridSize, setGridSize] = useState<2 | 3 | 4>(defaultGrid);
  const [board, setBoard] = useState<number[]>(() => createShuffledBoard(defaultGrid));
  const [selectedSlot, setSelectedSlot] = useState<number | null>(null);
  const [moves, setMoves] = useState(0);
  const [showPreview, setShowPreview] = useState(false);
  const [solved, setSolved] = useState(false);

  const activePuzzle = JIGSAW_PUZZLES[puzzleIdx];
  const rewardStars = gridSize === 4 ? 5 : gridSize === 3 ? 3 : 2;
  const rewardCoins = gridSize === 4 ? 25 : gridSize === 3 ? 15 : 10;

  const startPuzzle = (nextIdx: number, nextGrid: 2 | 3 | 4) => {
    playPop(sfxEnabled);
    setPuzzleIdx(nextIdx);
    setGridSize(nextGrid);
    setBoard(createShuffledBoard(nextGrid));
    setSelectedSlot(null);
    setMoves(0);
    setSolved(false);
  };

  const handleTileTap = (slotIndex: number) => {
    if (solved) return;
    playPop(sfxEnabled);

    if (selectedSlot === null) {
      setSelectedSlot(slotIndex);
      return;
    }

    if (selectedSlot === slotIndex) {
      setSelectedSlot(null);
      return;
    }

    const nextBoard = [...board];
    [nextBoard[selectedSlot], nextBoard[slotIndex]] = [
      nextBoard[slotIndex],
      nextBoard[selectedSlot],
    ];
    setBoard(nextBoard);
    setSelectedSlot(null);
    setMoves((m) => m + 1);

    if (nextBoard.every((piece, idx) => piece === idx)) {
      setSolved(true);
      playCelebrate(sfxEnabled);
      speakText(
        language === 'hi' ? 'वाह! जिगसॉ पहेली पूरी हो गई!' : 'Hooray! Jigsaw puzzle solved!',
        language,
        voiceEnabled,
        speechRate
      );
      onRecordSolve(rewardStars, rewardCoins);
    }
  };

  return (
    <div className="mx-auto max-w-6xl">
      <SectionHeader
        titleEn="Jigsaw Puzzle World"
        titleHi="जिगसॉ पहेली की दुनिया"
        subtitleEn="7 categories · Easy, Medium & Hard 3D picture puzzles"
        subtitleHi="7 श्रेणियाँ · आसान, मध्यम और कठिन 3D चित्र पहेलियाँ"
        language={language}
        stars={stars}
        coins={coins}
        accentBg="bg-amber-500"
        onBack={onBack}
        onSpeakPrompt={() =>
          speakText(
            language === 'hi'
              ? 'पहेली पूरी करने के लिए दो टुकड़ों को दबाकर उनकी जगह बदलें'
              : 'Tap two jigsaw pieces to swap them and complete the 3D picture!',
            language,
            voiceEnabled,
            speechRate
          )
        }
      />

      {/* Category Selector */}
      <div className="mb-4 flex flex-wrap gap-2">
        {JIGSAW_PUZZLES.map((p, idx) => (
          <button
            key={p.id}
            type="button"
            onClick={() => startPuzzle(idx, gridSize)}
            className={`toy-btn-3d flex min-h-[44px] items-center gap-1.5 rounded-2xl border-2 border-b-4 px-3.5 py-2 text-xs font-extrabold whitespace-nowrap ${
              puzzleIdx === idx
                ? 'border-amber-700 bg-amber-400 text-slate-900'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-amber-50'
            }`}
          >
            <span>{p.emoji}</span>
            <span>{language === 'hi' ? p.categoryHi : p.categoryEn}</span>
          </button>
        ))}
      </div>

      {/* Difficulty & Helper Controls */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {(
            [
              { sz: 2, en: '2×2 Easy', hi: '2×2 आसान' },
              { sz: 3, en: '3×3 Medium', hi: '3×3 मध्यम' },
              { sz: 4, en: '4×4 Hard', hi: '4×4 कठिन' },
            ] as const
          ).map((d) => (
            <button
              key={d.sz}
              type="button"
              onClick={() => startPuzzle(puzzleIdx, d.sz)}
              className={`toy-btn-3d min-h-[44px] rounded-2xl border-2 border-b-4 px-3.5 py-2 text-xs font-extrabold whitespace-nowrap ${
                gridSize === d.sz
                  ? 'border-sky-700 bg-sky-500 text-white'
                  : 'border-slate-200 bg-white text-slate-700'
              }`}
            >
              {language === 'hi' ? d.hi : d.en}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-extrabold text-slate-600 tabular-nums">
            {language === 'hi' ? `चालें: ${moves}` : `Moves: ${moves}`}
          </span>
          <button
            type="button"
            onClick={() => setShowPreview((p) => !p)}
            className="toy-btn-3d flex min-h-[44px] items-center gap-1.5 rounded-2xl border-2 border-slate-300 border-b-4 bg-white px-3.5 py-2 text-xs font-extrabold text-slate-700 whitespace-nowrap"
          >
            <Eye className="h-4 w-4" />
            <span>{language === 'hi' ? 'चित्र देखें' : 'Peek Picture'}</span>
          </button>
          <button
            type="button"
            onClick={() => startPuzzle(puzzleIdx, gridSize)}
            className="toy-btn-3d flex min-h-[44px] items-center gap-1.5 rounded-2xl border-2 border-slate-300 border-b-4 bg-slate-100 px-3.5 py-2 text-xs font-extrabold text-slate-700 whitespace-nowrap"
          >
            <RotateCcw className="h-4 w-4" />
            <span>{language === 'hi' ? 'मिलाएँ' : 'Shuffle'}</span>
          </button>
        </div>
      </div>

      <CelebrationBanner
        show={solved}
        titleEn={`${activePuzzle.titleEn} Complete!`}
        titleHi={`${activePuzzle.titleHi} पूरा हुआ!`}
        starsEarned={rewardStars}
        coinsEarned={rewardCoins}
        language={language}
        actionLabelEn="Play Next Category"
        actionLabelHi="अगली पहेली खेलें"
        onContinue={() => startPuzzle((puzzleIdx + 1) % JIGSAW_PUZZLES.length, gridSize)}
      />

      <div className="grid items-start gap-6 lg:grid-cols-12">
        {/* Interactive Puzzle Board */}
        <div className="lg:col-span-8">
          <div
            className="mx-auto grid aspect-square w-full max-w-[480px] gap-1.5 rounded-3xl border-4 border-amber-300 bg-amber-100 p-2.5 shadow-md"
            style={{ gridTemplateColumns: `repeat(${gridSize}, minmax(0, 1fr))` }}
          >
            {board.map((pieceIndex, slotIndex) => {
              const row = Math.floor(pieceIndex / gridSize);
              const col = pieceIndex % gridSize;
              const isSelected = selectedSlot === slotIndex;
              const isInRightSpot = pieceIndex === slotIndex;
              const posX = (col / (gridSize - 1)) * 100;
              const posY = (row / (gridSize - 1)) * 100;

              return (
                <button
                  key={slotIndex}
                  type="button"
                  onClick={() => handleTileTap(slotIndex)}
                  style={{
                    backgroundImage: `url(${activePuzzle.image})`,
                    backgroundSize: `${gridSize * 100}% ${gridSize * 100}%`,
                    backgroundPosition: `${posX}% ${posY}%`,
                  }}
                  className={`relative aspect-square w-full overflow-hidden rounded-xl border-2 transition-transform ${
                    isSelected
                      ? 'scale-95 border-4 border-sky-500 ring-4 ring-sky-300'
                      : isInRightSpot && solved
                        ? 'border-emerald-400'
                        : isInRightSpot
                          ? 'border-emerald-300/80'
                          : 'border-white hover:brightness-105'
                  }`}
                  aria-label={`Jigsaw piece ${pieceIndex + 1}`}
                >
                  {!solved && (
                    <span
                      className={`absolute top-1 left-1 flex h-6 w-6 items-center justify-center rounded-lg text-[11px] font-extrabold text-white ${
                        isInRightSpot ? 'bg-emerald-600/85' : 'bg-slate-900/65'
                      }`}
                    >
                      {pieceIndex + 1}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Target Picture Reference */}
        <div className="lg:col-span-4">
          <div className="rounded-3xl border-2 border-slate-200 bg-white p-4 shadow-xs">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-extrabold text-slate-900">
                {language === 'hi' ? activePuzzle.titleHi : activePuzzle.titleEn}
              </h3>
              <span className="text-xl">{activePuzzle.emoji}</span>
            </div>
            <p className="mt-0.5 text-xs font-medium text-slate-500">
              {language === 'hi'
                ? 'हरे नंबर का मतलब टुकड़ा सही जगह पर है'
                : 'Green numbers show pieces already in the right spot!'}
            </p>
            <div
              className={`mt-3 overflow-hidden rounded-2xl border border-slate-200 ${
                showPreview || solved ? '' : 'opacity-90'
              }`}
            >
              <img
                src={activePuzzle.image}
                alt={activePuzzle.titleEn}
                referrerPolicy="no-referrer"
                className="aspect-square w-full object-cover"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
