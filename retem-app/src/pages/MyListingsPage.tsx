import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Package, ShoppingBag, Trash2, CheckCircle, MoreVertical, Eye, Heart } from 'lucide-react';
import BottomNav from '../components/layout/BottomNav';
import { useAuth } from '../contexts/AuthContext';
import { useLanguage } from '../contexts/LanguageContext';
import { useToast } from '../contexts/ToastContext';
import * as storage from '../lib/storage';
import { Product } from '../types';

function formatPrice(price: number): string {
    return '₩' + price.toLocaleString();
}

function timeAgo(dateStr: string): string {
    const diff = Date.now() - new Date(dateStr).getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 60) return `${mins}m`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs}h`;
    const days = Math.floor(hrs / 24);
    return `${days}d`;
}

export default function MyListingsPage() {
    const { user } = useAuth();
    const { t } = useLanguage();
    const { showToast } = useToast();
    const navigate = useNavigate();
    const [tab, setTab] = useState<'active' | 'sold'>('active');
    const [menuOpen, setMenuOpen] = useState<string | null>(null);
    const [, forceUpdate] = useState(0);

    const products = useMemo(() => {
        if (!user) return [];
        return storage.getProducts().filter(p => p.sellerId === user.id && p.status !== 'deleted');
    }, [user, forceUpdate]);

    const activeProducts = products.filter(p => p.status === 'active');
    const soldProducts = products.filter(p => p.status === 'sold');
    const displayProducts = tab === 'active' ? activeProducts : soldProducts;

    const handleMarkSold = (productId: string) => {
        storage.updateProduct(productId, { status: 'sold' });
        showToast(t('mylistings.marked_sold'));
        setMenuOpen(null);
        forceUpdate(n => n + 1);
    };

    const handleDelete = (productId: string) => {
        storage.updateProduct(productId, { status: 'deleted' });
        showToast(t('mylistings.deleted'));
        setMenuOpen(null);
        forceUpdate(n => n + 1);
    };

    const handleReactivate = (productId: string) => {
        storage.updateProduct(productId, { status: 'active' });
        showToast(t('mylistings.reactivated'));
        setMenuOpen(null);
        forceUpdate(n => n + 1);
    };

    return (
        <div className="app-container">
            <div className="page-content" style={{ padding: 0 }}>
                {/* Header */}
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '16px 16px 12px', borderBottom: '1px solid #f1f5f9' }}>
                    <button onClick={() => navigate('/profile')} style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 4 }}>
                        <ArrowLeft size={22} color="#334155" />
                    </button>
                    <h1 style={{ fontSize: 18, fontWeight: 700 }}>{t('profile.my_products')}</h1>
                </div>

                {/* Tabs */}
                <div style={{ display: 'flex', borderBottom: '2px solid #f1f5f9' }}>
                    <button
                        onClick={() => setTab('active')}
                        style={{
                            flex: 1, padding: '14px 0', background: 'none', border: 'none', cursor: 'pointer',
                            fontSize: 14, fontWeight: 600,
                            color: tab === 'active' ? '#10b981' : '#94a3b8',
                            borderBottom: tab === 'active' ? '2px solid #10b981' : '2px solid transparent',
                            display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6,
                        }}
                    >
                        <Package size={16} /> {t('profile.active_listings')} ({activeProducts.length})
                    </button>
                    <button
                        onClick={() => setTab('sold')}
                        style={{
                            flex: 1, padding: '14px 0', background: 'none', border: 'none', cursor: 'pointer',
                            fontSize: 14, fontWeight: 600,
                            color: tab === 'sold' ? '#10b981' : '#94a3b8',
                            borderBottom: tab === 'sold' ? '2px solid #10b981' : '2px solid transparent',
                            display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6,
                        }}
                    >
                        <ShoppingBag size={16} /> {t('profile.sold_items')} ({soldProducts.length})
                    </button>
                </div>

                {/* Product List */}
                <div style={{ padding: 16 }}>
                    {displayProducts.length === 0 ? (
                        <div style={{ textAlign: 'center', padding: '60px 20px' }}>
                            <div style={{ width: 64, height: 64, borderRadius: '50%', background: '#f0fdf4', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px' }}>
                                {tab === 'active' ? <Package size={28} color="#10b981" /> : <ShoppingBag size={28} color="#10b981" />}
                            </div>
                            <p style={{ fontSize: 15, fontWeight: 600, color: '#334155', marginBottom: 4 }}>
                                {tab === 'active' ? t('mylistings.no_active') : t('mylistings.no_sold')}
                            </p>
                            <p style={{ fontSize: 13, color: '#94a3b8' }}>
                                {tab === 'active' ? t('mylistings.no_active_desc') : t('mylistings.no_sold_desc')}
                            </p>
                            {tab === 'active' && (
                                <button
                                    onClick={() => navigate('/add-product')}
                                    className="btn-primary"
                                    style={{ marginTop: 20, maxWidth: 200, margin: '20px auto 0' }}
                                >
                                    {t('mylistings.add_product')}
                                </button>
                            )}
                        </div>
                    ) : (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                            {displayProducts.map(product => (
                                <div
                                    key={product.id}
                                    className="card"
                                    style={{ padding: 0, overflow: 'hidden', position: 'relative' }}
                                >
                                    <div
                                        style={{ display: 'flex', cursor: 'pointer' }}
                                        onClick={() => navigate(`/product/${product.id}`)}
                                    >
                                        <img
                                            src={product.images[0]}
                                            alt={product.title}
                                            style={{ width: 100, height: 100, objectFit: 'cover', flexShrink: 0 }}
                                        />
                                        <div style={{ flex: 1, padding: '10px 12px', minWidth: 0 }}>
                                            <p style={{ fontSize: 14, fontWeight: 600, color: '#1e293b', marginBottom: 4, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                                {product.title}
                                            </p>
                                            <p style={{ fontSize: 16, fontWeight: 700, color: '#10b981', marginBottom: 6 }}>
                                                {formatPrice(product.price)}
                                            </p>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: 12, fontSize: 12, color: '#94a3b8' }}>
                                                <span style={{ display: 'flex', alignItems: 'center', gap: 3 }}><Eye size={12} /> {product.views}</span>
                                                <span style={{ display: 'flex', alignItems: 'center', gap: 3 }}><Heart size={12} /> {product.likes}</span>
                                                <span>{timeAgo(product.createdAt)}</span>
                                            </div>
                                            {product.status === 'sold' && (
                                                <span style={{ display: 'inline-block', marginTop: 4, padding: '2px 8px', borderRadius: 6, background: '#dbeafe', color: '#2563eb', fontSize: 11, fontWeight: 600 }}>
                                                    {t('profile.sold')}
                                                </span>
                                            )}
                                        </div>
                                    </div>

                                    {/* Action menu button */}
                                    <button
                                        onClick={(e) => { e.stopPropagation(); setMenuOpen(menuOpen === product.id ? null : product.id); }}
                                        style={{ position: 'absolute', top: 8, right: 8, background: 'rgba(255,255,255,0.9)', border: 'none', cursor: 'pointer', borderRadius: 8, padding: 4, boxShadow: '0 1px 4px rgba(0,0,0,0.1)' }}
                                    >
                                        <MoreVertical size={16} color="#64748b" />
                                    </button>

                                    {/* Dropdown menu */}
                                    {menuOpen === product.id && (
                                        <div style={{
                                            position: 'absolute', top: 36, right: 8, background: 'white', borderRadius: 12,
                                            boxShadow: '0 4px 20px rgba(0,0,0,0.15)', overflow: 'hidden', zIndex: 10, minWidth: 'max-content',
                                        }}>
                                            {product.status === 'active' && (
                                                <button
                                                    onClick={(e) => { e.stopPropagation(); handleMarkSold(product.id); }}
                                                    style={{ width: '100%', display: 'flex', alignItems: 'center', gap: 8, padding: '12px 16px', background: 'none', border: 'none', cursor: 'pointer', fontSize: 13, fontWeight: 500, color: '#059669', borderBottom: '1px solid #f1f5f9', whiteSpace: 'nowrap' }}
                                                >
                                                    <CheckCircle size={16} /> {t('mylistings.mark_sold')}
                                                </button>
                                            )}
                                            {product.status === 'sold' && (
                                                <button
                                                    onClick={(e) => { e.stopPropagation(); handleReactivate(product.id); }}
                                                    style={{ width: '100%', display: 'flex', alignItems: 'center', gap: 8, padding: '12px 16px', background: 'none', border: 'none', cursor: 'pointer', fontSize: 13, fontWeight: 500, color: '#2563eb', borderBottom: '1px solid #f1f5f9', whiteSpace: 'nowrap' }}
                                                >
                                                    <Package size={16} /> {t('mylistings.reactivate')}
                                                </button>
                                            )}
                                            <button
                                                onClick={(e) => { e.stopPropagation(); handleDelete(product.id); }}
                                                style={{ width: '100%', display: 'flex', alignItems: 'center', gap: 8, padding: '12px 16px', background: 'none', border: 'none', cursor: 'pointer', fontSize: 13, fontWeight: 500, color: '#ef4444', whiteSpace: 'nowrap' }}
                                            >
                                                <Trash2 size={16} /> {t('common.delete')}
                                            </button>
                                        </div>
                                    )}
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>
            <BottomNav />
        </div >
    );
}
