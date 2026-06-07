import { useEffect } from 'react';
import { AppState } from '../types';

export function useReminders(state: AppState) {
  useEffect(() => {
    if (!state.remindersEnabled || !state.reminderTime) return;

    if (!('Notification' in window)) {
      console.log('Este navegador no soporta notificaciones de escritorio');
      return;
    }

    if (Notification.permission !== 'granted' && Notification.permission !== 'denied') {
      Notification.requestPermission();
    }

    const checkReminder = () => {
      const now = new Date();
      const [hours, minutes] = state.reminderTime.split(':').map(Number);
      
      // Calculate times
      const currentHour = now.getHours();
      const currentMinute = now.getMinutes();

      // Fire reminder if current time matches the specific hour and minute
      if (currentHour === hours && currentMinute === minutes) {
        
        // Prevent multiple notifications per minute
        const lastNotified = localStorage.getItem('lastReminderDate');
        const todayStr = now.toDateString();

        if (lastNotified !== todayStr) {
          if (Notification.permission === 'granted') {
            new Notification('Blackflow2 - Recordatorio', {
              body: 'Es hora de registrar tus ingresos y egresos de hoy.',
              icon: '/favicon.ico'
            });
          } else {
             // Fallback to alert if notifications are not permitted, but only once a day
             alert('Recordatorio de Blackflow2: ¡No olvides registrar tus facturas de hoy!');
          }
          localStorage.setItem('lastReminderDate', todayStr);
        }
      }
    };

    const interval = setInterval(checkReminder, 60000); // Check every minute
    checkReminder(); // Initial check

    return () => clearInterval(interval);
  }, [state.remindersEnabled, state.reminderTime]);
}
