import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Send, Tag, Check, X, Globe, Loader } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useLanguage } from '../contexts/LanguageContext';
import { useToast } from '../contexts/ToastContext';
import * as db from '../lib/db';
import { Message, OfferContent } from '../types';
import { translateChatMessage, LANG_DISPLAY_NAMES } from '../lib/translate';

function formatPrice(price: number) { return '₩' + price.toLocaleString(); }
function timeStr(dateStr: string) {
    const d = new Date(dateStr);
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export default function ChatRoomPage() {
    const { id } = useParams<{ id: string }>();
    const { user } = useAuth();
    const { t, language } = useLanguage();
    const { showToast } = useToast();
    const navigate = useNavigate();
    const [text, setText] = useState('');
    const [messages, setMessages] = useState<Message[]>([]);
    const endRef = useRef<HTMLDivElement>(null);
    const [chat, setChat] = useState<any>(null);
    const [otherUser, setOtherUser] = useState<any>(null);
    const [product, setProduct] = useState<any>(null);
    const [loading, setLoading] = useState(true);

    // 번역 state
    const [translations, setTranslations] = useState<Record<string, string>>({});
    const [translating, setTranslating] = useState<Record<string, boolean>>({});
    const [showTranslation, setShowTranslation] = useState<Record<string, boolean>>({});
    const [autoTranslate, setAutoTranslate] = useState(() => {
        try { return localStorage.getItem('retem_auto_translate') === 'true'; } catch { return false; }
    });

    // Ref 기반 중복 방지 (stale closure 방지)
    const inProgressRef = useRef<Set<string>>(new Set());
    const doneRef = useRef<Set<string>>(new Set()); // {msgId}_{toLang} 형식으로 저장

    // 현재 설정 언어를 항상 최신 상태로 참조
    const languageRef = useRef<string>(language);
    useEffect(() => { languageRef.current = language; }, [language]);

    // 상대방 언어 (감지 또는 추정)
    const [otherLang, setOtherLang] = useState<string>('en');

    useEffect(() => {
        if (!id || !user) return;
        setLoading(true);

        const initChat = async () => {
            const c = await db.fetchChatById(id);
            if (c) {
                setChat(c);
                const otherId = c.buyerId === user.id ? c.sellerId : c.buyerId;
                const [u, p] = await Promise.all([
                    db.fetchUser(otherId),
                    db.fetchProductById(c.productId)
                ]);
                setOtherUser(u);
                // 상대방 언어 설정
                if (u?.language) {
                    setOtherLang(u.language);
                } else {
                    // 상대방 언어 미설정 시: 내 언어와 다른 기본값 사용
                    setOtherLang(language === 'ko' ? 'en' : 'ko');
                }
                setProduct(p);
            }
            setLoading(false);
        };
        initChat();

        const unsubscribe = db.subscribeToMessages(id, (msgs) => {
            setMessages(msgs);
        });

        return () => unsubscribe();
    }, [id, user]);

    // 내 언어(language)가 변경되면 번역 캐시 초기화 → 새 언어로 다시 번역
    useEffect(() => {
        doneRef.current.clear();
        inProgressRef.current.clear();
        setTranslations({});
        setShowTranslation({});
        setTranslating({});
    }, [language]);

    useEffect(() => { endRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages]);

    // 번역 실행: toLang은 항상 languageRef(사용자 설정 언어)
    const doTranslate = useCallback(async (msgId: string, content: string, fromLang: string) => {
        const toLang = languageRef.current;
        const doneKey = `${msgId}_${toLang}`;

        if (inProgressRef.current.has(msgId) || doneRef.current.has(doneKey)) return;
        // 'auto' 전달 시 소스 언어 자동 감지 (translate.ts에서 처리)

        inProgressRef.current.add(msgId);
        setTranslating(prev => ({ ...prev, [msgId]: true }));

        try {
            const result = await translateChatMessage(content, fromLang, toLang);
            doneRef.current.add(doneKey);
            if (result && result !== content) {
                setTranslations(prev => ({ ...prev, [msgId]: result }));
                setShowTranslation(prev => ({ ...prev, [msgId]: true }));
            }
        } catch {
            // 실패 시 재시도 가능하도록 inProgress만 제거
        } finally {
            inProgressRef.current.delete(msgId);
            setTranslating(prev => ({ ...prev, [msgId]: false }));
        }
    }, []); // 의존성 없음 - ref로 최신값 참조

    const toggleTranslation = useCallback((msg: Message) => {
        if (showTranslation[msg.id] && translations[msg.id]) {
            setShowTranslation(prev => ({ ...prev, [msg.id]: false }));
        } else if (translations[msg.id]) {
            setShowTranslation(prev => ({ ...prev, [msg.id]: true }));
        } else if (!inProgressRef.current.has(msg.id)) {
            // 소스 언어 자동 감지로 번역
            doTranslate(msg.id, msg.content, 'auto');
        }
    }, [showTranslation, translations, doTranslate]);

    // 자동번역: 상대방 메시지 수신 시 자동으로 번역
    useEffect(() => {
        if (!autoTranslate || !user) return;
        messages.forEach((msg) => {
            if (msg.senderId !== user.id && msg.messageType === 'text') {
                const toLang = languageRef.current;
                const doneKey = `${msg.id}_${toLang}`;
                if (!inProgressRef.current.has(msg.id) && !doneRef.current.has(doneKey)) {
                    // 소스 언어 자동 감지로 번역 (프로필 언어≠실제 메시지 언어를 처리)
                    doTranslate(msg.id, msg.content, 'auto');
                }
            }
        });
    }, [messages, autoTranslate, user, doTranslate]);

    // autoTranslate 설정 저장
    useEffect(() => {
        localStorage.setItem('retem_auto_translate', autoTranslate ? 'true' : 'false');
    }, [autoTranslate]);

    const send = async (type: 'text' | 'image' = 'text') => {
        if (!id || !user || !text.trim()) return;
        const trimmed = text.trim();
        const msg: Message = {
            id: crypto.randomUUID(),
            chatId: id,
            senderId: user.id,
            messageType: type,
            content: trimmed,
            isRead: false,
            createdAt: new Date().toISOString()
        };

        try {
            await db.sendMessage(id, msg, trimmed);
            setText('');
        } catch {
            showToast('Failed to send message', 'error');
        }
    };

    const handleOfferAction = async (msg: Message, action: 'accepted' | 'rejected') => {
        try {
            const offer: OfferContent = JSON.parse(msg.content);
            const updated = { ...offer, status: action };
            if (!id) return;
            const chatMessagesKey = `retem_messages_${id}`;
            const msgs = JSON.parse(localStorage.getItem(chatMessagesKey) || '[]');
            const idx = msgs.findIndex((m: any) => m.id === msg.id);
            if (idx >= 0) {
                msgs[idx].content = JSON.stringify(updated);
                localStorage.setItem(chatMessagesKey, JSON.stringify(msgs));
            }
            showToast(action === 'accepted' ? '✅ 오퍼를 수락했습니다' : '❌ 오퍼를 거절했습니다');
        } catch { }
    };

    const renderMessage = (msg: Message) => {
        const isMine = msg.senderId === user?.id;
        const senderAvatar = isMine ? user?.profileImage : otherUser?.profileImage;
        const isTranslated = showTranslation[msg.id] && translations[msg.id];
        const isLoadingTranslation = translating[msg.id];

        if (msg.messageType === 'offer') {
            try {
                const offer: OfferContent = JSON.parse(msg.content);
                return (
                    <div key={msg.id} style={{ display: 'flex', justifyContent: isMine ? 'flex-end' : 'flex-start', marginBottom: 12 }}>
                        <div style={{ maxWidth: '85%', background: 'linear-gradient(135deg, #f0fdf4, #ecfdf5)', borderRadius: 16, padding: 16, border: '1px solid #d1fae5' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 8 }}>
                                <Tag size={14} color="#10b981" />
                                <span style={{ fontWeight: 600, fontSize: 14, color: '#059669' }}>Price Offer</span>
                                {offer.status === 'pending' && <span style={{ fontSize: 11, background: '#fef3c7', color: '#d97706', padding: '2px 8px', borderRadius: 10 }}>{t('chat.pending') || 'Pending'}</span>}
                                {offer.status === 'accepted' && <span style={{ fontSize: 11, background: '#d1fae5', color: '#059669', padding: '2px 8px', borderRadius: 10 }}>{t('chat.accepted') || 'Accepted'}</span>}
                                {offer.status === 'rejected' && <span style={{ fontSize: 11, background: '#fee2e2', color: '#dc2626', padding: '2px 8px', borderRadius: 10 }}>{t('chat.rejected') || 'Rejected'}</span>}
                            </div>
                            <p style={{ fontSize: 12, color: '#64748b', textDecoration: 'line-through' }}>Original: {formatPrice(offer.originalPrice)}</p>
                            <p style={{ fontSize: 20, fontWeight: 700, color: '#10b981' }}>{formatPrice(offer.offerPrice)}</p>
                            {!isMine && offer.status === 'pending' && (
                                <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
                                    <button onClick={() => handleOfferAction(msg, 'accepted')} style={{ flex: 1, padding: '8px', borderRadius: 8, background: '#10b981', color: 'white', border: 'none', cursor: 'pointer', fontWeight: 600, fontSize: 13, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 4 }}>
                                        <Check size={14} /> {t('chat.accept') || 'Accept'}
                                    </button>
                                    <button onClick={() => handleOfferAction(msg, 'rejected')} style={{ flex: 1, padding: '8px', borderRadius: 8, background: '#fee2e2', color: '#dc2626', border: 'none', cursor: 'pointer', fontWeight: 600, fontSize: 13, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 4 }}>
                                        <X size={14} /> {t('chat.decline') || 'Decline'}
                                    </button>
                                </div>
                            )}
                            <p style={{ fontSize: 10, color: '#94a3b8', marginTop: 6 }}>{timeStr(msg.createdAt)}</p>
                        </div>
                    </div>
                );
            } catch { return null; }
        }

        return (
            <div key={msg.id} style={{ display: 'flex', justifyContent: isMine ? 'flex-end' : 'flex-start', marginBottom: 8 }}>
                {!isMine && <img src={senderAvatar || ''} alt="" style={{ width: 28, height: 28, borderRadius: '50%', marginRight: 8, marginTop: 4, flexShrink: 0, objectFit: 'cover' }} />}
                <div style={{ maxWidth: '70%' }}>
                    <div style={{
                        padding: '10px 14px',
                        borderRadius: isMine ? '16px 16px 4px 16px' : '16px 16px 16px 4px',
                        background: isMine ? 'linear-gradient(135deg, #10b981, #059669)' : '#f1f5f9',
                        color: isMine ? 'white' : '#0f172a',
                        fontSize: 14,
                        lineHeight: 1.5,
                    }}>
                        {isTranslated ? translations[msg.id] : msg.content}
                    </div>

                    {/* 번역 버튼 - 상대방 메시지에만 표시 */}
                    {!isMine && msg.messageType === 'text' && (
                        <div style={{ display: 'flex', alignItems: 'center', gap: 4, marginTop: 3, flexWrap: 'wrap' }}>
                            {isLoadingTranslation ? (
                                <span style={{ display: 'flex', alignItems: 'center', gap: 3, fontSize: 10, color: '#94a3b8' }}>
                                    <Loader size={10} style={{ animation: 'spin 1s linear infinite' }} />
                                    {t('chat.translating') || 'Translating...'}
                                </span>
                            ) : (
                                <button
                                    onClick={() => toggleTranslation(msg)}
                                    style={{
                                        background: 'none', border: 'none', cursor: 'pointer',
                                        display: 'flex', alignItems: 'center', gap: 3,
                                        fontSize: 10, color: isTranslated ? '#10b981' : '#94a3b8',
                                        padding: 0, fontWeight: isTranslated ? 600 : 400,
                                    }}
                                >
                                    <Globe size={10} />
                                    {isTranslated
                                        ? `${LANG_DISPLAY_NAMES[otherLang] || otherLang} → ${LANG_DISPLAY_NAMES[language] || language}`
                                        : (t('chat.translate') || 'Translate')
                                    }
                                </button>
                            )}
                            {isTranslated && (
                                <button
                                    onClick={() => setShowTranslation(prev => ({ ...prev, [msg.id]: false }))}
                                    style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 10, color: '#94a3b8', padding: 0 }}
                                >
                                    ({t('chat.showOriginal') || 'Original'})
                                </button>
                            )}
                        </div>
                    )}

                    <p style={{ fontSize: 10, color: '#94a3b8', marginTop: 2, textAlign: isMine ? 'right' : 'left' }}>{timeStr(msg.createdAt)}</p>
                </div>
            </div>
        );
    };

    if (loading) return <div className="app-container" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '100vh' }}>{t('common.loading')}</div>;
    if (!chat) return <div className="app-container" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '100vh' }}>Chat not found</div>;

    return (
        <div className="app-container" style={{ display: 'flex', flexDirection: 'column', height: '100vh' }}>
            {/* Header */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 16px', background: 'white', borderBottom: '1px solid #f1f5f9', flexShrink: 0 }}>
                <button onClick={() => navigate('/chat')} style={{ background: 'none', border: 'none', cursor: 'pointer' }}><ArrowLeft size={22} /></button>
                <img src={otherUser?.profileImage || ''} alt="" style={{ width: 36, height: 36, borderRadius: '50%', objectFit: 'cover' }} />
                <div style={{ flex: 1, overflow: 'hidden' }}>
                    <p style={{ fontWeight: 600, fontSize: 15 }}>{otherUser?.fullName || '상대방'}</p>
                    {product && <p style={{ fontSize: 11, color: '#64748b', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>📦 {product.title}</p>}
                </div>
                {/* 자동번역 토글 */}
                <button
                    onClick={() => {
                        const next = !autoTranslate;
                        setAutoTranslate(next);
                        if (next) {
                            // ON 시 미번역 메시지 즉시 번역 시작
                            messages.forEach((msg) => {
                                if (msg.senderId !== user?.id && msg.messageType === 'text') {
                                    const doneKey = `${msg.id}_${languageRef.current}`;
                                    if (!inProgressRef.current.has(msg.id) && !doneRef.current.has(doneKey)) {
                                        doTranslate(msg.id, msg.content, otherLang);
                                    }
                                }
                            });
                        }
                        showToast(next ? `🌐 자동번역 ON (→ ${LANG_DISPLAY_NAMES[language] || language})` : '자동번역 OFF');
                    }}
                    style={{
                        display: 'flex', alignItems: 'center', gap: 4,
                        padding: '6px 10px', borderRadius: 20, border: 'none', cursor: 'pointer',
                        background: autoTranslate ? 'linear-gradient(135deg, #10b981, #059669)' : '#f1f5f9',
                        color: autoTranslate ? 'white' : '#64748b',
                        fontSize: 11, fontWeight: 600,
                        transition: 'all 0.2s',
                        flexShrink: 0,
                    }}
                >
                    <Globe size={14} />
                    {autoTranslate ? 'ON' : 'OFF'}
                </button>
            </div>

            {/* 번역 배너 */}
            <div style={{
                display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6,
                padding: '6px 16px',
                background: autoTranslate ? '#f0fdf4' : '#f8fafc',
                borderBottom: `1px solid ${autoTranslate ? '#d1fae5' : '#f1f5f9'}`,
                flexShrink: 0, fontSize: 11,
                color: autoTranslate ? '#059669' : '#94a3b8',
                transition: 'all 0.3s',
            }}>
                <Globe size={12} />
                <span>
                    {autoTranslate
                        ? `자동번역 ON — 상대방 메시지를 ${LANG_DISPLAY_NAMES[language] || language}로 번역합니다`
                        : `메시지 아래 [${t('chat.translate') || 'Translate'}] 버튼으로 ${LANG_DISPLAY_NAMES[language] || language}로 번역`
                    }
                </span>
            </div>

            {/* 상품 배너 */}
            {product && (
                <div onClick={() => navigate(`/product/${product.id}`)} style={{ display: 'flex', gap: 10, padding: '10px 16px', background: '#f8fafc', borderBottom: '1px solid #f1f5f9', cursor: 'pointer', flexShrink: 0 }}>
                    <img src={product.images[0]} alt="" style={{ width: 40, height: 40, borderRadius: 8, objectFit: 'cover' }} />
                    <div style={{ flex: 1, overflow: 'hidden' }}>
                        <p style={{ fontSize: 13, fontWeight: 500, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{product.title}</p>
                        <p style={{ fontSize: 14, fontWeight: 700, color: '#10b981' }}>{formatPrice(product.price)}</p>
                    </div>
                </div>
            )}

            {/* 메시지 목록 */}
            <div style={{ flex: 1, overflowY: 'auto', padding: 16 }}>
                {messages.length === 0 && (
                    <div style={{ textAlign: 'center', padding: '40px 20px', color: '#94a3b8' }}>
                        <p style={{ fontSize: 14, fontWeight: 500 }}>첫 번째 메시지를 보내보세요! 👋</p>
                        <p style={{ fontSize: 12, marginTop: 4 }}>메시지를 보내면 번역 버튼이 나타납니다</p>
                    </div>
                )}
                {messages.map(renderMessage)}
                <div ref={endRef} />
            </div>

            {/* 입력창 */}
            <div style={{ display: 'flex', gap: 8, padding: '12px 16px', background: 'white', borderTop: '1px solid #f1f5f9', flexShrink: 0 }}>
                <input
                    value={text}
                    onChange={e => setText(e.target.value)}
                    onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); } }}
                    placeholder={t('chat.input') || '메시지를 입력하세요...'}
                    style={{ flex: 1, padding: '10px 16px', borderRadius: 20, border: '1px solid #e2e8f0', fontSize: 14, outline: 'none', background: '#f8fafc' }}
                />
                <button
                    onClick={() => send()}
                    disabled={!text.trim()}
                    style={{
                        width: 42, height: 42, borderRadius: '50%', flexShrink: 0,
                        background: text.trim() ? 'linear-gradient(135deg, #10b981, #059669)' : '#e2e8f0',
                        border: 'none', cursor: text.trim() ? 'pointer' : 'default',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        transition: 'all 0.2s',
                    }}
                >
                    <Send size={18} color="white" />
                </button>
            </div>

            <style>{`
                @keyframes spin {
                    from { transform: rotate(0deg); }
                    to { transform: rotate(360deg); }
                }
            `}</style>
        </div>
    );
}
