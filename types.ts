
export enum MetricType {
  SALES = '売上',
  RESPONSE = '対応',
  FACE_TO_FACE = '対面',
  TRUNK_CHECK = '幹線確認',
  DECISION_MAKER = '主権者',
  ANTENNA_REACTION = 'アンテナリアクション',
  OPTICAL_FEE_CHECK = '光料金確認',
  BUNDLE_FEE_CHECK = 'まとめ料金確認',
  DETAIL_CHECK = '明細確認',
  PROVISIONAL_PRE = '仮プレ',
  PROVISIONAL_REACTION = '仮プレリアクション',
  IN_HOME = '宅内',
  CONTRACT = '成約',
  CONTACT_A = '接触Ａ',
  HOLD = '同日保留'
}

export interface DailyData {
  date: string; // ISO string or YYYY-MM-DD
  metrics: Partial<Record<MetricType, number>>;
}

export interface StaffPerformance {
  id: string;
  name: string;
  dailyData: DailyData[];
}

export interface SummaryStats {
  totalSales: number;
  totalResponses: number;
  totalContracts: number;
  avgContractRate: number;
  avgProductivity: number;
}

export interface MonthlySummary extends SummaryStats {
  month: string; // YYYY-MM
}
