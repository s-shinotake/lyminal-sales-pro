
import { StaffPerformance, MetricType } from './types';

// Helper to generate dates from Jan 12 to Feb 22
const generateDates = () => {
  const dates = [];
  let current = new Date(2025, 0, 12); // Jan 12, 2025
  const end = new Date(2025, 1, 22);   // Feb 22, 2025
  while (current <= end) {
    dates.push(current.toISOString().split('T')[0]);
    current.setDate(current.getDate() + 1);
  }
  return dates;
};

const dates = generateDates();

export const mockStaffData: StaffPerformance[] = [
  {
    id: '1',
    name: '末吉',
    dailyData: dates.map(date => {
      // Logic to mimic the CSV distribution (concentrated in late Jan/early Feb)
      const isActive = date >= '2025-01-26' && date <= '2025-02-15';
      if (!isActive) return { date, metrics: {} };
      
      const dayHash = date.split('-').pop();
      const seed = parseInt(dayHash || '0');
      
      return {
        date,
        metrics: {
          [MetricType.SALES]: seed % 3 === 0 ? 130000 : seed % 5 === 0 ? 240000 : 0,
          [MetricType.RESPONSE]: 5 + (seed % 10),
          [MetricType.FACE_TO_FACE]: 3 + (seed % 7),
          [MetricType.DECISION_MAKER]: 2 + (seed % 4),
          [MetricType.CONTRACT]: seed % 4 === 0 ? 2 : seed % 7 === 0 ? 3 : 0,
        }
      };
    })
  },
  {
    id: '2',
    name: '山本',
    dailyData: dates.map(date => {
      const isActive = date >= '2025-01-26' && date <= '2025-02-15';
      if (!isActive) return { date, metrics: {} };
      
      const dayHash = date.split('-').pop();
      const seed = parseInt(dayHash || '0');
      
      return {
        date,
        metrics: {
          [MetricType.SALES]: seed % 4 === 0 ? 55000 : seed % 6 === 0 ? 90000 : 0,
          [MetricType.RESPONSE]: 4 + (seed % 12),
          [MetricType.FACE_TO_FACE]: 2 + (seed % 8),
          [MetricType.DECISION_MAKER]: 1 + (seed % 4),
          [MetricType.CONTRACT]: seed % 5 === 0 ? 1 : 0,
        }
      };
    })
  },
  {
    id: '3',
    name: '西尾',
    dailyData: dates.map(date => {
      const isActive = date >= '2025-02-02' && date <= '2025-02-22';
      if (!isActive) return { date, metrics: {} };
      
      const dayHash = date.split('-').pop();
      const seed = parseInt(dayHash || '0');
      
      return {
        date,
        metrics: {
          [MetricType.SALES]: 0, // In CSV, 西尾 has 0 sales but high response
          [MetricType.RESPONSE]: 10 + (seed % 20),
          [MetricType.FACE_TO_FACE]: 4 + (seed % 12),
          [MetricType.DECISION_MAKER]: 2 + (seed % 3),
          [MetricType.CONTRACT]: 0,
        }
      };
    })
  },
  {
    id: '4',
    name: '田島',
    dailyData: dates.map(date => ({
      date,
      metrics: date === '2025-02-11' ? { [MetricType.SALES]: 55000, [MetricType.RESPONSE]: 1 } : {}
    }))
  },
  {
    id: '5',
    name: '齊藤',
    dailyData: dates.map(date => ({ date, metrics: {} }))
  }
];
