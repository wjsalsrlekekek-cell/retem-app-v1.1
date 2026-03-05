import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Search, Bell, X } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import * as storage from '../../lib/storage';

interface HeaderProps {
    title?: string;
    showBack?: boolean;
    showSearch?: boolean;
    onSearch?: (query: string) => void;
    rightElement?: React.ReactNode;
}

export default function Header({ title, showBack, showSearch, onSearch, rightElement }: HeaderProps) {
    const navigate = useNavigate();
    const { user } = useAuth();
    const [isSearchActive, setIsSearchActive] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');

    const unreadCount = user ? storage.getUnreadNotificationCount(user.id) : 0;

    const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setSearchQuery(e.target.value);
        if (onSearch) onSearch(e.target.value);
    };

    return (
        <header style={{
            position: 'sticky', top: 0, zIndex: 100,
            backgroundColor: 'white', borderBottom: '1px solid #f1f5f9'
        }}>
            <div style={{
                display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                padding: '12px 16px', height: 56
            }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, flex: 1 }}>
                    {showBack && (
                        <button onClick={() => navigate(-1)} style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 4 }}>
                            <ArrowLeft size={24} color="#1e293b" />
                        </button>
                    )}

                    {title ? (
                        <h1 style={{ fontSize: 18, fontWeight: 700, color: '#1e293b' }}>{title}</h1>
                    ) : (
                        !isSearchActive && (
                            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                                <span style={{ fontFamily: 'Outfit', fontSize: 22, fontWeight: 800, color: '#10b981', letterSpacing: '-0.5px' }}>
                                    Re;Tem
                                </span>
                            </div>
                        )
                    )}

                    {showSearch && isSearchActive && (
                        <div className="animate-fade-in" style={{ flex: 1, display: 'flex', alignItems: 'center', background: '#f1f5f9', borderRadius: 8, padding: '0 10px', height: 36, marginRight: 8 }}>
                            <Search size={16} color="#94a3b8" />
                            <input
                                autoFocus
                                type="text"
                                value={searchQuery}
                                onChange={handleSearchChange}
                                placeholder="Search products..."
                                style={{
                                    border: 'none', background: 'transparent', outline: 'none',
                                    fontSize: 14, padding: '0 8px', flex: 1, height: '100%'
                                }}
                            />
                            <button onClick={() => { setIsSearchActive(false); setSearchQuery(''); if (onSearch) onSearch(''); }} style={{ border: 'none', background: 'none' }}>
                                <X size={16} color="#94a3b8" />
                            </button>
                        </div>
                    )}
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    {showSearch && !isSearchActive && (
                        <button onClick={() => setIsSearchActive(true)} style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 4 }}>
                            <Search size={22} color="#334155" />
                        </button>
                    )}

                    {rightElement ? rightElement : (
                        // Default right element (e.g., Notification) if not specified and not in title mode (optional logic, but typically Home uses default)
                        !title && (
                            <button onClick={() => navigate('/notifications')} style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 4, position: 'relative' }}>
                                <Bell size={22} color="#334155" />
                                {unreadCount > 0 && (
                                    <span style={{
                                        position: 'absolute', top: 2, right: 4, width: 8, height: 8,
                                        backgroundColor: '#ef4444', borderRadius: '50%', border: '2px solid white'
                                    }} />
                                )}
                            </button>
                        )
                    )}
                </div>
            </div>
        </header>
    );
}
