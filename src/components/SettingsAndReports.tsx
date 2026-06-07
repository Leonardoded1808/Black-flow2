import React, { useState, useRef } from 'react';
import { Transaction, Category, AppState } from '../types';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import * as XLSX from 'xlsx';
import { format, isWithinInterval, parseISO } from 'date-fns';
import { FileText, FileSpreadsheet, Download, Settings, Save, BellRing, Tags, Plus, Trash2, HardDriveUpload, HardDriveDownload } from 'lucide-react';
import { v4 as uuidv4 } from 'uuid';

interface ReportsProps {
  transactions: Transaction[];
  currentPin: string;
  onUpdatePin: (pin: string) => void;
  remindersEnabled: boolean;
  reminderTime: string;
  onUpdateReminders: (enabled: boolean, time: string) => void;
  categories: Category[];
  onAddCategory: (cat: Category) => void;
  onDeleteCategory: (id: string) => void;
  fullState: AppState;
  onImportBackup: (state: AppState) => void;
}

export function SettingsAndReports({ transactions, currentPin, onUpdatePin, remindersEnabled, reminderTime, onUpdateReminders, categories, onAddCategory, onDeleteCategory, fullState, onImportBackup }: ReportsProps) {
  const [startDate, setStartDate] = useState(format(new Date(new Date().getFullYear(), new Date().getMonth(), 1), 'yyyy-MM-dd'));
  const [endDate, setEndDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  
  const [newPin, setNewPin] = useState('');
  const [pinMessage, setPinMessage] = useState('');

  const [localReminderEnabled, setLocalReminderEnabled] = useState(remindersEnabled);
  const [localReminderTime, setLocalReminderTime] = useState(reminderTime);

  const [newCategoryName, setNewCategoryName] = useState('');
  const [newCategoryType, setNewCategoryType] = useState<'income' | 'expense'>('expense');

  const [notification, setNotification] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [importPendingJson, setImportPendingJson] = useState<AppState | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const showNotification = (message: string, type: 'success' | 'error' = 'success') => {
    setNotification({ message, type });
    setTimeout(() => setNotification(null), 3000);
  };

  const handleUpdatePin = (e: React.FormEvent) => {
    e.preventDefault();
    if (newPin.length < 4) {
      setPinMessage('El PIN debe tener al menos 4 dígitos');
      return;
    }
    onUpdatePin(newPin);
    setNewPin('');
    setPinMessage('PIN actualizado con éxito');
    setTimeout(() => setPinMessage(''), 3000);
  };

  const handleSaveReminders = () => {
    onUpdateReminders(localReminderEnabled, localReminderTime);
    showNotification('Configuración de recordatorios guardada');
  };

  const handleAddCategory = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCategoryName.trim()) return;
    onAddCategory({
      id: uuidv4(),
      name: newCategoryName.trim(),
      type: newCategoryType,
    });
    setNewCategoryName('');
  };

  const filterTransactions = () => {
    const start = parseISO(startDate);
    const end = parseISO(endDate);
    
    end.setHours(23, 59, 59, 999);
    start.setHours(0, 0, 0, 0);

    return transactions.filter(t => {
      const tDate = parseISO(t.date);
      return isWithinInterval(tDate, { start, end });
    }).sort((a, b) => b.createdAt - a.createdAt);
  };

  const downloadPDF = () => {
    const filtered = filterTransactions();
    const doc = new jsPDF();
    
    doc.setFontSize(18);
    doc.text('Reporte Contable - Blackflow2', 14, 22);
    
    doc.setFontSize(11);
    doc.text(`Período: ${startDate} al ${endDate}`, 14, 30);

    let totalIncome = 0;
    let totalExpense = 0;

    const tableData = filtered.map(t => {
      if (t.type === 'income') totalIncome += t.amount;
      if (t.type === 'expense') totalExpense += t.amount;
      
      const cat = categories.find(c => c.id === t.categoryId)?.name || 'Sin Categoría';

      return [
        t.date,
        t.type === 'income' ? 'Ingreso' : 'Egreso',
        cat,
        t.description,
        `${t.amount.toLocaleString('en-US', { minimumFractionDigits: 2 })} ${t.currency}`
      ];
    });

    autoTable(doc, {
      startY: 36,
      head: [['Fecha', 'Tipo', 'Categoría', 'Descripción', 'Monto']],
      body: tableData,
      theme: 'grid',
      styles: { fontSize: 10 },
      headStyles: { fillColor: [40, 40, 40] }
    });

    const finalY = (doc as any).lastAutoTable.finalY || 40;
    doc.setFontSize(12);
    doc.text(`Total Ingresos: ${totalIncome.toLocaleString('en-US', { minimumFractionDigits: 2 })}`, 14, finalY + 10);
    doc.text(`Total Egresos: ${totalExpense.toLocaleString('en-US', { minimumFractionDigits: 2 })}`, 14, finalY + 18);
    doc.text(`Balance: ${(totalIncome - totalExpense).toLocaleString('en-US', { minimumFractionDigits: 2 })}`, 14, finalY + 26);

    doc.save(`blackflow2-reporte-${startDate}-${endDate}.pdf`);
  };

  const downloadExcel = () => {
    const filtered = filterTransactions();
    
    const wsData = filtered.map(t => {
      const cat = categories.find(c => c.id === t.categoryId)?.name || 'Sin Categoría';
      return {
        Fecha: t.date,
        Tipo: t.type === 'income' ? 'Ingreso' : 'Egreso',
        Categoría: cat,
        Descripción: t.description,
        Documento: t.documentNumber || '',
        Monto: t.amount,
        Moneda: t.currency,
        Notas: t.notes || ''
      };
    });

    const ws = XLSX.utils.json_to_sheet(wsData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Transacciones");
    
    XLSX.writeFile(wb, `blackflow2-reporte-${startDate}-${endDate}.xlsx`);
  };

  const handleExportBackup = () => {
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(fullState));
    const downloadAnchorNode = document.createElement('a');
    downloadAnchorNode.setAttribute("href",     dataStr);
    downloadAnchorNode.setAttribute("download", `blackflow2-backup-${format(new Date(), 'yyyy-MM-dd')}.json`);
    document.body.appendChild(downloadAnchorNode); // required for firefox
    downloadAnchorNode.click();
    downloadAnchorNode.remove();
  };

  const handleImportBackup = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const json = JSON.parse(event.target?.result as string);
        if (json && json.transactions) {
          setImportPendingJson(json);
        } else {
          showNotification('Archivo de backup inválido.', 'error');
        }
      } catch (error) {
        showNotification('Error leyendo el archivo. Asegúrate de que sea un JSON válido.', 'error');
      }
      if (fileInputRef.current) fileInputRef.current.value = '';
    };
    reader.readAsText(file);
  };

  return (
    <div className="space-y-8 max-w-4xl mx-auto relative">
      {notification && (
        <div className={`fixed top-4 right-4 z-50 px-4 py-3 rounded-lg shadow-lg border text-sm font-medium ${
          notification.type === 'success' ? 'bg-green-500/10 border-green-500/20 text-green-500' : 'bg-red-500/10 border-red-500/20 text-red-500'
        }`}>
          {notification.message}
        </div>
      )}

      {importPendingJson && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div
            className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6 max-w-sm w-full shadow-2xl"
          >
            <div className="text-center mb-6">
              <div className="mx-auto w-12 h-12 bg-red-500/10 rounded-full flex items-center justify-center mb-4">
                <HardDriveUpload className="h-6 w-6 text-red-500" />
              </div>
              <h3 className="text-lg font-medium text-white mb-2">¿Restaurar Backup?</h3>
              <p className="text-sm text-gray-400">Se reemplazarán todos tus datos actuales por los del backup. Esta acción no se puede deshacer.</p>
            </div>
            <div className="flex gap-3">
              <button
                onClick={() => setImportPendingJson(null)}
                className="flex-1 px-4 py-2.5 rounded-lg text-sm font-medium bg-zinc-800 hover:bg-zinc-700 text-white transition-colors"
              >
                Cancelar
              </button>
              <button
                onClick={() => {
                  if (importPendingJson) {
                    onImportBackup(importPendingJson);
                    setImportPendingJson(null);
                    showNotification('Backup importado con éxito');
                  }
                }}
                className="flex-1 px-4 py-2.5 rounded-lg text-sm font-medium bg-red-600 hover:bg-red-700 text-white transition-colors"
              >
                Restaurar
              </button>
            </div>
          </div>
        </div>
      )}
      <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <Download className="w-5 h-5 text-gray-400" />
            <h2 className="text-xl font-medium text-white">Reportes</h2>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
          <div className="space-y-2">
            <label className="block text-sm font-medium text-gray-400">Fecha Inicio</label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-full bg-zinc-950 border border-zinc-700 rounded-lg p-2.5 text-white"
            />
          </div>
          <div className="space-y-2">
            <label className="block text-sm font-medium text-gray-400">Fecha Fin</label>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="w-full bg-zinc-950 border border-zinc-700 rounded-lg p-2.5 text-white"
            />
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-4">
          <button
            onClick={downloadPDF}
            className="flex-1 flex items-center justify-center gap-2 py-3 px-4 bg-red-600/10 hover:bg-red-600/20 border border-red-500/30 text-red-500 rounded-lg transition-colors font-medium text-sm"
          >
            <FileText className="w-5 h-5" />
            Descargar PDF
          </button>
          <button
            onClick={downloadExcel}
            className="flex-1 flex items-center justify-center gap-2 py-3 px-4 bg-green-500/10 hover:bg-green-500/20 border border-green-500/30 text-green-500 rounded-lg transition-colors font-medium text-sm"
          >
            <FileSpreadsheet className="w-5 h-5" />
            Descargar Excel
          </button>
        </div>
      </div>

      <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6">
        <div className="flex items-center gap-3 mb-6">
          <Tags className="w-5 h-5 text-gray-400" />
          <h2 className="text-xl font-medium text-white">Categorías</h2>
        </div>
        
        <form onSubmit={handleAddCategory} className="flex gap-3 mb-6">
          <select
            value={newCategoryType}
            onChange={(e) => setNewCategoryType(e.target.value as any)}
            className="bg-zinc-950 border border-zinc-700 rounded-lg p-2.5 text-white"
          >
            <option value="expense">Egreso</option>
            <option value="income">Ingreso</option>
          </select>
          <input
            type="text"
            required
            value={newCategoryName}
            onChange={(e) => setNewCategoryName(e.target.value)}
            placeholder="Nueva categoría..."
            className="flex-1 bg-zinc-950 border border-zinc-700 rounded-lg p-2.5 text-white"
          />
          <button
            type="submit"
            className="px-4 py-2 bg-zinc-800 hover:bg-zinc-700 text-white rounded-lg transition-colors flex items-center gap-2"
          >
            <Plus className="w-4 h-4" />
          </button>
        </form>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <h3 className="text-sm font-medium text-green-400 mb-3">Ingresos</h3>
            <div className="space-y-2">
              {categories.filter(c => c.type === 'income').map(c => (
                <div key={c.id} className="flex items-center justify-between p-3 bg-zinc-950 border border-zinc-800 rounded-lg">
                  <span className="text-sm text-gray-300">{c.name}</span>
                  <button onClick={() => onDeleteCategory(c.id)} className="text-gray-500 hover:text-red-500"><Trash2 className="w-4 h-4"/></button>
                </div>
              ))}
            </div>
          </div>
          <div>
            <h3 className="text-sm font-medium text-red-500 mb-3">Egresos</h3>
            <div className="space-y-2">
              {categories.filter(c => c.type === 'expense').map(c => (
                <div key={c.id} className="flex items-center justify-between p-3 bg-zinc-950 border border-zinc-800 rounded-lg">
                  <span className="text-sm text-gray-300">{c.name}</span>
                  <button onClick={() => onDeleteCategory(c.id)} className="text-gray-500 hover:text-red-500"><Trash2 className="w-4 h-4"/></button>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6">
          <div className="flex items-center gap-3 mb-6">
            <Settings className="w-5 h-5 text-gray-400" />
            <h2 className="text-xl font-medium text-white">Cambiar PIN</h2>
          </div>
          <form onSubmit={handleUpdatePin} className="space-y-4">
            <div className="space-y-2">
              <label className="block text-sm font-medium text-gray-400">Nuevo PIN</label>
              <input
                type="password"
                inputMode="numeric"
                required
                value={newPin}
                onChange={(e) => setNewPin(e.target.value)}
                placeholder="••••"
                className="w-full bg-zinc-950 border border-zinc-700 rounded-lg p-2.5 text-white focus:ring-1 focus:ring-red-500 focus:border-red-500"
              />
            </div>
            {pinMessage && (
              <p className={`text-sm ${pinMessage.includes('éxito') ? 'text-green-500' : 'text-red-500'}`}>
                {pinMessage}
              </p>
            )}
            <button
              type="submit"
              className="w-full flex items-center justify-center gap-2 py-2.5 px-4 bg-zinc-800 hover:bg-zinc-700 text-white rounded-lg transition-colors text-sm font-medium border border-zinc-700"
            >
              <Save className="w-4 h-4" />
              Guardar Nuevo PIN
            </button>
          </form>
        </div>

        <div className="space-y-8">
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6">
            <div className="flex items-center gap-3 mb-6">
              <BellRing className="w-5 h-5 text-gray-400" />
              <h2 className="text-xl font-medium text-white">Recordatorios Diarios</h2>
            </div>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-sm text-gray-400">Activar notificaciones</span>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input 
                    type="checkbox" 
                    checked={localReminderEnabled} 
                    onChange={(e) => setLocalReminderEnabled(e.target.checked)} 
                    className="sr-only peer" 
                  />
                  <div className="w-11 h-6 bg-zinc-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-red-500"></div>
                </label>
              </div>
              {localReminderEnabled && (
                <div className="space-y-2 pt-2 border-t border-zinc-800">
                  <label className="block text-sm font-medium text-gray-400">Hora del recordatorio</label>
                  <input
                    type="time"
                    value={localReminderTime}
                    onChange={(e) => setLocalReminderTime(e.target.value)}
                    className="w-full bg-zinc-950 border border-zinc-700 rounded-lg p-2.5 text-white"
                  />
                </div>
              )}
              <button
                onClick={handleSaveReminders}
                className="w-full flex items-center justify-center gap-2 py-2.5 px-4 bg-zinc-800 hover:bg-zinc-700 text-white rounded-lg transition-colors text-sm font-medium border border-zinc-700 mt-2"
              >
                <Save className="w-4 h-4" />
                Guardar Configuración
              </button>
            </div>
          </div>

          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6">
            <div className="flex items-center gap-3 mb-6">
              <HardDriveDownload className="w-5 h-5 text-gray-400" />
              <h2 className="text-xl font-medium text-white">Respaldo (Backup)</h2>
            </div>
            <div className="flex gap-4">
              <button
                onClick={handleExportBackup}
                className="flex-1 flex items-center justify-center gap-2 py-2.5 px-4 bg-blue-600/10 hover:bg-blue-600/20 border border-blue-500/30 text-blue-500 rounded-lg transition-colors font-medium text-sm"
              >
                <HardDriveDownload className="w-4 h-4" />
                Exportar
              </button>
              
              <input 
                type="file" 
                accept=".json" 
                className="hidden" 
                ref={fileInputRef}
                onChange={handleImportBackup}
              />
              <button
                onClick={() => fileInputRef.current?.click()}
                className="flex-1 flex items-center justify-center gap-2 py-2.5 px-4 bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-white rounded-lg transition-colors font-medium text-sm"
              >
                <HardDriveUpload className="w-4 h-4" />
                Importar
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
