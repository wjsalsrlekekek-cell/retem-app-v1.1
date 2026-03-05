import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Camera, X } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useLanguage } from '../contexts/LanguageContext';
import { useToast } from '../contexts/ToastContext';
import * as storage from '../lib/storage';
import * as db from '../lib/db';
import { Category, Condition } from '../types';

const categories: Category[] = ['Electronics', 'Fashion', 'Home & Living', 'Sports & Outdoors', 'Books & Media', 'Furniture', 'Toys & Games', 'Beauty & Health', 'Others'];
const conditions: Condition[] = ['New', 'Like New', 'Good', 'Fair', 'Poor'];

export default function AddProductPage() {
    const [step, setStep] = useState(1);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [title, setTitle] = useState('');
    const [category, setCategory] = useState<Category>('Electronics');
    const [price, setPrice] = useState('');
    const [condition, setCondition] = useState<Condition>('Good');
    const [description, setDescription] = useState('');
    const [location, setLocation] = useState('');
    const [directDeal, setDirectDeal] = useState(true);
    const [parcelService, setParcelService] = useState(false);
    const [images, setImages] = useState<string[]>([]);
    const { user } = useAuth();
    const { t } = useLanguage();
    const { showToast } = useToast();
    const navigate = useNavigate();





    const handlePublish = async () => {
        if (!user) return;
        if (!title || title.length < 5) { showToast('Title must be at least 5 characters', 'error'); return; }
        if (!price || parseInt(price) <= 0) { showToast('Price must be greater than 0', 'error'); return; }
        if (!description || description.length < 10) { showToast('Description must be at least 10 characters', 'error'); return; }
        if (!directDeal && !parcelService) { showToast('Please select at least one deal type', 'error'); return; }

        setIsSubmitting(true);
        const dealTypes: string[] = [];
        if (directDeal) dealTypes.push('direct');
        if (parcelService) dealTypes.push('parcel');

        const finalImages = images.length > 0 ? images : ['https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=400'];

        const product = {
            id: crypto.randomUUID(), // Use standard UUID or firestore auto-id? keeping uuid for now
            sellerId: user.id,
            title,
            description,
            price: parseInt(price),
            currency: 'KRW',
            category,
            condition,
            location: location || user.location || 'Seoul',
            images: finalImages,
            dealTypes: dealTypes as any,
            views: 0,
            likes: 0,
            status: 'active' as const,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
        };

        try {
            await db.createProductDoc(product);
            showToast(t('toast.product_published'));
            navigate(`/product/${product.id}`);
        } catch (error) {
            console.error("Failed to publish product:", error);
            showToast("Failed to publish product", 'error');
            setIsSubmitting(false);
        }
    };

    return (
        <div className="app-container" style={{ minHeight: '100vh' }}>
            <div style={{ position: 'sticky', top: 0, zIndex: 50, display: 'flex', alignItems: 'center', gap: 12, padding: '12px 16px', background: 'white', borderBottom: '1px solid #f1f5f9' }}>
                <button onClick={() => step > 1 ? setStep(step - 1) : navigate(-1)} style={{ background: 'none', border: 'none', cursor: 'pointer' }}><ArrowLeft size={22} /></button>
                <h1 style={{ flex: 1, fontSize: 18, fontWeight: 700 }}>{t('product.add.title')}</h1>
                <span style={{ fontSize: 13, color: '#64748b' }}>{step}/3</span>
            </div>

            {/* Step indicators */}
            <div style={{ display: 'flex', gap: 4, padding: '12px 16px' }}>
                {[1, 2, 3].map(s => (
                    <div key={s} style={{ flex: 1, height: 3, borderRadius: 2, background: s <= step ? '#10b981' : '#e2e8f0', transition: 'all 0.3s' }} />
                ))}
            </div>

            <div style={{ padding: '16px', paddingBottom: 100 }}>
                {step === 1 && (
                    <div>
                        <h2 style={{ fontSize: 18, fontWeight: 700, marginBottom: 16 }}>{t('product.add.photo')}</h2>
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8, marginBottom: 16 }}>
                            {images.map((img, i) => (
                                <div key={i} style={{ position: 'relative', aspectRatio: '1', borderRadius: 12, overflow: 'hidden' }}>
                                    <img src={img} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                                    <button onClick={() => setImages(images.filter((_, idx) => idx !== i))} style={{ position: 'absolute', top: 4, right: 4, width: 24, height: 24, borderRadius: '50%', background: 'rgba(0,0,0,0.5)', color: 'white', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                        <X size={14} />
                                    </button>
                                    {i === 0 && <span style={{ position: 'absolute', bottom: 4, left: 4, background: '#10b981', color: 'white', padding: '2px 6px', borderRadius: 6, fontSize: 10 }}>Cover</span>}
                                </div>
                            ))}
                            {images.length < 10 && (
                                <>
                                    <input
                                        type="file"
                                        id="image-upload"
                                        accept="image/*"
                                        multiple
                                        style={{ display: 'none' }}
                                        onChange={async (e) => {
                                            if (e.target.files && e.target.files.length > 0) {
                                                setIsSubmitting(true); // Reuse submitting state for loading indicator
                                                try {
                                                    const newImages: string[] = [];
                                                    for (let i = 0; i < e.target.files.length; i++) {
                                                        if (images.length + newImages.length >= 10) break;
                                                        const url = await db.uploadImage(e.target.files[i]);
                                                        newImages.push(url);
                                                    }
                                                    setImages([...images, ...newImages]);
                                                } catch (error) {
                                                    showToast('Failed to upload image', 'error');
                                                } finally {
                                                    setIsSubmitting(false);
                                                }
                                            }
                                        }}
                                    />
                                    <label
                                        htmlFor="image-upload"
                                        style={{
                                            aspectRatio: '1', borderRadius: 12, border: '2px dashed #d1fae5',
                                            background: '#f0fdf4', cursor: 'pointer', display: 'flex', flexDirection: 'column',
                                            alignItems: 'center', justifyContent: 'center', gap: 4
                                        }}
                                    >
                                        <Camera size={24} color="#10b981" />
                                        <span style={{ fontSize: 11, color: '#059669' }}>{images.length}/10</span>
                                    </label>
                                </>
                            )}
                        </div>
                        <p style={{ fontSize: 12, color: '#94a3b8' }}>{t('product.add.photo_limit')}</p>
                    </div>
                )}

                {step === 2 && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                        <h2 style={{ fontSize: 18, fontWeight: 700 }}>{t('product.add.info')}</h2>
                        <div>
                            <label style={{ fontSize: 14, fontWeight: 600, display: 'block', marginBottom: 6, color: '#334155' }}>{t('product.add.item_title')}</label>
                            <input className="input-field" value={title} onChange={e => setTitle(e.target.value)} placeholder="e.g., MacBook Pro 2023" />
                        </div>
                        <div>
                            <label style={{ fontSize: 14, fontWeight: 600, display: 'block', marginBottom: 6, color: '#334155' }}>{t('product.add.category')}</label>
                            <select className="input-field" value={category} onChange={e => setCategory(e.target.value as Category)}>
                                {categories.map(c => <option key={c} value={c}>{c}</option>)}
                            </select>
                        </div>
                        <div>
                            <label style={{ fontSize: 14, fontWeight: 600, display: 'block', marginBottom: 6, color: '#334155' }}>{t('product.add.price')}</label>
                            <input className="input-field" type="number" value={price} onChange={e => setPrice(e.target.value)} placeholder="e.g., 500000" />
                        </div>
                        <div>
                            <label style={{ fontSize: 14, fontWeight: 600, display: 'block', marginBottom: 6, color: '#334155' }}>{t('product.add.condition')}</label>
                            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                                {conditions.map(c => (
                                    <button key={c} onClick={() => setCondition(c)} style={{ padding: '8px 16px', borderRadius: 20, border: `2px solid ${condition === c ? '#10b981' : '#e2e8f0'}`, background: condition === c ? '#ecfdf5' : 'white', fontSize: 13, cursor: 'pointer', fontWeight: condition === c ? 600 : 400, color: condition === c ? '#059669' : '#64748b' }}>
                                        {c}
                                    </button>
                                ))}
                            </div>
                        </div>
                        <div>
                            <label style={{ fontSize: 14, fontWeight: 600, display: 'block', marginBottom: 6, color: '#334155' }}>{t('product.add.description')}</label>
                            <textarea className="input-field" rows={4} value={description} onChange={e => setDescription(e.target.value)} placeholder="Describe your product..." style={{ resize: 'vertical' }} />
                        </div>
                        <div>
                            <label style={{ fontSize: 14, fontWeight: 600, display: 'block', marginBottom: 6, color: '#334155' }}>{t('product.add.location')}</label>
                            <input className="input-field" value={location} onChange={e => setLocation(e.target.value)} placeholder="e.g., Gangnam, Seoul" />
                        </div>
                    </div>
                )}

                {step === 3 && (
                    <div>
                        <h2 style={{ fontSize: 18, fontWeight: 700, marginBottom: 16 }}>{t('product.add.deal_type')}</h2>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                            <label style={{ display: 'flex', alignItems: 'center', gap: 12, padding: 16, borderRadius: 12, border: `2px solid ${directDeal ? '#10b981' : '#e2e8f0'}`, background: directDeal ? '#ecfdf5' : 'white', cursor: 'pointer' }}>
                                <input type="checkbox" checked={directDeal} onChange={e => setDirectDeal(e.target.checked)} style={{ width: 20, height: 20, accentColor: '#10b981' }} />
                                <div>
                                    <p style={{ fontWeight: 600 }}>🤝 {t('product.add.direct')}</p>
                                    <p style={{ fontSize: 12, color: '#64748b' }}>Meet in person to complete the trade</p>
                                </div>
                            </label>
                            <label style={{ display: 'flex', alignItems: 'center', gap: 12, padding: 16, borderRadius: 12, border: `2px solid ${parcelService ? '#10b981' : '#e2e8f0'}`, background: parcelService ? '#ecfdf5' : 'white', cursor: 'pointer' }}>
                                <input type="checkbox" checked={parcelService} onChange={e => setParcelService(e.target.checked)} style={{ width: 20, height: 20, accentColor: '#10b981' }} />
                                <div>
                                    <p style={{ fontWeight: 600 }}>📦 {t('product.add.parcel')}</p>
                                    <p style={{ fontSize: 12, color: '#64748b' }}>Ship via postal/delivery service</p>
                                </div>
                            </label>
                        </div>
                    </div>
                )}
            </div>

            {/* Bottom Button */}
            <div style={{ position: 'fixed', bottom: 0, left: '50%', transform: 'translateX(-50%)', width: '100%', maxWidth: 480, background: 'white', borderTop: '1px solid #e2e8f0', padding: '12px 16px', zIndex: 50 }}>
                {step < 3 ? (
                    <button className="btn-primary" onClick={() => setStep(step + 1)}>{t('product.add.next')}</button>
                ) : (
                    <button className="btn-primary" onClick={handlePublish} disabled={isSubmitting}>
                        {isSubmitting ? 'Publishing...' : t('product.add.publish')}
                    </button>
                )}
            </div>
        </div>
    );
}
