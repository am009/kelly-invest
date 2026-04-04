import { useEffect, useMemo, useState } from "react";
import {
  Brush,
  CartesianGrid,
  ComposedChart,
  Line,
  ReferenceArea,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { evaluateKellyModel, formatPercent, type OutcomeInput } from "./kelly";
import { EXAMPLE_MODELS } from "./examples";

const EMPTY_OUTCOME: OutcomeInput = {
  label: "",
  probability: 0,
  returnRate: 0,
};

function getDirection(returnRate: number) {
  return returnRate < 0 ? "loss" : "gain";
}

function getPercentMagnitude(value: number) {
  return Math.abs(value * 100);
}

function App() {
  const [selectedExample, setSelectedExample] = useState(EXAMPLE_MODELS[0].name);
  const [scenarioName, setScenarioName] = useState(EXAMPLE_MODELS[0].name);
  const [outcomes, setOutcomes] = useState<OutcomeInput[]>(EXAMPLE_MODELS[0].outcomes);
  const [zoomRange, setZoomRange] = useState({
    startIndex: 0,
    endIndex: 0,
  });

  const result = useMemo(() => evaluateKellyModel(outcomes), [outcomes]);
  const peakChartPoint = useMemo(() => {
    if (result.chartPoints.length === 0) {
      return null;
    }

    return result.chartPoints.reduce((bestPoint, point) => {
      const bestDistance = Math.abs(bestPoint.x - result.optimalX);
      const currentDistance = Math.abs(point.x - result.optimalX);
      return currentDistance < bestDistance ? point : bestPoint;
    });
  }, [result.chartPoints, result.optimalX]);

  const renderPeakDot = (props: any) => {
    const pointX = typeof props?.payload?.x === "number" ? props.payload.x : null;
    if (
      pointX === null ||
      peakChartPoint === null ||
      Math.abs(pointX - peakChartPoint.x) > 0.000001
    ) {
      return null;
    }

    const cx = typeof props?.cx === "number" ? props.cx : 0;
    const cy = typeof props?.cy === "number" ? props.cy : 0;

    return (
      <g>
        <circle cx={cx} cy={cy} r={6} fill="#ff4d4f" stroke="#ffffff" strokeWidth={2} />
      </g>
    );
  };

  useEffect(() => {
    setZoomRange({
      startIndex: 0,
      endIndex: Math.max(result.chartPoints.length - 1, 0),
    });
  }, [result.chartPoints]);

  function updateOutcome(index: number, patch: Partial<OutcomeInput>) {
    setOutcomes((current) =>
      current.map((item, itemIndex) =>
        itemIndex === index ? { ...item, ...patch } : item,
      ),
    );
  }

  function addOutcome() {
    setOutcomes((current) => [...current, { ...EMPTY_OUTCOME }]);
  }

  function removeOutcome(index: number) {
    setOutcomes((current) => current.filter((_, itemIndex) => itemIndex !== index));
  }

  function loadExample(exampleName: string) {
    const nextExample = EXAMPLE_MODELS.find((item) => item.name === exampleName);
    if (!nextExample) {
      return;
    }
    setSelectedExample(nextExample.name);
    setScenarioName(nextExample.name);
    setOutcomes(nextExample.outcomes.map((item) => ({ ...item })));
  }

  function resetZoom() {
    setZoomRange({
      startIndex: 0,
      endIndex: Math.max(result.chartPoints.length - 1, 0),
    });
  }

  function zoomToPeak() {
    const centerIndex = result.chartPoints.findIndex(
      (point) => point.x === peakChartPoint?.x,
    );
    const halfWindow = 18;
    setZoomRange({
      startIndex: Math.max(0, (centerIndex >= 0 ? centerIndex : 0) - halfWindow),
      endIndex: Math.min(
        result.chartPoints.length - 1,
        (centerIndex >= 0 ? centerIndex : 0) + halfWindow,
      ),
    });
  }

  return (
    <div className="page-shell">
      <header className="hero">
        <div className="hero-copy">
          <p className="eyebrow">Phase 1 Prototype</p>
          <h1>Kelly Invest</h1>
          <p className="hero-text">
            把你的主观概率判断，转换成可解释的仓位建议。这个原型只处理单产品离散概率分布，
            用对数期望而不是普通期望来决定仓位。
          </p>
        </div>

        <div className="hero-panel">
          <label className="field">
            <span>预置案例</span>
            <select
              value={selectedExample}
              onChange={(event) => loadExample(event.target.value)}
            >
              {EXAMPLE_MODELS.map((item) => (
                <option key={item.name} value={item.name}>
                  {item.name}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            <span>场景名称</span>
            <input
              value={scenarioName}
              onChange={(event) => setScenarioName(event.target.value)}
              placeholder="例如：抛硬币优势赌局"
            />
          </label>
        </div>
      </header>

      <main className="workspace">
        <section className="panel panel-table">
          <div className="panel-header">
            <div>
              <p className="panel-kicker">Input</p>
              <h2>概率分布</h2>
            </div>
            <button className="ghost-button" type="button" onClick={addOutcome}>
              新增事件
            </button>
          </div>

          <div className="outcome-table">
            <div className="outcome-header">
              <span>标签</span>
              <span>概率</span>
              <span>结果方向</span>
              <span>幅度</span>
              <span>操作</span>
            </div>

            {outcomes.map((outcome, index) => (
              <div className="outcome-row" key={index}>
                <input
                  value={outcome.label}
                  onChange={(event) =>
                    updateOutcome(index, { label: event.target.value })
                  }
                  placeholder="例如：上涨"
                />
                <div className="percent-input">
                  <input
                    type="number"
                    step="0.1"
                    value={getPercentMagnitude(outcome.probability)}
                    onChange={(event) =>
                      updateOutcome(index, {
                        probability: Number(event.target.value) / 100,
                      })
                    }
                  />
                  <span>%</span>
                </div>
                <select
                  value={getDirection(outcome.returnRate)}
                  onChange={(event) => {
                    const magnitude = getPercentMagnitude(outcome.returnRate) / 100;
                    updateOutcome(index, {
                      returnRate:
                        event.target.value === "loss" ? -magnitude : magnitude,
                    });
                  }}
                >
                  <option value="gain">赚</option>
                  <option value="loss">亏</option>
                </select>
                <div className="percent-input">
                  <input
                    type="number"
                    step="0.1"
                    value={getPercentMagnitude(outcome.returnRate)}
                    onChange={(event) => {
                      const magnitude = Number(event.target.value) / 100;
                      updateOutcome(index, {
                        returnRate:
                          getDirection(outcome.returnRate) === "loss"
                            ? -magnitude
                            : magnitude,
                      });
                    }}
                  />
                  <span>%</span>
                </div>
                <button
                  className="danger-button"
                  type="button"
                  onClick={() => removeOutcome(index)}
                  disabled={outcomes.length <= 1}
                >
                  删除
                </button>
              </div>
            ))}
          </div>

          <div className="formula-box">
            <p className="formula-label">模型公式</p>
            <code>G(x) = Σ p_i · log(1 + r_i · x)</code>
            <p className="formula-note">
              概率和幅度都按百分比输入，系统会自动换算成计算所需的小数。
            </p>
          </div>

          {result.validationErrors.length > 0 ? (
            <div className="message error">
              {result.validationErrors.map((item) => (
                <p key={item}>{item}</p>
              ))}
            </div>
          ) : (
            <div className="message success">
              <p>
                概率和为 {formatPercent(result.probabilitySum)}。当前模型可计算。
              </p>
            </div>
          )}
        </section>

        <section className="panel panel-metrics">
          <div className="panel-header">
            <div>
              <p className="panel-kicker">Output</p>
              <h2>仓位建议</h2>
            </div>
          </div>

          <div className="metric-grid">
            <MetricCard
              title="数学期望"
              value={formatPercent(result.expectedReturn)}
              hint="只判断是否存在优势"
            />
            <MetricCard
              title="最优仓位"
              value={formatPercent(result.optimalX)}
              hint="对数期望最大点"
            />
            <MetricCard
              title="极值点坐标"
              value={`${formatPercent(result.optimalX)} / ${result.maxLogGrowth.toFixed(4)}`}
              hint="x 和对数增长率 G(x)"
            />
            <MetricCard
              title="对数增长率 G(x)"
              value={result.maxLogGrowth.toFixed(4)}
              hint="长期复利优化用的原始量"
            />
            <MetricCard
              title="等效普通增长率"
              value={formatPercent(result.equivalentReturn, 2)}
              hint="按 e^G - 1 换算后的直观收益率"
            />
          </div>

          <div className="analysis-grid">
            <div className="analysis-card">
              <p className="analysis-title">边界风险</p>
              <p>
                {result.boundaryExplanation ??
                  "当前输入不存在负收益事件，理论上没有仓位上限。"}
              </p>
            </div>
            <div className="analysis-card">
              <p className="analysis-title">解读</p>
              <p>{result.interpretation}</p>
            </div>
          </div>
        </section>

        <section className="panel panel-chart">
          <div className="panel-header">
            <div>
              <p className="panel-kicker">Chart</p>
              <h2>对数期望曲线</h2>
            </div>
            <div className="chart-actions">
              <button className="ghost-button" type="button" onClick={zoomToPeak}>
                聚焦极值点
              </button>
              <button className="secondary-button" type="button" onClick={resetZoom}>
                重置缩放
              </button>
            </div>
          </div>

          <div className="chart-frame">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart
                data={result.chartPoints}
                margin={{ top: 28, right: 36, bottom: 12, left: 4 }}
              >
                <ReferenceLine
                  x={result.optimalX}
                  stroke="#91caff"
                  strokeDasharray="6 6"
                  label={{
                    value: `极值点仓位 ${formatPercent(result.optimalX)}`,
                    position: "top",
                    fill: "#cf1322",
                    fontSize: 12,
                    fontWeight: 700,
                    offset: 12,
                  }}
                />
                <CartesianGrid strokeDasharray="4 8" stroke="rgba(148, 163, 184, 0.35)" />
                <XAxis
                  dataKey="x"
                  type="number"
                  domain={["dataMin", "dataMax"]}
                  tickFormatter={(value) => `${Math.round(value * 100)}%`}
                  stroke="#64748b"
                />
                <YAxis stroke="#64748b" domain={["auto", "auto"]} />
                <Tooltip
                  formatter={(value) =>
                    typeof value === "number" ? value.toFixed(4) : String(value)
                  }
                  labelFormatter={(value) =>
                    typeof value === "number"
                      ? `仓位 ${formatPercent(value)}`
                      : String(value)
                  }
                />
                <ReferenceLine
                  y={result.maxLogGrowth}
                  stroke="#dbeafe"
                  strokeDasharray="6 6"
                  label={{
                    value: `G(x) = ${result.maxLogGrowth.toFixed(4)}`,
                    position: "insideTopRight",
                    fill: "#1d4ed8",
                    fontSize: 12,
                    offset: 10,
                  }}
                />
                {Number.isFinite(result.maxX) ? (
                  <ReferenceArea
                    x1={result.maxX * 0.92}
                    x2={result.maxX}
                    fill="rgba(22, 119, 255, 0.08)"
                  />
                ) : null}
                <Line
                  type="monotone"
                  dataKey="logGrowth"
                  stroke="#1677ff"
                  strokeWidth={3}
                  dot={renderPeakDot}
                  isAnimationActive={false}
                />
                <Brush
                  dataKey="x"
                  height={30}
                  stroke="#1677ff"
                  startIndex={zoomRange.startIndex}
                  endIndex={zoomRange.endIndex}
                  tickFormatter={(value) => `${Math.round(value * 100)}%`}
                  travellerWidth={10}
                  onChange={(nextRange) => {
                    if (
                      typeof nextRange?.startIndex === "number" &&
                      typeof nextRange?.endIndex === "number"
                    ) {
                      setZoomRange({
                        startIndex: nextRange.startIndex,
                        endIndex: nextRange.endIndex,
                      });
                    }
                  }}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>

          <div className="chart-summary">
            <div className="chart-pill">
              极值点：{formatPercent(result.optimalX)}，G(x) {result.maxLogGrowth.toFixed(4)}
            </div>
            <div className="chart-pill">
              等效普通增长率：{formatPercent(result.equivalentReturn, 2)}
            </div>
            <div className="chart-pill">
              当前可视范围：
              {` ${formatPercent(result.chartPoints[zoomRange.startIndex]?.x ?? 0)} - ${formatPercent(
                result.chartPoints[zoomRange.endIndex]?.x ?? result.maxX,
              )}`}
            </div>
          </div>

          <p className="chart-caption">
            蓝点和标注表示极值点。底部缩放条可以拖拽观察局部细节，“聚焦极值点”会直接放大到峰值附近。
            右侧阴影区域接近非法边界，说明仓位再继续增大时，某些亏损场景会快速拉低长期增长率。
          </p>
        </section>
      </main>
    </div>
  );
}

function MetricCard(props: { title: string; value: string; hint: string }) {
  return (
    <div className="metric-card">
      <p className="metric-title">{props.title}</p>
      <p className="metric-value">{props.value}</p>
      <p className="metric-hint">{props.hint}</p>
    </div>
  );
}

export default App;
