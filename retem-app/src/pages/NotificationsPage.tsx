import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Bell, MessageCircle, Heart, Tag, Star, AlertCircle, Package } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useLanguage } from '../contexts/LanguageContext';
import * as db from '../lib/db';

function timeAgo(dateStr: string): string {
    const diff = Date.now() - new Date(dateStr).getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 60) return `${mins}m`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs}h`;
    return `${Math.floor(hrs / 24)}d`;
}

const iconMap: Record<string, any> = {
    message: MessageCircle, offer: Tag, like: Heart, sold: Package, review: Star, system: AlertCircle,
};
const colorMap: Record<string, string> = {
    message: '#10b981', offer: '#f59e0b', like: '#ef4444', sold: '#2563eb', review: '#8b5cf6', system: '#64748b',
};
const bgMap: Record<string, string> = {
    message: '#d1fae5', offer: '#fef3c7', like: '#fee2e2', sold: '#dbeafe', review: '#ede9fe', system: '#f1f5f9',
};

export default function NotificationsPage() {
    const { user } = useAuth();
    const { t } = useLanguage();
    const navigate = useNavigate();
    const [notifications, setNotifications] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (!user) return;
        const loadNotifs = async () => {
            setLoading(true);
            const data = await db.fetchNotifications(user.id);
            setNotifications(data);
            setLoading(false);
        };
        loadNotifs();
    }, [user]);

    const handleClick = async (notif: any) => {
        if (!notif.isRead) {
            await db.markNotificationRead(notif.id);
            setNotifications(prev => prev.map(n => n.id === notif.id ? { ...n, isRead: true } : n));
        }

        if (notif.type === 'message' || notif.type === 'offer') navigate(`/chat/${notif.relatedId}`);
        else if (notif.type === 'like' || notif.type === 'sold') navigate(`/product/${notif.relatedId}`);
    };


    return (
        <div className="app-container" style={{ minHeight: '100vh' }}>
            <div style={{ position: 'sticky', top: 0, zIndex: 50, display: 'flex', alignItems: 'center', gap: 12, padding: '12px 16px', background: 'white', borderBottom: '1px solid #f1f5f9' }}>
                <button onClick={() => navigate(-1)} style={{ background: 'none', border: 'none', cursor: 'pointer' }}><ArrowLeft size={22} /></button>
                <h1 style={{ flex: 1, fontSize: 18, fontWeight: 700 }}>{t('notifications.title')}</h1>
            </div>

            <div style={{ padding: 16 }}>
                {loading ? (
                    <div style={{ display: 'flex', justifyContent: 'center', padding: 20 }}>{t('common.loading')}</div>
                ) : notifications.length > 0 ? notifications.map(notif => {
                    const Icon = iconMap[notif.type] || Bell;
                    return (
                        <div
                            key={notif.id}
                            onClick={() => handleClick(notif)}
                            className="card"
                            style={{ display: 'flex', gap: 12, marginBottom: 8, background: notif.isRead ? 'white' : '#f0fdf4', cursor: 'pointer' }}
                        >
                            <div style={{ width: 40, height: 40, borderRadius: 10, background: bgMap[notif.type], display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                                <Icon size={18} color={colorMap[notif.type]} />
                            </div>
                            <div style={{ flex: 1 }}>
                                <p style={{ fontWeight: notif.isRead ? 400 : 600, fontSize: 14 }}>{notif.title}</p>
                                <p style={{ fontSize: 13, color: '#64748b' }}>{notif.body}</p>
                                <p style={{ fontSize: 11, color: '#94a3b8', marginTop: 4 }}>{timeAgo(notif.createdAt)}</p>
                            </div>
                            {!notif.isRead && <div style={{ width: 8, height: 8, borderRadius: '50%', background: '#10b981', flexShrink: 0, marginTop: 6 }} />}
                        </div>
                    );
                }) : (
                    <div style={{ textAlign: 'center', padding: '60px 0', color: '#94a3b8' }}>
                        <Bell size={48} style={{ margin: '0 auto 12px', opacity: 0.5 }} />
                        <p style={{ fontWeight: 600 }}>{t('notifications.empty')}</p>
                        <p style={{ fontSize: 14 }}>{t('notifications.empty_desc')}</p>
                    </div>
                )}
            </div>
        </div>
    );
}
