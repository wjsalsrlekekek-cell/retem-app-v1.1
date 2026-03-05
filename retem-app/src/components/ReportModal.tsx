import React, { useState } from 'react';
import { X, Flag, AlertTriangle } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import * as storage from '../lib/storage';

interface ReportModalProps {
    isOpen: boolean;
    onClose: () => void;
    targetType: 'user' | 'product' | 'post';
    targetId: string;
}

const REASONS = [
    { value: 'scam', key: 'report.reason_scam' },
    { value: 'fake_listing', key: 'report.reason_fake' },
    { value: 'inappropriate', key: 'report.reason_inappropriate' },
    { value: 'spam', key: 'report.reason_spam' },
    { value: 'other', key: 'report.reason_other' },
] as const;

export default function ReportModal({ isOpen, onClose, targetType, targetId }: ReportModalProps) {
    const [reason, setReason] = useState<string>('');
    const [description, setDescription] = useState('');
    const { t } = useLanguage();
    const { user } = useAuth();
    const { showToast } = useToast();

    if (!isOpen || !user) return null;

    const handleReasonChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setReason(e.target.value);
    };

    const handleSubmit = () => {
        if (!reason) {
            showToast(t('report.select_reason'));
            return;
        }
        storage.addReport({
            id: storage.uuid(),
            reporterId: user.id,
            targetType,
            targetId,
            reason: reason as any,
            description,
            status: 'pending',
            createdAt: new Date().toISOString(),
        });
        showToast(t('report.submitted'));
        onClose();
        setReason('');
        setDescription('');
    };

    return (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', zIndex: 1000, display: 'flex', alignItems: 'flex-end', justifyContent: 'center' }}
            onClick={onClose}>
            <div
                className="card"
                style={{
                    width: '100%', maxWidth: 430, borderRadius: '20px 20px 0 0',
                    padding: 0, overflow: 'hidden',
                    animation: 'slideUp 0.3s ease-out',
                }}
                onClick={e => e.stopPropagation()}
            >
                {/* Handle */}
                <div style={{ display: 'flex', justifyContent: 'center', paddingTop: 12 }}>
                    <div style={{ width: 40, height: 4, borderRadius: 2, background: '#e2e8f0' }} />
                </div>

                {/* Header */}
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 20px 8px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <Flag size={18} color="#ef4444" />
                        <h2 style={{ fontSize: 16, fontWeight: 700 }}>{t('report.title')}</h2>
                    </div>
                    <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 4 }}>
                        <X size={20} color="#94a3b8" />
                    </button>
                </div>

                {/* Warning */}
                <div style={{ margin: '0 20px 12px', padding: '10px 14px', borderRadius: 10, background: '#fef3c7', display: 'flex', gap: 8, alignItems: 'start' }}>
                    <AlertTriangle size={16} color="#d97706" style={{ flexShrink: 0, marginTop: 2 }} />
                    <p style={{ fontSize: 12, color: '#92400e', lineHeight: 1.5 }}>{t('report.warning')}</p>
                </div>

                {/* Reason selection */}
                <div style={{ padding: '0 20px 12px' }}>
                    <label style={{ fontSize: 12, fontWeight: 600, color: '#64748b', display: 'block', marginBottom: 8 }}>{t('report.select_reason')}</label>
                    {REASONS.map(r => (
                        <label
                            key={r.value}
                            style={{
                                display: 'flex', alignItems: 'center', gap: 10, padding: '10px 12px',
                                borderRadius: 10, cursor: 'pointer', marginBottom: 4,
                                background: reason === r.value ? '#f0fdf4' : 'transparent',
                                border: reason === r.value ? '1.5px solid #10b981' : '1.5px solid transparent',
                            }}
                        >
                            <input
                                type="radio" name="report-reason" value={r.value}
                                checked={reason === r.value}
                                onChange={() => setReason(r.value)}
                                style={{ accentColor: '#10b981' }}
                            />
                            <span style={{ fontSize: 13, fontWeight: 500, color: '#334155' }}>{t(r.key)}</span>
                        </label>
                    ))}
                </div>

                {/* Description */}
                <div style={{ padding: '0 20px 16px' }}>
                    <label style={{ fontSize: 12, fontWeight: 600, color: '#64748b', display: 'block', marginBottom: 4 }}>
                        {t('report.description')} <span style={{ color: '#94a3b8', fontWeight: 400 }}>({t('report.optional')})</span>
                    </label>
                    <textarea
                        value={description} onChange={e => setDescription(e.target.value)}
                        placeholder={t('report.description_placeholder')}
                        rows={3}
                        className="input-field"
                        style={{ resize: 'none' }}
                    />
                </div>

                {/* Submit */}
                <div style={{ padding: '0 20px 24px' }}>
                    <button
                        onClick={handleSubmit}
                        disabled={!reason}
                        style={{
                            width: '100%', padding: '14px 16px', borderRadius: 14, border: 'none',
                            cursor: reason ? 'pointer' : 'default',
                            background: reason ? '#ef4444' : '#e2e8f0', color: 'white',
                            fontSize: 15, fontWeight: 700,
                        }}
                    >
                        {t('report.submit')}
                    </button>
                </div>

                <style>{`
                    @keyframes slideUp {
                        from { transform: translateY(100%); }
                        to { transform: translateY(0); }
                    }
                `}</style>
            </div>
        </div>
    );
}
