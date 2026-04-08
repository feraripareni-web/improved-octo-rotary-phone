export type PortfolioStatus = {
  tvlUsd: number;
  apyPercent: number;
  healthFactor: number;
  ltvPercent: number;
  bufferPercent: number;
  usycShare: number;
  morphoShare: number;
};

export type HistoryPoint = {
  t: string;
  value: number;
};

export type HarvestEvent = {
  id: string;
  t: string;
  amountUsd: number;
};
