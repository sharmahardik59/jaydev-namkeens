import React from 'react';

export const AppToast: React.FC<{ message: string; tone: 'success' | 'warning' | 'error' }> = ({ message, tone }) => {
  const bg = tone === 'error' ? '#BA1A1A' : tone === 'warning' ? '#9A5B00' : '#146C43';
  return (
    <div className="fixed bottom-5 right-5 z-50 rounded-xl px-4 py-3 text-sm font-medium text-white shadow-lg" style={{ backgroundColor: bg }}>
      {message}
    </div>
  );
};
