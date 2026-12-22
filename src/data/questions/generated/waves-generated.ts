import type { Question } from '../../types';
import {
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
    lessonId: 'vibration-waves',
    stem: (v) =>
      `一列简谐横波的波长为 $\\lambda=${v.lambda}\\,\\mathrm{m}$，频率为 $f=${v.f}\\,\\mathrm{Hz}$。求该波的传播速度。`,
    vars: (i) => ({ lambda: 0.5 + 0.2 * i, f: 2 + 0.5 * i }),
    value: (v) => v.lambda * v.f,
    unit: 'm/s',
    distractors: (_v, value) => [value * 0.5, value * 2, value + 2],
    solution: (v, value) => `波速 $v=\\lambda f=${v.lambda}\\times ${v.f}\\,\\mathrm{m/s}=${value}\\,\\mathrm{m/s}$。`,
    hint: '波速等于波长与频率的乘积，频率由波源决定。',
    mistake: '把波速写成 $\\lambda/f$，或把频率当成周期。',
  },
  {
    lessonId: 'optics-light',
    stem: (v) =>
      `某种单色光在真空中传播速度为 $c=3.0\\times 10^8\\,\\mathrm{m/s}$，该介质对这种光的折射率为 $n=${v.n}$。求光在该介质中的传播速度。`,
    vars: (i) => ({ n: 1.5 + 0.1 * i }),
    value: (v) => 3e8 / v.n,
    unit: 'm/s',
    distractors: (_v, value) => [value * 0.5, value * 2, value + 1e8],
    solution: (v, value) => `折射率 $n=\\frac{c}{v}$，故 $v=\\frac{c}{n}=\\frac{3.0\\times 10^8}{${v.n}}\\,\\mathrm{m/s}=${value}\\,\\mathrm{m/s}$。`,
    hint: '光在介质中的速度等于真空中光速除以折射率。',
    mistake: '把折射率关系写成 $n=cv$，或把光速与频率的公式混用。',
  },
  {
    lessonId: 'vibration-waves',
    stem: (v) =>
      `一列简谐波的频率为 $f=${v.f}\\,\\mathrm{Hz}$。求该波的周期。`,
    vars: (i) => ({ f: 2 + 0.5 * i }),
    value: (v) => 1 / v.f,
    unit: 's',
    distractors: (_v, value) => [value * 0.5, value * 2, value + 1],
    solution: (v, value) => `周期 $T=\\frac1f=\\frac{1}{${v.f}}\\,\\mathrm{s}=${value}\\,\\mathrm{s}$。`,
    hint: '频率与周期互为倒数。',
    mistake: '把周期写成 $T=f$，或写成 $2\\pi/f$。',
  },
];

const multiSpecs: MultiSpec[] = [
  {
    lessonId: 'vibration-waves',
    stem: (v) =>
      `一列简谐横波的波长为 $\\lambda=${v.lambda}\\,\\mathrm{m}$，频率为 $f=${v.f}\\,\\mathrm{Hz}$。下列说法正确的是（　　）`,
    vars: (i) => ({ lambda: 0.5 + 0.2 * i, f: 2 + 0.5 * i }),
    statements: (v) => [
      { text: `该波的波速为 $${v.lambda * v.f}\\,\\mathrm{m/s}$`, correct: true },
      { text: `该波的周期为 $${1 / v.f}\\,\\mathrm{s}$`, correct: true },
      { text: '该波的频率由波速决定', correct: false },
      { text: '该波在不同介质中传播时频率会改变', correct: false },
    ],
    solution: (v) =>
      `波速 $v=\\lambda f=${v.lambda * v.f}\\,\\mathrm{m/s}$，A 正确。周期 $T=1/f=${1 / v.f}\\,\\mathrm{s}$，B 正确。频率由波源决定，与波速、介质无关，C、D 错误。`,
    hint: '频率由波源决定；波速由介质决定；波速等于波长乘频率。',
    mistake: '认为频率随波速变化，或把周期写成 $2\\pi/f$。',
  },
  {
    lessonId: 'optics-light',
    stem: (v) =>
      `一束单色光从空气射入折射率为 $n=${v.n}$ 的介质。下列说法正确的是（　　）`,
    vars: (i) => ({ n: 1.5 + 0.1 * i }),
    statements: (v) => [
      { text: `光在该介质中的传播速度为 $${3e8 / v.n}\\,\\mathrm{m/s}$`, correct: true },
      { text: '光从空气进入介质后频率不变', correct: true },
      { text: '光从空气进入介质后波长变大', correct: false },
      { text: `该介质对空气发生全反射的临界角满足 $\\sin C=${v.n}$`, correct: false },
    ],
    solution: (v) =>
      `由 $n=c/v$ 得 $v=c/n=${3e8 / v.n}\\,\\mathrm{m/s}$，A 正确。折射不改变频率，B 正确。由 $v=\\lambda f$，速度变小、频率不变，波长变小，C 错误。全反射临界角满足 $\\sin C=1/n$，D 错误。`,
    hint: '光进入介质后频率不变、速度变小、波长变短；全反射条件是从光密到光疏。',
    mistake: '把临界角条件写成 $\\sin C=n$，或认为折射会改变频率。',
  },
];

const solveSpecs: SolveSpec[] = [
  {
    lessonId: 'vibration-waves',
    stem: (v) =>
      `一列简谐横波的波速为 $v=${v.v}\\,\\mathrm{m/s}$，频率为 $f=${v.f}\\,\\mathrm{Hz}$，振幅为 $A=${v.A}\\,\\mathrm{m}$。求：`,
    vars: (i) => ({ v: 10 + 2 * i, f: 2 + 0.5 * i, A: 0.1 + 0.02 * i }),
    steps: [
      {
        ask: '该波的波长',
        value: (v) => v.v / v.f,
        unit: 'm',
        solution: (_v, value) => `由 $v=\\lambda f$ 得 $\\lambda=\\frac{v}{f}=${value}\\,\\mathrm{m}$。`,
      },
      {
        ask: '该波的周期',
        value: (v) => 1 / v.f,
        unit: 's',
        solution: (_v, value) => `周期 $T=\\frac1f=${value}\\,\\mathrm{s}$。`,
      },
      {
        ask: '质点从平衡位置到最大位移所需的最短时间',
        value: (v) => 1 / (4 * v.f),
        unit: 's',
        solution: (_v, value) => `从平衡位置到最大位移经过四分之一周期：$t=\\frac{T}{4}=${value}\\,\\mathrm{s}$。`,
      },
    ],
    hint: '波速等于波长乘频率；平衡位置到最大位移对应四分之一周期。',
    mistake: '把波长写成 $vf$，或把四分之一周期写成半个周期。',
  },
  {
    lessonId: 'optics-light',
    stem: (v) =>
      `在双缝干涉实验中，双缝间距 $d=${v.d}\\,\\mathrm{m}$，双缝到光屏的距离 $L=${v.L}\\,\\mathrm{m}$，所用单色光波长 $\\lambda=${v.lambda}\\,\\mathrm{m}$。求：`,
    vars: (i) => ({
      d: (0.2 + 0.02 * (i % 5)) * 1e-3,
      L: 1 + 0.1 * i,
      lambda: (500 + 20 * i) * 1e-9,
    }),
    steps: [
      {
        ask: '相邻两条亮条纹的间距',
        value: (v) => (v.L * v.lambda) / v.d,
        unit: 'm',
        solution: (_v, value) => `条纹间距 $\\Delta x=\\frac{L\\lambda}{d}=${value}\\,\\mathrm{m}$。`,
      },
      {
        ask: '若把整个装置浸入折射率为 $4/3$ 的水中，条纹间距变为多少',
        value: (v) => ((v.L * v.lambda) / v.d) / (4 / 3),
        unit: 'm',
        solution: (_v, value) => `水中波长变为 $\\lambda\'=\\lambda/n$，条纹间距 $\\Delta x\'=\\frac{\\Delta x}{n}=${value}\\,\\mathrm{m}$。`,
      },
    ],
    hint: '双缝干涉条纹间距 $\\Delta x=L\\lambda/d$；进入介质后波长变为 $\\lambda/n$。',
    mistake: '把 $d$ 与 $L$ 位置写反，或认为进入水中波长变长。',
  },
  {
    lessonId: 'optics-light',
    stem: (v) =>
      `某种玻璃的折射率 $n=${v.n}$，真空中光速 $c=3.0\\times 10^8\\,\\mathrm{m/s}$。求：`,
    vars: (i) => ({ n: 1.5 + 0.1 * i }),
    steps: [
      {
        ask: '光在该玻璃中的传播速度',
        value: (v) => 3e8 / v.n,
        unit: 'm/s',
        solution: (_v, value) => `$v=\\frac{c}{n}=${value}\\,\\mathrm{m/s}$。`,
      },
      {
        ask: '光从玻璃射向空气时发生全反射的临界角正弦值',
        value: (v) => 1 / v.n,
        unit: '',
        solution: (_v, value) => `由 $\\sin C=\\frac1n=${value}$。`,
      },
    ],
    hint: '折射率 $n=c/v$；全反射临界角满足 $\\sin C=1/n$。',
    mistake: '把临界角条件写成 $\\sin C=n$，或把光从玻璃射向空气的方向判断反。',
  },
  {
    lessonId: 'vibration-waves',
    stem: (v) =>
      `用波长为 $\\lambda=${v.lambda}\\,\\mathrm{m}$ 的单色光垂直照射折射率 $n=${v.n}$ 的薄膜，观测反射光干涉。求：`,
    vars: (i) => ({ lambda: (600 + 10 * i) * 1e-9, n: 1.5 }),
    steps: [
      {
        ask: '光在薄膜中的波长',
        value: (v) => v.lambda / v.n,
        unit: 'm',
        solution: (_v, value) => `薄膜中波长 $\\lambda_n=\\frac{\\lambda}{n}=${value}\\,\\mathrm{m}$。`,
      },
      {
        ask: '反射光干涉出现暗纹所需的最小薄膜厚度',
        value: (v) => v.lambda / (4 * v.n),
        unit: 'm',
        solution: (_v, value) => `反射光相消条件 $2nd=\\frac{\\lambda}{2}$，最小厚度 $d=\\frac{\\lambda}{4n}=${value}\\,\\mathrm{m}$。`,
      },
      {
        ask: '出现第二条暗纹（$k=2$）时的薄膜厚度',
        value: (v) => (3 * v.lambda) / (4 * v.n),
        unit: 'm',
        solution: (_v, value) => `暗纹条件 $2nd=(2k-1)\\frac{\\lambda}{2}$，$k=2$ 时 $d=\\frac{3\\lambda}{4n}=${value}\\,\\mathrm{m}$。`,
      },
    ],
    hint: '薄膜干涉中光程差 $2nd$；反射光暗纹条件为 $2nd=(2k-1)\\lambda/2$。',
    mistake: '漏掉薄膜中波长变为 $\\lambda/n$，或把明纹与暗纹条件混用。',
  },
];

export const wavesGeneratedQuestions: Question[] = generateModuleQuestions({
  moduleId: 'waves-optics',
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
