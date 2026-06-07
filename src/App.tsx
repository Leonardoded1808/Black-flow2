/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { useStore } from './lib/store';
import { Login } from './components/Login';
import { Dashboard } from './components/Dashboard';
import { TransactionForm } from './components/TransactionForm';
import { SettingsAndReports } from './components/SettingsAndReports';
import { useReminders } from './lib/reminders';
import { LayoutDashboard, PlusCircle, Settings, LogOut } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

import { Transaction } from './types';

type ViewMode = 'dashboard' | 'add' | 'settings';

export default function App() {
  const { state, updatePin, addTransaction, updateTransaction, deleteTransaction, setReminders, addCategory, deleteCategory, replaceState } = useStore();
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [currentView, setCurrentView] = useState<ViewMode>('dashboard');
  const [editingTransaction, setEditingTransaction] = useState<Transaction | undefined>();

  // Activate background reminders
  useReminders(state);

  const handleResetApp = () => {
    localStorage.removeItem('blackflow2_data');
    window.location.reload();
  };

  const handleEditTransaction = (txn: Transaction) => {
    setEditingTransaction(txn);
    setCurrentView('add');
  };

  if (!isAuthenticated) {
    return (
      <Login 
        correctPin={state.pin} 
        onLogin={() => setIsAuthenticated(true)} 
        onResetPin={handleResetApp} 
      />
    );
  }

  const renderView = () => {
    switch (currentView) {
      case 'dashboard':
        return <Dashboard transactions={state.transactions} categories={state.categories} deleteTransaction={deleteTransaction} onEditTransaction={handleEditTransaction} />;
      case 'add':
        return (
          <TransactionForm 
            categories={state.categories}
            initialData={editingTransaction}
            onSave={(t) => {
              if (editingTransaction) {
                updateTransaction(t);
              } else {
                addTransaction(t);
              }
              setEditingTransaction(undefined);
              setCurrentView('dashboard');
            }} 
            onCancel={() => {
              setEditingTransaction(undefined);
              setCurrentView('dashboard');
            }} 
          />
        );
      case 'settings':
        return (
          <SettingsAndReports 
            transactions={state.transactions}
            currentPin={state.pin}
            onUpdatePin={updatePin}
            remindersEnabled={state.remindersEnabled}
            reminderTime={state.reminderTime}
            onUpdateReminders={setReminders}
            categories={state.categories}
            onAddCategory={addCategory}
            onDeleteCategory={deleteCategory}
            fullState={state}
            onImportBackup={replaceState}
          />
        );
    }
  };

  return (
    <div className="min-h-screen bg-black text-gray-200">
      {/* Header Pipeline */}
      <header className="sticky top-0 z-10 bg-black/80 backdrop-blur-md border-b border-zinc-800">
        <div className="max-w-5xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold tracking-tight text-white">
              BLACKFLOW<span className="text-red-500">2</span>
            </h1>
          </div>
          
          <nav className="flex items-center gap-1 sm:gap-2">
            <button 
              onClick={() => setCurrentView('dashboard')}
              className={`p-2 sm:px-4 sm:py-2 rounded-lg text-sm font-medium transition-colors flex items-center gap-2 ${currentView === 'dashboard' ? 'bg-zinc-800 text-white' : 'text-gray-400 hover:text-white hover:bg-zinc-900'}`}
            >
              <LayoutDashboard className="w-5 h-5" />
              <span className="hidden sm:inline">Panel</span>
            </button>
            <button 
              onClick={() => setCurrentView('add')}
              className={`p-2 sm:px-4 sm:py-2 rounded-lg text-sm font-medium transition-colors flex items-center gap-2 ${currentView === 'add' ? 'bg-red-600 text-white' : 'text-gray-400 hover:text-white hover:bg-zinc-900'}`}
            >
              <PlusCircle className="w-5 h-5" />
              <span className="hidden sm:inline">Nueva</span>
            </button>
            <div className="w-px h-6 bg-zinc-800 mx-1 sm:mx-2"></div>
            <button 
              onClick={() => setCurrentView('settings')}
              className={`p-2 rounded-lg transition-colors ${currentView === 'settings' ? 'bg-zinc-800 text-white' : 'text-gray-400 hover:text-white hover:bg-zinc-900'}`}
            >
              <Settings className="w-5 h-5" />
            </button>
            <button 
              onClick={() => setIsAuthenticated(false)}
              className="p-2 rounded-lg transition-colors text-gray-400 hover:text-red-500 hover:bg-red-500/10"
              title="Cerrar sesión"
            >
              <LogOut className="w-5 h-5" />
            </button>
          </nav>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="max-w-5xl mx-auto px-4 py-8">
        <AnimatePresence mode="wait">
          <motion.div
            key={currentView}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.2 }}
          >
            {renderView()}
          </motion.div>
        </AnimatePresence>
      </main>
    </div>
  );
}
