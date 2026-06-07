export type Currency = 'Bs' | 'USD' | 'EUR' | 'OTHER';
export type TransactionType = 'income' | 'expense';

export interface Category {
  id: string;
  name: string;
  type: TransactionType;
}

export interface Transaction {
  id: string;
  date: string;
  description: string;
  amount: number;
  currency: Currency;
  type: TransactionType;
  categoryId?: string;
  notes?: string;
  documentNumber?: string;
  attachment?: string;
  createdAt: number;
}

export interface AppState {
  pin: string;
  transactions: Transaction[];
  remindersEnabled: boolean;
  reminderTime: string; // e.g. "18:00"
  categories: Category[];
}
