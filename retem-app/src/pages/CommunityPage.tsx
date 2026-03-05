import React, { useState, useMemo, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { MessageSquare, Image as ImageIcon, Send, X, Edit3, Heart, ThumbsUp, Globe, ImagePlus, MessageCircle } from 'lucide-react';
import Header from '../components/layout/Header';
import BottomNav from '../components/layout/BottomNav';
import { useAuth } from '../contexts/AuthContext';
import { useLanguage } from '../contexts/LanguageContext';
import { useToast } from '../contexts/ToastContext';
import * as storage from '../lib/storage';
import { translatePost, translateComment } from '../lib/translate';

function timeAgo(dateStr: string): string {
    const diff = Date.now() - new Date(dateStr).getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 60) return `${mins} m`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs} h`;
    return `${Math.floor(hrs / 24)} d`;
}

export default function CommunityPage() {
    const { user } = useAuth();
    const { t, language } = useLanguage();
    const { showToast } = useToast();
    const navigate = useNavigate();
    const [showWrite, setShowWrite] = useState(false);
    const [newContent, setNewContent] = useState('');
    const [newTags, setNewTags] = useState('');
    const [newImages, setNewImages] = useState<string[]>([]);
    const [expandedComments, setExpandedComments] = useState<Set<string>>(new Set());
    const [commentTexts, setCommentTexts] = useState<Record<string, string>>({});
    const [viewImage, setViewImage] = useState<string | null>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);

    const posts = useMemo(() =>
        storage.getPosts().sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()),
        [showWrite]
    );

    const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
        const files = e.target.files;
        if (!files) return;
        const remaining = 4 - newImages.length;
        const filesToProcess = Array.from(files).slice(0, remaining);

        filesToProcess.forEach(file => {
            const reader = new FileReader();
            reader.onload = (ev) => {
                const result = ev.target?.result as string;
                if (result) {
                    setNewImages(prev => {
                        if (prev.length >= 4) return prev;
                        return [...prev, result];
                    });
                }
            };
            reader.readAsDataURL(file);
        });

        // Reset input so same file can be selected again
        if (fileInputRef.current) fileInputRef.current.value = '';
    };

    const removeImage = (index: number) => {
        setNewImages(prev => prev.filter((_, i) => i !== index));
    };

    const handlePost = () => {
        if (!user || !newContent.trim()) return;
        const tags = newTags.split(',').map(tag => tag.trim()).filter(Boolean);
        storage.addPost({
            id: storage.uuid(), authorId: user.id, content: newContent, images: newImages, tags, likes: 0,
            commentsCount: 0, language: 'en', createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(),
        });
        setNewContent('');
        setNewTags('');
        setNewImages([]);
        setShowWrite(false);
        showToast(t('toast.post_published'));
    };

    const handleLikePost = (postId: string) => {
        if (!user) return;
        storage.togglePostLike(user.id, postId);
    };

    const handleAddComment = (postId: string) => {
        if (!user) return;
        const text = commentTexts[postId]?.trim();
        if (!text) return;
        storage.addComment({ id: storage.uuid(), postId, authorId: user.id, content: text, createdAt: new Date().toISOString() });
        const post = storage.getPosts().find(p => p.id === postId);
        if (post) storage.updatePost(postId, { commentsCount: post.commentsCount + 1 });
        setCommentTexts({ ...commentTexts, [postId]: '' });
    };

    const renderImageGrid = (images: string[]) => {
        if (!images || images.length === 0) return null;
        const count = images.length;

        if (count === 1) {
            return (
                <div style={{ marginBottom: 12, borderRadius: 12, overflow: 'hidden' }}>
                    <img
                        src={images[0]} alt=""
                        onClick={() => setViewImage(images[0])}
                        style={{ width: '100%', maxHeight: 300, objectFit: 'cover', cursor: 'pointer', display: 'block' }}
                    />
                </div>
            );
        }

        if (count === 2) {
            return (
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 4, marginBottom: 12, borderRadius: 12, overflow: 'hidden' }}>
                    {images.map((img, i) => (
                        <img key={i} src={img} alt="" onClick={() => setViewImage(img)}
                            style={{ width: '100%', height: 180, objectFit: 'cover', cursor: 'pointer', display: 'block' }} />
                    ))}
                </div>
            );
        }

        if (count === 3) {
            return (
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gridTemplateRows: '180px 120px', gap: 4, marginBottom: 12, borderRadius: 12, overflow: 'hidden' }}>
                    <img src={images[0]} alt="" onClick={() => setViewImage(images[0])}
                        style={{ width: '100%', height: '100%', objectFit: 'cover', cursor: 'pointer', gridRow: '1 / 3', display: 'block' }} />
                    <img src={images[1]} alt="" onClick={() => setViewImage(images[1])}
                        style={{ width: '100%', height: '100%', objectFit: 'cover', cursor: 'pointer', display: 'block' }} />
                    <img src={images[2]} alt="" onClick={() => setViewImage(images[2])}
                        style={{ width: '100%', height: '100%', objectFit: 'cover', cursor: 'pointer', display: 'block' }} />
                </div>
            );
        }

        // 4 images
        return (
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 4, marginBottom: 12, borderRadius: 12, overflow: 'hidden' }}>
                {images.slice(0, 4).map((img, i) => (
                    <img key={i} src={img} alt="" onClick={() => setViewImage(img)}
                        style={{ width: '100%', height: 150, objectFit: 'cover', cursor: 'pointer', display: 'block' }} />
                ))}
            </div>
        );
    };

    return (
        <div className="app-container">
            <Header title={t('community.title')} />

            <div className="page-content" style={{ padding: 16 }}>
                {/* Write prompt */}
                {!showWrite && (
                    <div onClick={() => setShowWrite(true)} className="card" style={{ display: 'flex', alignItems: 'center', gap: 12, cursor: 'pointer', marginBottom: 16 }}>
                        {user && <img src={user.profileImage} alt="" style={{ width: 36, height: 36, borderRadius: '50%' }} />}
                        <span style={{ flex: 1, color: '#94a3b8', fontSize: 14 }}>{t('community.write')}</span>
                        <Edit3 size={18} color="#10b981" />
                    </div>
                )}

                {/* Write form */}
                {showWrite && (
                    <div className="card" style={{ marginBottom: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                            {user && <img src={user.profileImage} alt="" style={{ width: 36, height: 36, borderRadius: '50%' }} />}
                            <span style={{ fontWeight: 600 }}>{user?.fullName}</span>
                        </div>
                        <textarea className="input-field" rows={4} value={newContent} onChange={e => setNewContent(e.target.value)} placeholder={t('community.write')} style={{ resize: 'vertical' }} />

                        {/* Image preview */}
                        {newImages.length > 0 && (
                            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                                {newImages.map((img, i) => (
                                    <div key={i} style={{ position: 'relative', width: 80, height: 80, borderRadius: 10, overflow: 'hidden' }}>
                                        <img src={img} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                                        <button
                                            onClick={() => removeImage(i)}
                                            style={{
                                                position: 'absolute', top: 4, right: 4,
                                                width: 20, height: 20, borderRadius: '50%',
                                                background: 'rgba(0,0,0,0.6)', border: 'none',
                                                color: 'white', cursor: 'pointer',
                                                display: 'flex', alignItems: 'center', justifyContent: 'center',
                                                padding: 0,
                                            }}
                                        >
                                            <X size={12} />
                                        </button>
                                    </div>
                                ))}
                            </div>
                        )}

                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                            {/* Photo attach button */}
                            <input
                                ref={fileInputRef}
                                type="file"
                                accept="image/*"
                                multiple
                                onChange={handleImageSelect}
                                style={{ display: 'none' }}
                            />
                            <button
                                onClick={() => fileInputRef.current?.click()}
                                disabled={newImages.length >= 4}
                                style={{
                                    display: 'flex', alignItems: 'center', gap: 6,
                                    padding: '8px 14px', borderRadius: 10,
                                    background: newImages.length >= 4 ? '#f1f5f9' : '#f0fdf4',
                                    border: newImages.length >= 4 ? '1px solid #e2e8f0' : '1px solid #bbf7d0',
                                    color: newImages.length >= 4 ? '#94a3b8' : '#10b981',
                                    cursor: newImages.length >= 4 ? 'default' : 'pointer',
                                    fontSize: 13, fontWeight: 500,
                                }}
                            >
                                <ImagePlus size={16} />
                                {t('community.add_photo')} ({newImages.length}/4)
                            </button>
                        </div>

                        <input className="input-field" value={newTags} onChange={e => setNewTags(e.target.value)} placeholder={t('community.tags')} />
                        <div style={{ display: 'flex', gap: 8 }}>
                            <button className="btn-secondary" style={{ flex: 1 }} onClick={() => { setShowWrite(false); setNewImages([]); }}>{t('common.cancel')}</button>
                            <button className="btn-primary" style={{ flex: 1 }} onClick={handlePost}>{t('community.post')}</button>
                        </div>
                    </div>
                )}

                {/* Posts */}
                {posts.length > 0 ? posts.map(post => {
                    const author = storage.getUserById(post.authorId);
                    const isLiked = user ? storage.isPostLiked(user.id, post.id) : false;
                    const showComments = expandedComments.has(post.id);
                    const comments = showComments ? storage.getCommentsByPostId(post.id) : [];

                    return (
                        <div key={post.id} className="card animate-fade-in" style={{ marginBottom: 12 }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
                                <img src={author?.profileImage || ''} alt="" style={{ width: 40, height: 40, borderRadius: '50%' }} />
                                <div style={{ flex: 1 }}>
                                    <p style={{ fontWeight: 600, fontSize: 14 }}>{author?.fullName}</p>
                                    <p style={{ fontSize: 11, color: '#94a3b8' }}>{timeAgo(post.createdAt)}</p>
                                </div>
                            </div>

                            <p style={{ fontSize: 14, lineHeight: 1.6, color: '#334155', marginBottom: 8, whiteSpace: 'pre-wrap' }}>{translatePost(post.id, language) || post.content}</p>
                            {translatePost(post.id, language) && (
                                <div style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 11, color: '#6366f1', background: '#eef2ff', padding: '3px 10px', borderRadius: 8, marginBottom: 12 }}>
                                    <Globe size={11} /> {t('toast.language_changed')}
                                </div>
                            )}

                            {/* Post images */}
                            {renderImageGrid(post.images)}

                            {post.tags.length > 0 && (
                                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 12 }}>
                                    {post.tags.map(tag => (
                                        <span key={tag} style={{ padding: '2px 10px', borderRadius: 12, background: '#f0fdf4', color: '#059669', fontSize: 12 }}>#{tag}</span>
                                    ))}
                                </div>
                            )}

                            <div style={{ display: 'flex', gap: 16, borderTop: '1px solid #f1f5f9', paddingTop: 12 }}>
                                <button onClick={() => handleLikePost(post.id)} style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 13, background: 'none', border: 'none', cursor: 'pointer', color: isLiked ? '#10b981' : '#94a3b8' }}>
                                    <ThumbsUp size={16} fill={isLiked ? '#10b981' : 'none'} /> {post.likes}
                                </button>
                                <button onClick={() => {
                                    const newSet = new Set(expandedComments);
                                    if (showComments) {
                                        newSet.delete(post.id);
                                    } else {
                                        newSet.add(post.id);
                                    }
                                    setExpandedComments(newSet);
                                }} style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 13, background: 'none', border: 'none', cursor: 'pointer', color: '#94a3b8' }}>
                                    <MessageCircle size={16} /> {post.commentsCount}
                                </button>
                            </div>

                            {showComments && (
                                <div style={{ marginTop: 12, borderTop: '1px solid #f1f5f9', paddingTop: 12 }}>
                                    {comments.map(comment => {
                                        const cAuthor = storage.getUserById(comment.authorId);
                                        return (
                                            <div key={comment.id} style={{ display: 'flex', gap: 8, marginBottom: 8 }}>
                                                <img src={cAuthor?.profileImage || ''} alt="" style={{ width: 24, height: 24, borderRadius: '50%' }} />
                                                <div style={{ flex: 1, background: '#f8fafc', borderRadius: 8, padding: 8 }}>
                                                    <span style={{ fontWeight: 600, fontSize: 12 }}>{cAuthor?.fullName}</span>
                                                    <p style={{ fontSize: 13, color: '#334155', marginTop: 2 }}>{translateComment(comment.id, language) || comment.content}</p>
                                                    {translateComment(comment.id, language) && (
                                                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 2, fontSize: 9, color: '#6366f1', marginTop: 3 }}>
                                                            <Globe size={9} /> {t('toast.language_changed')}
                                                        </span>
                                                    )}
                                                </div>
                                            </div>
                                        );
                                    })}
                                    <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
                                        <input
                                            className="input-field"
                                            style={{ flex: 1, padding: '8px 12px', fontSize: 13 }}
                                            value={commentTexts[post.id] || ''}
                                            onChange={e => setCommentTexts({ ...commentTexts, [post.id]: e.target.value })}
                                            placeholder="Write a comment..."
                                            onKeyPress={e => e.key === 'Enter' && handleAddComment(post.id)}
                                        />
                                        <button onClick={() => handleAddComment(post.id)} className="btn-primary" style={{ width: 40, height: 40, borderRadius: 10, padding: 0 }}>→</button>
                                    </div>
                                </div>
                            )}
                        </div>
                    );
                }) : (
                    <div style={{ textAlign: 'center', padding: '60px 0', color: '#94a3b8' }}>
                        <p style={{ fontSize: 40, marginBottom: 8 }}>💬</p>
                        <p style={{ fontWeight: 600 }}>{t('community.empty')}</p>
                        <p style={{ fontSize: 14 }}>{t('community.empty_desc')}</p>
                    </div>
                )}
            </div>

            <BottomNav />

            {/* Fullscreen image viewer */}
            {viewImage && (
                <div
                    onClick={() => setViewImage(null)}
                    style={{
                        position: 'fixed', inset: 0, zIndex: 200,
                        background: 'rgba(0,0,0,0.9)',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        cursor: 'pointer',
                    }}
                >
                    <button
                        onClick={() => setViewImage(null)}
                        style={{
                            position: 'absolute', top: 16, right: 16,
                            width: 36, height: 36, borderRadius: '50%',
                            background: 'rgba(255,255,255,0.15)', border: 'none',
                            color: 'white', cursor: 'pointer',
                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                        }}
                    >
                        <X size={20} />
                    </button>
                    <img
                        src={viewImage} alt=""
                        onClick={(e) => e.stopPropagation()}
                        style={{ maxWidth: '95%', maxHeight: '90vh', objectFit: 'contain', borderRadius: 8 }}
                    />
                </div>
            )}
        </div>
    );
}

