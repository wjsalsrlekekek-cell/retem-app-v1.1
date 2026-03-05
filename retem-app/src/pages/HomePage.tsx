import React, { useState, useMemo, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Eye, Heart, MapPin, Clock, BadgeCheck, Globe } from 'lucide-react';
import Header from '../components/layout/Header';
import BottomNav from '../components/layout/BottomNav';
import { useLanguage } from '../contexts/LanguageContext';
import * as storage from '../lib/storage';
import * as db from '../lib/db';
import { translateProduct } from '../lib/translate';
import { Category, Product } from '../types';

const categories: (Category | 'All')[] = ['All' as any, 'Electronics', 'Fashion', 'Home & Living', 'Sports & Outdoors', 'Books & Media', 'Furniture', 'Toys & Games', 'Beauty & Health', 'Others'];

const conditionColors: Record<string, string> = {
    'New': '#2563eb', 'Like New': '#059669', 'Good': '#d97706', 'Fair': '#ea580c', 'Poor': '#dc2626',
};
const conditionBg: Record<string, string> = {
    'New': '#dbeafe', 'Like New': '#d1fae5', 'Good': '#fef3c7', 'Fair': '#fed7aa', 'Poor': '#fee2e2',
};

function timeAgo(dateStr: string): string {
    const diff = Date.now() - new Date(dateStr).getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return 'Just now';
    if (mins < 60) return `${mins}m`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs}h`;
    const days = Math.floor(hrs / 24);
    return `${days}d`;
}

function formatPrice(price: number): string {
    return '₩' + price.toLocaleString();
}

export default function HomePage() {
    const [selectedCategory, setSelectedCategory] = useState<string>('All');
    const [sort, setSort] = useState('latest');
    const [searchQuery, setSearchQuery] = useState('');
    const { t, language } = useLanguage();
    const navigate = useNavigate();

    const [products, setProducts] = useState<Product[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const loadProducts = async () => {
            const data = await db.fetchProducts();
            setProducts(data);
            setLoading(false);
        };
        loadProducts();
    }, []);

    const filteredAndSortedProducts = useMemo<Product[]>(() => {
        let items = [...products].filter(p => p.status === 'active');
        if (selectedCategory !== 'All') items = items.filter(p => p.category === selectedCategory);
        if (searchQuery) {
            const q = searchQuery.toLowerCase();
            items = items.filter(p => p.title.toLowerCase().includes(q) || p.description.toLowerCase().includes(q));
        }
        switch (sort) {
            case 'price_low': items.sort((a, b) => a.price - b.price); break;
            case 'price_high': items.sort((a, b) => b.price - a.price); break;
            case 'popular': items.sort((a, b) => (b.views * 0.3 + b.likes * 0.7) - (a.views * 0.3 + a.likes * 0.7)); break;
            default: items.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
        }
        return items;
    }, [products, selectedCategory, sort, searchQuery]);

    const ProductCard = ({ product }: { product: Product }) => {
        const [seller, setSeller] = useState<any>(null);

        useEffect(() => {
            db.fetchUser(product.sellerId).then(setSeller);
        }, [product.sellerId]);

        const translated = translateProduct(product.id, language);
        const displayTitle = translated?.title || product.title;
        return (
            <div
                onClick={() => navigate(`/product/${product.id}`)}
                className="animate-fade-in"
                style={{
                    display: 'flex', gap: 12, cursor: 'pointer', marginBottom: 10,
                    padding: 10, borderRadius: 14,
                    background: 'white',
                    border: '1px solid #f1f5f9',
                    transition: 'transform 0.15s, box-shadow 0.15s',
                }}
                onMouseEnter={e => {
                    e.currentTarget.style.transform = 'translateY(-1px)';
                    e.currentTarget.style.boxShadow = '0 4px 12px rgba(0,0,0,0.06)';
                }}
                onMouseLeave={e => {
                    e.currentTarget.style.transform = 'none';
                    e.currentTarget.style.boxShadow = 'none';
                }}
            >
                <img
                    src={product.images[0] || 'https://via.placeholder.com/100'}
                    alt={displayTitle}
                    style={{
                        width: 100, height: 100, borderRadius: 12,
                        objectFit: 'cover', flexShrink: 0,
                        background: '#f1f5f9',
                    }}
                />
                <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', overflow: 'hidden', minWidth: 0 }}>
                    <div>
                        <h3 style={{
                            fontSize: 14, fontWeight: 600, color: '#0f172a',
                            overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
                            letterSpacing: '-0.01em',
                        }}>{displayTitle}</h3>
                        <p style={{ fontSize: 17, fontWeight: 700, color: '#10b981', marginTop: 2, letterSpacing: '-0.02em' }}>
                            {formatPrice(product.price)}
                        </p>
                        {translated && (
                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3, fontSize: 9, color: '#6366f1', background: '#eef2ff', padding: '1px 6px', borderRadius: 6, marginTop: 2 }}>
                                <Globe size={9} /> Translated
                            </span>
                        )}
                    </div>
                    <div>
                        {seller && (
                            <div style={{ display: 'flex', alignItems: 'center', gap: 3, marginBottom: 3 }}>
                                <img src={seller.profileImage} alt="" style={{ width: 14, height: 14, borderRadius: '50%' }} />
                                <span style={{ fontSize: 11, color: '#64748b' }}>{seller.fullName}</span>
                                {seller.verified && <BadgeCheck size={11} color="#10b981" />}
                            </div>
                        )}
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                            <span style={{ display: 'flex', alignItems: 'center', gap: 2, fontSize: 10, color: '#94a3b8' }}>
                                <MapPin size={10} /> {product.location}
                            </span>
                            <span style={{
                                padding: '1px 6px', borderRadius: 8, fontSize: 9, fontWeight: 600,
                                background: conditionBg[product.condition], color: conditionColors[product.condition],
                            }}>
                                {product.condition}
                            </span>
                            <span style={{ display: 'flex', alignItems: 'center', gap: 2, fontSize: 10, color: '#cbd5e1' }}>
                                <Eye size={10} /> {product.views}
                            </span>
                            <span style={{ display: 'flex', alignItems: 'center', gap: 2, fontSize: 10, color: '#cbd5e1' }}>
                                <Heart size={10} /> {product.likes}
                            </span>
                            <span style={{ display: 'flex', alignItems: 'center', gap: 2, fontSize: 10, color: '#cbd5e1' }}>
                                <Clock size={10} /> {timeAgo(product.createdAt)}
                            </span>
                        </div>
                    </div>
                </div>
            </div>
        );
    };

    return (
        <div className="app-container">
            <Header showSearch onSearch={setSearchQuery} />

            {/* Category Tabs */}
            <div style={{
                padding: '8px 0',
                overflowX: 'auto',
                display: 'flex',
                gap: 6,
                paddingLeft: 16,
                paddingRight: 16,
                borderBottom: '1px solid #f1f5f9',
                msOverflowStyle: 'none',
                scrollbarWidth: 'none',
            }}>
                {categories.map(cat => (
                    <button
                        key={cat}
                        onClick={() => setSelectedCategory(cat)}
                        style={{
                            padding: '5px 12px',
                            borderRadius: 20,
                            border: selectedCategory === cat ? 'none' : '1px solid #e2e8f0',
                            background: selectedCategory === cat ? 'linear-gradient(135deg, #10b981, #059669)' : 'white',
                            color: selectedCategory === cat ? 'white' : '#64748b',
                            fontSize: 12,
                            fontWeight: selectedCategory === cat ? 600 : 500,
                            cursor: 'pointer',
                            whiteSpace: 'nowrap',
                            transition: 'all 0.2s',
                            flexShrink: 0,
                        }}
                    >
                        {cat === 'All' ? t('home.all') : cat}
                    </button>
                ))}
            </div>

            {/* Sort Options */}
            <div style={{ padding: '6px 16px', display: 'flex', gap: 10 }}>
                {[
                    { key: 'latest', label: t('home.sort.latest') },
                    { key: 'price_low', label: t('home.sort.price_low') },
                    { key: 'price_high', label: t('home.sort.price_high') },
                    { key: 'popular', label: t('home.sort.popular') },
                ].map(s => (
                    <button
                        key={s.key}
                        onClick={() => setSort(s.key)}
                        style={{
                            background: 'none',
                            border: 'none',
                            fontSize: 12,
                            color: sort === s.key ? '#10b981' : '#94a3b8',
                            fontWeight: sort === s.key ? 700 : 400,
                            cursor: 'pointer',
                            borderBottom: sort === s.key ? '2px solid #10b981' : '2px solid transparent',
                            paddingBottom: 4,
                            transition: 'all 0.2s',
                        }}
                    >
                        {s.label}
                    </button>
                ))}
            </div>

            {/* Product List */}
            <div className="page-content" style={{ padding: '8px 12px' }}>
                {filteredAndSortedProducts.length > 0 ? (
                    filteredAndSortedProducts.map(product => <ProductCard key={product.id} product={product} />)
                ) : (
                    <div style={{ textAlign: 'center', padding: '60px 0', color: '#94a3b8' }}>
                        <p style={{ fontSize: 40, marginBottom: 8 }}>🔍</p>
                        <p style={{ fontWeight: 600, fontSize: 15 }}>{t('empty.no_products')}</p>
                        <p style={{ fontSize: 13 }}>{t('empty.no_products_desc')}</p>
                    </div>
                )}
            </div>

            <BottomNav />
        </div>
    );
}
