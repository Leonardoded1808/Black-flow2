import React, { useState, useRef } from 'react';
import { Transaction, Currency, TransactionType, Category } from '../types';
import { v4 as uuidv4 } from 'uuid';
import { format } from 'date-fns';
import { Upload, Camera, Loader2, FileImage, X } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface TransactionFormProps {
  categories: Category[];
  initialData?: Transaction;
  onSave: (t: Transaction) => void;
  onCancel: () => void;
}

const compressImage = (base64Str: string, maxWidth = 800, maxHeight = 800): Promise<string> => {
  return new Promise((resolve) => {
    const img = new Image();
    img.src = base64Str;
    img.onload = () => {
      let width = img.width;
      let height = img.height;
      if (width > height) {
        if (width > maxWidth) {
          height = Math.round((height * maxWidth) / width);
          width = maxWidth;
        }
      } else {
        if (height > maxHeight) {
          width = Math.round((width * maxHeight) / height);
          height = maxHeight;
        }
      }
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      ctx?.drawImage(img, 0, 0, width, height);
      resolve(canvas.toDataURL('image/jpeg', 0.6));
    };
  });
};

export function TransactionForm({ categories, initialData, onSave, onCancel }: TransactionFormProps) {
  const [date, setDate] = useState(initialData?.date || format(new Date(), 'yyyy-MM-dd'));
  const [description, setDescription] = useState(initialData?.description || '');
  const [amount, setAmount] = useState(initialData ? initialData.amount.toString() : '');
  const [currency, setCurrency] = useState<Currency>(initialData?.currency || 'Bs');
  const [type, setType] = useState<TransactionType>(initialData?.type || 'expense');
  const [categoryId, setCategoryId] = useState<string>(initialData?.categoryId || '');
  const [documentNumber, setDocumentNumber] = useState(initialData?.documentNumber || '');
  const [notes, setNotes] = useState(initialData?.notes || '');
  const [attachment, setAttachment] = useState<string | undefined>(initialData?.attachment);
  
  const [isProcessing, setIsProcessing] = useState(false);
  const [aiAnalysisError, setAiAnalysisError] = useState('');
  
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!description || !amount) return;
    
    onSave({
      id: initialData?.id || uuidv4(),
      date,
      description,
      amount: parseFloat(amount),
      currency,
      type,
      categoryId: categoryId || undefined,
      documentNumber: documentNumber || undefined,
      notes: notes || undefined,
      attachment,
      createdAt: initialData?.createdAt || Date.now(),
    });
    onCancel();
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsProcessing(true);
    setAiAnalysisError('');

    try {
      const base64 = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.readAsDataURL(file);
        reader.onload = () => resolve(reader.result as string);
        reader.onerror = (error) => reject(error);
      });

      // Compress attachment before saving to state
      const compressedImage = await compressImage(base64);
      setAttachment(compressedImage);

      const res = await fetch('/api/extract-invoice', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          imageBase64: base64,
          mimeType: file.type,
        }),
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => null);
        throw new Error(errData?.error || 'Error de servidor al procesar la imagen.');
      }
      
      const json = await res.json();
      const extracted = json.data;
      
      if (extracted.date) setDate(extracted.date);
      if (extracted.description) setDescription(extracted.description);
      if (extracted.amount) setAmount(extracted.amount.toString());
      if (extracted.currency) setCurrency(extracted.currency as Currency);
      if (extracted.type) setType(extracted.type as TransactionType);
      if (extracted.documentNumber) setDocumentNumber(extracted.documentNumber);
      if (extracted.notes) setNotes(extracted.notes);
      
    } catch (error: any) {
      console.error(error);
      setAiAnalysisError(error.message || 'No se pudo procesar la imagen automáticamente.');
    } finally {
      setIsProcessing(false);
      // reset file input
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const validCategories = categories.filter((c) => c.type === type);

  return (
    <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6 md:p-8 max-w-2xl mx-auto">
      <div className="mb-6 flex items-center justify-between">
        <h2 className="text-xl font-medium text-white">{initialData ? 'Editar Transacción' : 'Nueva Transacción'}</h2>
        
        <div className="relative">
          <input 
            type="file" 
            accept="image/*" 
            className="hidden" 
            ref={fileInputRef}
            onChange={handleImageUpload}
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={isProcessing}
            className="flex items-center gap-2 px-4 py-2 bg-zinc-800 hover:bg-zinc-700 text-white rounded-lg transition-colors text-sm font-medium border border-zinc-700 disabled:opacity-50"
          >
            {isProcessing ? (
              <Loader2 className="w-4 h-4 animate-spin text-gray-400" />
            ) : (
              <Camera className="w-4 h-4 text-green-400" />
            )}
            Autocompletar con IA
          </button>
        </div>
      </div>

      <AnimatePresence>
        {aiAnalysisError && (
          <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="mb-6 bg-red-900/30 border border-red-500/30 text-red-400 p-3 rounded-lg text-sm">
            {aiAnalysisError}
          </motion.div>
        )}
      </AnimatePresence>

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-2">
            <label className="block text-sm font-medium text-gray-400">Tipo</label>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => { setType('income'); setCategoryId(''); }}
                className={`flex-1 py-2 text-sm font-medium rounded-lg transition-colors border ${type === 'income' ? 'bg-green-500/20 border-green-500 text-green-400' : 'bg-transparent border-zinc-700 text-gray-400 hover:border-green-500/50'}`}
              >
                Ingreso
              </button>
              <button
                type="button"
                onClick={() => { setType('expense'); setCategoryId(''); }}
                className={`flex-1 py-2 text-sm font-medium rounded-lg transition-colors border ${type === 'expense' ? 'bg-red-500/20 border-red-500 text-red-400' : 'bg-transparent border-zinc-700 text-gray-400 hover:border-red-500/50'}`}
              >
                Egreso
              </button>
            </div>
          </div>

          <div className="space-y-2">
            <label className="block text-sm font-medium text-gray-400">Fecha</label>
            <input
              type="date"
              required
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full bg-zinc-950 border border-zinc-700 rounded-lg p-2.5 text-white focus:ring-1 focus:ring-red-500 focus:border-red-500"
            />
          </div>

          <div className="space-y-2 md:col-span-2">
            <label className="block text-sm font-medium text-gray-400">Descripción / Datos</label>
            <input
              type="text"
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Ej: Factura de servicios, venta de producto..."
              className="w-full bg-zinc-950 border border-zinc-700 rounded-lg p-2.5 text-white focus:ring-1 focus:ring-red-500 focus:border-red-500"
            />
          </div>

          <div className="space-y-2">
            <label className="block text-sm font-medium text-gray-400">Monto</label>
            <input
              type="number"
              required
              step="0.01"
              min="0"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="0.00"
              className="w-full bg-zinc-950 border border-zinc-700 rounded-lg p-2.5 text-white focus:ring-1 focus:ring-red-500 focus:border-red-500"
            />
          </div>

          <div className="space-y-2">
            <label className="block text-sm font-medium text-gray-400">Moneda</label>
            <select
              value={currency}
              onChange={(e) => setCurrency(e.target.value as Currency)}
              className="w-full bg-zinc-950 border border-zinc-700 rounded-lg p-2.5 text-white focus:ring-1 focus:ring-red-500 focus:border-red-500"
            >
              <option value="Bs">Bolívares (Bs)</option>
              <option value="USD">Dólares (USD)</option>
              <option value="EUR">Euros (EUR)</option>
              <option value="OTHER">Otra</option>
            </select>
          </div>

          <div className="space-y-2">
            <label className="block text-sm font-medium text-gray-400">Categoría</label>
            <select
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              className="w-full bg-zinc-950 border border-zinc-700 rounded-lg p-2.5 text-white focus:ring-1 focus:ring-red-500 focus:border-red-500"
            >
              <option value="">Sin Categoría</option>
              {validCategories.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </div>

          <div className="space-y-2">
            <label className="block text-sm font-medium text-gray-400">Nº Documento/Factura</label>
            <input
              type="text"
              value={documentNumber}
              onChange={(e) => setDocumentNumber(e.target.value)}
              placeholder="Opcional"
              className="w-full bg-zinc-950 border border-zinc-700 rounded-lg p-2.5 text-white focus:ring-1 focus:ring-red-500 focus:border-red-500"
            />
          </div>

          <div className="space-y-2 md:col-span-2">
            <label className="block text-sm font-medium text-gray-400">Notas Adicionales</label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Opcional"
              rows={2}
              className="w-full bg-zinc-950 border border-zinc-700 rounded-lg p-2.5 text-white focus:ring-1 focus:ring-red-500 focus:border-red-500 resize-none"
            />
          </div>

          {attachment && (
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-gray-400 mb-2">Archivo Adjunto</label>
              <div className="relative inline-block">
                <img src={attachment} alt="Adjunto" className="h-32 object-contain rounded-lg border border-zinc-700 bg-zinc-950" />
                <button
                  type="button"
                  onClick={() => setAttachment(undefined)}
                  className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-1 hover:bg-red-600 transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}
        </div>

        <div className="pt-4 flex gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="flex-1 py-3 px-4 border border-zinc-700 rounded-lg text-sm font-medium text-gray-300 hover:bg-zinc-800 transition-colors"
          >
            Cancelar
          </button>
          <button
            type="submit"
            className="flex-1 py-3 px-4 bg-red-600 hover:bg-red-700 text-white rounded-lg text-sm font-medium transition-colors"
          >
            Guardar Transacción
          </button>
        </div>
      </form>
    </div>
  );
}
