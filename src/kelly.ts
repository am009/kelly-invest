export type OutcomeInput = {
  label: string;
  probability: number;
  returnRate: number;
};

type ChartPoint = {
  x: number;
  logGrowth: number;
};

type KellyResult = {
  probabilitySum: number;
  expectedReturn: number;
  optimalX: number;
  maxX: number;
  maxLogGrowth: number;
  equivalentReturn: number;
  chartPoints: ChartPoint[];
  validationErrors: string[];
  boundaryExplanation: string | null;
  interpretation: string;
};

const SAMPLE_COUNT = 240;
const PEAK_REFINEMENT_COUNT = 120;

function roundTo(value: number, digits = 4) {
  const scale = 10 ** digits;
  return Math.round(value * scale) / scale;
}

function isFiniteNumber(value: number) {
  return Number.isFinite(value);
}

export function formatPercent(value: number, digits = 1) {
  if (!isFiniteNumber(value)) {
    return "∞";
  }
  return `${(value * 100).toFixed(digits)}%`;
}

function getLogGrowth(outcomes: OutcomeInput[], x: number) {
  return outcomes.reduce((sum, item) => {
    return sum + item.probability * Math.log(1 + item.returnRate * x);
  }, 0);
}

function getMaxX(outcomes: OutcomeInput[]) {
  const negativeReturns = outcomes
    .filter((item) => item.returnRate < 0)
    .map((item) => -1 / item.returnRate);

  if (negativeReturns.length === 0) {
    return 3;
  }

  return Math.max(0, Math.min(...negativeReturns) * 0.999);
}

function getBoundaryExplanation(outcomes: OutcomeInput[], maxX: number) {
  const limitingOutcome = outcomes
    .filter((item) => item.returnRate < 0)
    .sort((left, right) => {
      return -1 / left.returnRate - -1 / right.returnRate;
    })[0];

  if (!limitingOutcome) {
    return null;
  }

  return `最先碰到边界的是“${limitingOutcome.label || "未命名事件"}”场景。该场景收益率为 ${formatPercent(
    limitingOutcome.returnRate,
  )}，因此仓位必须小于 ${formatPercent(maxX)}。`;
}

function buildChartPoints(outcomes: OutcomeInput[], maxX: number) {
  const chartPoints: ChartPoint[] = [];
  const upperBound = Math.max(maxX, 1);

  for (let index = 0; index <= SAMPLE_COUNT; index += 1) {
    const x = (upperBound * index) / SAMPLE_COUNT;
    const logGrowth = getLogGrowth(outcomes, x);
    if (Number.isFinite(logGrowth)) {
      chartPoints.push({ x: roundTo(x), logGrowth: roundTo(logGrowth, 6) });
    }
  }

  return chartPoints;
}

function findOptimalX(outcomes: OutcomeInput[], maxX: number) {
  let bestX = 0;
  let bestValue = getLogGrowth(outcomes, 0);
  const upperBound = Math.max(maxX, 1);

  for (let index = 0; index <= SAMPLE_COUNT; index += 1) {
    const x = (upperBound * index) / SAMPLE_COUNT;
    const value = getLogGrowth(outcomes, x);
    if (value > bestValue) {
      bestValue = value;
      bestX = x;
    }
  }

  const left = Math.max(0, bestX - upperBound / SAMPLE_COUNT);
  const right = Math.min(upperBound, bestX + upperBound / SAMPLE_COUNT);

  for (let index = 0; index <= PEAK_REFINEMENT_COUNT; index += 1) {
    const x = left + ((right - left) * index) / PEAK_REFINEMENT_COUNT;
    const value = getLogGrowth(outcomes, x);
    if (value > bestValue) {
      bestValue = value;
      bestX = x;
    }
  }

  return { optimalX: roundTo(bestX), maxLogGrowth: roundTo(bestValue, 6) };
}

function getInterpretation(expectedReturn: number, optimalX: number, maxX: number) {
  if (expectedReturn <= 0) {
    return "普通期望不为正，说明即使从极小仓位开始，也无法改善长期对数增长。";
  }

  if (maxX > 0 && optimalX / maxX > 0.7) {
    return "最优点已经贴近边界，说明结果对概率误判会非常敏感，实盘更适合用半凯利或更低仓位。";
  }

  if (optimalX < 0.15) {
    return "虽然有正期望，但风险分布很离散，所以合理仓位依然很小。";
  }

  return "该模型存在正期望，且最优点没有贴近爆仓边界，适合作为基础凯利示例。";
}

export function evaluateKellyModel(outcomes: OutcomeInput[]): KellyResult {
  const probabilitySum = outcomes.reduce((sum, item) => sum + item.probability, 0);
  const expectedReturn = outcomes.reduce(
    (sum, item) => sum + item.probability * item.returnRate,
    0,
  );

  const validationErrors: string[] = [];

  if (outcomes.length === 0) {
    validationErrors.push("至少需要一个事件。");
  }

  outcomes.forEach((item, index) => {
    if (!isFiniteNumber(item.probability) || item.probability < 0) {
      validationErrors.push(`第 ${index + 1} 行概率必须是大于等于 0 的数字。`);
    }
    if (!isFiniteNumber(item.returnRate) || item.returnRate < -1) {
      validationErrors.push(
        `第 ${index + 1} 行收益率必须大于等于 -1。`,
      );
    }
  });

  if (Math.abs(probabilitySum - 1) > 0.0001) {
    validationErrors.push("所有事件的概率和必须等于 1。");
  }

  if (validationErrors.length > 0) {
    return {
      probabilitySum,
      expectedReturn,
      optimalX: 0,
      maxX: 0,
      maxLogGrowth: 0,
      equivalentReturn: 0,
      chartPoints: [{ x: 0, logGrowth: 0 }],
      validationErrors,
      boundaryExplanation: null,
      interpretation: "请先修正输入数据。",
    };
  }

  const maxX = getMaxX(outcomes);
  const { optimalX, maxLogGrowth } = findOptimalX(outcomes, maxX);

  return {
    probabilitySum: roundTo(probabilitySum, 6),
    expectedReturn: roundTo(expectedReturn, 6),
    optimalX,
    maxX: roundTo(maxX),
    maxLogGrowth,
    equivalentReturn: roundTo(Math.exp(maxLogGrowth) - 1, 6),
    chartPoints: buildChartPoints(outcomes, maxX),
    validationErrors,
    boundaryExplanation: getBoundaryExplanation(outcomes, maxX),
    interpretation: getInterpretation(expectedReturn, optimalX, maxX),
  };
}

export type { KellyResult, ChartPoint };
