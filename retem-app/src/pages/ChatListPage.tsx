import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { MessageCircle } from 'lucide-react';
import Header from '../components/layout/Header';
import BottomNav from '../components/layout/BottomNav';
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

export default function ChatListPage() {
    const { user } = useAuth();
    const { t } = useLanguage();
    const navigate = useNavigate();
    const [chats, setChats] = useState<any[]>([]);
    const [usersMap, setUsersMap] = useState<Record<string, any>>({});
    const [productsMap, setProductsMap] = useState<Record<string, any>>({});
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (!user) return;
        const loadChats = async () => {
            setLoading(true);
            const userChats = await db.fetchUserChats(user.id);
            setChats(userChats);

            // Extract IDs
            const userIds = new Set<string>();
            const productIds = new Set<string>();
            userChats.forEach(c => {
                userIds.add(c.buyerId === user.id ? c.sellerId : c.buyerId);
                productIds.add(c.productId);
            });

            // Fetch related data
            const users: Record<string, any> = {};
            const products: Record<string, any> = {};

            await Promise.all([
                ...Array.from(userIds).map(async uid => {
                    const u = await db.fetchUser(uid);
                    if (u) users[uid] = u;
                }),
                ...Array.from(productIds).map(async pid => {
                    const p = await db.fetchProductById(pid);
                    if (p) products[pid] = p;
                })
            ]);

            setUsersMap(users);
            setProductsMap(products);
            setLoading(false);
        };
        loadChats();
    }, [user]);

    if (loading) return <div className="app-container page-content" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{t('common.loading')}</div>;

    return (
        <div className="app-container">
            <Header title={t('chat.title')} />

            <div className="page-content" style={{ padding: '8px 12px' }}>
                {chats.length > 0 ? (
                    chats.map(chat => {
                        const otherUserId = chat.buyerId === user?.id ? chat.sellerId : chat.buyerId;
                        const otherUser = usersMap[otherUserId];
                        const product = productsMap[chat.productId];
                        const unread = chat.buyerId === user?.id ? chat.unreadCountBuyer : chat.unreadCountSeller;

                        return (
                            <div
                                key={chat.id}
                                onClick={() => navigate(`/chat/${chat.id}`)}
                                style={{
                                    display: 'flex', gap: 10, cursor: 'pointer',
                                    marginBottom: 6, padding: '10px 12px',
                                    borderRadius: 14, background: 'white',
                                    border: '1px solid #f1f5f9',
                                    transition: 'background 0.15s',
                                }}
                                onMouseEnter={e => (e.currentTarget.style.background = '#f8fafc')}
                                onMouseLeave={e => (e.currentTarget.style.background = 'white')}
                            >
                                <div style={{ position: 'relative', flexShrink: 0 }}>
                                    <img src={otherUser?.profileImage || 'https://via.placeholder.com/40'} alt="" style={{ width: 44, height: 44, borderRadius: '50%', objectFit: 'cover' }} />
                                    {unread > 0 && (
                                        <span style={{
                                            position: 'absolute', top: -2, right: -2,
                                            width: 18, height: 18, borderRadius: '50%',
                                            background: '#10b981', color: 'white',
                                            fontSize: 10, fontWeight: 700,
                                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                                            border: '2px solid white',
                                        }}>
                                            {unread}
                                        </span>
                                    )}
                                </div>
                                <div style={{ flex: 1, overflow: 'hidden', minWidth: 0 }}>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 2 }}>
                                        <span style={{ fontWeight: 600, fontSize: 14, color: '#0f172a' }}>{otherUser?.fullName || 'Unknown User'}</span>
                                        <span style={{ fontSize: 10, color: '#94a3b8', flexShrink: 0 }}>{chat.lastMessageAt ? timeAgo(chat.lastMessageAt) : ''}</span>
                                    </div>
                                    <p style={{
                                        fontSize: 12, color: unread > 0 ? '#334155' : '#94a3b8',
                                        fontWeight: unread > 0 ? 500 : 400,
                                        whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
                                    }}>
                                        {chat.lastMessage || 'Start chatting...'}
                                    </p>
                                    {product && (
                                        <p style={{ fontSize: 10, color: '#cbd5e1', marginTop: 2, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                            📦 {product.title}
                                        </p>
                                    )}
                                </div>
                            </div>
                        );
                    })
                ) : (
                    <div style={{ textAlign: 'center', padding: '60px 0', color: '#94a3b8' }}>
                        <MessageCircle size={44} style={{ margin: '0 auto 10px', opacity: 0.4 }} />
                        <p style={{ fontWeight: 600, fontSize: 14 }}>{t('chat.empty')}</p>
                        <p style={{ fontSize: 12, marginTop: 4 }}>{t('chat.empty_desc')}</p>
                    </div>
                )}
            </div>

            <BottomNav />
        </div>
    );
}
