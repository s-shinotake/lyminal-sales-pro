
import { MetricType, DailyData, SummaryStats, MonthlySummary } from './types';

export const formatCurrency = (value: number) => {
  return new Intl.NumberFormat('ja-JP', { style: 'currency', currency: 'JPY' }).format(value);
};

export const calculateSummary = (data: DailyData[]): SummaryStats => {
  let totalSales = 0;
  let totalResponses = 0;
  let totalContracts = 0;

  data.forEach(day => {
    totalSales += day.metrics[MetricType.SALES] || 0;
    totalResponses += day.metrics[MetricType.RESPONSE] || 0;
    totalContracts += day.metrics[MetricType.CONTRACT] || 0;
  });

  return {
    totalSales,
    totalResponses,
    totalContracts,
    avgContractRate: totalResponses > 0 ? (totalContracts / totalResponses) * 100 : 0,
    avgProductivity: totalResponses > 0 ? totalSales / totalResponses : 0,
  };
};

export const getMonthlyAggregates = (data: DailyData[]): MonthlySummary[] => {
  const groups: Record<string, DailyData[]> = {};
  
  data.forEach(day => {
    const month = day.date.substring(0, 7); // YYYY-MM
    if (!groups[month]) groups[month] = [];
    groups[month].push(day);
  });

  return Object.entries(groups).map(([month, dailyData]) => ({
    month,
    ...calculateSummary(dailyData)
  })).sort((a, b) => a.month.localeCompare(b.month));
};

export const getMetricValue = (day: DailyData, type: MetricType): number => {
  return day.metrics[type] || 0;
};
