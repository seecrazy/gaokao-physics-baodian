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
    lessonId: 'gas-thermo',
    stem: (v) =>
      `一定质量的理想气体，初态压强 $p_1=${v.p1}\\,\\mathrm{atm}$、体积 $V_1=${v.V1}\\,\\mathrm{L}$、温度 $T_1=300\\,\\mathrm{K}$。保持质量不变，末态体积 $V_2=${v.V2}\\,\\mathrm{L}$、温度 $T_2=350\\,\\mathrm{K}$。求末态压强。`,
    vars: (i) => ({ p1: 1 + 0.1 * i, V1: 2 + 0.1 * i, V2: 3 + 0.1 * i }),
    value: (v) => (v.p1 * v.V1 * 350) / (300 * v.V2),
    unit: 'atm',
    distractors: (_v, value) => [value * 0.5, value * 2, value + 1],
    solution: (_v, value) =>
      `由理想气体状态方程 $\\frac{p_1V_1}{T_1}=\\frac{p_2V_2}{T_2}$，得 $p_2=\\frac{p_1V_1T_2}{T_1V_2}=${value}\\,\\mathrm{atm}$。`,
    hint: '一定质量理想气体满足 $pV/T$ 为常量。',
    mistake: '把温度用摄氏度代入，或把 $V_1$、$V_2$ 的位置写反。',
  },
  {
    lessonId: 'gas-thermo',
    stem: (v) =>
      `一定质量的理想气体吸收热量 $Q=${v.Q}\\,\\mathrm{J}$，同时对外做功 $W=${v.W}\\,\\mathrm{J}$。求气体内能的变化量。`,
    vars: (i) => ({ Q: 100 + 10 * i, W: 20 + 2 * i }),
    value: (v) => v.Q - v.W,
    unit: 'J',
    distractors: (_v, value) => [value * 0.5, value * 2, value + 20],
    solution: (v, value) => `由热力学第一定律 $\\Delta U=Q-W=${v.Q}-${v.W}\\,\\mathrm{J}=${value}\\,\\mathrm{J}$。`,
    hint: '热力学第一定律中，吸热为正，对外做功为正。',
    mistake: '把对外做功也取正号后相加，或把 $Q$ 与 $W$ 的位置写反。',
  },
  {
    lessonId: 'quantum-nuclear',
    stem: (v) =>
      `用能量为 $E=${v.E}\\,\\mathrm{eV}$ 的光子照射逸出功为 $W_0=2.0\\,\\mathrm{eV}$ 的金属。求逸出光电子的最大初动能。`,
    vars: (i) => ({ E: 2.5 + 0.1 * i }),
    value: (v) => v.E - 2.0,
    unit: 'eV',
    distractors: (_v, value) => [value * 0.5, value * 2, value + 1],
    solution: (v, value) => `由光电效应方程 $E_k=E-W_0=${v.E}-2.0\\,\\mathrm{eV}=${value}\\,\\mathrm{eV}$。`,
    hint: '光电效应方程 $E_k=h\\nu-W_0$，入射光子能量必须大于逸出功。',
    mistake: '把逸出功加在光子能量上，或忘记只有能量差才是最大初动能。',
  },
];

const multiSpecs: MultiSpec[] = [
  {
    lessonId: 'gas-thermo',
    stem: (v) =>
      `一定质量的理想气体吸收热量 $Q=${v.Q}\\,\\mathrm{J}$，同时对外做功 $W=${v.W}\\,\\mathrm{J}$。下列说法正确的是（　　）`,
    vars: (i) => ({ Q: 200 + 10 * i, W: 50 + 5 * i }),
    statements: (v) => {
      const deltaU = v.Q - v.W;
      return [
        { text: `气体内能增加 $${deltaU}\\,\\mathrm{J}$`, correct: true },
        { text: '气体温度升高', correct: true },
        { text: '气体体积增大', correct: true },
        { text: '气体分子平均动能减小', correct: false },
      ];
    },
    solution: (v) => {
      const deltaU = v.Q - v.W;
      return `由热力学第一定律 $\\Delta U=Q-W=${v.Q}-${v.W}\\,\\mathrm{J}=${deltaU}\\,\\mathrm{J}$，内能增加，A 正确。理想气体内能由温度决定，内能增加则温度升高，B 正确。气体对外做功，体积增大，C 正确。温度升高，分子平均动能增大，D 错误。`;
    },
    hint: '用热力学第一定律 $\\Delta U=Q-W$，理想气体内能由温度决定，对外做功对应体积增大。',
    mistake: '把对外做功的正负号取反，或认为吸热后内能一定增加而忽略做功。',
  },
  {
    lessonId: 'quantum-nuclear',
    stem: (v) =>
      `某放射性同位素的质量为 $m_0=${v.m0}\\,\\mathrm{g}$，半衰期为 $T=${v.T}\\,\\mathrm{d}$。下列说法正确的是（　　）`,
    vars: (i) => ({ m0: 8 + 2 * (i % 5), T: 5 + i }),
    statements: (v) => [
      { text: '放射性元素的半衰期由原子核内部因素决定，与温度、压强无关', correct: true },
      {
        text: `经过 $T=${v.T}\\,\\mathrm{d}$ 后，剩余的放射性物质质量为 $${fmt(v.m0 / 2)}\\,\\mathrm{g}$`,
        correct: true,
      },
      {
        text: `经过 $2T=${2 * v.T}\\,\\mathrm{d}$ 后，剩余的放射性物质质量为 $${fmt(v.m0 / 2)}\\,\\mathrm{g}$`,
        correct: false,
      },
      {
        text: `经过 $2T=${2 * v.T}\\,\\mathrm{d}$ 后，已衰变的放射性物质质量为 $${fmt((3 * v.m0) / 4)}\\,\\mathrm{g}$`,
        correct: true,
      },
    ],
    solution: (v) =>
      `半衰期由原子核内部因素决定，与温度、压强等外界条件无关，A 正确。经过一个半衰期剩余一半，即 $\\frac{m_0}{2}=${fmt(v.m0 / 2)}\\,\\mathrm{g}$，B 正确。经过两个半衰期剩余 $\\frac{m_0}{4}=${fmt(v.m0 / 4)}\\,\\mathrm{g}$，不是 $${fmt(v.m0 / 2)}\\,\\mathrm{g}$，C 错误。经过两个半衰期已衰变 $m_0-\\frac{m_0}{4}=\\frac{3m_0}{4}=${fmt((3 * v.m0) / 4)}\\,\\mathrm{g}$，D 正确。`,
    hint: '每经过一个半衰期剩余质量变为一半；经过 $n$ 个半衰期剩余 $m_0(1/2)^n$。',
    mistake: '把剩余质量与已衰变质量混淆，或认为改变温度可以改变半衰期。',
  },
];

const solveSpecs: SolveSpec[] = [
  {
    lessonId: 'gas-thermo',
    stem: (v) =>
      `一定质量的理想气体在温度不变时，从压强 $p_1=${v.p1}\\,\\mathrm{atm}$、体积 $V_1=${v.V1}\\,\\mathrm{L}$ 被压缩到体积 $V_2=${v.V2}\\,\\mathrm{L}$。求：`,
    vars: (i) => ({ p1: 1 + 0.1 * i, V1: 2 + 0.1 * i, V2: 1 + 0.05 * i }),
    steps: [
      {
        ask: '压缩后气体的压强',
        value: (v) => (v.p1 * v.V1) / v.V2,
        unit: 'atm',
        solution: (_v, value) => `等温过程 $p_1V_1=p_2V_2$，得 $p_2=${value}\\,\\mathrm{atm}$。`,
      },
      {
        ask: '若保持体积 $V_2$ 不变，将温度升高到原来的 2 倍，气体压强变为多少',
        value: (v) => (2 * v.p1 * v.V1) / v.V2,
        unit: 'atm',
        solution: (_v, value) => `等容过程 $p/T$ 不变，温度加倍，压强也加倍，$p_3=${value}\\,\\mathrm{atm}$。`,
      },
    ],
    hint: '等温用玻意耳定律，等容用查理定律。',
    mistake: '把等温过程写成 $p_1/V_1=p_2/V_2$，或温度加倍时忘记压强也加倍。',
  },
  {
    lessonId: 'gas-thermo',
    stem: (v) =>
      `一定质量的理想气体在一个循环中吸收热量 $Q_1=${v.Q1}\\,\\mathrm{J}$，对外做功 $W=${v.W}\\,\\mathrm{J}$，同时向外界放出热量 $Q_2=${v.Q2}\\,\\mathrm{J}$。求：`,
    vars: (i) => ({ Q1: 500 + 20 * i, W: 200 + 10 * i, Q2: 100 + 5 * i }),
    steps: [
      {
        ask: '整个过程中气体净吸收的热量',
        value: (v) => v.Q1 - v.Q2,
        unit: 'J',
        solution: (_v, value) => `净吸热 $Q=Q_1-Q_2=${value}\\,\\mathrm{J}$。`,
      },
      {
        ask: '整个过程中气体内能的变化量',
        value: (v) => v.Q1 - v.Q2 - v.W,
        unit: 'J',
        solution: (_v, value) => `由热力学第一定律 $\\Delta U=Q-W=${value}\\,\\mathrm{J}$。`,
      },
      {
        ask: '若在另一过程中气体吸收 $300\\,\\mathrm{J}$ 热量且内能增加 $120\\,\\mathrm{J}$，气体对外做功多少',
        value: () => 180,
        unit: 'J',
        solution: (_v, value) => `由 $\\Delta U=Q-W$ 得 $W=Q-\\Delta U=300-120\\,\\mathrm{J}=${value}\\,\\mathrm{J}$。`,
      },
    ],
    hint: '净吸热等于吸热减放热；内能变化用热力学第一定律计算。',
    mistake: '把放出的热量也当作吸热，或把热力学第一定律中的符号取反。',
  },
  {
    lessonId: 'quantum-nuclear',
    stem: (v) =>
      `用频率为 $\\nu=${v.nu}\\,\\mathrm{Hz}$ 的光照射逸出功为 $W_0=${v.W0}\\,\\mathrm{eV}$ 的金属，普朗克常量 $h=6.63\\times 10^{-34}\\,\\mathrm{J\\cdot s}$，$1\\,\\mathrm{eV}=1.6\\times 10^{-19}\\,\\mathrm{J}$。求：`,
    vars: (i) => ({ nu: (1.0 + 0.05 * i) * 1e15, W0: 2.0 }),
    steps: [
      {
        ask: '入射光子的能量（以 eV 为单位）',
        value: (v) => (6.63e-34 * v.nu) / 1.6e-19,
        unit: 'eV',
        solution: (_v, value) => `光子能量 $E=h\\nu=${value}\\,\\mathrm{eV}$。`,
      },
      {
        ask: '逸出光电子的最大初动能',
        value: (v) => (6.63e-34 * v.nu) / 1.6e-19 - v.W0,
        unit: 'eV',
        solution: (_v, value) => `由 $E_k=h\\nu-W_0=${value}\\,\\mathrm{eV}$。`,
      },
      {
        ask: '遏止电压的大小',
        value: (v) => (6.63e-34 * v.nu) / 1.6e-19 - v.W0,
        unit: 'V',
        solution: (_v, value) => `遏止电压 $U_c=\\frac{E_k}{e}=${value}\\,\\mathrm{V}$（数值上等于以 eV 为单位的最大初动能）。`,
      },
    ],
    hint: '先用 $E=h\\nu$ 求光子能量并换算成 eV，再用光电效应方程。',
    mistake: '把频率直接当作能量，或忘记 eV 与 J 的换算。',
  },
  {
    lessonId: 'quantum-nuclear',
    stem: (v) =>
      `某放射性同位素的质量为 $m_0=${v.m0}\\,\\mathrm{mg}$，半衰期为 $T=${v.T}\\,\\mathrm{d}$。求：`,
    vars: (i) => ({ m0: 8 + i, T: 5 + i }),
    steps: [
      {
        ask: (v) => `经过 $t=${v.T * 2}\\,\\mathrm{d}$ 后剩余的放射性物质质量`,
        value: (v) => v.m0 / 4,
        unit: 'mg',
        solution: (_v, value) => `经过 $2$ 个半衰期，剩余质量 $m=m_0\\left(\\frac12\\right)^2=${value}\\,\\mathrm{mg}$。`,
      },
      {
        ask: (v) => `经过 $t=${v.T * 3}\\,\\mathrm{d}$ 后剩余的放射性物质质量`,
        value: (v) => v.m0 / 8,
        unit: 'mg',
        solution: (_v, value) => `经过 $3$ 个半衰期，剩余质量 $m=m_0\\left(\\frac12\\right)^3=${value}\\,\\mathrm{mg}$。`,
      },
    ],
    hint: '每经过一个半衰期，剩余质量变为原来的一半。',
    mistake: '把经过的时间直接除以半衰期后当作剩余比例，或把剩余质量算成已衰变质量。',
  },
];

export const thermalGeneratedQuestions: Question[] = generateModuleQuestions({
  moduleId: 'thermal-modern',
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
