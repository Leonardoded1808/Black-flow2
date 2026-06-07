import React, { useState } from 'react';
import { Lock, AlertCircle, RefreshCw } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface LoginProps {
  correctPin: string;
  onLogin: () => void;
  onResetPin: () => void;
}

export function Login({ correctPin, onLogin, onResetPin }: LoginProps) {
  const [pin, setPin] = useState('');
  const [error, setError] = useState(false);
  const [forgotMode, setForgotMode] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (pin === correctPin) {
      setError(false);
      onLogin();
    } else {
      setError(true);
      setPin('');
    }
  };

  return (
    <div className="min-h-screen bg-black flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="max-w-md w-full"
      >
        <div className="text-center mb-10">
          <h1 className="text-4xl font-bold tracking-tight text-white mb-2">BLACKFLOW<span className="text-red-500">2</span></h1>
          <p className="text-gray-400 font-medium">Sistema Contable Seguro</p>
        </div>

        <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-8 shadow-2xl">
          <AnimatePresence mode="wait">
            {!forgotMode ? (
              <motion.form 
                key="login-form"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onSubmit={handleSubmit} 
                className="space-y-6"
              >
                <div className="space-y-2">
                  <label htmlFor="pin" className="block text-sm font-medium text-gray-300">
                    PIN de Acceso
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                      <Lock className="h-5 w-5 text-gray-500" />
                    </div>
                    <input
                      id="pin"
                      type="password"
                      inputMode="numeric"
                      value={pin}
                      onChange={(e) => {
                        setPin(e.target.value);
                        setError(false);
                      }}
                      className="block w-full pl-10 pr-3 py-3 border border-zinc-700 rounded-lg leading-5 bg-zinc-950 text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-red-500 sm:text-lg transition-colors"
                      placeholder="••••"
                      autoFocus
                    />
                  </div>
                  {error && (
                    <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-red-500 text-sm mt-2 flex items-center gap-1">
                      <AlertCircle className="w-4 h-4" /> PIN incorrecto
                    </motion.p>
                  )}
                </div>

                <div className="pt-2">
                  <button
                    type="submit"
                    className="w-full flex justify-center py-3 px-4 border border-transparent rounded-lg shadow-sm text-sm font-medium text-white bg-red-600 hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500 focus:ring-offset-zinc-900 transition-colors"
                  >
                    Ingresar
                  </button>
                </div>
                
                <div className="text-center">
                  <button
                    type="button"
                    onClick={() => setForgotMode(true)}
                    className="text-sm text-gray-400 hover:text-white transition-colors"
                  >
                    ¿Olvidaste el PIN?
                  </button>
                </div>
              </motion.form>
            ) : (
              <motion.div 
                key="forgot-mode"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="space-y-6 text-center"
              >
                <div className="mx-auto w-12 h-12 bg-red-500/10 rounded-full flex items-center justify-center mb-4">
                  <RefreshCw className="h-6 w-6 text-red-500" />
                </div>
                <h3 className="text-xl font-medium text-white">Recuperar Acceso</h3>
                <p className="text-gray-400 text-sm">
                  Por razones de seguridad, si has perdido el PIN, la aplicación se reiniciará a su estado de fábrica (PIN: 18087350) pero perderás todos los datos registrados localmente.
                </p>
                <div className="pt-4 flex flex-col gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      onResetPin();
                      setForgotMode(false);
                      setPin('');
                    }}
                    className="w-full flex justify-center py-3 px-4 border border-red-500/30 rounded-lg shadow-sm text-sm font-medium text-red-500 bg-red-500/10 hover:bg-red-500/20 focus:outline-none transition-colors"
                  >
                    Reiniciar Sistema
                  </button>
                  <button
                    type="button"
                    onClick={() => setForgotMode(false)}
                    className="w-full flex justify-center py-3 px-4 border border-zinc-700 rounded-lg shadow-sm text-sm font-medium text-white bg-zinc-800 hover:bg-zinc-700 focus:outline-none transition-colors"
                  >
                    Volver Atrás
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </motion.div>
    </div>
  );
}
