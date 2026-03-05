import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Bell, Globe, Lock, Trash2, LogOut, Info, ChevronRight, Shield, FileText, Eye, EyeOff } from 'lucide-react';
import BottomNav from '../components/layout/BottomNav';
import { useAuth } from '../contexts/AuthContext';
import { useLanguage } from '../contexts/LanguageContext';
import { useToast } from '../contexts/ToastContext';
import { languageNames, languageFlags, supportedLanguages } from '../i18n';
import * as storage from '../lib/storage';
import { Language } from '../types';

export default function SettingsPage() {
    const { user, logout, refreshUser } = useAuth();
    const { t, language, setLanguage } = useLanguage();
    const { showToast } = useToast();
    const navigate = useNavigate();

    const [showPasswordModal, setShowPasswordModal] = useState(false);
    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [showLangModal, setShowLangModal] = useState(false);
    const [currentPw, setCurrentPw] = useState('');
    const [newPw, setNewPw] = useState('');
    const [confirmPw, setConfirmPw] = useState('');
    const [showCurrentPw, setShowCurrentPw] = useState(false);
    const [showNewPw, setShowNewPw] = useState(false);
    const [deleteConfirmText, setDeleteConfirmText] = useState('');

    // Notification settings from localStorage
    const [notifChat, setNotifChat] = useState(() => localStorage.getItem('retem_notif_chat') !== 'false');
    const [notifLike, setNotifLike] = useState(() => localStorage.getItem('retem_notif_like') !== 'false');
    const [notifComment, setNotifComment] = useState(() => localStorage.getItem('retem_notif_comment') !== 'false');

    const toggleNotif = (key: string, value: boolean, setter: (v: boolean) => void) => {
        localStorage.setItem(key, String(value));
        setter(value);
    };

    const handleChangePassword = () => {
        if (!user) return;
        if (!currentPw || !newPw || !confirmPw) {
            showToast(t('settings.fill_all_fields'));
            return;
        }
        if (user.passwordHash !== currentPw) {
            showToast(t('settings.wrong_password'));
            return;
        }
        if (newPw.length < 6) {
            showToast(t('settings.password_too_short'));
            return;
        }
        if (newPw !== confirmPw) {
            showToast(t('settings.password_mismatch'));
            return;
        }
        storage.updateUser(user.id, { passwordHash: newPw });
        refreshUser();
        setShowPasswordModal(false);
        setCurrentPw(''); setNewPw(''); setConfirmPw('');
        showToast(t('settings.password_changed'));
    };

    const handleDeleteAccount = async () => {
        if (!user) return;
        if (deleteConfirmText !== 'DELETE') {
            showToast(t('settings.type_delete'));
            return;
        }
        storage.updateUser(user.id, { isActive: false } as any);
        await logout();
        navigate('/login');
    };

    const handleLanguageChange = (lang: Language) => {
        setLanguage(lang);
        if (user) storage.updateUser(user.id, { language: lang });
        setShowLangModal(false);
        showToast(t('settings.language_changed'));
    };

    if (!user) return null;

    const sections: { title: string; items: any[] }[] = [
        {
            title: t('settings.account'),
            items: [
                { icon: Lock, label: t('settings.change_password'), action: () => setShowPasswordModal(true) },
                { icon: Globe, label: t('settings.language'), value: `${languageFlags[language]} ${languageNames[language]}`, action: () => setShowLangModal(true) },
                { icon: Shield, label: t('settings.verification'), value: user.verified ? '✅' : t('settings.not_verified'), action: () => navigate('/verification') },
            ]
        },
        {
            title: t('settings.notifications'),
            items: [
                { icon: Bell, label: t('settings.notif_chat'), toggle: true, checked: notifChat, onToggle: (v: boolean) => toggleNotif('retem_notif_chat', v, setNotifChat) },
                { icon: Bell, label: t('settings.notif_like'), toggle: true, checked: notifLike, onToggle: (v: boolean) => toggleNotif('retem_notif_like', v, setNotifLike) },
                { icon: Bell, label: t('settings.notif_comment'), toggle: true, checked: notifComment, onToggle: (v: boolean) => toggleNotif('retem_notif_comment', v, setNotifComment) },
            ]
        },
        {
            title: t('settings.about'),
            items: [
                { icon: FileText, label: t('settings.terms'), action: () => navigate('/terms') },
                { icon: FileText, label: t('settings.privacy'), action: () => navigate('/privacy') },
                { icon: Info, label: t('settings.version'), value: 'v1.0.0' },
            ]
        },
    ];

    return (
        <div className="app-container">
            <div className="page-content" style={{ padding: 0 }}>
                {/* Header */}
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '16px 16px 12px', borderBottom: '1px solid #f1f5f9' }}>
                    <button onClick={() => navigate('/profile')} style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 4 }}>
                        <ArrowLeft size={22} color="#334155" />
                    </button>
                    <h1 style={{ fontSize: 18, fontWeight: 700 }}>{t('settings.title')}</h1>
                </div>

                <div style={{ padding: 16 }}>
                    {sections.map((section, si) => (
                        <div key={si} style={{ marginBottom: 20 }}>
                            <h3 style={{ fontSize: 12, fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 8, paddingLeft: 4 }}>
                                {section.title}
                            </h3>
                            <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
                                {section.items.map((item, ii) => {
                                    const Icon = item.icon;
                                    return (
                                        <div
                                            key={ii}
                                            onClick={item.action}
                                            style={{
                                                display: 'flex', alignItems: 'center', gap: 12,
                                                padding: '14px 16px', cursor: item.action ? 'pointer' : 'default',
                                                borderBottom: ii < section.items.length - 1 ? '1px solid #f1f5f9' : 'none',
                                            }}
                                        >
                                            <div style={{ width: 36, height: 36, borderRadius: 10, background: '#f0fdf4', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                                <Icon size={18} color="#10b981" />
                                            </div>
                                            <span style={{ flex: 1, fontSize: 14, fontWeight: 500, color: '#334155' }}>{item.label}</span>
                                            {(item as any).toggle ? (
                                                <label style={{ position: 'relative', width: 44, height: 24, cursor: 'pointer' }}>
                                                    <input
                                                        type="checkbox"
                                                        checked={(item as any).checked}
                                                        onChange={(e) => { e.stopPropagation(); (item as any).onToggle(e.target.checked); }}
                                                        style={{ opacity: 0, position: 'absolute' }}
                                                    />
                                                    <div style={{
                                                        width: 44, height: 24, borderRadius: 12,
                                                        background: (item as any).checked ? '#10b981' : '#cbd5e1',
                                                        transition: 'background 0.2s',
                                                        position: 'relative',
                                                    }}>
                                                        <div style={{
                                                            width: 20, height: 20, borderRadius: '50%', background: 'white',
                                                            position: 'absolute', top: 2,
                                                            left: (item as any).checked ? 22 : 2,
                                                            transition: 'left 0.2s',
                                                            boxShadow: '0 1px 3px rgba(0,0,0,0.15)',
                                                        }} />
                                                    </div>
                                                </label>
                                            ) : (
                                                <>
                                                    {(item as any).value && <span style={{ fontSize: 13, color: '#94a3b8' }}>{(item as any).value}</span>}
                                                    {item.action && <ChevronRight size={16} color="#cbd5e1" />}
                                                </>
                                            )}
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    ))}

                    {/* Danger Zone */}
                    <div style={{ marginBottom: 20 }}>
                        <h3 style={{ fontSize: 12, fontWeight: 700, color: '#ef4444', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 8, paddingLeft: 4 }}>
                            {t('settings.danger_zone')}
                        </h3>
                        <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
                            <div
                                onClick={async () => { await logout(); navigate('/login'); }}
                                style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '14px 16px', cursor: 'pointer', borderBottom: '1px solid #f1f5f9' }}
                            >
                                <div style={{ width: 36, height: 36, borderRadius: 10, background: '#fef2f2', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                    <LogOut size={18} color="#ef4444" />
                                </div>
                                <span style={{ flex: 1, fontSize: 14, fontWeight: 600, color: '#ef4444' }}>{t('profile.logout')}</span>
                            </div>
                            <div
                                onClick={() => setShowDeleteModal(true)}
                                style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '14px 16px', cursor: 'pointer' }}
                            >
                                <div style={{ width: 36, height: 36, borderRadius: 10, background: '#fef2f2', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                    <Trash2 size={18} color="#ef4444" />
                                </div>
                                <span style={{ flex: 1, fontSize: 14, fontWeight: 600, color: '#ef4444' }}>{t('settings.delete_account')}</span>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Password Change Modal */}
            {showPasswordModal && (
                <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}
                    onClick={() => setShowPasswordModal(false)}>
                    <div className="card" style={{ width: '100%', maxWidth: 360, padding: 24 }} onClick={e => e.stopPropagation()}>
                        <h2 style={{ fontSize: 18, fontWeight: 700, marginBottom: 20 }}>{t('settings.change_password')}</h2>
                        <div style={{ marginBottom: 16 }}>
                            <label style={{ fontSize: 12, fontWeight: 600, color: '#64748b', display: 'block', marginBottom: 4 }}>{t('settings.current_password')}</label>
                            <div style={{ position: 'relative' }}>
                                <input type={showCurrentPw ? 'text' : 'password'} value={currentPw} onChange={e => setCurrentPw(e.target.value)} className="input-field" />
                                <button onClick={() => setShowCurrentPw(!showCurrentPw)} style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer' }}>
                                    {showCurrentPw ? <EyeOff size={16} color="#94a3b8" /> : <Eye size={16} color="#94a3b8" />}
                                </button>
                            </div>
                        </div>
                        <div style={{ marginBottom: 16 }}>
                            <label style={{ fontSize: 12, fontWeight: 600, color: '#64748b', display: 'block', marginBottom: 4 }}>{t('settings.new_password')}</label>
                            <div style={{ position: 'relative' }}>
                                <input type={showNewPw ? 'text' : 'password'} value={newPw} onChange={e => setNewPw(e.target.value)} className="input-field" />
                                <button onClick={() => setShowNewPw(!showNewPw)} style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer' }}>
                                    {showNewPw ? <EyeOff size={16} color="#94a3b8" /> : <Eye size={16} color="#94a3b8" />}
                                </button>
                            </div>
                        </div>
                        <div style={{ marginBottom: 20 }}>
                            <label style={{ fontSize: 12, fontWeight: 600, color: '#64748b', display: 'block', marginBottom: 4 }}>{t('settings.confirm_password')}</label>
                            <input type="password" value={confirmPw} onChange={e => setConfirmPw(e.target.value)} className="input-field" />
                        </div>
                        <div style={{ display: 'flex', gap: 8 }}>
                            <button onClick={() => setShowPasswordModal(false)} className="btn-secondary" style={{ flex: 1 }}>{t('common.cancel')}</button>
                            <button onClick={handleChangePassword} className="btn-primary" style={{ flex: 1 }}>{t('common.save')}</button>
                        </div>
                    </div>
                </div>
            )}

            {/* Language Modal */}
            {showLangModal && (
                <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}
                    onClick={() => setShowLangModal(false)}>
                    <div className="card" style={{ width: '100%', maxWidth: 320, padding: 0, overflow: 'hidden' }} onClick={e => e.stopPropagation()}>
                        <div style={{ padding: '16px 20px', borderBottom: '1px solid #f1f5f9' }}>
                            <h2 style={{ fontSize: 16, fontWeight: 700 }}>{t('settings.language')}</h2>
                        </div>
                        {supportedLanguages.map(lang => (
                            <div
                                key={lang}
                                onClick={() => handleLanguageChange(lang as Language)}
                                style={{
                                    display: 'flex', alignItems: 'center', gap: 12, padding: '12px 20px',
                                    cursor: 'pointer', background: lang === language ? '#f0fdf4' : 'white',
                                    borderBottom: '1px solid #f8fafc',
                                }}
                            >
                                <span style={{ fontSize: 20 }}>{languageFlags[lang]}</span>
                                <span style={{ fontSize: 14, fontWeight: lang === language ? 700 : 500, color: lang === language ? '#10b981' : '#334155' }}>{languageNames[lang]}</span>
                                {lang === language && <span style={{ marginLeft: 'auto', color: '#10b981', fontWeight: 700 }}>✓</span>}
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* Delete Account Modal */}
            {showDeleteModal && (
                <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}
                    onClick={() => setShowDeleteModal(false)}>
                    <div className="card" style={{ width: '100%', maxWidth: 360, padding: 24 }} onClick={e => e.stopPropagation()}>
                        <div style={{ textAlign: 'center', marginBottom: 20 }}>
                            <div style={{ width: 56, height: 56, borderRadius: '50%', background: '#fef2f2', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 12px' }}>
                                <Trash2 size={28} color="#ef4444" />
                            </div>
                            <h2 style={{ fontSize: 18, fontWeight: 700, color: '#ef4444', marginBottom: 8 }}>{t('settings.delete_account')}</h2>
                            <p style={{ fontSize: 13, color: '#64748b', lineHeight: 1.5 }}>{t('settings.delete_warning')}</p>
                        </div>
                        <div style={{ marginBottom: 16 }}>
                            <label style={{ fontSize: 12, fontWeight: 600, color: '#64748b', display: 'block', marginBottom: 4 }}>{t('settings.type_delete_confirm')}</label>
                            <input
                                type="text" value={deleteConfirmText} onChange={e => setDeleteConfirmText(e.target.value)}
                                placeholder="DELETE" className="input-field"
                                style={{ textAlign: 'center', fontWeight: 700, letterSpacing: 2 }}
                            />
                        </div>
                        <div style={{ display: 'flex', gap: 8 }}>
                            <button onClick={() => setShowDeleteModal(false)} className="btn-secondary" style={{ flex: 1 }}>{t('common.cancel')}</button>
                            <button
                                onClick={handleDeleteAccount}
                                disabled={deleteConfirmText !== 'DELETE'}
                                style={{
                                    flex: 1, padding: '12px 16px', borderRadius: 12, border: 'none', cursor: 'pointer', fontSize: 14, fontWeight: 700,
                                    background: deleteConfirmText === 'DELETE' ? '#ef4444' : '#e2e8f0', color: 'white',
                                }}
                            >
                                {t('settings.delete_permanently')}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            <BottomNav />
        </div>
    );
}
