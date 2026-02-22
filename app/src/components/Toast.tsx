'use client';
import React, { createContext, useContext, useState, useCallback, ReactNode } from 'react';
import { CheckCircle, XCircle, AlertCircle, Info, X } from 'lucide-react';

type ToastType = 'success' | 'error' | 'warning' | 'info';

interface Toast {
    id: number;
    message: string;
    type: ToastType;
}

interface ToastContextType {
    toast: (message: string, type?: ToastType) => void;
    success: (message: string) => void;
    error: (message: string) => void;
    warning: (message: string) => void;
    info: (message: string) => void;
}

const ToastContext = createContext<ToastContextType | undefined>(undefined);

export function ToastProvider({ children }: { children: ReactNode }) {
    const [toasts, setToasts] = useState<Toast[]>([]);

    const removeToast = useCallback((id: number) => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
    }, []);

    const toast = useCallback((message: string, type: ToastType = 'info') => {
        const id = Date.now();
        setToasts((prev) => [...prev, { id, message, type }]);
        setTimeout(() => removeToast(id), 5000);
    }, [removeToast]);

    const success = useCallback((msg: string) => toast(msg, 'success'), [toast]);
    const error = useCallback((msg: string) => toast(msg, 'error'), [toast]);
    const warning = useCallback((msg: string) => toast(msg, 'warning'), [toast]);
    const info = useCallback((msg: string) => toast(msg, 'info'), [toast]);

    return (
        <ToastContext.Provider value={{ toast, success, error, warning, info }}>
            {children}
            <div className="toast-container">
                {toasts.map((t) => (
                    <div key={t.id} className={`toast ${t.type}`}>
                        <div className="toast-icon">
                            {t.type === 'success' && <CheckCircle size={20} className="text-green" />}
                            {t.type === 'error' && <XCircle size={20} className="text-red" />}
                            {t.type === 'warning' && <AlertCircle size={20} className="text-orange" />}
                            {t.type === 'info' && <Info size={20} className="text-blue" />}
                        </div>
                        <div className="toast-message text-sm font-medium">{t.message}</div>
                        <button className="modal-close" onClick={() => removeToast(t.id)} style={{ padding: '4px', border: 'none', background: 'transparent' }}>
                            <X size={14} />
                        </button>
                    </div>
                ))}
            </div>
        </ToastContext.Provider>
    );
}

export function useToast() {
    const context = useContext(ToastContext);
    if (!context) throw new Error('useToast must be used within a ToastProvider');
    return context;
}
