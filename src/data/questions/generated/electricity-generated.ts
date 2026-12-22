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
    lessonId: 'electric-field',
    stem: (v) =>
      `匀强电场中，A、B 两点沿电场方向的距离为 $d=${v.d}\\,\\mathrm{m}$，两点间的电势差为 $U=${v.U}\\,\\mathrm{V}$。求该匀强电场的电场强度大小。`,
    vars: (i) => ({ U: 100 + 20 * i, d: 0.1 + 0.05 * (i % 4) }),
    value: (v) => v.U / v.d,
    unit: 'V/m',
    distractors: (_v, value) => [value * 0.5, value * 2, value + 100],
    solution: (v, value) => `匀强电场中 $E=\\frac{U}{d}=\\frac{${v.U}}{${v.d}}\\,\\mathrm{V/m}=${value}\\,\\mathrm{V/m}$。`,
    hint: '匀强电场中电场强度与电势差的关系是 $E=U/d$，$d$ 是沿电场方向的距离。',
    mistake: '把 $d$ 取成两点间的任意距离，或把公式写成 $E=Ud$。',
  },
  {
    lessonId: 'circuits-dynamic',
    stem: (v) =>
      `一段电阻为 $R=${v.R}\\,\\Omega$ 的导体两端加上 $U=${v.U}\\,\\mathrm{V}$ 的电压。求通过导体的电流。`,
    vars: (i) => ({ U: 6 + i, R: 2 + (i % 5) }),
    value: (v) => v.U / v.R,
    unit: 'A',
    distractors: (_v, value) => [value * 0.5, value * 2, value + 1],
    solution: (v, value) => `由欧姆定律 $I=\\frac{U}{R}=\\frac{${v.U}}{${v.R}}\\,\\mathrm{A}=${value}\\,\\mathrm{A}$。`,
    hint: '欧姆定律适用于纯电阻电路，电流等于电压除以电阻。',
    mistake: '把欧姆定律写成 $I=UR$，或忘记单位换算。',
  },
  {
    lessonId: 'electric-field',
    stem: (v) =>
      `一个电容为 $C=${v.C}\\,\\mu\\mathrm{F}$ 的电容器两端电压为 $U=${v.U}\\,\\mathrm{V}$。求电容器所带的电荷量。`,
    vars: (i) => ({ C: 2 + i, U: 10 + 2 * i }),
    value: (v) => v.C * v.U,
    unit: '\\mu C',
    distractors: (_v, value) => [value * 0.5, value * 2, value + 10],
    solution: (v, value) => `由 $Q=CU$，且 $C$ 以 $\\mu\\mathrm{F}$ 为单位、$U$ 以 $\\mathrm{V}$ 为单位，得 $Q=${v.C}\\times ${v.U}\\,\\mu\\mathrm{C}=${value}\\,\\mu\\mathrm{C}$。`,
    hint: '电容器的电荷量等于电容与电压的乘积，注意单位对应。',
    mistake: '把 $Q=CU$ 写成 $Q=C/U$，或忽略微法到法的换算。',
  },
];

const multiSpecs: MultiSpec[] = [
  {
    lessonId: 'electric-field',
    stem: (v) =>
      `在匀强电场中，沿电场线方向有 A、B 两点，距离 $d=${v.d}\\,\\mathrm{m}$，A、B 间电势差 $U=${v.U}\\,\\mathrm{V}$。下列说法正确的是（　　）`,
    vars: (i) => ({ d: 0.2 + 0.05 * (i % 5), U: 60 + 10 * i }),
    statements: (v) => {
      const E = v.U / v.d;
      const W = 2e-6 * v.U;
      return [
        { text: `该匀强电场的电场强度大小为 $${fmt(E)}\\,\\mathrm{V/m}$`, correct: true },
        {
          text: `将电荷量 $q=2.0\\times 10^{-6}\\,\\mathrm{C}$ 的正电荷从 A 移到 B，电场力做功为 $${fmt(W)}\\,\\mathrm{J}$`,
          correct: true,
        },
        { text: '沿电场线方向从 A 到 B，电势逐渐升高', correct: false },
        { text: '将负电荷从 A 移到 B，其电势能减少', correct: false },
      ];
    },
    solution: (v) => {
      const E = v.U / v.d;
      const W = 2e-6 * v.U;
      return `匀强电场中 $E=\\frac{U}{d}=\\frac{${v.U}}{${v.d}}\\,\\mathrm{V/m}=${fmt(E)}\\,\\mathrm{V/m}$，A 正确。正电荷沿电场线方向移动，电场力做正功 $W=qU=${fmt(W)}\\,\\mathrm{J}$，B 正确。沿电场线方向电势降低，C 错误。负电荷沿电场线方向移动时电场力做负功，电势能增加，D 错误。`;
    },
    hint: '匀强电场中 $E=U/d$；正电荷沿电场线方向移动，电势降低、电势能减小。',
    mistake: '把电场强度写成 $E=Ud$，或把负电荷电势能的变化方向判断反。',
  },
  {
    lessonId: 'circuits-dynamic',
    stem: (v) =>
      `电源电动势为 $E=${v.E}\\,\\mathrm{V}$，内阻为 $r=${v.r}\\,\\Omega$，外电路接有可变电阻 $R$。下列说法正确的是（　　）`,
    vars: (i) => ({ E: 6 + 0.5 * i, r: 0.5 + 0.1 * (i % 5) }),
    statements: (v) => [
      { text: '外电阻增大时，路端电压增大', correct: true },
      { text: '外电阻增大时，总电流减小', correct: true },
      { text: `外电路短路时，通过电源的电流为 $${fmt(v.E / v.r)}\\,\\mathrm{A}$`, correct: true },
      { text: '外电阻增大时，电源内阻消耗的功率一定增大', correct: false },
    ],
    solution: (v) =>
      `由闭合电路欧姆定律 $I=\\frac{E}{R+r}$，外电阻 $R$ 增大时总电流减小，B 正确。路端电压 $U=E-Ir$，电流减小则 $U$ 增大，A 正确。外电路短路时 $I_{\\text{短}}=\\frac{E}{r}=${fmt(v.E / v.r)}\\,\\mathrm{A}$，C 正确。内阻消耗功率 $P_r=I^2r$，随电流减小而减小，D 错误。`,
    hint: '抓住 $I=E/(R+r)$ 与 $U=E-Ir$ 两个关系判断动态变化；短路电流为 $E/r$。',
    mistake: '认为外电阻增大时电流增大，或把路端电压与电动势始终等同。',
  },
];

const solveSpecs: SolveSpec[] = [
  {
    lessonId: 'electric-field',
    stem: (v) =>
      `质量 $m=${v.m}\\,\\mathrm{kg}$、电荷量 $q=${v.q}\\,\\mathrm{C}$ 的带电粒子从静止开始经过电压 $U=${v.U}\\,\\mathrm{V}$ 加速。不计重力。求：`,
    vars: (i) => ({ m: 1e-3, q: 1e-6, U: 100 + 50 * i }),
    steps: [
      {
        ask: '电场力对粒子做的功',
        value: (v) => v.q * v.U,
        unit: 'J',
        solution: (_v, value) => `电场力做功 $W=qU=${value}\\,\\mathrm{J}$。`,
      },
      {
        ask: '粒子加速后的速度大小',
        value: (v) => Math.sqrt((2 * v.q * v.U) / v.m),
        unit: 'm/s',
        solution: (_v, value) => `由动能定理 $qU=\\frac12mv^2$，得 $v=\\sqrt{\\frac{2qU}{m}}=${value}\\,\\mathrm{m/s}$。`,
      },
    ],
    hint: '电场力做功等于电荷量与电势差的乘积，再用动能定理求速度。',
    mistake: '把电场力做功写成 $q/U$，或忘记动能中的 $\\frac12$。',
  },
  {
    lessonId: 'electric-field',
    stem: (v) =>
      `质量 $m=${v.m}\\,\\mathrm{kg}$、电荷量 $q=${v.q}\\,\\mathrm{C}$ 的带电粒子以速度 $v_0=${v.v0}\\,\\mathrm{m/s}$ 垂直电场方向射入平行板电容器。板间电压为 $U=${v.U}\\,\\mathrm{V}$，板间距离为 $d=${v.d}\\,\\mathrm{m}$，板长为 $L=${v.L}\\,\\mathrm{m}$。不计重力。求：`,
    vars: (i) => ({ m: 1e-3, q: 1e-6, v0: 100 + 20 * i, U: 100 + 20 * i, d: 0.1 + 0.05 * (i % 3), L: 0.2 }),
    steps: [
      {
        ask: '板间匀强电场的电场强度大小',
        value: (v) => v.U / v.d,
        unit: 'V/m',
        solution: (_v, value) => `板间场强 $E=\\frac{U}{d}=${value}\\,\\mathrm{V/m}$。`,
      },
      {
        ask: '粒子在电场中运动的加速度大小',
        value: (v) => (v.q * v.U) / (v.m * v.d),
        unit: 'm/s^2',
        solution: (_v, value) => `电场力 $F=qE$，加速度 $a=\\frac{qU}{md}=${value}\\,\\mathrm{m/s^2}$。`,
      },
      {
        ask: '粒子射出电场时的侧移量',
        value: (v) => 0.5 * ((v.q * v.U) / (v.m * v.d)) * (v.L / v.v0) ** 2,
        unit: 'm',
        solution: (v, value) =>
          `粒子在板间运动时间 $t=\\frac{L}{v_0}=${v.L / v.v0}\\,\\mathrm{s}$，侧移 $y=\\frac12at^2=${value}\\,\\mathrm{m}$。`,
      },
    ],
    hint: '垂直电场方向匀速，沿电场方向匀加速，按类平抛处理。',
    mistake: '把板长方向也当作匀加速，或把加速度写成 $qE/m$ 时漏掉 $E=U/d$。',
  },
  {
    lessonId: 'circuits-dynamic',
    stem: (v) =>
      `电源电动势 $E=${v.E}\\,\\mathrm{V}$，内阻 $r=${v.r}\\,\\Omega$，外电路接有阻值 $R=${v.R}\\,\\Omega$ 的电阻。求：`,
    vars: (i) => ({ E: 12 + 2 * i, r: 0.5 + 0.1 * (i % 5), R: 4 + 2 * (i % 4) }),
    steps: [
      {
        ask: '电路中的电流',
        value: (v) => v.E / (v.R + v.r),
        unit: 'A',
        solution: (_v, value) => `由闭合电路欧姆定律 $I=\\frac{E}{R+r}=${value}\\,\\mathrm{A}$。`,
      },
      {
        ask: '路端电压',
        value: (v) => v.E - (v.E / (v.R + v.r)) * v.r,
        unit: 'V',
        solution: (_v, value) => `路端电压 $U=E-Ir=${value}\\,\\mathrm{V}$。`,
      },
      {
        ask: '电阻 $R$ 消耗的电功率',
        value: (v) => (v.E / (v.R + v.r)) ** 2 * v.R,
        unit: 'W',
        solution: (_v, value) => `电阻功率 $P=I^2R=${value}\\,\\mathrm{W}$。`,
      },
    ],
    hint: '先由闭合电路欧姆定律求电流，再求路端电压和电阻功率。',
    mistake: '把路端电压写成 $IR$ 时用错电流，或把电源内阻消耗的功率算进外电路。',
  },
  {
    lessonId: 'circuits-dynamic',
    stem: (v) =>
      `电阻 $R_1=${v.R1}\\,\\Omega$ 与并联的 $R_2=${v.R2}\\,\\Omega$、$R_3=${v.R3}\\,\\Omega$ 串联后接在电压 $U=${v.U}\\,\\mathrm{V}$ 的电源两端。求：`,
    vars: (i) => ({ R1: 2 + (i % 4), R2: 3 + (i % 4), R3: 4 + (i % 4), U: 12 + 2 * i }),
    steps: [
      {
        ask: '$R_2$ 与 $R_3$ 并联后的等效电阻',
        value: (v) => (v.R2 * v.R3) / (v.R2 + v.R3),
        unit: '\\Omega',
        solution: (_v, value) => `并联电阻 $R_{23}=\\frac{R_2R_3}{R_2+R_3}=${value}\\,\\Omega$。`,
      },
      {
        ask: '整个电路的总电阻',
        value: (v) => v.R1 + (v.R2 * v.R3) / (v.R2 + v.R3),
        unit: '\\Omega',
        solution: (_v, value) => `总电阻 $R=R_1+R_{23}=${value}\\,\\Omega$。`,
      },
      {
        ask: '通过 $R_1$ 的电流',
        value: (v) => v.U / (v.R1 + (v.R2 * v.R3) / (v.R2 + v.R3)),
        unit: 'A',
        solution: (_v, value) => `干路电流 $I=\\frac{U}{R}=${value}\\,\\mathrm{A}$，即通过 $R_1$ 的电流。`,
      },
    ],
    hint: '先算并联部分等效电阻，再与串联电阻相加求总电阻。',
    mistake: '把并联电阻直接相加，或把干路电流当成支路电流。',
  },
];

export const electricityGeneratedQuestions: Question[] = generateModuleQuestions({
  moduleId: 'electricity',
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
