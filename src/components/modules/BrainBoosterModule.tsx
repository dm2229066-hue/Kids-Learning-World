import React, { useEffect, useState } from 'react';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, RefreshCw } from 'lucide-react';
import { AgeGroup, Language } from '../../types/learning';
import { playCelebrate, playGentleError, playPop, playSuccess, speakText } from '../../utils/audio';
import { CelebrationBanner, SectionHeader } from '../common/ToyUI';

interface BrainBoosterModuleProps {
  language: Language;
  ageGroup: AgeGroup;
  stars: number;
  coins: number;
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

type BrainGameId =
  | 'sequence'
  | 'missing'
  | 'odd'
  | 'pattern'
  | 'shape'
  | 'logic'
  | 'memory'
  | 'difference'
  | 'hidden'
  | 'maze'
  | 'shadow';

const BRAIN_GAMES: { id: BrainGameId; emoji: string; en: string; hi: string }[] = [
  { id: 'sequence', emoji: '🔢', en: 'Number Sequence', hi: 'संख्या क्रम' },
  { id: 'missing', emoji: '❓', en: 'Missing Number', hi: 'गायब संख्या' },
  { id: 'odd', emoji: '🧐', en: 'Odd One Out', hi: 'अलग पहचानें' },
  { id: 'pattern', emoji: '🎨', en: 'Complete Pattern', hi: 'पैटर्न पूरा करें' },
  { id: 'shape', emoji: '🔷', en: 'Shape Match', hi: 'आकार मिलान' },
  { id: 'logic', emoji: '💡', en: 'Logical Thinking', hi: 'तर्क पहेली' },
  { id: 'memory', emoji: '🧠', en: 'Memory Flash', hi: 'मेमोरी चैलेंज' },
  { id: 'difference', emoji: '🔍', en: 'Spot Difference', hi: 'अंतर खोजें' },
  { id: 'hidden', emoji: '🕵️', en: 'Hidden Object', hi: 'छिपी वस्तु खोजें' },
  { id: 'maze', emoji: '🌀', en: 'Solve the Maze', hi: 'भूलभुलैया हल करें' },
  { id: 'shadow', emoji: '👤', en: 'Match Shadow', hi: 'परछाई मिलाएँ' },
];

// ---------- Static & Procedural Generators ----------

interface ChoiceQuestion {
  promptEn: string;
  promptHi: string;
  visualItems?: string[];
  answer: string;
  options: { id: string; label: string; subEn?: string; subHi?: string }[];
  hintEn: string;
  hintHi: string;
}

function makeSequenceQuestion(age: AgeGroup): ChoiceQuestion {
  const step = age === '2-4' ? 1 : age === '5-7' ? [2, 3, 5][Math.floor(Math.random() * 3)] : [3, 4, 6, 7][Math.floor(Math.random() * 4)];
  const start = Math.floor(Math.random() * (age === '2-4' ? 5 : 15)) + 1;
  const seq = [start, start + step, start + step * 2, start + step * 3, start + step * 4];
  const ans = seq[4];
  const opts = new Set([ans, ans + 1, Math.max(1, ans - step), ans + step]);
  while (opts.size < 4) opts.add(ans + opts.size + 2);
  return {
    promptEn: 'What number comes next in the sequence?',
    promptHi: 'इस क्रम में आगे कौन सी संख्या आएगी?',
    visualItems: [String(seq[0]), String(seq[1]), String(seq[2]), String(seq[3]), '?'],
    answer: String(ans),
    options: Array.from(opts)
      .sort((a, b) => a - b)
      .map((n) => ({ id: String(n), label: String(n) })),
    hintEn: `Each number jumps by +${step}!`,
    hintHi: `हर संख्या में +${step} बढ़ रहा है!`,
  };
}

function makeMissingQuestion(age: AgeGroup): ChoiceQuestion {
  const top = Math.floor(Math.random() * (age === '2-4' ? 4 : age === '5-7' ? 8 : 15)) + 2;
  const left = Math.floor(Math.random() * (age === '2-4' ? 4 : age === '5-7' ? 8 : 15)) + 2;
  const right = top + left;
  const opts = new Set([right, right + 1, Math.max(1, right - 2), right + 3]);
  return {
    promptEn: `Box rule: Top (${top}) + Left (${left}) = ?`,
    promptHi: `नियम: ऊपर (${top}) + बाएँ (${left}) = ?`,
    visualItems: [`${top} + ${left} = ?`],
    answer: String(right),
    options: Array.from(opts)
      .sort((a, b) => a - b)
      .map((n) => ({ id: String(n), label: String(n) })),
    hintEn: `Add ${top} and ${left} together!`,
    hintHi: `${top} और ${left} को जोड़ें!`,
  };
}

const ODD_ONE_SETS: { items: string[]; odd: string; hintEn: string; hintHi: string }[] = [
  { items: ['🍎', '🍌', '🚗', '🍇'], odd: '🚗', hintEn: 'Three are fruits, one is a vehicle!', hintHi: 'तीन फल हैं और एक गाड़ी है!' },
  { items: ['🐶', '🐱', '🦁', '🍕'], odd: '🍕', hintEn: 'Three are animals, one is food!', hintHi: 'तीन जानवर हैं और एक खाना है!' },
  { items: ['✈️', '🚁', '🚀', '🐘'], odd: '🐘', hintEn: 'Three fly in the sky!', hintHi: 'तीन चीज़ें आसमान में उड़ती हैं!' },
  { items: ['🔺', '🟦', '⭐', '🐸'], odd: '🐸', hintEn: 'Three are shapes, one is a frog!', hintHi: 'तीन आकार हैं और एक मेंढक है!' },
  { items: ['☀️', '🌙', '⭐', '👟'], odd: '👟', hintEn: 'Three shine in the sky!', hintHi: 'तीन चीज़ें आसमान में चमकती हैं!' },
  { items: ['🥕', '🥦', '🍅', '⚽'], odd: '⚽', hintEn: 'Three are vegetables!', hintHi: 'तीन सब्ज़ियाँ हैं!' },
];

const PATTERN_SETS: { seq: string[]; answer: string; opts: string[]; hintEn: string; hintHi: string }[] = [
  { seq: ['🍎', '🍌', '🍎', '🍌', '🍎'], answer: '🍌', opts: ['🍌', '🍎', '🍇', '🍊'], hintEn: 'It repeats Apple, Banana, Apple, Banana!', hintHi: 'सेब और केला बारी-बारी आ रहे हैं!' },
  { seq: ['⭐', '⭐', '🌙', '⭐', '⭐'], answer: '🌙', opts: ['🌙', '⭐', '☀️', '🌍'], hintEn: 'Two stars, then one moon!', hintHi: 'दो तारे, फिर एक चाँद!' },
  { seq: ['🔴', '🔵', '🟢', '🔴', '🔵'], answer: '🟢', opts: ['🟢', '🔴', '🟡', '🔵'], hintEn: 'Red, Blue, Green repeats!', hintHi: 'लाल, नीला, हरा क्रम दोहरा रहा है!' },
  { seq: ['🐶', '🐱', '🐰', '🐶', '🐱'], answer: '🐰', opts: ['🐰', '🐶', '🦁', '🐱'], hintEn: 'Dog, Cat, Bunny repeats!', hintHi: 'कुत्ता, बिल्ली, खरगोश का क्रम है!' },
];

const SHAPE_MATCH_DATA = [
  { id: 'circle', nameEn: 'Circle (Round)', nameHi: 'गोला (गोल)', emoji: '⚪', hintEn: 'Has 0 corners and looks like a wheel!', hintHi: 'पहिए जैसा बिल्कुल गोल!' },
  { id: 'triangle', nameEn: 'Triangle (3 sides)', nameHi: 'त्रिकोण (3 कोने)', emoji: '🔺', hintEn: 'Has 3 pointy corners!', hintHi: 'इसके 3 कोने होते हैं!' },
  { id: 'square', nameEn: 'Square (4 equal sides)', nameHi: 'चौकोर (4 बराबर भुजाएँ)', emoji: '🟧', hintEn: 'Looks like a dice face!', hintHi: 'चारों तरफ से बराबर चौकोर!' },
  { id: 'star', nameEn: 'Star (5 points)', nameHi: 'तारा (5 कोने)', emoji: '⭐', hintEn: 'Twinkles with 5 bright points!', hintHi: 'आसमान में चमकता तारा!' },
  { id: 'heart', nameEn: 'Heart', nameHi: 'दिल', emoji: '❤️', hintEn: 'Curved lovely heart shape!', hintHi: 'प्यारा दिल का आकार!' },
];

const LOGIC_QUESTIONS: ChoiceQuestion[] = [
  {
    promptEn: 'Riya is taller than Aman. Who is shorter?',
    promptHi: 'रिया अमन से लंबी है। दोनों में से छोटा कौन है?',
    answer: 'aman',
    options: [
      { id: 'riya', label: '👧 Riya / रिया' },
      { id: 'aman', label: '👦 Aman / अमन' },
    ],
    hintEn: 'If Riya is taller, then Aman must be shorter!',
    hintHi: 'रिया लंबी है, तो अमन छोटा होगा!',
  },
  {
    promptEn: 'Which animal lives in water AND on land?',
    promptHi: 'कौन सा जानवर पानी और ज़मीन दोनों पर रहता है?',
    answer: 'frog',
    options: [
      { id: 'frog', label: '🐸 Frog / मेंढक' },
      { id: 'lion', label: '🦁 Lion / शेर' },
      { id: 'parrot', label: '🦜 Parrot / तोता' },
      { id: 'fish', label: '🐠 Fish / मछली' },
    ],
    hintEn: 'It says Ribbit and hops near ponds!',
    hintHi: 'यह तालाब के पास टर्र-टर्र करके कूदता है!',
  },
  {
    promptEn: 'If today is Monday, what day comes tomorrow?',
    promptHi: 'अगर आज सोमवार है, तो कल कौन सा दिन होगा?',
    answer: 'tue',
    options: [
      { id: 'sun', label: 'Sunday / रविवार' },
      { id: 'tue', label: 'Tuesday / मंगलवार' },
      { id: 'fri', label: 'Friday / शुक्रवार' },
      { id: 'sat', label: 'Saturday / शनिवार' },
    ],
    hintEn: 'Monday → Tuesday → Wednesday!',
    hintHi: 'सोमवार के ठीक बाद मंगलवार आता है!',
  },
  {
    promptEn: 'A bicycle has 2 wheels. How many wheels do 3 bicycles have?',
    promptHi: 'एक साइकिल में 2 पहिए होते हैं। 3 साइकिलों में कितने पहिए होंगे?',
    answer: '6',
    options: [
      { id: '4', label: '4' },
      { id: '5', label: '5' },
      { id: '6', label: '6' },
      { id: '8', label: '8' },
    ],
    hintEn: 'Count 2 + 2 + 2!',
    hintHi: '2 + 2 + 2 गिनें!',
  },
];

// Shadow SVG shapes
const SHADOW_ITEMS = [
  {
    id: 'cat',
    emoji: '🐱',
    en: 'Cat',
    hi: 'बिल्ली',
    svgPath: 'M20 32 L26 16 L36 26 L64 26 L74 16 L80 32 C84 42 84 68 68 80 L32 80 C16 68 16 42 20 32 Z',
  },
  {
    id: 'tree',
    emoji: '🌳',
    en: 'Tree',
    hi: 'पेड़',
    svgPath: 'M50 12 C32 12 20 26 22 44 C14 52 18 68 34 68 L44 68 L44 88 L56 88 L56 68 L66 68 C82 68 86 52 78 44 C80 26 68 12 50 12 Z',
  },
  {
    id: 'rocket',
    emoji: '🚀',
    en: 'Rocket',
    hi: 'रॉकेट',
    svgPath: 'M50 10 C62 24 68 44 66 66 L76 78 L62 76 L58 86 L42 86 L38 76 L24 78 L34 66 C32 44 38 24 50 10 Z',
  },
  {
    id: 'car',
    emoji: '🚗',
    en: 'Car',
    hi: 'कार',
    svgPath: 'M26 42 L36 26 L64 26 L74 42 L86 46 L86 68 L76 68 A8 8 0 0 1 60 68 L40 68 A8 8 0 0 1 24 68 L14 68 L14 46 Z',
  },
  {
    id: 'star',
    emoji: '⭐',
    en: 'Star',
    hi: 'तारा',
    svgPath: 'M50 12 L61 36 L88 39 L68 57 L73 84 L50 71 L27 84 L32 57 L12 39 L39 36 Z',
  },
];

// 5x5 playable mazes (0=path, 1=wall)
const MAZES: { grid: number[][]; start: [number, number]; goal: [number, number] }[] = [
  {
    start: [0, 0],
    goal: [4, 4],
    grid: [
      [0, 0, 1, 0, 0],
      [1, 0, 1, 0, 1],
      [0, 0, 0, 0, 0],
      [0, 1, 1, 1, 0],
      [0, 0, 0, 0, 0],
    ],
  },
  {
    start: [0, 0],
    goal: [4, 4],
    grid: [
      [0, 1, 0, 0, 0],
      [0, 1, 0, 1, 0],
      [0, 0, 0, 1, 0],
      [1, 1, 0, 1, 0],
      [0, 0, 0, 0, 0],
    ],
  },
];

// Spot difference boards (4x3 grid; 3 cells differ)
const DIFF_SCENES = [
  {
    left: ['🌞', '☁️', '🌳', '🐦', '🍎', '🦋', '🌸', '🐶', '🏠', '🚗', '🌼', '⚽'],
    right: ['🌞', '🌈', '🌳', '🐦', '🍌', '🦋', '🌸', '🐱', '🏠', '🚗', '🌼', '⚽'],
    diffIndices: [1, 4, 7],
  },
  {
    left: ['🌙', '⭐', '🚀', '🪐', '👽', '☄️', '🛸', '🌍', '🔭', '🛰️', '🌟', '🌌'],
    right: ['🌙', '☀️', '🚀', '🪐', '🤖', '☄️', '🛸', '🌍', '🔭', '✈️', '🌟', '🌌'],
    diffIndices: [1, 4, 9],
  },
];

const HIDDEN_SCENES = [
  { target: '🔑', nameEn: 'Golden Key', nameHi: 'सुनहरी चाबी', decoys: ['🌳', '🌸', '🍄', '🦋', '🐝', '🐞', '🌼', '🌿'] },
  { target: '👑', nameEn: 'Royal Crown', nameHi: 'राजा का मुकुट', decoys: ['🦁', '🐘', '🦒', '🐒', '🌴', '🍍', '🦜', '🦓'] },
  { target: '💎', nameEn: 'Blue Diamond', nameHi: 'नीला हीरा', decoys: ['🐠', '🐙', '🦀', '🐚', '⚓', '🐳', '🪸', '🌊'] },
];

export const BrainBoosterModule: React.FC<BrainBoosterModuleProps> = ({
  language,
  ageGroup,
  stars,
  coins,
  voiceEnabled,
  sfxEnabled,
  speechRate,
  onRecordResult,
  onBack,
}) => {
  const [activeGame, setActiveGame] = useState<BrainGameId>('sequence');
  const [feedback, setFeedback] = useState<'idle' | 'correct' | 'wrong'>('idle');
  const [solvedCount, setSolvedCount] = useState(0);

  // Choice-based games state
  const [choiceQ, setChoiceQ] = useState<ChoiceQuestion>(() => makeSequenceQuestion(ageGroup));

  // Memory Flash state
  const MEMORY_EMOJIS = ['🍎', '🦁', '🚀', '⭐', '🎈', '🐸'];
  const [memSeq, setMemSeq] = useState<string[]>(['🍎', '🦁', '⭐']);
  const [memPhase, setMemPhase] = useState<'showing' | 'input'>('showing');
  const [memInput, setMemInput] = useState<string[]>([]);

  // Difference game state
  const [diffIdx, setDiffIdx] = useState(0);
  const [foundDiffs, setFoundDiffs] = useState<number[]>([]);

  // Hidden object state
  const [hiddenRound, setHiddenRound] = useState<{ target: string; nameEn: string; nameHi: string; cells: string[]; targetPos: number }>(() => {
    const s = HIDDEN_SCENES[0];
    const cells = Array.from({ length: 16 }, (_, i) => s.decoys[i % s.decoys.length]);
    const pos = Math.floor(Math.random() * 16);
    cells[pos] = s.target;
    return { target: s.target, nameEn: s.nameEn, nameHi: s.nameHi, cells, targetPos: pos };
  });

  // Maze state
  const [mazeIdx, setMazeIdx] = useState(0);
  const [playerPos, setPlayerPos] = useState<[number, number]>([0, 0]);

  // Shadow state
  const [shadowTargetIdx, setShadowTargetIdx] = useState(0);

  useEffect(() => {
    if (activeGame === 'memory' && memPhase === 'showing') {
      const len = ageGroup === '2-4' ? 3 : ageGroup === '5-7' ? 4 : 5;
      const timer = window.setTimeout(() => {
        setMemPhase('input');
      }, 1800 + len * 200);
      return () => window.clearTimeout(timer);
    }
  }, [activeGame, memPhase, ageGroup]);

  const loadGame = (gameId: BrainGameId) => {
    playPop(sfxEnabled);
    setActiveGame(gameId);
    setFeedback('idle');

    if (gameId === 'sequence') setChoiceQ(makeSequenceQuestion(ageGroup));
    else if (gameId === 'missing') setChoiceQ(makeMissingQuestion(ageGroup));
    else if (gameId === 'odd') {
      const set = ODD_ONE_SETS[Math.floor(Math.random() * ODD_ONE_SETS.length)];
      setChoiceQ({
        promptEn: 'Tap the ODD one out!',
        promptHi: 'जो सबसे अलग है, उसे चुनें!',
        answer: set.odd,
        options: set.items.map((it) => ({ id: it, label: it })),
        hintEn: set.hintEn,
        hintHi: set.hintHi,
      });
    } else if (gameId === 'pattern') {
      const set = PATTERN_SETS[Math.floor(Math.random() * PATTERN_SETS.length)];
      setChoiceQ({
        promptEn: 'Complete the pattern!',
        promptHi: 'पैटर्न को पूरा करें!',
        visualItems: [...set.seq, '?'],
        answer: set.answer,
        options: set.opts.map((o) => ({ id: o, label: o })),
        hintEn: set.hintEn,
        hintHi: set.hintHi,
      });
    } else if (gameId === 'shape') {
      const target = SHAPE_MATCH_DATA[Math.floor(Math.random() * SHAPE_MATCH_DATA.length)];
      const basePool = SHAPE_MATCH_DATA.slice(0, 4).some((s) => s.id === target.id)
        ? SHAPE_MATCH_DATA.slice(0, 4)
        : [target, ...SHAPE_MATCH_DATA.slice(0, 3)];
      const shuffled = [...basePool].sort(() => Math.random() - 0.5);
      setChoiceQ({
        promptEn: `Find the "${target.nameEn}"!`,
        promptHi: `"${target.nameHi}" को पहचानें!`,
        answer: target.id,
        options: shuffled.map((s) => ({ id: s.id, label: s.emoji })),
        hintEn: target.hintEn,
        hintHi: target.hintHi,
      });
    } else if (gameId === 'logic') {
      setChoiceQ(LOGIC_QUESTIONS[Math.floor(Math.random() * LOGIC_QUESTIONS.length)]);
    } else if (gameId === 'memory') {
      const len = ageGroup === '2-4' ? 3 : ageGroup === '5-7' ? 4 : 5;
      const nextSeq = Array.from({ length: len }, () => MEMORY_EMOJIS[Math.floor(Math.random() * MEMORY_EMOJIS.length)]);
      setMemSeq(nextSeq);
      setMemInput([]);
      setMemPhase('showing');
    } else if (gameId === 'difference') {
      setDiffIdx((d) => (d + 1) % DIFF_SCENES.length);
      setFoundDiffs([]);
    } else if (gameId === 'hidden') {
      const s = HIDDEN_SCENES[Math.floor(Math.random() * HIDDEN_SCENES.length)];
      const cells = Array.from({ length: 16 }, () => s.decoys[Math.floor(Math.random() * s.decoys.length)]);
      const pos = Math.floor(Math.random() * 16);
      cells[pos] = s.target;
      setHiddenRound({ target: s.target, nameEn: s.nameEn, nameHi: s.nameHi, cells, targetPos: pos });
    } else if (gameId === 'maze') {
      const nextMaze = (mazeIdx + 1) % MAZES.length;
      setMazeIdx(nextMaze);
      setPlayerPos(MAZES[nextMaze].start);
    } else if (gameId === 'shadow') {
      setShadowTargetIdx(Math.floor(Math.random() * SHADOW_ITEMS.length));
    }
  };

  const awardPuzzleWin = (msgEn: string, msgHi: string) => {
    setFeedback('correct');
    setSolvedCount((c) => c + 1);
    playCelebrate(sfxEnabled);
    onRecordResult(`brain_${activeGame}`, solvedCount + 1, 2, 12, 'brain_genius');
    speakText(language === 'hi' ? msgHi : msgEn, language, voiceEnabled, speechRate);
  };

  const handleChoicePick = (id: string) => {
    if (feedback === 'correct') return;
    if (id === choiceQ.answer) {
      awardPuzzleWin('Great thinking!', 'बहुत बढ़िया दिमाग लगाया!');
    } else {
      setFeedback('wrong');
      playGentleError(sfxEnabled);
    }
  };

  const handleMemoryTap = (emoji: string) => {
    if (memPhase !== 'input' || feedback === 'correct') return;
    playPop(sfxEnabled);
    const nextInput = [...memInput, emoji];
    const stepIndex = nextInput.length - 1;

    if (memSeq[stepIndex] !== emoji) {
      setFeedback('wrong');
      setMemInput([]);
      playGentleError(sfxEnabled);
      return;
    }

    setMemInput(nextInput);
    if (nextInput.length === memSeq.length) {
      awardPuzzleWin('Super memory!', 'कमाल की याददाश्त!');
    } else {
      playSuccess(sfxEnabled);
    }
  };

  const handleDiffTap = (cellIdx: number) => {
    if (feedback === 'correct') return;
    const scene = DIFF_SCENES[diffIdx];
    if (scene.diffIndices.includes(cellIdx)) {
      if (foundDiffs.includes(cellIdx)) return;
      const nextFound = [...foundDiffs, cellIdx];
      setFoundDiffs(nextFound);
      if (nextFound.length === scene.diffIndices.length) {
        awardPuzzleWin('You found all differences!', 'आपने सारे अंतर ढूँढ लिए!');
      } else {
        playSuccess(sfxEnabled);
      }
    } else {
      playGentleError(sfxEnabled);
    }
  };

  const handleHiddenTap = (idx: number) => {
    if (feedback === 'correct') return;
    if (idx === hiddenRound.targetPos) {
      awardPuzzleWin('You found the hidden treasure!', 'छिपी हुई वस्तु मिल गई!');
    } else {
      setFeedback('wrong');
      playGentleError(sfxEnabled);
    }
  };

  const movePlayer = (dr: number, dc: number) => {
    if (feedback === 'correct') return;
    const maze = MAZES[mazeIdx];
    const nr = playerPos[0] + dr;
    const nc = playerPos[1] + dc;
    if (nr < 0 || nr >= 5 || nc < 0 || nc >= 5 || maze.grid[nr][nc] === 1) {
      playGentleError(sfxEnabled);
      return;
    }
    playPop(sfxEnabled);
    setPlayerPos([nr, nc]);
    if (nr === maze.goal[0] && nc === maze.goal[1]) {
      awardPuzzleWin('Maze solved! Hooray!', 'भूलभुलैया पार हो गई!');
    }
  };

  const isChoiceGame = ['sequence', 'missing', 'odd', 'pattern', 'shape', 'logic'].includes(activeGame);

  return (
    <div className="mx-auto max-w-6xl">
      <SectionHeader
        titleEn="Brain Booster Puzzles"
        titleHi="ब्रेन बूस्टर पहेलियाँ"
        subtitleEn="11 fun thinking, memory, maze & shadow puzzles"
        subtitleHi="11 मज़ेदार दिमागी, मेमोरी, भूलभुलैया और परछाई पहेलियाँ"
        language={language}
        stars={stars}
        coins={coins}
        accentBg="bg-pink-500"
        onBack={onBack}
        onSpeakPrompt={() =>
          speakText(
            language === 'hi'
              ? 'दिमागी पहेलियाँ खेलें और अपना दिमाग तेज़ करें!'
              : 'Pick any brain puzzle and sharpen your thinking skills!',
            language,
            voiceEnabled,
            speechRate
          )
        }
      />

      {/* 11 Brain Game Selector Pills */}
      <div className="mb-6 grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
        {BRAIN_GAMES.map((g) => (
          <button
            key={g.id}
            type="button"
            onClick={() => loadGame(g.id)}
            className={`toy-btn-3d flex min-h-[50px] items-center gap-2 rounded-2xl border-2 border-b-4 px-3 py-2 text-left text-xs font-extrabold ${
              activeGame === g.id
                ? 'border-pink-700 bg-pink-500 text-white'
                : 'border-slate-200 bg-white text-slate-800 hover:bg-pink-50'
            }`}
          >
            <span className="text-lg">{g.emoji}</span>
            <span className="truncate">{language === 'hi' ? g.hi : g.en}</span>
          </button>
        ))}
      </div>

      <CelebrationBanner
        show={feedback === 'correct'}
        titleEn="Brainiac Win!"
        titleHi="दिमागी विजेता!"
        starsEarned={2}
        coinsEarned={12}
        language={language}
        actionLabelEn="Next Puzzle"
        actionLabelHi="अगली पहेली"
        onContinue={() => loadGame(activeGame)}
      />

      <div className="rounded-3xl border-2 border-pink-200 border-b-8 bg-white p-6 shadow-sm sm:p-8">
        {/* 1-6: Choice-based thinking games */}
        {isChoiceGame && (
          <div className="mx-auto flex max-w-2xl flex-col items-center gap-6 text-center">
            <h2 className="font-display text-2xl font-extrabold text-slate-900">
              {language === 'hi' ? choiceQ.promptHi : choiceQ.promptEn}
            </h2>

            {choiceQ.visualItems && (
              <div className="flex flex-wrap items-center justify-center gap-3">
                {choiceQ.visualItems.map((it, idx) => (
                  <div
                    key={idx}
                    className={`flex min-h-[68px] min-w-[68px] items-center justify-center rounded-2xl border-2 px-4 font-display text-3xl font-extrabold ${
                      it === '?'
                        ? 'border-dashed border-amber-400 bg-amber-50 text-amber-600'
                        : 'border-sky-200 bg-sky-50 text-slate-900'
                    }`}
                  >
                    {it === '?' && feedback === 'correct' ? choiceQ.answer : it}
                  </div>
                ))}
              </div>
            )}

            <div className="grid w-full max-w-lg grid-cols-2 gap-3 sm:grid-cols-4">
              {choiceQ.options.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => handleChoicePick(opt.id)}
                  className={`toy-btn-3d flex min-h-[80px] items-center justify-center rounded-2xl border-2 border-b-4 px-3 font-display text-2xl font-extrabold ${
                    feedback === 'correct' && opt.id === choiceQ.answer
                      ? 'border-emerald-700 bg-emerald-500 text-white'
                      : 'border-pink-200 bg-pink-50 text-slate-900 hover:bg-pink-100'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            {feedback === 'wrong' && (
              <p className="rounded-2xl border border-amber-300 bg-amber-50 px-4 py-2 text-sm font-bold text-amber-900">
                💡 {language === 'hi' ? choiceQ.hintHi : choiceQ.hintEn}
              </p>
            )}
          </div>
        )}

        {/* 7: Memory Flash Challenge */}
        {activeGame === 'memory' && (
          <div className="mx-auto flex max-w-lg flex-col items-center gap-6 text-center">
            <h2 className="font-display text-2xl font-extrabold text-slate-900">
              {memPhase === 'showing'
                ? language === 'hi'
                  ? 'ध्यान से क्रम याद रखें!'
                  : 'Watch carefully and remember the order!'
                : language === 'hi'
                  ? 'अब सही क्रम में दबाएँ!'
                  : 'Now tap the pictures in the exact order!'}
            </h2>

            {memPhase === 'showing' ? (
              <div className="flex flex-wrap justify-center gap-3 rounded-3xl border-2 border-indigo-200 bg-indigo-50 p-5">
                {memSeq.map((em, idx) => (
                  <div
                    key={idx}
                    className="flex h-16 w-16 items-center justify-center rounded-2xl border-2 border-indigo-300 bg-white text-4xl shadow-xs"
                  >
                    {em}
                  </div>
                ))}
              </div>
            ) : (
              <>
                <div className="flex min-h-[64px] flex-wrap items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50 px-4 py-2">
                  {memSeq.map((_, i) => (
                    <span
                      key={i}
                      className="flex h-12 w-12 items-center justify-center rounded-xl bg-white text-2xl shadow-xs"
                    >
                      {memInput[i] ?? '❓'}
                    </span>
                  ))}
                </div>

                <div className="grid grid-cols-3 gap-3">
                  {MEMORY_EMOJIS.map((em) => (
                    <button
                      key={em}
                      type="button"
                      onClick={() => handleMemoryTap(em)}
                      className="toy-btn-3d flex h-20 w-20 items-center justify-center rounded-2xl border-2 border-indigo-300 border-b-4 bg-indigo-50 text-4xl hover:bg-indigo-100"
                    >
                      {em}
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>
        )}

        {/* 8: Spot Picture Differences */}
        {activeGame === 'difference' && (
          <div className="flex flex-col items-center gap-5">
            <div className="text-center">
              <h2 className="font-display text-2xl font-extrabold text-slate-900">
                {language === 'hi'
                  ? `दोनों चित्रों में ${DIFF_SCENES[diffIdx].diffIndices.length} अंतर खोजें`
                  : `Find ${DIFF_SCENES[diffIdx].diffIndices.length} differences on the right board!`}
              </h2>
              <p className="mt-1 text-sm font-bold text-pink-700">
                {language === 'hi'
                  ? `मिले: ${foundDiffs.length} / ${DIFF_SCENES[diffIdx].diffIndices.length}`
                  : `Found: ${foundDiffs.length} / ${DIFF_SCENES[diffIdx].diffIndices.length}`}
              </p>
            </div>

            <div className="grid w-full max-w-3xl gap-5 md:grid-cols-2">
              <div className="rounded-3xl border-2 border-slate-200 bg-slate-50 p-4">
                <p className="mb-2 text-center text-xs font-extrabold text-slate-500">
                  {language === 'hi' ? 'चित्र A' : 'Picture A'}
                </p>
                <div className="grid grid-cols-4 gap-2">
                  {DIFF_SCENES[diffIdx].left.map((em, i) => (
                    <div
                      key={i}
                      className="flex aspect-square items-center justify-center rounded-xl bg-white text-3xl shadow-xs"
                    >
                      {em}
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-3xl border-2 border-pink-300 bg-pink-50 p-4">
                <p className="mb-2 text-center text-xs font-extrabold text-pink-700">
                  {language === 'hi' ? 'चित्र B (अंतर यहाँ दबाएँ)' : 'Picture B (Tap differences here)'}
                </p>
                <div className="grid grid-cols-4 gap-2">
                  {DIFF_SCENES[diffIdx].right.map((em, i) => {
                    const isFound = foundDiffs.includes(i);
                    return (
                      <button
                        key={i}
                        type="button"
                        onClick={() => handleDiffTap(i)}
                        className={`toy-btn-3d flex aspect-square items-center justify-center rounded-xl border-2 text-3xl ${
                          isFound
                            ? 'border-emerald-500 bg-emerald-100 ring-2 ring-emerald-400'
                            : 'border-white bg-white hover:bg-amber-50'
                        }`}
                      >
                        {em}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* 9: Find Hidden Object */}
        {activeGame === 'hidden' && (
          <div className="mx-auto flex max-w-md flex-col items-center gap-5 text-center">
            <h2 className="font-display text-2xl font-extrabold text-slate-900">
              {language === 'hi'
                ? `छिपा हुआ ${hiddenRound.nameHi} (${hiddenRound.target}) खोजें!`
                : `Find the hidden ${hiddenRound.nameEn} (${hiddenRound.target})!`}
            </h2>

            <div className="grid w-full grid-cols-4 gap-2.5 rounded-3xl border-2 border-amber-300 bg-amber-50 p-4">
              {hiddenRound.cells.map((em, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => handleHiddenTap(i)}
                  className={`toy-btn-3d flex aspect-square items-center justify-center rounded-2xl border-2 text-3xl ${
                    feedback === 'correct' && i === hiddenRound.targetPos
                      ? 'border-emerald-600 bg-emerald-200 ring-4 ring-emerald-300'
                      : 'border-white bg-white hover:bg-sky-50'
                  }`}
                >
                  {em}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* 10: Playable Grid Maze */}
        {activeGame === 'maze' && (
          <div className="mx-auto flex max-w-md flex-col items-center gap-5 text-center">
            <h2 className="font-display text-2xl font-extrabold text-slate-900">
              {language === 'hi'
                ? 'शेर 🦁 को ट्रॉफी 🏆 तक पहुँचाएँ!'
                : 'Guide Leo 🦁 to the Trophy 🏆!'}
            </h2>

            <div className="grid w-full max-w-[320px] grid-cols-5 gap-1.5 rounded-3xl border-4 border-sky-300 bg-sky-100 p-3">
              {MAZES[mazeIdx].grid.map((row, r) =>
                row.map((cell, c) => {
                  const isPlayer = playerPos[0] === r && playerPos[1] === c;
                  const isGoal = MAZES[mazeIdx].goal[0] === r && MAZES[mazeIdx].goal[1] === c;
                  const isWall = cell === 1;
                  const isAdj =
                    Math.abs(playerPos[0] - r) + Math.abs(playerPos[1] - c) === 1 && !isWall;
                  return (
                    <button
                      key={`${r}-${c}`}
                      type="button"
                      disabled={!isAdj}
                      onClick={() => {
                        if (isAdj) movePlayer(r - playerPos[0], c - playerPos[1]);
                      }}
                      className={`flex aspect-square items-center justify-center rounded-xl text-2xl font-bold ${
                        isWall
                          ? 'bg-emerald-700'
                          : isPlayer
                            ? 'bg-amber-400 shadow-sm'
                            : isGoal
                              ? 'bg-yellow-200 ring-2 ring-amber-500'
                              : isAdj
                                ? 'bg-sky-50 ring-2 ring-sky-300 hover:bg-sky-200'
                                : 'bg-white'
                      }`}
                    >
                      {isPlayer ? '🦁' : isGoal ? '🏆' : isWall ? '🌲' : ''}
                    </button>
                  );
                })
              )}
            </div>

            {/* Large Touch D-Pad for Mobile */}
            <div className="grid grid-cols-3 gap-2">
              <div />
              <button
                type="button"
                onClick={() => movePlayer(-1, 0)}
                className="toy-btn-3d flex h-12 w-14 items-center justify-center rounded-2xl border-2 border-sky-600 border-b-4 bg-sky-500 text-white"
                aria-label="Move Up"
              >
                <ArrowUp className="h-6 w-6" />
              </button>
              <div />
              <button
                type="button"
                onClick={() => movePlayer(0, -1)}
                className="toy-btn-3d flex h-12 w-14 items-center justify-center rounded-2xl border-2 border-sky-600 border-b-4 bg-sky-500 text-white"
                aria-label="Move Left"
              >
                <ArrowLeft className="h-6 w-6" />
              </button>
              <button
                type="button"
                onClick={() => movePlayer(1, 0)}
                className="toy-btn-3d flex h-12 w-14 items-center justify-center rounded-2xl border-2 border-sky-600 border-b-4 bg-sky-500 text-white"
                aria-label="Move Down"
              >
                <ArrowDown className="h-6 w-6" />
              </button>
              <button
                type="button"
                onClick={() => movePlayer(0, 1)}
                className="toy-btn-3d flex h-12 w-14 items-center justify-center rounded-2xl border-2 border-sky-600 border-b-4 bg-sky-500 text-white"
                aria-label="Move Right"
              >
                <ArrowRight className="h-6 w-6" />
              </button>
            </div>
          </div>
        )}

        {/* 11: Match the Correct Shadow */}
        {activeGame === 'shadow' && (
          <div className="mx-auto flex max-w-xl flex-col items-center gap-6 text-center">
            <h2 className="font-display text-2xl font-extrabold text-slate-900">
              {language === 'hi'
                ? 'यह किसकी परछाई है? सही चित्र चुनें!'
                : 'Whose shadow is this? Tap the matching picture!'}
            </h2>

            <div className="flex h-36 w-36 items-center justify-center rounded-3xl border-2 border-slate-300 bg-slate-100 p-4">
              <svg viewBox="0 0 100 100" className="h-full w-full fill-slate-900">
                <path d={SHADOW_ITEMS[shadowTargetIdx].svgPath} />
              </svg>
            </div>

            <div className="grid w-full grid-cols-2 gap-3 sm:grid-cols-5">
              {SHADOW_ITEMS.map((item, idx) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    if (feedback === 'correct') return;
                    if (idx === shadowTargetIdx) {
                      awardPuzzleWin('Perfect shadow match!', 'सही परछाई मिलान!');
                    } else {
                      setFeedback('wrong');
                      playGentleError(sfxEnabled);
                    }
                  }}
                  className={`toy-btn-3d flex min-h-[84px] flex-col items-center justify-center rounded-2xl border-2 border-b-4 p-3 ${
                    feedback === 'correct' && idx === shadowTargetIdx
                      ? 'border-emerald-700 bg-emerald-500 text-white'
                      : 'border-slate-200 bg-slate-50 text-slate-900 hover:bg-sky-50'
                  }`}
                >
                  <span className="text-3xl">{item.emoji}</span>
                  <span className="mt-1 text-xs font-extrabold">
                    {language === 'hi' ? item.hi : item.en}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* New Puzzle Button */}
        <div className="mt-6 flex justify-center">
          <button
            type="button"
            onClick={() => loadGame(activeGame)}
            className="toy-btn-3d flex min-h-[44px] items-center gap-2 rounded-2xl border-2 border-slate-300 border-b-4 bg-slate-100 px-4 py-2 text-xs font-extrabold text-slate-700"
          >
            <RefreshCw className="h-4 w-4" />
            <span>{language === 'hi' ? 'नया खेल लोड करें' : 'New Puzzle'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
