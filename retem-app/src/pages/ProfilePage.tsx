import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
    Heart, Package, ShoppingBag, Star, Shield, ChevronRight,
    LogOut, HelpCircle, Bell, Globe, BadgeCheck, Award, Edit3, X, MapPin
} from 'lucide-react';
import BottomNav from '../components/layout/BottomNav';
import { useAuth } from '../contexts/AuthContext';
import { useLanguage } from '../contexts/LanguageContext';
import { useToast } from '../contexts/ToastContext';
import { languageNames, languageFlags, supportedLanguages } from '../i18n';
import * as storage from '../lib/storage';
import { Language } from '../types';

export default function ProfilePage() {
    const { user, logout, refreshUser } = useAuth();
    const { t, language, setLanguage } = useLanguage();
    const { showToast } = useToast();
    const navigate = useNavigate();

    const [editMode, setEditMode] = useState(false);
    const [editName, setEditName] = useState('');
    const [editLocation, setEditLocation] = useState('');

    const stats = useMemo(() => {
        if (!user) return { selling: 0, sold: 0, favorites: 0, reviews: 0 };
        const products = storage.getProducts().filter(p => p.sellerId === user.id && p.status !== 'deleted');
        return {
            selling: products.filter(p => p.status === 'active').length,
            sold: products.filter(p => p.status === 'sold').length,
            favorites: storage.getUserFavorites(user.id).length,
            reviews: storage.getReviewsByUserId(user.id).length,
        };
    }, [user]);

    const trustLevel = useMemo(() => {
        if (!user) return { label: '', color: '', bg: '' };
        if (user.trustScore >= 300) return { label: t('trust.level.outstanding'), color: '#7c3aed', bg: '#ede9fe' };
        if (user.trustScore >= 200) return { label: t('trust.level.excellent'), color: '#059669', bg: '#d1fae5' };
        if (user.trustScore >= 100) return { label: t('trust.level.good'), color: '#2563eb', bg: '#dbeafe' };
        return { label: t('trust.level.fair'), color: '#d97706', bg: '#fef3c7' };
    }, [user, t]);

    const handleLogout = async () => { await logout(); navigate('/login'); };
    const handleLanguageChange = (lang: string) => {
        setLanguage(lang as Language);
        showToast(t('toast.language_changed'), 'language', t('toast.content_translated'));
    };
    const openEdit = () => {
        if (!user) return;
        setEditName(user.fullName); setEditLocation(user.location); setEditMode(true);
    };
    const handleSaveProfile = () => {
        if (!user || !editName.trim()) return;
        storage.updateUser(user.id, { fullName: editName.trim(), location: editLocation.trim() });
        refreshUser(); setEditMode(false); showToast(t('profile.saved'));
    };

    if (!user) return null;

    const menuSections = [
        {
            title: t('profile.my_products'),
            items: [
                { icon: Package, label: t('profile.active_listings'), value: `${stats.selling}`, onClick: () => navigate('/my-listings') },
                { icon: ShoppingBag, label: t('profile.sold_items'), value: `${stats.sold}`, onClick: () => navigate('/my-listings') },
                { icon: Heart, label: t('profile.favorites'), value: `${stats.favorites}`, onClick: () => navigate('/favorites') },
            ],
        },
        {
            title: t('profile.trust'),
            items: [
                { icon: Shield, label: t('profile.trust_score'), value: `${user.trustScore}`, onClick: () => navigate('/trust-score') },
                { icon: Star, label: t('profile.my_reviews'), value: `${stats.reviews}`, onClick: () => navigate('/my-reviews') },
            ],
        },
        {
            title: t('profile.settings'),
            items: [
                { icon: Globe, label: t('profile.language'), value: languageFlags[language] + ' ' + languageNames[language], onClick: () => { } },
                { icon: Bell, label: t('profile.notifications'), onClick: () => navigate('/notifications') },
                { icon: HelpCircle, label: t('profile.help'), onClick: () => navigate('/help') },
                { icon: Shield, label: t('settings.title'), onClick: () => navigate('/settings') },
            ],
        },
    ];

    return (
        <div className="app-container">
            <div className="page-content" style={{ padding: '12px 14px' }}>
                {/* Profile card */}
                <div style={{
                    marginBottom: 14, padding: '20px 16px', textAlign: 'center', position: 'relative',
                    background: 'linear-gradient(165deg, #ecfdf5 0%, #ffffff 50%, #f0fdf4 100%)',
                    borderRadius: 18, border: '1px solid #d1fae5',
                }}>
                    <button
                        onClick={openEdit}
                        style={{
                            position: 'absolute', top: 12, right: 12,
                            width: 30, height: 30, borderRadius: 10,
                            background: 'rgba(255,255,255,0.8)', border: '1px solid #d1fae5',
                            cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center',
                        }}
                    >
                        <Edit3 size={13} color="#10b981" />
                    </button>

                    <img src={user.profileImage} alt="" style={{
                        width: 72, height: 72, borderRadius: '50%', margin: '0 auto 10px',
                        border: '3px solid #10b981', boxShadow: '0 4px 12px rgba(16,185,129,0.2)',
                    }} />
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 4, marginBottom: 2 }}>
                        <h2 style={{ fontSize: 18, fontWeight: 700, letterSpacing: '-0.02em' }}>{user.fullName}</h2>
                        {user.verified && <BadgeCheck size={16} color="#10b981" />}
                    </div>
                    <p style={{ fontSize: 12, color: '#64748b', marginBottom: 3 }}>{user.email}</p>
                    <p style={{ fontSize: 11, color: '#94a3b8', marginBottom: 10, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 3 }}>
                        <MapPin size={11} /> {user.location}
                    </p>

                    <div style={{
                        display: 'inline-flex', alignItems: 'center', gap: 5,
                        padding: '5px 14px', borderRadius: 20,
                        background: trustLevel.bg, color: trustLevel.color,
                        fontWeight: 600, fontSize: 12, cursor: 'pointer',
                        marginBottom: 10,
                    }} onClick={() => navigate('/trust-score')}>
                        <Award size={13} /> {trustLevel.label} • {user.trustScore}pts
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'center', gap: 28, marginTop: 6 }}>
                        {[
                            { v: stats.selling, l: t('profile.selling'), onClick: () => navigate('/my-listings') },
                            { v: stats.sold, l: t('profile.sold'), onClick: () => navigate('/my-listings') },
                            { v: stats.reviews, l: t('product.detail.reviews'), onClick: () => navigate('/my-reviews') },
                        ].map((s, i) => (
                            <div key={i} style={{ textAlign: 'center', cursor: 'pointer' }} onClick={s.onClick}>
                                <p style={{ fontSize: 17, fontWeight: 700, color: i === 0 ? '#10b981' : '#0f172a' }}>{s.v}</p>
                                <p style={{ fontSize: 10, color: '#94a3b8', marginTop: 1 }}>{s.l}</p>
                            </div>
                        ))}
                    </div>

                    {!user.verified && (
                        <button onClick={() => navigate('/verification')} className="btn-secondary" style={{ marginTop: 14, fontSize: 13, padding: '10px 20px' }}>
                            <Shield size={14} /> {t('profile.verify')}
                        </button>
                    )}
                </div>

                {/* Menu sections */}
                {menuSections.map((section, si) => (
                    <div key={si} style={{ marginBottom: 14 }}>
                        <h3 style={{ fontSize: 11, fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: 0.8, marginBottom: 6, paddingLeft: 4 }}>{section.title}</h3>
                        <div style={{ overflow: 'hidden', borderRadius: 14, border: '1px solid #f1f5f9', background: 'white' }}>
                            {section.items.map((item, ii) => {
                                const Icon = item.icon;
                                return (
                                    <button
                                        key={ii}
                                        onClick={item.onClick}
                                        style={{
                                            width: '100%', display: 'flex', alignItems: 'center', gap: 10,
                                            padding: '12px 14px', background: 'none', border: 'none',
                                            cursor: 'pointer', textAlign: 'left',
                                            borderBottom: ii < section.items.length - 1 ? '1px solid #f8fafc' : 'none',
                                            transition: 'background 0.15s',
                                        }}
                                    >
                                        <div style={{
                                            width: 32, height: 32, borderRadius: 9,
                                            background: '#f0fdf4', display: 'flex',
                                            alignItems: 'center', justifyContent: 'center', flexShrink: 0,
                                        }}>
                                            <Icon size={16} color="#10b981" />
                                        </div>
                                        <span style={{ flex: 1, fontSize: 13, fontWeight: 500, color: '#334155' }}>{item.label}</span>
                                        {'value' in item && item.value && <span style={{ fontSize: 12, color: '#10b981', fontWeight: 700 }}>{item.value}</span>}
                                        <ChevronRight size={16} color="#cbd5e1" />
                                    </button>
                                );
                            })}
                        </div>
                    </div>
                ))}

                {/* Language switcher */}
                <div style={{ marginBottom: 14 }}>
                    <h3 style={{ fontSize: 11, fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: 0.8, marginBottom: 6, paddingLeft: 4 }}>{t('profile.language')}</h3>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 6 }}>
                        {supportedLanguages.map(lang => (
                            <button
                                key={lang}
                                onClick={() => handleLanguageChange(lang)}
                                style={{
                                    padding: '8px 4px', borderRadius: 10,
                                    border: language === lang ? '2px solid #10b981' : '1.5px solid #e2e8f0',
                                    background: language === lang ? '#ecfdf5' : 'white',
                                    fontSize: 11, cursor: 'pointer', textAlign: 'center',
                                    fontWeight: language === lang ? 600 : 400,
                                    transition: 'all 0.2s',
                                }}
                            >
                                <div style={{ fontSize: 18, marginBottom: 2 }}>{languageFlags[lang]}</div>
                                <div style={{ fontSize: 10, color: language === lang ? '#059669' : '#64748b' }}>{languageNames[lang]}</div>
                            </button>
                        ))}
                    </div>
                </div>

                {/* Logout */}
                <button onClick={handleLogout} style={{
                    width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6,
                    padding: 12, borderRadius: 14, border: '1.5px solid #fee2e2', background: 'white',
                    color: '#ef4444', cursor: 'pointer', fontWeight: 600, fontSize: 13, marginTop: 6, marginBottom: 8,
                }}>
                    <LogOut size={16} /> {t('profile.logout')}
                </button>
            </div>

            <BottomNav />

            {/* Edit Profile Modal */}
            {editMode && (
                <div style={{ position: 'fixed', inset: 0, zIndex: 100, display: 'flex', alignItems: 'flex-end', justifyContent: 'center' }}>
                    <div style={{ position: 'absolute', inset: 0, background: 'rgba(0,0,0,0.35)', backdropFilter: 'blur(4px)' }} onClick={() => setEditMode(false)} />
                    <div style={{
                        position: 'relative', background: 'white', borderRadius: '20px 20px 0 0',
                        width: '100%', maxWidth: 430, padding: '20px 18px 28px', zIndex: 101,
                        animation: 'slideUp 0.3s ease',
                    }}>
                        <div style={{ width: 36, height: 4, borderRadius: 2, background: '#e2e8f0', margin: '0 auto 16px' }} />
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 18 }}>
                            <h3 style={{ fontSize: 16, fontWeight: 700 }}>{t('profile.edit_profile')}</h3>
                            <button onClick={() => setEditMode(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 4 }}>
                                <X size={20} color="#94a3b8" />
                            </button>
                        </div>

                        <div style={{ marginBottom: 14 }}>
                            <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#64748b', marginBottom: 5 }}>{t('profile.edit_name')}</label>
                            <input
                                className="input-field"
                                type="text"
                                value={editName}
                                onChange={(e) => setEditName(e.target.value)}
                            />
                        </div>

                        <div style={{ marginBottom: 18 }}>
                            <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#64748b', marginBottom: 5 }}>{t('profile.edit_location')}</label>
                            <input
                                className="input-field"
                                type="text"
                                value={editLocation}
                                onChange={(e) => setEditLocation(e.target.value)}
                            />
                        </div>

                        <button onClick={handleSaveProfile} className="btn-primary" style={{ width: '100%' }}>
                            {t('common.save')}
                        </button>
                    </div>
                </div>
            )}

            <style>{`
                @keyframes slideUp {
                    from { transform: translateY(100%); }
                    to { transform: translateY(0); }
                }
            `}</style>
        </div>
    );
}
