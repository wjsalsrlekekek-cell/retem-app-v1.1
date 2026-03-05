import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Home, MessageSquare, User, FileText, Plus } from 'lucide-react';
import { useLanguage } from '../../contexts/LanguageContext';

export default function BottomNav() {
    const navigate = useNavigate();
    const location = useLocation();
    const { t } = useLanguage();

    const tabs = [
        { id: 'home', icon: Home, label: t('nav.home') || 'Home', path: '/' },
        { id: 'community', icon: FileText, label: t('nav.community') || 'Community', path: '/community' },
        { id: 'add', icon: Plus, label: t('nav.sell') || 'Sell', path: '/add-product', isSpecial: true },
        { id: 'chat', icon: MessageSquare, label: t('nav.chat') || 'Chat', path: '/chat' },
        { id: 'profile', icon: User, label: t('nav.profile') || 'My', path: '/profile' },
    ];

    return (
        <div style={{
            position: 'fixed', bottom: 0, left: 0, right: 0,
            backgroundColor: 'white', borderTop: '1px solid #f1f5f9',
            display: 'flex', justifyContent: 'space-around', alignItems: 'flex-end',
            padding: '8px 0 12px',
            zIndex: 1000, maxWidth: '430px', margin: '0 auto',
            height: 70
        }}>
            {tabs.map(tab => {
                const Icon = tab.icon;
                const isActive = location.pathname === tab.path || (tab.path !== '/' && location.pathname.startsWith(tab.path));

                if (tab.isSpecial) {
                    return (
                        <button key={tab.id} onClick={() => navigate(tab.path)} style={{
                            background: 'none', border: 'none', cursor: 'pointer',
                            display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4,
                            marginBottom: 12
                        }}>
                            <div style={{
                                width: 48, height: 48, borderRadius: '50%',
                                background: '#10b981', boxShadow: '0 4px 12px rgba(16, 185, 129, 0.4)',
                                display: 'flex', alignItems: 'center', justifyContent: 'center',
                                transform: 'translateY(-20%)'
                            }}>
                                <Icon size={28} color="white" strokeWidth={2.5} />
                            </div>
                            <span style={{ fontSize: 10, fontWeight: 600, color: '#10b981' }}>{tab.label}</span>
                        </button>
                    );
                }

                return (
                    <button key={tab.id} onClick={() => navigate(tab.path)} style={{
                        background: 'none', border: 'none', display: 'flex', flexDirection: 'column',
                        alignItems: 'center', gap: 4, cursor: 'pointer',
                        color: isActive ? '#10b981' : '#94a3b8',
                        width: 60
                    }}>
                        <Icon size={24} strokeWidth={isActive ? 2.5 : 2} />
                        <span style={{ fontSize: 10, fontWeight: isActive ? 600 : 400 }}>{tab.label}</span>
                    </button>
                );
            })}
        </div>
    );
}
