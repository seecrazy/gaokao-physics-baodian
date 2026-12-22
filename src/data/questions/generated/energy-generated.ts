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
    lessonId: 'work-energy',
    stem: (v) =>
      `用大小为 $F=${v.F}\\,\\mathrm{N}$ 的水平恒力拉动物体，使物体沿力的方向移动 $s=${v.s}\\,\\mathrm{m}$。求拉力对物体做的功。`,
    vars: (i) => ({ F: 10 + 2 * i, s: 2 + (i % 5) }),
    value: (v) => v.F * v.s,
    unit: 'J',
    distractors: (_v, value) => [value * 0.5, value * 2, value + 10],
    solution: (v, value) => `拉力与位移同向，$W=Fs=${v.F}\\times ${v.s}\\,\\mathrm{J}=${value}\\,\\mathrm{J}$。`,
    hint: '功等于力与沿力方向位移的乘积。',
    mistake: '把功写成 $F/s$，或忽略力与位移同向这一条件。',
  },
  {
    lessonId: 'work-energy',
    stem: (v) =>
      `质量为 $m=${v.m}\\,\\mathrm{kg}$ 的物体以速度 $v=${v.v}\\,\\mathrm{m/s}$ 运动。求它的动能。`,
    vars: (i) => ({ m: 2 + (i % 5), v: 3 + i }),
    value: (v) => 0.5 * v.m * v.v * v.v,
    unit: 'J',
    distractors: (_v, value) => [value * 0.5, value * 2, value + 10],
    solution: (v, value) => `动能 $E_k=\\frac12mv^2=\\frac12\\times ${v.m}\\times ${v.v}^2\\,\\mathrm{J}=${value}\\,\\mathrm{J}$。`,
    hint: '动能与速度的二次方成正比，注意不要漏掉 $\\frac12$。',
    mistake: '把动能写成 $mv^2$ 或 $\\frac12mv$。',
  },
  {
    lessonId: 'momentum-collisions',
    stem: (v) =>
      `质量为 $m=${v.m}\\,\\mathrm{kg}$ 的物体以速度 $v=${v.v}\\,\\mathrm{m/s}$ 运动。求它动量的大小。`,
    vars: (i) => ({ m: 2 + (i % 4), v: 4 + 2 * i }),
    value: (v) => v.m * v.v,
    unit: 'kg\\cdot m/s',
    distractors: (_v, value) => [value * 0.5, value * 2, value + 10],
    solution: (v, value) => `动量 $p=mv=${v.m}\\times ${v.v}\\,\\mathrm{kg\\cdot m/s}=${value}\\,\\mathrm{kg\\cdot m/s}$。`,
    hint: '动量是矢量，大小等于质量与速度大小的乘积。',
    mistake: '把动量写成 $\\frac12mv$ 或 $mv^2$。',
  },
];

const multiSpecs: MultiSpec[] = [
  {
    lessonId: 'work-energy',
    stem: (v) =>
      `质量为 $m=${v.m}\\,\\mathrm{kg}$ 的物体从距地面 $h=${v.h}\\,\\mathrm{m}$ 处由静止自由下落，不计空气阻力，取 $g=10\\,\\mathrm{m/s^2}$。下列说法正确的是（　　）`,
    vars: (i) => ({ m: 1 + (i % 4), h: 5 + 2 * i }),
    statements: (v) => {
      const speed = Math.sqrt(20 * v.h);
      return [
        { text: `物体落地时的动能为 $${v.m * 10 * v.h}\\,\\mathrm{J}$`, correct: true },
        { text: `物体落地时的速度大小为 $${speed}\\,\\mathrm{m/s}$`, correct: true },
        { text: '下落过程中物体的机械能不断增大', correct: false },
        { text: `重力对物体做的功为 $${-v.m * 10 * v.h}\\,\\mathrm{J}$`, correct: false },
      ];
    },
    solution: (v) => {
      const speed = Math.sqrt(20 * v.h);
      return `重力做功 $W_G=mgh=${v.m * 10 * v.h}\\,\\mathrm{J}$，由动能定理，落地动能等于 $${v.m * 10 * v.h}\\,\\mathrm{J}$，A 正确。由 $mgh=\\frac12mv^2$ 得 $v=\\sqrt{2gh}=${speed}\\,\\mathrm{m/s}$，B 正确。只有重力做功，机械能守恒，C 错误。重力做正功，D 错误。`;
    },
    hint: '自由落体过程中只有重力做功，机械能守恒。',
    mistake: '把重力做功写成负值，或认为动能增加时机械能也增加。',
  },
  {
    lessonId: 'momentum-collisions',
    stem: (v) =>
      `质量为 $m_1=${v.m1}\\,\\mathrm{kg}$ 的小球以速度 $v_1=${v.v1}\\,\\mathrm{m/s}$ 与静止的质量为 $m_2=${v.m2}\\,\\mathrm{kg}$ 的小球发生完全非弹性碰撞。下列说法正确的是（　　）`,
    vars: (i) => ({ m1: 1 + (i % 3), v1: 4 + 2 * i, m2: 2 + (i % 3) }),
    statements: (v) => {
      const finalV = (v.m1 * v.v1) / (v.m1 + v.m2);
      return [
        { text: '碰撞过程中两球组成的系统动量守恒', correct: true },
        { text: `碰后两球的共同速度为 $${finalV}\\,\\mathrm{m/s}$`, correct: true },
        { text: '碰撞过程中两球组成的系统动能守恒', correct: false },
        { text: '若 $m_2$ 增大，碰后共同速度一定增大', correct: false },
      ];
    },
    solution: (v) => {
      const finalV = (v.m1 * v.v1) / (v.m1 + v.m2);
      return `碰撞时间极短，系统动量守恒，A 正确。由 $m_1v_1=(m_1+m_2)v$ 得 $v=${finalV}\\,\\mathrm{m/s}$，B 正确。完全非弹性碰撞有动能损失，C 错误。由 $v=\\frac{m_1v_1}{m_1+m_2}$，$m_2$ 增大时 $v$ 减小，D 错误。`;
    },
    hint: '完全非弹性碰撞动量守恒，但动能不守恒；碰后两球共速。',
    mistake: '把完全非弹性碰撞当作弹性碰撞，或认为动能也守恒。',
  },
];

const solveSpecs: SolveSpec[] = [
  {
    lessonId: 'work-energy',
    stem: (v) =>
      `质量 $m=${v.m}\\,\\mathrm{kg}$ 的物块以初速度 $v_0=${v.v0}\\,\\mathrm{m/s}$ 在水平地面上滑行，物块与地面间的动摩擦因数 $\\mu=${v.mu}$，取 $g=10\\,\\mathrm{m/s^2}$。求：`,
    vars: (i) => ({ m: 1 + (i % 4), v0: 6 + 2 * i, mu: 0.2 + 0.1 * (i % 3) }),
    steps: [
      {
        ask: '物块滑行时的加速度大小',
        value: (v) => 10 * v.mu,
        unit: 'm/s^2',
        solution: (_v, value) => `滑动摩擦力 $f=\\mu mg$，由牛顿第二定律 $a=\\mu g=${value}\\,\\mathrm{m/s^2}$。`,
      },
      {
        ask: '物块从开始滑行到停止通过的距离',
        value: (v) => (v.v0 * v.v0) / (20 * v.mu),
        unit: 'm',
        solution: (_v, value) => `由 $0-v_0^2=-2ax$ 得 $x=\\frac{v_0^2}{2\\mu g}=${value}\\,\\mathrm{m}$。`,
      },
      {
        ask: '物块滑行的时间',
        value: (v) => v.v0 / (10 * v.mu),
        unit: 's',
        solution: (_v, value) => `由 $v_0=at$ 得 $t=\\frac{v_0}{\\mu g}=${value}\\,\\mathrm{s}$。`,
      },
    ],
    hint: '摩擦力提供加速度，再用运动学公式求距离和时间。',
    mistake: '把加速度写成 $\\mu g$ 后忘记摩擦力方向，或把停止距离写成 $v_0/(2\\mu g)$。',
  },
  {
    lessonId: 'work-energy',
    stem: (v) =>
      `质量 $m=${v.m}\\,\\mathrm{kg}$ 的物块以速度 $v=${v.v}\\,\\mathrm{m/s}$ 沿光滑水平面向右运动，与一端固定的轻弹簧相碰。弹簧劲度系数 $k=${v.k}\\,\\mathrm{N/m}$。求：`,
    vars: (i) => ({ m: 1 + (i % 3), v: 2 + 0.5 * i, k: 100 + 20 * i }),
    steps: [
      {
        ask: '物块与弹簧刚接触时的动能',
        value: (v) => 0.5 * v.m * v.v * v.v,
        unit: 'J',
        solution: (_v, value) => `动能 $E_k=\\frac12mv^2=${value}\\,\\mathrm{J}$。`,
      },
      {
        ask: '弹簧的最大压缩量',
        value: (v) => Math.sqrt((v.m * v.v * v.v) / v.k),
        unit: 'm',
        solution: (_v, value) => `最大压缩时动能全部转化为弹性势能：$\\frac12mv^2=\\frac12kx^2$，得 $x=${value}\\,\\mathrm{m}$。`,
      },
    ],
    hint: '弹簧最大压缩时物块速度为零，动能全部转化为弹性势能。',
    mistake: '把弹性势能写成 $kx^2$，或忘记对 $m/k$ 开方。',
  },
  {
    lessonId: 'momentum-collisions',
    stem: (v) =>
      `质量 $m_1=${v.m1}\\,\\mathrm{kg}$ 的小球以速度 $v_1=${v.v1}\\,\\mathrm{m/s}$ 与静止的质量 $m_2=${v.m2}\\,\\mathrm{kg}$ 的小球发生完全非弹性碰撞。求：`,
    vars: (i) => ({ m1: 1 + (i % 4), v1: 4 + 2 * i, m2: 2 + (i % 4) }),
    steps: [
      {
        ask: '碰后两球的共同速度',
        value: (v) => (v.m1 * v.v1) / (v.m1 + v.m2),
        unit: 'm/s',
        solution: (_v, value) => `由动量守恒 $m_1v_1=(m_1+m_2)v$，得 $v=${value}\\,\\mathrm{m/s}$。`,
      },
      {
        ask: '碰撞过程中损失的动能',
        value: (v) => 0.5 * v.m1 * v.v1 * v.v1 - 0.5 * (v.m1 + v.m2) * ((v.m1 * v.v1) / (v.m1 + v.m2)) ** 2,
        unit: 'J',
        solution: (_v, value) =>
          `碰前动能 $E_{k1}=\\frac12m_1v_1^2$，碰后动能 $E_{k2}=\\frac12(m_1+m_2)v^2$，损失 $\\Delta E_k=E_{k1}-E_{k2}=${value}\\,\\mathrm{J}$。`,
      },
    ],
    hint: '完全非弹性碰撞动量守恒，碰后共速；动能损失等于碰前动能减碰后动能。',
    mistake: '直接用能量守恒求共同速度，或把损失动能写成碰后动能。',
  },
  {
    lessonId: 'work-energy',
    stem: (v) =>
      `质量 $m=${v.m}\\,\\mathrm{kg}$ 的物块从倾角 $37^\\circ$ 的斜面顶端由静止下滑，斜面高 $h=${v.h}\\,\\mathrm{m}$，物块与斜面间的动摩擦因数 $\\mu=${v.mu}$，取 $g=10\\,\\mathrm{m/s^2}$，$\\sin37^\\circ=0.6$，$\\cos37^\\circ=0.8$。求：`,
    vars: (i) => ({ m: 1 + (i % 3), h: 2 + 0.5 * i, mu: 0.2 + 0.1 * (i % 3) }),
    steps: [
      {
        ask: '物块沿斜面下滑的距离',
        value: (v) => v.h / 0.6,
        unit: 'm',
        solution: (_v, value) => `斜面长 $s=\\frac{h}{\\sin37^\\circ}=${value}\\,\\mathrm{m}$。`,
      },
      {
        ask: '摩擦力对物块做的功',
        value: (v) => -v.mu * v.m * 10 * 0.8 * (v.h / 0.6),
        unit: 'J',
        solution: (_v, value) =>
          `摩擦力 $f=\\mu mg\\cos37^\\circ$，做功 $W_f=-fs=${value}\\,\\mathrm{J}$。`,
      },
      {
        ask: '物块到达斜面底端时的速度大小',
        value: (v) => Math.sqrt(20 * v.h * (1 - (4 * v.mu) / 3)),
        unit: 'm/s',
        solution: (_v, value) =>
          `由动能定理 $mgh+W_f=\\frac12mv^2$，得 $v=${value}\\,\\mathrm{m/s}$。`,
      },
    ],
    hint: '用动能定理把重力做功、摩擦力做功和末动能联系起来。',
    mistake: '把摩擦力做功写成正值，或把斜面长误写成 $h\\cos37^\\circ$。',
  },
];

export const energyGeneratedQuestions: Question[] = generateModuleQuestions({
  moduleId: 'energy-momentum',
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
