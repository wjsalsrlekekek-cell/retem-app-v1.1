import React, { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Shield, Award, MessageCircle, Star, ShoppingBag, Users, TrendingUp, CheckCircle, Zap } from 'lucide-react';
import BottomNav from '../components/layout/BottomNav';
import { useAuth } from '../contexts/AuthContext';
import { useLanguage } from '../contexts/LanguageContext';
import * as storage from '../lib/storage';

export default function TrustScorePage() {
    const { user } = useAuth();
    const { t } = useLanguage();
    const navigate = useNavigate();

    const breakdown = useMemo(() => {
        if (!user) return { identity: 0, transactions: 0, response: 0, rating: 0, community: 0, total: 0 };

        const reviews = storage.getReviewsByUserId(user.id);
        const products = storage.getProducts().filter(p => p.sellerId === user.id);
        const soldCount = products.filter(p => p.status === 'sold').length;
        const posts = storage.getPosts().filter(p => p.authorId === user.id);
        const avgRating = reviews.length > 0 ? reviews.reduce((a, r) => a + r.rating, 0) / reviews.length : 0;

        const identity = user.verified ? 30 : 0;
        const transactions = Math.min(soldCount * 10, 30);
        const response = user.verified ? 20 : 10;
        const rating = Math.round(avgRating * 8);
        const community = Math.min(posts.length * 5, 20);

        return {
            identity,
            transactions,
            response,
            rating,
            community,
            total: identity + transactions + response + rating + community,
        };
    }, [user]);

    const maxScore = 140;
    const percentage = Math.min((breakdown.total / maxScore) * 100, 100);

    const getTrustColor = () => {
        if (breakdown.total >= 100) return '#7c3aed';
        if (breakdown.total >= 70) return '#059669';
        if (breakdown.total >= 40) return '#2563eb';
        return '#d97706';
    };

    const getTrustLabel = () => {
        if (breakdown.total >= 100) return t('trust.level.outstanding');
        if (breakdown.total >= 70) return t('trust.level.excellent');
        if (breakdown.total >= 40) return t('trust.level.good');
        return t('trust.level.fair');
    };

    const categories = [
        { key: 'identity', icon: Shield, label: t('trust.identity'), value: breakdown.identity, max: 30, color: '#10b981', desc: user?.verified ? t('trust.identity_done') : t('trust.identity_pending') },
        { key: 'transactions', icon: ShoppingBag, label: t('trust.transactions'), value: breakdown.transactions, max: 30, color: '#3b82f6', desc: `${t('trust.transactions_desc')}` },
        { key: 'response', icon: MessageCircle, label: t('trust.response'), value: breakdown.response, max: 20, color: '#8b5cf6', desc: t('trust.response_desc') },
        { key: 'rating', icon: Star, label: t('trust.rating'), value: breakdown.rating, max: 40, color: '#f59e0b', desc: t('trust.rating_desc') },
        { key: 'community', icon: Users, label: t('trust.communication'), value: breakdown.community, max: 20, color: '#ec4899', desc: t('trust.community_desc') },
    ];

    const tips = [
        { icon: CheckCircle, text: t('trust.tip_verify'), done: user?.verified },
        { icon: ShoppingBag, text: t('trust.tip_trade'), done: false },
        { icon: Star, text: t('trust.tip_review'), done: false },
        { icon: MessageCircle, text: t('trust.tip_respond'), done: false },
        { icon: Users, text: t('trust.tip_community'), done: false },
    ];

    if (!user) return null;

    return (
        <div className="app-container">
            <div className="page-content" style={{ padding: 0 }}>
                {/* Header */}
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '16px 16px 12px', borderBottom: '1px solid #f1f5f9' }}>
                    <button onClick={() => navigate('/profile')} style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 4 }}>
                        <ArrowLeft size={22} color="#334155" />
                    </button>
                    <h1 style={{ fontSize: 18, fontWeight: 700 }}>{t('trust.title')}</h1>
                </div>

                <div style={{ padding: 16 }}>
                    {/* Score Circle */}
                    <div className="card" style={{ textAlign: 'center', padding: 24, marginBottom: 16 }}>
                        <div style={{ position: 'relative', width: 140, height: 140, margin: '0 auto 16px' }}>
                            <svg width="140" height="140" viewBox="0 0 140 140" style={{ transform: 'rotate(-90deg)' }}>
                                <circle cx="70" cy="70" r="60" fill="none" stroke="#f1f5f9" strokeWidth="10" />
                                <circle
                                    cx="70" cy="70" r="60" fill="none"
                                    stroke={getTrustColor()}
                                    strokeWidth="10"
                                    strokeLinecap="round"
                                    strokeDasharray={`${2 * Math.PI * 60}`}
                                    strokeDashoffset={`${2 * Math.PI * 60 * (1 - percentage / 100)}`}
                                    style={{ transition: 'stroke-dashoffset 0.8s ease-out' }}
                                />
                            </svg>
                            <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
                                <span style={{ fontSize: 32, fontWeight: 800, color: getTrustColor() }}>{user.trustScore}</span>
                                <span style={{ fontSize: 12, color: '#94a3b8', fontWeight: 500 }}>pts</span>
                            </div>
                        </div>

                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '8px 20px', borderRadius: 20, background: `${getTrustColor()}15`, marginBottom: 8 }}>
                            <Award size={16} color={getTrustColor()} />
                            <span style={{ fontSize: 14, fontWeight: 700, color: getTrustColor() }}>{getTrustLabel()}</span>
                        </div>
                    </div>

                    {/* Score Breakdown */}
                    <h3 style={{ fontSize: 14, fontWeight: 700, color: '#334155', marginBottom: 12 }}>{t('trust.breakdown')}</h3>
                    <div className="card" style={{ padding: 0, overflow: 'hidden', marginBottom: 16 }}>
                        {categories.map((cat, i) => {
                            const Icon = cat.icon;
                            const barPct = cat.max > 0 ? (cat.value / cat.max) * 100 : 0;
                            return (
                                <div key={cat.key} style={{ padding: '14px 16px', borderBottom: i < categories.length - 1 ? '1px solid #f1f5f9' : 'none' }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
                                        <div style={{ width: 32, height: 32, borderRadius: 8, background: `${cat.color}15`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                            <Icon size={16} color={cat.color} />
                                        </div>
                                        <div style={{ flex: 1 }}>
                                            <span style={{ fontSize: 13, fontWeight: 600, color: '#334155' }}>{cat.label}</span>
                                        </div>
                                        <span style={{ fontSize: 14, fontWeight: 700, color: cat.color }}>{cat.value}</span>
                                        <span style={{ fontSize: 12, color: '#94a3b8' }}>/ {cat.max}</span>
                                    </div>
                                    <div style={{ height: 6, borderRadius: 3, background: '#f1f5f9', overflow: 'hidden' }}>
                                        <div style={{ height: '100%', width: `${barPct}%`, borderRadius: 3, background: cat.color, transition: 'width 0.6s ease-out' }} />
                                    </div>
                                    <p style={{ fontSize: 11, color: '#94a3b8', marginTop: 4 }}>{cat.desc}</p>
                                </div>
                            );
                        })}
                    </div>

                    {/* Tips */}
                    <h3 style={{ fontSize: 14, fontWeight: 700, color: '#334155', marginBottom: 12 }}>
                        <TrendingUp size={16} style={{ verticalAlign: 'middle', marginRight: 6 }} />
                        {t('trust.improve')}
                    </h3>
                    <div className="card" style={{ padding: 0, overflow: 'hidden', marginBottom: 24 }}>
                        {tips.map((tip, i) => {
                            return (
                                <div key={i} style={{
                                    display: 'flex', alignItems: 'center', gap: 12, padding: '12px 16px',
                                    borderBottom: i < tips.length - 1 ? '1px solid #f1f5f9' : 'none',
                                    opacity: tip.done ? 0.5 : 1,
                                }}>
                                    <div style={{
                                        width: 28, height: 28, borderRadius: '50%',
                                        background: tip.done ? '#d1fae5' : '#f0fdf4',
                                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                                    }}>
                                        {tip.done ? <CheckCircle size={14} color="#10b981" /> : <Zap size={14} color="#10b981" />}
                                    </div>
                                    <span style={{
                                        fontSize: 13, fontWeight: 500, color: '#475569', flex: 1,
                                        textDecoration: tip.done ? 'line-through' : 'none',
                                    }}>{tip.text}</span>
                                </div>
                            );
                        })}
                    </div>
                </div>
            </div>
            <BottomNav />
        </div>
    );
}
