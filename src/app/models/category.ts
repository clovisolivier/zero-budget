export interface Category {
  id: string;
  name: string;
  targetMonthlyAmount: number;
  targetAmount?: number;
  targetFrequency?: 'monthly' | 'bimonthly' | 'annual';
}
