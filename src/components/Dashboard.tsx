import React, { useState } from 'react';
import { Transaction, Category } from '../types';
import { ArrowDownRight, ArrowUpRight, Wallet, ChevronLeft, ChevronRight, FileText, Trash2, Calendar, FileImage, Tag, FileSpreadsheet, Edit } from 'lucide-react';
import { format, addMonths, subMonths, isSameMonth, parseISO } from 'date-fns';
import { es } from 'date-fns/locale';
import { motion, AnimatePresence } from 'motion/react';

interface DashboardProps {
  transactions: Transaction[];
  categories: Category[];
  deleteTransaction: (id: string) => void;
  onEditTransaction: (txn: Transaction) => void;
}

export function Dashboard({ transactions, categories, deleteTransaction, onEditTransaction }: DashboardProps) {
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [viewMode, setViewMode] = useState<'overview' | 'income' | 'expense'>('overview');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [transactionToDelete, setTransactionToDelete] = useState<string | null>(null);

  const prevMonth = () => setCurrentMonth(subMonths(currentMonth, 1));
  const nextMonth = () => setCurrentMonth(addMonths(currentMonth, 1));

  const filteredTransactions = transactions.filter(t => {
    const tDate = parseISO(t.date);
    return isSameMonth(tDate, currentMonth);
  });

  const incomeByCurrency = filteredTransactions
    .filter((t) => t.type === 'income')
    .reduce((acc, curr) => {
      acc[curr.currency] = (acc[curr.currency] || 0) + curr.amount;
      return acc;
    }, {} as Record<string, number>);

  const expenseByCurrency = filteredTransactions
    .filter((t) => t.type === 'expense')
    .reduce((acc, curr) => {
      acc[curr.currency] = (acc[curr.currency] || 0) + curr.amount;
      return acc;
    }, {} as Record<string, number>);

  const currencies = ['Bs', 'USD', 'EUR', 'OTHER'] as const;
  const balances = currencies.reduce((acc, c) => {
    acc[c] = (incomeByCurrency[c] || 0) - (expenseByCurrency[c] || 0);
    return acc;
  }, {} as Record<string, number>);

  const totalIncome = Object.values(incomeByCurrency).reduce((a, b) => a + b, 0);
  const totalExpense = Object.values(expenseByCurrency).reduce((a, b) => a + b, 0);

  const displayTransactions = viewMode === 'overview' 
    ? [...filteredTransactions].sort((a, b) => b.createdAt - a.createdAt).slice(0, 10)
    : filteredTransactions.filter(t => t.type === viewMode).sort((a, b) => b.createdAt - a.createdAt);

  const getCategoryName = (id?: string) => {
    return categories.find(c => c.id === id)?.name || 'Sin Categoría';
  };

  const toggleExpand = (id: string) => {
    setExpandedId(expandedId === id ? null : id);
  };

  const monthName = format(currentMonth, 'MMMM yyyy', { locale: es });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between bg-zinc-900 border border-zinc-800 p-4 rounded-2xl">
        <button onClick={prevMonth} className="p-2 hover:bg-zinc-800 rounded-lg text-gray-400 hover:text-white transition-colors">
          <ChevronLeft className="w-5 h-5" />
        </button>
        <span className="text-lg font-medium text-white capitalize">{monthName}</span>
        <button onClick={nextMonth} className="p-2 hover:bg-zinc-800 rounded-lg text-gray-400 hover:text-white transition-colors">
          <ChevronRight className="w-5 h-5" />
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 border-b border-zinc-800 pb-6">
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} 
          onClick={() => setViewMode('overview')}
          className={`cursor-pointer bg-zinc-900 border p-6 rounded-2xl relative overflow-hidden transition-colors ${viewMode === 'overview' ? 'border-blue-500' : 'border-zinc-800 hover:border-zinc-700'}`}
        >
          <div className="flex items-center gap-3 text-gray-400 mb-2">
            <Wallet className="w-5 h-5 text-blue-500" />
            <span className="font-medium">Balance</span>
          </div>
          <h3 className="text-3xl font-bold text-white flex flex-col gap-1">
            {currencies.map(c => (
              <div key={c} className="flex items-baseline gap-2">
                <span className="text-xl">{balances[c].toLocaleString('en-US', { minimumFractionDigits: 2 })}</span>
                <span className="text-sm text-gray-500 font-medium">{c}</span>
              </div>
            ))}
          </h3>
          <div className="absolute top-0 right-0 p-4 opacity-5 pointer-events-none">
            <Wallet className="w-24 h-24" />
          </div>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} 
          onClick={() => setViewMode('income')}
          className={`cursor-pointer bg-zinc-900 border p-6 rounded-2xl relative overflow-hidden transition-colors ${viewMode === 'income' ? 'border-green-500' : 'border-zinc-800 hover:border-zinc-700'}`}
        >
          <div className="flex items-center gap-3 text-green-500 mb-2">
            <div className="bg-green-500/10 p-1.5 rounded-lg border border-green-500/20">
              <ArrowUpRight className="w-4 h-4" />
            </div>
            <span className="font-medium">Ingresos</span>
          </div>
          <h3 className="text-3xl font-bold text-white flex flex-col gap-1">
            {currencies.map(c => (
              <div key={c} className="flex items-baseline gap-2">
                <span className="text-xl">{(incomeByCurrency[c] || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}</span>
                <span className="text-sm text-gray-500 font-medium">{c}</span>
              </div>
            ))}
          </h3>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }} 
          onClick={() => setViewMode('expense')}
          className={`cursor-pointer bg-zinc-900 border p-6 rounded-2xl relative overflow-hidden transition-colors ${viewMode === 'expense' ? 'border-red-500' : 'border-zinc-800 hover:border-zinc-700'}`}
        >
          <div className="flex items-center gap-3 text-red-500 mb-2">
            <div className="bg-red-500/10 p-1.5 rounded-lg border border-red-500/20">
              <ArrowDownRight className="w-4 h-4" />
            </div>
            <span className="font-medium">Egresos</span>
          </div>
          <h3 className="text-3xl font-bold text-white flex flex-col gap-1">
            {currencies.map(c => (
              <div key={c} className="flex items-baseline gap-2">
                <span className="text-xl">{(expenseByCurrency[c] || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}</span>
                <span className="text-sm text-gray-500 font-medium">{c}</span>
              </div>
            ))}
          </h3>
        </motion.div>
      </div>

      <div className="bg-zinc-900 border border-zinc-800 rounded-2xl overflow-hidden">
        <div className="p-6 border-b border-zinc-800 flex justify-between items-center">
          <h3 className="text-lg font-medium text-white">
            {viewMode === 'overview' ? 'Transacciones Recientes' : viewMode === 'income' ? 'Todos los Ingresos' : 'Todos los Egresos'}
          </h3>
        </div>
        
        {displayTransactions.length === 0 ? (
          <div className="p-8 text-center text-gray-500">
            No hay transacciones registradas en este período.
          </div>
        ) : (
          <div className="divide-y divide-zinc-800">
            {displayTransactions.map((t) => {
              const isExpanded = expandedId === t.id;
              const isIncome = t.type === 'income';

              return (
                <div key={t.id} className="relative transition-colors">
                  <div 
                    onClick={() => toggleExpand(t.id)}
                    className={`p-4 md:p-6 flex items-center justify-between cursor-pointer hover:bg-zinc-800/80 ${isExpanded ? 'bg-zinc-800/40' : ''}`}
                  >
                    <div className="flex items-center gap-4">
                      <div className={`p-2 rounded-full border ${isIncome ? 'bg-green-500/10 text-green-500 border-green-500/20' : 'bg-red-500/10 text-red-500 border-red-500/20'}`}>
                        {isIncome ? <ArrowUpRight className="w-5 h-5" /> : <ArrowDownRight className="w-5 h-5" />}
                      </div>
                      <div>
                        <p className="font-medium text-white line-clamp-1">{t.description}</p>
                        <p className="text-sm text-gray-500 flex items-center gap-2">
                          <span>{t.date}</span>
                          <span className="w-1 h-1 rounded-full bg-zinc-600"></span>
                          <span className="text-zinc-400">{getCategoryName(t.categoryId)}</span>
                        </p>
                      </div>
                    </div>
                    <div className={`font-medium whitespace-nowrap pl-4 ${isIncome ? 'text-green-500' : 'text-red-500'}`}>
                      {isIncome ? '+' : '-'}{t.amount.toLocaleString('en-US', { minimumFractionDigits: 2 })} {t.currency}
                    </div>
                  </div>

                  <AnimatePresence>
                    {isExpanded && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        className="overflow-hidden border-t border-zinc-800 bg-zinc-950/50"
                      >
                        <div className="p-6 md:p-8 space-y-6">
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div className="space-y-4 text-sm">
                              {t.documentNumber && (
                                <div className="flex gap-2 text-gray-300">
                                  <FileText className="w-5 h-5 text-gray-500 shrink-0" />
                                  <div>
                                    <p className="text-gray-500 text-xs uppercase tracking-wider">Factura / Documento</p>
                                    <p className="font-medium">{t.documentNumber}</p>
                                  </div>
                                </div>
                              )}
                              {t.notes && (
                                <div className="flex gap-2 text-gray-300">
                                  <FileSpreadsheet className="w-5 h-5 text-gray-500 shrink-0" />
                                  <div>
                                    <p className="text-gray-500 text-xs uppercase tracking-wider">Notas Adicionales</p>
                                    <p className="font-medium whitespace-pre-wrap leading-relaxed">{t.notes}</p>
                                  </div>
                                </div>
                              )}
                            </div>

                            {t.attachment && (
                              <div className="space-y-2">
                                <p className="text-gray-500 text-xs uppercase tracking-wider flex items-center gap-2">
                                  <FileImage className="w-4 h-4" /> Adjunto
                                </p>
                                <a href={t.attachment} target="_blank" rel="noreferrer" className="block w-fit rounded-lg overflow-hidden border border-zinc-700 hover:border-zinc-500 transition-colors">
                                  <img src={t.attachment} alt="Adjunto" className="max-h-32 object-contain bg-zinc-900" />
                                </a>
                              </div>
                            )}
                          </div>

                          <div className="pt-4 flex justify-end gap-3">
                            <button 
                              onClick={(e) => {
                                e.stopPropagation();
                                onEditTransaction(t);
                              }}
                              className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-blue-500 hover:bg-blue-500/10 rounded-lg transition-colors border border-transparent hover:border-blue-500/20"
                            >
                              <Edit className="w-4 h-4" />
                              Editar Transacción
                            </button>
                            <button 
                              onClick={(e) => {
                                e.stopPropagation();
                                setTransactionToDelete(t.id);
                              }}
                              className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-red-500 hover:bg-red-500/10 rounded-lg transition-colors border border-transparent hover:border-red-500/20"
                            >
                              <Trash2 className="w-4 h-4" />
                              Eliminar
                            </button>
                          </div>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <AnimatePresence>
        {transactionToDelete && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6 max-w-sm w-full shadow-2xl"
            >
              <div className="text-center mb-6">
                <div className="mx-auto w-12 h-12 bg-red-500/10 rounded-full flex items-center justify-center mb-4">
                  <Trash2 className="h-6 w-6 text-red-500" />
                </div>
                <h3 className="text-lg font-medium text-white mb-2">¿Eliminar transacción?</h3>
                <p className="text-sm text-gray-400">Esta acción no se puede deshacer. Los datos serán eliminados permanentemente.</p>
              </div>
              <div className="flex gap-3">
                <button
                  onClick={() => setTransactionToDelete(null)}
                  className="flex-1 px-4 py-2.5 rounded-lg text-sm font-medium bg-zinc-800 hover:bg-zinc-700 text-white transition-colors"
                >
                  Cancelar
                </button>
                <button
                  onClick={() => {
                    if (transactionToDelete) {
                      deleteTransaction(transactionToDelete);
                      setTransactionToDelete(null);
                    }
                  }}
                  className="flex-1 px-4 py-2.5 rounded-lg text-sm font-medium bg-red-600 hover:bg-red-700 text-white transition-colors"
                >
                  Sí, eliminar
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
