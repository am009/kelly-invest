import type { OutcomeInput } from "./kelly";

type ExampleModel = {
  name: string;
  outcomes: OutcomeInput[];
};

export const EXAMPLE_MODELS: ExampleModel[] = [
  {
    name: "硬币优势赌局",
    outcomes: [
      {
        label: "赢 80%",
        probability: 0.5,
        returnRate: 0.8,
      },
      {
        label: "亏 50%",
        probability: 0.5,
        returnRate: -0.5,
      },
    ],
  },
  {
    name: "小概率暴富彩票",
    outcomes: [
      {
        label: "赚 200 倍",
        probability: 0.01,
        returnRate: 200,
      },
      {
        label: "亏掉全部",
        probability: 0.99,
        returnRate: -1,
      },
    ],
  },
  {
    name: "银行借钱模型",
    outcomes: [
      {
        label: "还本付息 5%",
        probability: 0.99,
        returnRate: 0.05,
      },
      {
        label: "违约亏损",
        probability: 0.01,
        returnRate: -1,
      },
    ],
  },
];

export type { ExampleModel };
