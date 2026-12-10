import { useEffect } from 'react';
import { AlertCircle, Check, X } from 'lucide-react';
import { initials } from '../utils.js';

export function Avatar({ user, size = 'md' }) {
  return <span className={`avatar avatar-${size}`} style={{ background: user?.avatarColor || '#e9e5ff' }} title={user?.name || 'Unassigned'}>{user ? initials(user.name) : <span className="avatar-empty">—</span>}</span>;
}

export function Badge({ children, kind = '' }) { return <span className={`badge ${kind}`}>{children}</span>; }

export function Loading({ label = 'Loading your workspace' }) { return <div className="loading-state"><span className="spinner" /><span>{label}</span></div>; }

export function EmptyState({ icon: Icon = AlertCircle, title, detail, action }) {
  return <div className="empty-state"><span className="empty-icon"><Icon size={22} /></span><h3>{title}</h3><p>{detail}</p>{action}</div>;
}

export function Toast({ toast, onClose }) {
  useEffect(() => { if (!toast) return undefined; const timer = window.setTimeout(onClose, 4200); return () => window.clearTimeout(timer); }, [toast, onClose]);
  if (!toast) return null;
  return <div className={`toast toast-${toast.type || 'success'}`} role="status"><span className="toast-icon">{toast.type === 'error' ? <AlertCircle size={18} /> : <Check size={18} />}</span><span>{toast.message}</span><button aria-label="Dismiss notification" onClick={onClose}><X size={17} /></button></div>;
}

export function FieldError({ message }) { return message ? <p className="field-error" role="alert">{message}</p> : null; }
