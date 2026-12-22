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
    lessonId: 'projectile-circular',
    stem: (v) =>
      `小球以 $v_0=${v.v0}\\,\\mathrm{m/s}$ 的速度从距地面 $h=${v.h}\\,\\mathrm{m}$ 的高处水平抛出，不计空气阻力，取 $g=10\\,\\mathrm{m/s^2}$。求小球的水平射程。`,
    vars: (i) => ({ v0: 10 + 2 * i, h: 5 * (1 + (i % 5)) ** 2 }),
    value: (v) => v.v0 * (1 + Math.round(Math.sqrt((2 * v.h) / 10) - 1)),
    unit: 'm',
    distractors: (_v, value) => [value * 0.5, value * 1.5, value + 10],
    solution: (v, value) => {
      const t = Math.sqrt((2 * v.h) / 10);
      return `竖直方向自由落体，$h=\\frac12gt^2$，得 $t=\\sqrt{\\frac{2h}{g}}=\\sqrt{\\frac{2\\times ${v.h}}{10}}\\,\\mathrm{s}=${t}\\,\\mathrm{s}$。水平方向匀速，射程 $x=v_0t=${value}\\,\\mathrm{m}$。`;
    },
    hint: '平抛运动分解为水平匀速和竖直自由落体，先求落地时间。',
    mistake: '把水平初速度代入竖直方向，或忘记对时间开方。',
  },
  {
    lessonId: 'projectile-circular',
    stem: (v) =>
      `一物体做半径为 $r=${v.r}\\,\\mathrm{m}$ 的匀速圆周运动，线速度大小为 $v=${v.v}\\,\\mathrm{m/s}$。求它的向心加速度大小。`,
    vars: (i) => ({ r: 2 + (i % 5), v: 4 + 2 * i }),
    value: (v) => (v.v * v.v) / v.r,
    unit: 'm/s^2',
    distractors: (_v, value) => [value * 0.5, value * 2, value + 10],
    solution: (v, value) =>
      `向心加速度 $a=\\frac{v^2}{r}=\\frac{${v.v}^2}{${v.r}}\\,\\mathrm{m/s^2}=${value}\\,\\mathrm{m/s^2}$。`,
    hint: '匀速圆周运动的向心加速度指向圆心，大小为 $v^2/r$。',
    mistake: '把向心加速度写成 $v/r$ 或 $v^2r$。',
  },
  {
    lessonId: 'gravitation-space',
    stem: (v) =>
      `一颗卫星绕地球做匀速圆周运动，轨道半径为 $r=${v.r}\\,\\mathrm{m}$，线速度大小为 $v=${v.v}\\,\\mathrm{m/s}$。求卫星运行的周期。`,
    vars: (i) => ({ r: (6 + i) * 1e6, v: 3000 + 100 * i }),
    value: (v) => (2 * Math.PI * v.r) / v.v,
    unit: 's',
    distractors: (_v, value) => [value * 0.5, value * 2, value + 1000],
    solution: (v, value) =>
      `卫星做圆周运动，周期 $T=\\frac{2\\pi r}{v}=\\frac{2\\pi\\times ${v.r}}{${v.v}}\\,\\mathrm{s}\\approx ${value}\\,\\mathrm{s}$。`,
    hint: '圆周运动一周的路程是 $2\\pi r$，除以线速度即周期。',
    mistake: '把轨道半径写成地球半径，或漏掉 $2\\pi$。',
  },
];

const multiSpecs: MultiSpec[] = [
  {
    lessonId: 'projectile-circular',
    stem: (v) =>
      `小球以 $v_0=${v.v0}\\,\\mathrm{m/s}$ 的速度从距地面 $h=${v.h}\\,\\mathrm{m}$ 的高处水平抛出，不计空气阻力，取 $g=10\\,\\mathrm{m/s^2}$。下列说法正确的是（　　）`,
    vars: (i) => ({ v0: 10 + 2 * i, h: 5 * (1 + (i % 5)) ** 2 }),
    statements: (v) => {
      const t = Math.sqrt((2 * v.h) / 10);
      const range = v.v0 * t;
      return [
        { text: `小球在空中运动的时间为 $${t}\\,\\mathrm{s}$`, correct: true },
        { text: `小球的水平射程为 $${range}\\,\\mathrm{m}$`, correct: true },
        { text: `小球落地时速度方向与水平方向夹角满足 $\\tan\\theta=\\frac{10t}{${v.v0}}$`, correct: true },
        { text: '小球在水平方向做匀加速直线运动', correct: false },
      ];
    },
    solution: (v) => {
      const t = Math.sqrt((2 * v.h) / 10);
      const range = v.v0 * t;
      return `竖直方向 $h=\\frac12gt^2$，得 $t=${t}\\,\\mathrm{s}$，A 正确。水平射程 $x=v_0t=${range}\\,\\mathrm{m}$，B 正确。落地竖直分速度 $v_y=gt=${10 * t}\\,\\mathrm{m/s}$，$\\tan\\theta=\\frac{v_y}{v_0}=\\frac{${10 * t}}{${v.v0}}$，C 正确。水平方向不受力，做匀速直线运动，D 错误。`;
    },
    hint: '平抛运动的时间只由高度决定，水平射程由初速度和时间共同决定。',
    mistake: '认为水平方向有加速度，或把落地速度方向写成 $\\tan\\theta=v_0/gt$。',
  },
  {
    lessonId: 'gravitation-space',
    stem: (v) =>
      `卫星绕地球做匀速圆周运动，轨道半径为 $r=${v.r}\\,\\mathrm{m}$，线速度大小为 $v=${v.v}\\,\\mathrm{m/s}$。下列说法正确的是（　　）`,
    vars: (i) => ({ r: (6 + i) * 1e6, v: 3000 + 100 * i }),
    statements: (v) => {
      const period = (2 * Math.PI * v.r) / v.v;
      const acceleration = (v.v * v.v) / v.r;
      return [
        { text: `卫星运行的周期为 $\\frac{2\\pi r}{v}\\approx ${period}\\,\\mathrm{s}$`, correct: true },
        { text: `卫星的向心加速度大小为 $\\frac{v^2}{r}\\approx ${acceleration}\\,\\mathrm{m/s^2}$`, correct: true },
        { text: '轨道半径越大，卫星的线速度一定越大', correct: false },
        { text: '轨道半径越大，卫星的周期一定越小', correct: false },
      ];
    },
    solution: (v) => {
      const period = (2 * Math.PI * v.r) / v.v;
      const acceleration = (v.v * v.v) / v.r;
      return `周期 $T=\\frac{2\\pi r}{v}\\approx ${period}\\,\\mathrm{s}$，A 正确。向心加速度 $a=\\frac{v^2}{r}\\approx ${acceleration}\\,\\mathrm{m/s^2}$，B 正确。由 $G\\frac{Mm}{r^2}=m\\frac{v^2}{r}$ 得 $v=\\sqrt{\\frac{GM}{r}}$，半径越大线速度越小，C 错误。由 $T=2\\pi\\sqrt{\\frac{r^3}{GM}}$，半径越大周期越大，D 错误。`;
    },
    hint: '万有引力提供向心力，写出 $G\\frac{Mm}{r^2}=m\\frac{v^2}{r}$ 再判断各参量随半径的变化。',
    mistake: '把“半径越大”与“速度越大、周期越小”直接等同。',
  },
];

const solveSpecs: SolveSpec[] = [
  {
    lessonId: 'projectile-circular',
    stem: (v) =>
      `小球以 $v_0=${v.v0}\\,\\mathrm{m/s}$ 的速度从距地面 $h=${v.h}\\,\\mathrm{m}$ 的高处水平抛出，不计空气阻力，取 $g=10\\,\\mathrm{m/s^2}$。求：`,
    vars: (i) => ({ v0: 10 + 2 * i, h: 20 + 5 * i }),
    steps: [
      {
        ask: '小球在空中运动的时间',
        value: (v) => Math.sqrt((2 * v.h) / 10),
        unit: 's',
        solution: (_v, value) => `竖直方向自由落体，$h=\\frac12gt^2$，得 $t=\\sqrt{\\frac{2h}{g}}=${value}\\,\\mathrm{s}$。`,
      },
      {
        ask: '小球的水平射程',
        value: (v) => v.v0 * Math.sqrt((2 * v.h) / 10),
        unit: 'm',
        solution: (_v, value) => `水平方向匀速，$x=v_0t=${value}\\,\\mathrm{m}$。`,
      },
      {
        ask: '小球落地时的速度大小',
        value: (v) => Math.sqrt(v.v0 * v.v0 + (10 * Math.sqrt((2 * v.h) / 10)) ** 2),
        unit: 'm/s',
        solution: (v, value) =>
          `落地竖直分速度 $v_y=gt=${10 * Math.sqrt((2 * v.h) / 10)}\\,\\mathrm{m/s}$，合速度 $v=\\sqrt{v_0^2+v_y^2}=${value}\\,\\mathrm{m/s}$。`,
      },
    ],
    hint: '先由高度求时间，再分解求水平射程和落地速度。',
    mistake: '把水平射程写成 $v_0h$，或落地速度只取竖直分速度。',
  },
  {
    lessonId: 'projectile-circular',
    stem: (v) =>
      `小球在竖直平面内做圆周运动，圆轨道半径为 $R=${v.R}\\,\\mathrm{m}$，小球质量 $m=${v.m}\\,\\mathrm{kg}$，取 $g=10\\,\\mathrm{m/s^2}$。轨道内侧光滑。求：`,
    vars: (i) => ({ R: 1 + 0.5 * i, m: 1 + (i % 3) }),
    steps: [
      {
        ask: '小球恰能通过最高点时，在最高点的速度大小',
        value: (v) => Math.sqrt(10 * v.R),
        unit: 'm/s',
        solution: (_v, value) => `恰能通过最高点时重力提供向心力：$mg=m\\frac{v^2}{R}$，得 $v=\\sqrt{gR}=${value}\\,\\mathrm{m/s}$。`,
      },
      {
        ask: '同一条件下，小球在最低点的速度大小',
        value: (v) => Math.sqrt(50 * v.R),
        unit: 'm/s',
        solution: (_v, value) =>
          `从最高点到最低点机械能守恒：$\\frac12mv_{\\text{低}}^2=\\frac12mv_{\\text{高}}^2+mg\\cdot 2R$，得 $v_{\\text{低}}=\\sqrt{5gR}=${value}\\,\\mathrm{m/s}$。`,
      },
    ],
    hint: '竖直圆周最高点的临界条件是重力恰好提供向心力；再用机械能守恒联系最低点。',
    mistake: '把最高点临界速度写成 $\\sqrt{2gR}$，或忘记最低点与最高点的高度差是 $2R$。',
  },
  {
    lessonId: 'gravitation-space',
    stem: (v) =>
      `卫星绕地球做匀速圆周运动，轨道半径为 $r=${v.r}\\,\\mathrm{m}$，运行周期为 $T=${v.T}\\,\\mathrm{s}$。求：`,
    vars: (i) => ({ r: (6 + i) * 1e6, T: 5000 + 200 * i }),
    steps: [
      {
        ask: '卫星的线速度大小',
        value: (v) => (2 * Math.PI * v.r) / v.T,
        unit: 'm/s',
        solution: (_v, value) => `由 $T=\\frac{2\\pi r}{v}$ 得 $v=\\frac{2\\pi r}{T}=${value}\\,\\mathrm{m/s}$。`,
      },
      {
        ask: '卫星的向心加速度大小',
        value: (v) => ((2 * Math.PI * v.r) / v.T) ** 2 / v.r,
        unit: 'm/s^2',
        solution: (_v, value) => `向心加速度 $a=\\frac{v^2}{r}=${value}\\,\\mathrm{m/s^2}$。`,
      },
    ],
    hint: '先用周期公式求线速度，再用 $a=v^2/r$ 求向心加速度。',
    mistake: '把周期公式写成 $T=2\\pi r v$，或把向心加速度写成 $v/r$。',
  },
  {
    lessonId: 'projectile-circular',
    stem: (v) =>
      `汽车以速度 $v$ 通过一段半径为 $R=${v.R}\\,\\mathrm{m}$ 的水平弯道，弯道倾角为 $37^\\circ$，路面与轮胎间的摩擦可忽略，取 $g=10\\,\\mathrm{m/s^2}$，$\\tan37^\\circ=0.75$。求：`,
    vars: (i) => ({ R: 20 + 5 * i }),
    steps: [
      {
        ask: '汽车不发生侧滑的最大速度',
        value: (v) => Math.sqrt(10 * v.R * 0.75),
        unit: 'm/s',
        solution: (_v, value) =>
          `重力和支持力的合力提供向心力：$mg\\tan37^\\circ=m\\frac{v^2}{R}$，得 $v=\\sqrt{gR\\tan37^\\circ}=${value}\\,\\mathrm{m/s}$。`,
      },
      {
        ask: '此时汽车的向心加速度大小',
        value: (v) => (10 * v.R * 0.75) / v.R,
        unit: 'm/s^2',
        solution: (_v, value) => `向心加速度 $a=\\frac{v^2}{R}=g\\tan37^\\circ=${value}\\,\\mathrm{m/s^2}$。`,
      },
    ],
    hint: '倾角弯道上，重力和支持力的合力沿水平方向提供向心力。',
    mistake: '把支持力写成 $mg\\cos37^\\circ$ 后忘记合成，或把向心力写成 $mg\\sin37^\\circ$。',
  },
];

export const curvilinearGeneratedQuestions: Question[] = generateModuleQuestions({
  moduleId: 'curvilinear',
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
