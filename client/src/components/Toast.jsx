import React, { useEffect } from 'react';
import { Check, X, AlertCircle } from './Icons';

export const Toast = ({ message, type = 'success', onClose, duration = 3000 }) => {
  useEffect(() => {
    const timer = setTimeout(() => {
      onClose();
    }, duration);
    return () => clearTimeout(timer);
  }, [duration, onClose]);

  const bgClass = type === 'success' ? 'toast-success' : 'toast-error';
  const Icon = type === 'success' ? Check : AlertCircle;

  return (
    <div className={`toast ${bgClass} glass-panel`}>
      <Icon size={20} />
      <span>{message}</span>
      <button 
        onClick={onClose}
        style={{ 
          background: 'transparent', 
          border: 'none', 
          cursor: 'pointer', 
          marginLeft: 'auto', 
          display: 'flex', 
          alignItems: 'center',
          color: 'rgba(255,255,255,0.6)'
        }}
      >
        <X size={16} />
      </button>
    </div>
  );
};

export const ToastContainer = ({ toasts, removeToast }) => {
  if (toasts.length === 0) return null;

  return (
    <div className="toast-container">
      {toasts.map(t => (
        <Toast 
          key={t.id} 
          message={t.message} 
          type={t.type} 
          onClose={() => removeToast(t.id)} 
        />
      ))}
    </div>
  );
};
