export type TransactionType = 'INFLOW' | 'OUTFLOW';

export interface Transaction {
  id: string;
  categoryId: string;
  date: string;
  amount: number;
  type: TransactionType;
  memo?: string;
}
