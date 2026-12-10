import { useState } from 'react';
import { ArrowLeft, ArrowUpRight, X } from 'lucide-react';
import { api, messageFromError } from '../services/api.js';
import { FieldError } from './UI.jsx';

const initial = { subject: '', category: 'General', priority: 'Medium', description: '' };

export default function TicketForm({ onClose, onCreated }) {
  const [form, setForm] = useState(initial); const [errors, setErrors] = useState({}); const [saving, setSaving] = useState(false);
  function setField(field, value) { setForm((current) => ({ ...current, [field]: value })); setErrors((current) => ({ ...current, [field]: '' })); }
  async function submit(event) {
    event.preventDefault(); const nextErrors = {};
    if (form.subject.trim().length < 5) nextErrors.subject = 'Use at least 5 characters.';
    if (form.description.trim().length < 10) nextErrors.description = 'Add at least 10 characters so our team can help.';
    if (Object.keys(nextErrors).length) return setErrors(nextErrors);
    setSaving(true);
    try { const { data } = await api.post('/tickets', form); onCreated(data.item); }
    catch (error) { setErrors({ form: messageFromError(error) }); }
    finally { setSaving(false); }
  }
  return <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
    <section className="modal ticket-modal" role="dialog" aria-modal="true" aria-labelledby="new-ticket-title">
      <header className="modal-header"><div><button className="back-link" onClick={onClose}><ArrowLeft size={15} /> Back to workspace</button><h2 id="new-ticket-title">Create a support ticket</h2><p>Share a few details and the right person will pick it up.</p></div><button className="icon-button" aria-label="Close dialog" onClick={onClose}><X size={19} /></button></header>
      <form className="ticket-form" onSubmit={submit} noValidate>
        {errors.form && <div className="form-alert" role="alert">{errors.form}</div>}
        <label className="form-field"><span>Subject <em>*</em></span><input autoFocus value={form.subject} onChange={(event) => setField('subject', event.target.value)} placeholder="e.g. I can't access my workspace" maxLength={120} /><small>Write a short summary of the issue.</small><FieldError message={errors.subject} /></label>
        <div className="form-row"><label className="form-field"><span>Category</span><select value={form.category} onChange={(event) => setField('category', event.target.value)}>{['General', 'Technical', 'Billing', 'Account', 'Feature request'].map((item) => <option key={item}>{item}</option>)}</select></label><label className="form-field"><span>Priority</span><select value={form.priority} onChange={(event) => setField('priority', event.target.value)}>{['Low', 'Medium', 'High', 'Urgent'].map((item) => <option key={item}>{item}</option>)}</select></label></div>
        <label className="form-field"><span>Description <em>*</em></span><textarea rows={5} value={form.description} onChange={(event) => setField('description', event.target.value)} maxLength={5000} placeholder="Include any steps, expected behavior or details that might help us understand the issue." /><small>{form.description.length}/5000 characters</small><FieldError message={errors.description} /></label>
        <div className="form-footer"><span className="private-note">Your ticket is visible only to you and our support team.</span><button className="primary-button" disabled={saving}>{saving ? <><span className="button-spinner" /> Sending…</> : <>Submit ticket <ArrowUpRight size={16} /></>}</button></div>
      </form>
    </section>
  </div>;
}
