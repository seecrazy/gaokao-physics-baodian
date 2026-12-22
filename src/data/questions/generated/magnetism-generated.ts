import type { Question } from '../../types';
import {
  fmt,
  generateModuleQuestions,
  STANDARD_FILL_TIERS,
  STANDARD_MULTI_TIERS,
  STANDARD_SINGLE_TIERS,
  STANDARD_SOLVE_TIERS,
  type MultiSpec,
  type NumericSpec,
  type SolveSpec,
} from './factory';

const numericSpecs: NumericSpec[] = [
  {
    lessonId: 'magnetic-field',
    stem: (v) =>
      `长为 $L=${v.L}\\,\\mathrm{m}$ 的直导线中通有 $I=${v.I}\\,\\mathrm{A}$ 的电流，导线垂直放在磁感应强度 $B=${v.B}\\,\\mathrm{T}$ 的匀强磁场中。求导线所受安培力的大小。`,
    vars: (i) => ({ B: 0.5 + 0.1 * i, I: 2 + i, L: 0.2 + 0.1 * (i % 3) }),
    value: (v) => v.B * v.I * v.L,
    unit: 'N',
    distractors: (_v, value) => [value * 0.5, value * 2, value + 1],
    solution: (v, value) => `导线与磁场垂直，安培力 $F=BIL=${v.B}\\times ${v.I}\\times ${v.L}\\,\\mathrm{N}=${value}\\,\\mathrm{N}$。`,
    hint: '安培力公式 $F=BIL$ 要求电流方向与磁场方向垂直；本题已满足。',
    mistake: '把安培力写成 $B/IL$，或漏掉导线长度。',
  },
  {
    lessonId: 'magnetic-field',
    stem: (v) =>
      `电荷量为 $q=1.0\\times 10^{-6}\\,\\mathrm{C}$、质量为 $m=1.0\\times 10^{-6}\\,\\mathrm{kg}$ 的带电粒子以速度 $v=${v.v}\\,\\mathrm{m/s}$ 垂直射入磁感应强度 $B=${v.B}\\,\\mathrm{T}$ 的匀强磁场。不计重力。求粒子做圆周运动的半径。`,
    vars: (i) => ({ v: 100 + 10 * i, B: 0.1 + 0.05 * (i % 4) }),
    value: (v) => v.v / v.B,
    unit: 'm',
    distractors: (_v, value) => [value * 0.5, value * 2, value + 10],
    solution: (v, value) =>
      `洛伦兹力提供向心力：$qvB=m\\frac{v^2}{r}$，得 $r=\\frac{mv}{qB}=\\frac{${v.v}}{${v.B}}\\,\\mathrm{m}=${value}\\,\\mathrm{m}$。`,
    hint: '洛伦兹力提供向心力，半径 $r=mv/(qB)$。',
    mistake: '把半径写成 $qB/(mv)$，或把速度平方代入半径公式。',
  },
  {
    lessonId: 'induction-ac',
    stem: (v) =>
      `长为 $L=${v.L}\\,\\mathrm{m}$ 的导体棒在磁感应强度 $B=${v.B}\\,\\mathrm{T}$ 的匀强磁场中以速度 $v=${v.v}\\,\\mathrm{m/s}$ 沿垂直磁场、垂直棒的方向运动。求导体棒两端产生的感应电动势。`,
    vars: (i) => ({ B: 0.2 + 0.1 * i, L: 0.5 + 0.1 * (i % 3), v: 2 + 0.5 * i }),
    value: (v) => v.B * v.L * v.v,
    unit: 'V',
    distractors: (_v, value) => [value * 0.5, value * 2, value + 1],
    solution: (v, value) => `导体棒垂直切割磁感线，$E=BLv=${v.B}\\times ${v.L}\\times ${v.v}\\,\\mathrm{V}=${value}\\,\\mathrm{V}$。`,
    hint: '切割磁感线的感应电动势 $E=BLv$，要求 $B、L、v$ 两两垂直。',
    mistake: '把 $E=BLv$ 写成 $E=BL/v$，或忽略导体棒长度。',
  },
];

const multiSpecs: MultiSpec[] = [
  {
    lessonId: 'magnetic-field',
    stem: (v) =>
      `电荷量为 $q=1.0\\times 10^{-6}\\,\\mathrm{C}$、质量为 $m=1.0\\times 10^{-6}\\,\\mathrm{kg}$ 的带电粒子以速度 $v=${v.v}\\,\\mathrm{m/s}$ 垂直射入磁感应强度 $B=${v.B}\\,\\mathrm{T}$ 的匀强磁场，不计重力。下列说法正确的是（　　）`,
    vars: (i) => ({ v: 100 + 10 * i, B: 0.2 + 0.05 * (i % 4) }),
    statements: (v) => {
      const r = v.v / v.B;
      const T = (2 * Math.PI) / v.B;
      return [
        { text: '粒子在磁场中做匀速圆周运动，洛伦兹力提供向心力', correct: true },
        { text: `粒子做圆周运动的半径为 $${fmt(r)}\\,\\mathrm{m}$`, correct: true },
        { text: `粒子做圆周运动的周期为 $${fmt(T)}\\,\\mathrm{s}$`, correct: true },
        { text: '洛伦兹力对粒子做正功，使粒子的动能不断增大', correct: false },
      ];
    },
    solution: (v) => {
      const r = v.v / v.B;
      const T = (2 * Math.PI) / v.B;
      return `粒子速度与磁场垂直，洛伦兹力始终垂直于速度并提供向心力，粒子做匀速圆周运动，A 正确。由 $qvB=m\\frac{v^2}{r}$，且 $m=q=1.0\\times 10^{-6}$，得 $r=\\frac{mv}{qB}=\\frac{v}{B}=${fmt(r)}\\,\\mathrm{m}$，B 正确。周期 $T=\\frac{2\\pi m}{qB}=\\frac{2\\pi}{B}=${fmt(T)}\\,\\mathrm{s}$，C 正确。洛伦兹力始终与速度垂直，不做功，粒子动能不变，D 错误。`;
    },
    hint: '洛伦兹力提供向心力，半径 $r=mv/(qB)$、周期 $T=2\\pi m/(qB)$；洛伦兹力不做功。',
    mistake: '误以为洛伦兹力能改变动能，或把半径、周期公式中的 $B$ 写反。',
  },
  {
    lessonId: 'induction-ac',
    stem: (v) =>
      `理想变压器原线圈匝数 $n_1=${v.n1}$，副线圈匝数 $n_2=${v.n2}$，原线圈两端电压 $U_1=220\\,\\mathrm{V}$。下列说法正确的是（　　）`,
    vars: (i) => ({ n1: 100 + 10 * i, n2: 50 + 5 * (i % 5) }),
    statements: (v) => {
      const U2 = (220 * v.n2) / v.n1;
      return [
        { text: `副线圈两端电压为 $${U2}\\,\\mathrm{V}$`, correct: true },
        { text: '理想变压器的输入功率等于输出功率', correct: true },
        { text: '交变电流的有效值大小等于最大值', correct: false },
        { text: '远距离输电时提高输电电压会增加输电线上的功率损失', correct: false },
      ];
    },
    solution: (v) => {
      const U2 = (220 * v.n2) / v.n1;
      return `由 $\\frac{U_1}{U_2}=\\frac{n_1}{n_2}$ 得 $U_2=${U2}\\,\\mathrm{V}$，A 正确。理想变压器无能量损失，输入功率等于输出功率，B 正确。有效值等于最大值除以 $\\sqrt2$，C 错误。提高输电电压可减小输电电流，从而减小线损，D 错误。`;
    },
    hint: '理想变压器电压比等于匝数比；有效值与最大值的关系是 $\\sqrt2$ 倍。',
    mistake: '把电压比写成匝数反比，或认为提高输电电压会增加线损。',
  },
];

const solveSpecs: SolveSpec[] = [
  {
    lessonId: 'induction-ac',
    stem: (v) =>
      `水平光滑导轨处于竖直向下的匀强磁场中，磁感应强度 $B=${v.B}\\,\\mathrm{T}$。导体棒长 $L=${v.L}\\,\\mathrm{m}$，电阻 $r=${v.r}\\,\\Omega$，以速度 $v=${v.v}\\,\\mathrm{m/s}$ 向右匀速运动，外电阻 $R=${v.R}\\,\\Omega$。导轨电阻不计。求：`,
    vars: (i) => ({ B: 0.5 + 0.1 * i, L: 0.4 + 0.1 * (i % 3), v: 2 + 0.5 * i, R: 1 + 0.5 * (i % 4), r: 0.5 }),
    steps: [
      {
        ask: '导体棒产生的感应电动势',
        value: (v) => v.B * v.L * v.v,
        unit: 'V',
        solution: (v, value) => `$E=BLv=${v.B}\\times ${v.L}\\times ${v.v}\\,\\mathrm{V}=${value}\\,\\mathrm{V}$。`,
      },
      {
        ask: '回路中的感应电流',
        value: (v) => (v.B * v.L * v.v) / (v.R + v.r),
        unit: 'A',
        solution: (_v, value) => `由闭合电路欧姆定律 $I=\\frac{E}{R+r}=${value}\\,\\mathrm{A}$。`,
      },
      {
        ask: '导体棒所受安培力的大小',
        value: (v) => (v.B * v.B * v.L * v.L * v.v) / (v.R + v.r),
        unit: 'N',
        solution: (_v, value) => `安培力 $F=BIL=${value}\\,\\mathrm{N}$。`,
      },
    ],
    hint: '先求感应电动势，再求感应电流和安培力；注意导体棒电阻是内阻。',
    mistake: '把导体棒电阻漏掉，或把安培力写成 $BIL$ 时用错电流。',
  },
  {
    lessonId: 'magnetic-field',
    stem: (v) =>
      `电荷量 $q=1.0\\times 10^{-6}\\,\\mathrm{C}$、质量 $m=1.0\\times 10^{-6}\\,\\mathrm{kg}$ 的带电粒子以速度 $v=${v.v}\\,\\mathrm{m/s}$ 垂直射入磁感应强度 $B=${v.B}\\,\\mathrm{T}$ 的匀强磁场。不计重力。求：`,
    vars: (i) => ({ v: 100 + 10 * i, B: 0.1 + 0.05 * (i % 4) }),
    steps: [
      {
        ask: '粒子做圆周运动的半径',
        value: (v) => v.v / v.B,
        unit: 'm',
        solution: (_v, value) => `由 $qvB=m\\frac{v^2}{r}$ 得 $r=\\frac{mv}{qB}=${value}\\,\\mathrm{m}$。`,
      },
      {
        ask: '粒子做圆周运动的周期',
        value: (v) => (2 * Math.PI) / v.B,
        unit: 's',
        solution: (_v, value) => `周期 $T=\\frac{2\\pi m}{qB}=\\frac{2\\pi}{B}=${value}\\,\\mathrm{s}$。`,
      },
      {
        ask: '粒子运动半个圆周所用的时间',
        value: (v) => Math.PI / v.B,
        unit: 's',
        solution: (_v, value) => `半个周期 $t=\\frac{T}{2}=\\frac{\\pi}{B}=${value}\\,\\mathrm{s}$。`,
      },
    ],
    hint: '半径由洛伦兹力提供向心力求得，周期 $T=2\\pi m/(qB)$。',
    mistake: '把周期写成 $2\\pi r/v$ 后代入错误半径，或把半圆时间写成周期的两倍。',
  },
  {
    lessonId: 'induction-ac',
    stem: (v) =>
      `理想变压器原线圈匝数 $n_1=${v.n1}$，副线圈匝数 $n_2=${v.n2}$，原线圈输入电压 $U_1=220\\,\\mathrm{V}$，输入功率 $P=${v.P}\\,\\mathrm{W}$。副线圈接远距离输电线，输电线总电阻 $R=${v.R}\\,\\Omega$。求：`,
    vars: (i) => ({ n1: 100 + 10 * i, n2: 50 + 5 * i, P: 1000 + 100 * i, R: 2 + 0.5 * (i % 3) }),
    steps: [
      {
        ask: '副线圈的输出电压',
        value: (v) => (220 * v.n2) / v.n1,
        unit: 'V',
        solution: (_v, value) => `由 $\\frac{U_1}{U_2}=\\frac{n_1}{n_2}$ 得 $U_2=${value}\\,\\mathrm{V}$。`,
      },
      {
        ask: '输电线中的电流',
        value: (v) => v.P / ((220 * v.n2) / v.n1),
        unit: 'A',
        solution: (_v, value) => `理想变压器输出功率等于输入功率，$I=\\frac{P}{U_2}=${value}\\,\\mathrm{A}$。`,
      },
      {
        ask: '输电线上损失的功率',
        value: (v) => (v.P / ((220 * v.n2) / v.n1)) ** 2 * v.R,
        unit: 'W',
        solution: (_v, value) => `线损功率 $P_{\\text{损}}=I^2R=${value}\\,\\mathrm{W}$。`,
      },
    ],
    hint: '变压器先变电压，输电线电流由功率除以电压求得，线损用 $I^2R$。',
    mistake: '把输入功率除以原线圈电压当作输电线电流，或把线损写成 $U^2/R$。',
  },
  {
    lessonId: 'induction-ac',
    stem: (v) =>
      `一正弦交变电流的电流最大值为 $I_m=${v.Im}\\,\\mathrm{A}$，频率为 $50\\,\\mathrm{Hz}$，通过阻值 $R=${v.R}\\,\\Omega$ 的电阻。求：`,
    vars: (i) => ({ Im: 2 + 0.5 * i, R: 10 + 2 * i }),
    steps: [
      {
        ask: '该交变电流的有效值',
        value: (v) => v.Im / Math.sqrt(2),
        unit: 'A',
        solution: (_v, value) => `正弦交变电流有效值 $I=\\frac{I_m}{\\sqrt2}=${value}\\,\\mathrm{A}$。`,
      },
      {
        ask: '电阻消耗的平均功率',
        value: (v) => ((v.Im / Math.sqrt(2)) ** 2) * v.R,
        unit: 'W',
        solution: (_v, value) => `平均功率 $P=I^2R=${value}\\,\\mathrm{W}$。`,
      },
      {
        ask: '该交变电流的周期',
        value: () => 0.02,
        unit: 's',
        solution: () => `周期 $T=\\frac1f=\\frac1{50}\\,\\mathrm{s}=0.02\\,\\mathrm{s}$。`,
      },
    ],
    hint: '正弦交流电的有效值是最大值的 $1/\\sqrt2$，功率用有效值计算。',
    mistake: '直接用最大值计算功率，或把频率当成周期。',
  },
];

export const magnetismGeneratedQuestions: Question[] = generateModuleQuestions({
  moduleId: 'magnetism',
  startId: 25,
  numericSpecs,
  multiSpecs,
  solveSpecs,
  solveCounts: [11, 11, 11, 10],
  solveScores: [...Array(15).fill(10), ...Array(14).fill(12), ...Array(14).fill(16)],
  singleTiers: STANDARD_SINGLE_TIERS,
  fillTiers: STANDARD_FILL_TIERS,
  multiTiers: STANDARD_MULTI_TIERS,
  solveTiers: STANDARD_SOLVE_TIERS,
});
