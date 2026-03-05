import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Heart } from 'lucide-react';
import BottomNav from '../components/layout/BottomNav';
import { useAuth } from '../contexts/AuthContext';
import { useLanguage } from '../contexts/LanguageContext';
import { useToast } from '../contexts/ToastContext';
import * as storage from '../lib/storage';

function formatPrice(price: number): string {
    return '₩' + price.toLocaleString();
}

export default function FavoritesPage() {
    const { user } = useAuth();
    const { t } = useLanguage();
    const { showToast } = useToast();
    const navigate = useNavigate();
    const [updateCount, setUpdateCount] = useState(0);

    const favoriteProducts = useMemo(() => {
        if (!user) return [];
        const favs = storage.getUserFavorites(user.id);
        return favs
            .map(f => storage.getProductById(f.productId))
            .filter((p): p is NonNullable<typeof p> => !!p && p.status !== 'deleted');
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [user, updateCount]);

    const handleRemoveFavorite = (productId: string, e: React.MouseEvent) => {
        e.stopPropagation();
        if (!user) return;
        storage.toggleFavorite(user.id, productId);
        showToast(t('toast.removed_favorite'));
        setUpdateCount(n => n + 1);
    };

    return (
        <div className="app-container">
            <div className="page-content" style={{ padding: 0 }}>
                {/* Header */}
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '16px 16px 12px', borderBottom: '1px solid #f1f5f9' }}>
                    <button onClick={() => navigate('/profile')} style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 4 }}>
                        <ArrowLeft size={22} color="#334155" />
                    </button>
                    <h1 style={{ fontSize: 18, fontWeight: 700 }}>{t('profile.favorites')}</h1>
                    <span style={{ marginLeft: 'auto', fontSize: 13, color: '#94a3b8', fontWeight: 600 }}>
                        {favoriteProducts.length} {t('mylistings.items')}
                    </span>
                </div>

                <div style={{ padding: 16 }}>
                    {favoriteProducts.length === 0 ? (
                        <div style={{ textAlign: 'center', padding: '60px 20px' }}>
                            <div style={{ width: 64, height: 64, borderRadius: '50%', background: '#fef2f2', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px' }}>
                                <Heart size={28} color="#f43f5e" />
                            </div>
                            <p style={{ fontSize: 15, fontWeight: 600, color: '#334155', marginBottom: 4 }}>
                                {t('empty.no_favorites')}
                            </p>
                            <p style={{ fontSize: 13, color: '#94a3b8' }}>
                                {t('empty.no_favorites_desc')}
                            </p>
                            <button
                                onClick={() => navigate('/home')}
                                className="btn-primary"
                                style={{ marginTop: 20, maxWidth: 200, margin: '20px auto 0' }}
                            >
                                {t('favorites.browse')}
                            </button>
                        </div>
                    ) : (
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                            {favoriteProducts.map(product => (
                                <div
                                    key={product.id}
                                    className="card"
                                    style={{ padding: 0, overflow: 'hidden', cursor: 'pointer', position: 'relative' }}
                                    onClick={() => navigate(`/product/${product.id}`)}
                                >
                                    <img
                                        src={product.images[0]}
                                        alt={product.title}
                                        style={{ width: '100%', height: 140, objectFit: 'cover' }}
                                    />
                                    <button
                                        onClick={(e) => handleRemoveFavorite(product.id, e)}
                                        style={{
                                            position: 'absolute', top: 8, right: 8,
                                            width: 32, height: 32, borderRadius: '50%',
                                            background: 'rgba(255,255,255,0.9)', border: 'none',
                                            cursor: 'pointer', display: 'flex', alignItems: 'center',
                                            justifyContent: 'center', boxShadow: '0 1px 4px rgba(0,0,0,0.1)',
                                        }}
                                    >
                                        <Heart size={16} color="#f43f5e" fill="#f43f5e" />
                                    </button>
                                    <div style={{ padding: '10px 12px' }}>
                                        <p style={{ fontSize: 13, fontWeight: 500, color: '#334155', marginBottom: 4, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                            {product.title}
                                        </p>
                                        <p style={{ fontSize: 15, fontWeight: 700, color: '#10b981' }}>
                                            {formatPrice(product.price)}
                                        </p>
                                        {product.status === 'sold' && (
                                            <span style={{ display: 'inline-block', marginTop: 4, padding: '2px 8px', borderRadius: 6, background: '#fee2e2', color: '#dc2626', fontSize: 11, fontWeight: 600 }}>
                                                {t('profile.sold')}
                                            </span>
                                        )}
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>
            <BottomNav />
        </div>
    );
}
