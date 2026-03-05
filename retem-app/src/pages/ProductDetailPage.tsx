import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Share2, Heart, MapPin, Eye, Clock, BadgeCheck, Star, Shield, ChevronRight, MoreVertical, Globe } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useLanguage } from '../contexts/LanguageContext';
import { useToast } from '../contexts/ToastContext';
import * as storage from '../lib/storage';
import * as db from '../lib/db';
import { translateProduct, translateReview } from '../lib/translate';
import { Product, User, Review } from '../types';

const conditionColors: Record<string, string> = { 'New': '#2563eb', 'Like New': '#059669', 'Good': '#d97706', 'Fair': '#ea580c', 'Poor': '#dc2626' };
const conditionBg: Record<string, string> = { 'New': '#dbeafe', 'Like New': '#d1fae5', 'Good': '#fef3c7', 'Fair': '#fed7aa', 'Poor': '#fee2e2' };

function formatPrice(price: number): string { return '₩' + price.toLocaleString(); }
function timeAgo(dateStr: string): string {
    const diff = Date.now() - new Date(dateStr).getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 60) return `${mins}m ago`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs}h ago`;
    return `${Math.floor(hrs / 24)}d ago`;
}

export default function ProductDetailPage() {
    const { id } = useParams<{ id: string }>();
    const { user } = useAuth();
    const { t, language } = useLanguage();
    const { showToast } = useToast();
    const navigate = useNavigate();
    const [product, setProduct] = useState<Product | null>(null);
    const [seller, setSeller] = useState<User | null>(null);
    const [reviews, setReviews] = useState<Review[]>([]); // Reviews still local for now
    const [isLiked, setIsLiked] = useState(false);
    const [showOfferModal, setShowOfferModal] = useState(false);
    const [offerPrice, setOfferPrice] = useState('');
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (!id) return;
        const loadData = async () => {
            setLoading(true);
            const p = await db.fetchProductById(id);
            if (p) {
                // Increment views
                const newViews = p.views + 1;
                db.updateProductDoc(p.id, { views: newViews }).catch(console.error);
                setProduct({ ...p, views: newViews });

                // Fetch seller
                const s = await db.fetchUser(p.sellerId);
                setSeller(s);

                // Reviews (still local)
                setReviews(storage.getReviewsByUserId(p.sellerId).slice(0, 3));

                if (user) {
                    setIsLiked(storage.isFavorite(user.id, p.id));
                }
            }
            setLoading(false);
        };
        loadData();
    }, [id, user]);

    const handleLike = () => {
        if (!user || !id) return;
        const liked = storage.toggleFavorite(user.id, id);
        setIsLiked(liked);
        setProduct(prev => prev ? { ...prev, likes: prev.likes + (liked ? 1 : -1) } : prev);
        showToast(t(liked ? 'toast.added_favorite' : 'toast.removed_favorite'));
    };

    const handleChat = async () => {
        if (!user || !product || !seller) return;
        if (user.id === seller.id) { showToast('You cannot chat with yourself', 'error'); return; }
        let chat = await db.fetchChatByParticipants(product.id, user.id, seller.id);
        if (!chat) {
            chat = { id: crypto.randomUUID(), productId: product.id, buyerId: user.id, sellerId: seller.id, lastMessage: null, lastMessageAt: null, unreadCountBuyer: 0, unreadCountSeller: 0, createdAt: new Date().toISOString() };
            await db.createChat(chat);
        }
        navigate(`/chat/${chat.id}`);
    };

    const handleOffer = async () => {
        if (!user || !product || !seller) return;
        const price = parseInt(offerPrice.replace(/,/g, ''));
        if (!price || price <= 0 || price >= product.price) { showToast('Invalid offer price', 'error'); return; }
        let chat = await db.fetchChatByParticipants(product.id, user.id, seller.id);
        if (!chat) {
            chat = { id: crypto.randomUUID(), productId: product.id, buyerId: user.id, sellerId: seller.id, lastMessage: null, lastMessageAt: null, unreadCountBuyer: 0, unreadCountSeller: 0, createdAt: new Date().toISOString() };
            await db.createChat(chat);
        }
        const offerContent = JSON.stringify({ productId: product.id, originalPrice: product.price, offerPrice: price, status: 'pending' });
        const offerMsg = { id: crypto.randomUUID(), chatId: chat.id, senderId: user.id, messageType: 'offer' as const, content: offerContent, isRead: false, createdAt: new Date().toISOString() };
        await db.sendMessage(chat.id, offerMsg, `Offer: ${formatPrice(price)}`);
        setShowOfferModal(false);
        setOfferPrice('');
        showToast(t('toast.offer_sent'));
        navigate(`/chat/${chat.id}`);
    };

    if (loading) return <div className="app-container page-content" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{t('common.loading')}</div>;
    if (!product) return <div className="app-container page-content" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>Product not found</div>;

    const avgRating = reviews.length > 0 ? (reviews.reduce((s, r) => s + r.rating, 0) / reviews.length).toFixed(1) : '0';

    return (
        <div className="app-container">
            {/* Header */}
            <div style={{
                position: 'sticky', top: 0, zIndex: 50,
                display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                padding: '10px 14px',
                background: 'rgba(255,255,255,0.92)',
                backdropFilter: 'blur(12px)',
                WebkitBackdropFilter: 'blur(12px)',
                borderBottom: '1px solid rgba(241,245,249,0.8)',
            }}>
                <button onClick={() => navigate(-1)} style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 6, borderRadius: 10, display: 'flex' }}>
                    <ArrowLeft size={21} strokeWidth={2.2} />
                </button>
                <div style={{ display: 'flex', gap: 8 }}>
                    <button style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 6, borderRadius: 10, display: 'flex' }}>
                        <Share2 size={19} />
                    </button>
                    <button style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 6, borderRadius: 10, display: 'flex' }}>
                        <MoreVertical size={19} />
                    </button>
                </div>
            </div>

            <div style={{ paddingBottom: 72 }}>
                {/* Image */}
                <div style={{ width: '100%', aspectRatio: '1 / 0.75', background: '#f1f5f9', overflow: 'hidden' }}>
                    <img src={product.images[0]} alt={product.title} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                </div>

                {/* Info */}
                <div style={{ padding: '16px 16px 20px' }}>
                    {(() => {
                        const translated = translateProduct(product.id, language);
                        const displayTitle = translated?.title || product.title;
                        const displayDesc = translated?.description || product.description;
                        return (
                            <>
                                <h1 style={{ fontSize: 19, fontWeight: 700, marginBottom: 4, letterSpacing: '-0.02em', lineHeight: 1.3 }}>{displayTitle}</h1>
                                <p style={{ fontSize: 23, fontWeight: 800, color: '#10b981', marginBottom: 10, letterSpacing: '-0.03em' }}>{formatPrice(product.price)}</p>

                                <div style={{ display: 'flex', gap: 6, marginBottom: 10, flexWrap: 'wrap' }}>
                                    <span style={{ padding: '3px 10px', borderRadius: 20, fontSize: 11, fontWeight: 600, background: conditionBg[product.condition], color: conditionColors[product.condition] }}>
                                        {product.condition}
                                    </span>
                                    <span style={{ padding: '3px 10px', borderRadius: 20, fontSize: 11, background: '#f1f5f9', color: '#64748b' }}>{product.category}</span>
                                    {translated && (
                                        <span style={{ padding: '3px 10px', borderRadius: 20, fontSize: 11, background: '#eef2ff', color: '#6366f1', display: 'flex', alignItems: 'center', gap: 3 }}>
                                            <Globe size={10} /> Translated
                                        </span>
                                    )}
                                </div>

                                <div style={{ display: 'flex', gap: 12, color: '#94a3b8', fontSize: 12, marginBottom: 16 }}>
                                    <span style={{ display: 'flex', alignItems: 'center', gap: 3 }}><Eye size={13} /> {product.views}</span>
                                    <span style={{ display: 'flex', alignItems: 'center', gap: 3 }}><Heart size={13} /> {product.likes}</span>
                                    <span style={{ display: 'flex', alignItems: 'center', gap: 3 }}><Clock size={13} /> {timeAgo(product.createdAt)}</span>
                                </div>

                                <div style={{ height: 1, background: '#f1f5f9', margin: '0 0 14px' }} />

                                <h3 style={{ fontWeight: 600, marginBottom: 6, fontSize: 14 }}>{t('product.detail.description')}</h3>
                                <p style={{ color: '#475569', fontSize: 13, lineHeight: 1.7 }}>{displayDesc}</p>
                            </>
                        );
                    })()}

                    <div style={{ height: 1, background: '#f1f5f9', margin: '16px 0' }} />

                    {/* Seller Card */}
                    {seller && (
                        <>
                            <h3 style={{ fontWeight: 600, marginBottom: 8, fontSize: 14 }}>{t('product.detail.seller')}</h3>
                            <div style={{
                                display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16,
                                padding: '10px 12px', borderRadius: 14, background: '#f8fafc', border: '1px solid #f1f5f9',
                            }}>
                                <img src={seller.profileImage} alt="" style={{ width: 42, height: 42, borderRadius: '50%', flexShrink: 0 }} />
                                <div style={{ flex: 1, minWidth: 0 }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: 3 }}>
                                        <span style={{ fontWeight: 600, fontSize: 13 }}>{seller.fullName}</span>
                                        {seller.verified && <BadgeCheck size={14} color="#10b981" />}
                                    </div>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 11, color: '#64748b', marginTop: 2 }}>
                                        <span style={{ display: 'flex', alignItems: 'center', gap: 2 }}><Star size={11} color="#f59e0b" fill="#f59e0b" /> {avgRating} ({reviews.length})</span>
                                        <span style={{ display: 'flex', alignItems: 'center', gap: 2 }}><MapPin size={11} /> {seller.location}</span>
                                    </div>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: 2, fontSize: 10, color: '#64748b', marginTop: 2 }}>
                                        <Shield size={10} color="#10b981" /> Trust: {seller.trustScore}
                                    </div>
                                </div>
                                <ChevronRight size={16} color="#cbd5e1" />
                            </div>
                        </>
                    )}

                    {/* Deal Type */}
                    <h3 style={{ fontWeight: 600, marginBottom: 6, fontSize: 14 }}>{t('product.detail.deal_type')}</h3>
                    <div style={{ display: 'flex', gap: 6, marginBottom: 16 }}>
                        {product.dealTypes.includes('direct') && (
                            <span style={{ padding: '5px 12px', borderRadius: 20, fontSize: 11, fontWeight: 500, background: '#d1fae5', color: '#059669' }}>✅ Direct</span>
                        )}
                        {product.dealTypes.includes('parcel') && (
                            <span style={{ padding: '5px 12px', borderRadius: 20, fontSize: 11, fontWeight: 500, background: '#dbeafe', color: '#2563eb' }}>📦 Parcel</span>
                        )}
                    </div>

                    {/* Reviews Preview */}
                    {reviews.length > 0 && (
                        <>
                            <h3 style={{ fontWeight: 600, marginBottom: 8, fontSize: 14 }}>{t('product.detail.reviews')} ({reviews.length})</h3>
                            {reviews.map(rev => {
                                const reviewer = storage.getUserById(rev.reviewerId);
                                return (
                                    <div key={rev.id} style={{
                                        marginBottom: 6, padding: '10px 12px',
                                        borderRadius: 12, border: '1px solid #f1f5f9', background: 'white',
                                    }}>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 4 }}>
                                            <img src={reviewer?.profileImage || ''} alt="" style={{ width: 20, height: 20, borderRadius: '50%' }} />
                                            <span style={{ fontWeight: 500, fontSize: 12 }}>{reviewer?.fullName}</span>
                                            <div style={{ display: 'flex', gap: 1 }}>
                                                {[1, 2, 3, 4, 5].map(s => <Star key={s} size={10} color="#f59e0b" fill={s <= rev.rating ? '#f59e0b' : 'none'} />)}
                                            </div>
                                        </div>
                                        <p style={{ fontSize: 12, color: '#475569', lineHeight: 1.5 }}>{translateReview(rev.id, language) || rev.comment}</p>
                                        {translateReview(rev.id, language) && (
                                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 2, fontSize: 9, color: '#6366f1', marginTop: 2 }}>
                                                <Globe size={9} /> Translated
                                            </span>
                                        )}
                                        <p style={{ fontSize: 10, color: '#cbd5e1', marginTop: 3 }}>{timeAgo(rev.createdAt)}</p>
                                    </div>
                                );
                            })}
                        </>
                    )}
                </div>
            </div>

            {/* Bottom Fixed Actions */}
            <div style={{
                position: 'fixed', bottom: 0, left: '50%', transform: 'translateX(-50%)',
                width: '100%', maxWidth: 430,
                background: 'rgba(255,255,255,0.95)',
                backdropFilter: 'blur(12px)',
                borderTop: '1px solid rgba(226,232,240,0.6)',
                padding: '10px 14px',
                paddingBottom: 'max(10px, env(safe-area-inset-bottom))',
                display: 'flex', gap: 8, zIndex: 50,
            }}>
                <button onClick={handleLike} style={{
                    width: 44, height: 44, borderRadius: 12,
                    border: '1.5px solid #e2e8f0', background: 'white',
                    cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center',
                    transition: 'all 0.15s',
                }}>
                    <Heart size={20} color={isLiked ? '#ef4444' : '#94a3b8'} fill={isLiked ? '#ef4444' : 'none'} />
                </button>
                <button className="btn-primary" style={{ flex: 1, padding: '12px 16px', fontSize: 14 }} onClick={handleChat}>{t('product.detail.chat')}</button>
                <button className="btn-secondary" style={{ flex: 0.7, width: 'auto', padding: '12px 14px', fontSize: 13 }} onClick={() => setShowOfferModal(true)}>{t('product.detail.offer')}</button>
            </div>

            {/* Offer Modal */}
            {showOfferModal && (
                <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.35)', backdropFilter: 'blur(4px)', zIndex: 200, display: 'flex', alignItems: 'flex-end', justifyContent: 'center' }}>
                    <div style={{
                        background: 'white', borderRadius: '20px 20px 0 0',
                        padding: '20px 18px 28px', width: '100%', maxWidth: 430,
                        animation: 'slideUp 0.3s ease',
                    }}>
                        <div style={{ width: 36, height: 4, borderRadius: 2, background: '#e2e8f0', margin: '0 auto 16px' }} />
                        <h3 style={{ fontSize: 16, fontWeight: 700, marginBottom: 14, textAlign: 'center' }}>{t('product.offer.title')}</h3>
                        <p style={{ fontSize: 12, color: '#64748b', marginBottom: 4 }}>{t('product.offer.original')}: {formatPrice(product.price)}</p>
                        <input className="input-field" type="number" placeholder={t('product.offer.price')} value={offerPrice} onChange={e => setOfferPrice(e.target.value)} style={{ marginBottom: 14 }} />
                        <div style={{ display: 'flex', gap: 8 }}>
                            <button className="btn-secondary" style={{ fontSize: 13, padding: '12px 16px' }} onClick={() => setShowOfferModal(false)}>{t('common.cancel')}</button>
                            <button className="btn-primary" style={{ fontSize: 13, padding: '12px 16px' }} onClick={handleOffer}>{t('product.offer.send')}</button>
                        </div>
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
