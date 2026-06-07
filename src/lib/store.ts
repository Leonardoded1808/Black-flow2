import { useState, useEffect } from 'react';
import { Transaction, AppState, Category } from '../types';

const DEFAULT_PIN = '18087350';
const STORAGE_KEY = 'blackflow2_data';

const defaultCategories: Category[] = [
  { id: '1', name: 'Alimentación', type: 'expense' },
  { id: '2', name: 'Transporte', type: 'expense' },
  { id: '3', name: 'Servicios', type: 'expense' },
  { id: '4', name: 'Salario', type: 'income' },
  { id: '5', name: 'Ventas', type: 'income' },
];

const defaultState: AppState = {
  pin: DEFAULT_PIN,
  transactions: [],
  remindersEnabled: true,
  reminderTime: '18:00',
  categories: defaultCategories,
};

export const useStore = () => {
  const [state, setState] = useState<AppState>(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        // Ensure categories exist in parsed state, if old backup
        return { ...defaultState, ...parsed, categories: parsed.categories || defaultCategories };
      } catch (e) {
        return defaultState;
      }
    }
    return defaultState;
  });

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }, [state]);

  const updatePin = (newPin: string) => {
    setState((s) => ({ ...s, pin: newPin }));
  };

  const addTransaction = (txn: Transaction) => {
    setState((s) => ({
      ...s,
      transactions: [...s.transactions, txn],
    }));
  };

  const updateTransaction = (updatedTxn: Transaction) => {
    setState((s) => ({
      ...s,
      transactions: s.transactions.map((t) => t.id === updatedTxn.id ? updatedTxn : t),
    }));
  };

  const deleteTransaction = (id: string) => {
    setState((s) => ({
      ...s,
      transactions: s.transactions.filter((t) => t.id !== id),
    }));
  };

  const setReminders = (enabled: boolean, time: string) => {
    setState((s) => ({
      ...s,
      remindersEnabled: enabled,
      reminderTime: time,
    }));
  };

  const addCategory = (category: Category) => {
    setState((s) => ({
      ...s,
      categories: [...s.categories, category],
    }));
  };

  const deleteCategory = (id: string) => {
    setState((s) => ({
      ...s,
      categories: s.categories.filter((c) => c.id !== id),
    }));
  };

  const replaceState = (newState: AppState) => {
    setState({ ...defaultState, ...newState, categories: newState.categories || defaultCategories });
  };

  return {
    state,
    updatePin,
    addTransaction,
    updateTransaction,
    deleteTransaction,
    setReminders,
    addCategory,
    deleteCategory,
    replaceState,
  };
};
