import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Mail, Lock, Eye, EyeOff, User, Check, X } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useLanguage } from '../contexts/LanguageContext';
import { useToast } from '../contexts/ToastContext';

interface SignupData {
    email?: string;
    password?: string;
    confirmPassword?: string;
    fullName?: string;
    terms?: string;
}

export default function SignupPage() {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [fullName, setFullName] = useState('');
    const [terms, setTerms] = useState(false);
    const [showPassword, setShowPassword] = useState(false);
    const [errors, setErrors] = useState<Record<string, string>>({});
    const [generalError, setGeneralError] = useState<string | null>(null);
    const { signup } = useAuth();
    const { t } = useLanguage();
    const { showToast } = useToast();
    const navigate = useNavigate();

    const validate = () => {
        const e: Record<string, string> = {};
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) e.email = t('error.invalid_email');
        if (password.length < 8) e.password = t('error.password_short');
        if (password !== confirmPassword) e.confirmPassword = t('error.password_mismatch');
        if (!fullName.trim()) e.fullName = t('error.field_required');
        if (!terms) e.terms = t('error.terms_required');
        setErrors(e);
        setGeneralError(null); // Clear general error on re-validation
        return Object.keys(e).length === 0;
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!validate()) return;
        try {
            const err = await signup(email, password, fullName);
            if (err) {
                setGeneralError(t(err) || 'Signup failed');
            } else {
                showToast(t('toast.signup_success')); // Keep toast for success
                navigate('/'); // Changed navigation to root
            }
        } catch (e) {
            setGeneralError('Signup failed');
        }
    };

    const inputStyle = (field: string) => ({
        width: '100%',
        padding: '14px 16px 14px 44px',
        borderRadius: 12,
        border: `2px solid ${errors[field] ? '#ef4444' : '#e2e8f0'}`,
        fontSize: 15,
        outline: 'none',
        transition: 'all 0.2s',
        background: 'white',
    });

    return (
        <div className="app-container" style={{ minHeight: '100vh', padding: '24px' }}>
            <button onClick={() => navigate('/language-select')} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 20, marginBottom: 16 }}>←</button>

            <div style={{ textAlign: 'center', marginBottom: 32 }}>
                <h1 style={{ fontSize: 36, fontWeight: 800, color: '#10b981', marginBottom: 4 }}>Re;Tem</h1>
                <h2 style={{ fontSize: 22, fontWeight: 700, marginBottom: 4 }}>{t('auth.signup.title')}</h2>
                <p style={{ color: '#64748b', fontSize: 14 }}>{t('auth.signup.subtitle')}</p>
            </div>

            <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                <div style={{ position: 'relative' }}>
                    <Mail size={18} color="#94a3b8" style={{ position: 'absolute', left: 14, top: 16 }} />
                    <input style={inputStyle('email')} type="email" placeholder={t('auth.signup.email')} value={email} onChange={e => setEmail(e.target.value)} />
                    {errors.email && <p style={{ color: '#ef4444', fontSize: 12, marginTop: 4 }}>{errors.email}</p>}
                </div>

                <div style={{ position: 'relative' }}>
                    <Lock size={18} color="#94a3b8" style={{ position: 'absolute', left: 14, top: 16 }} />
                    <input style={inputStyle('password')} type={showPassword ? 'text' : 'password'} placeholder={t('auth.signup.password')} value={password} onChange={e => setPassword(e.target.value)} />
                    <button type="button" onClick={() => setShowPassword(!showPassword)} style={{ position: 'absolute', right: 14, top: 14, background: 'none', border: 'none', cursor: 'pointer' }}>
                        {showPassword ? <EyeOff size={18} color="#94a3b8" /> : <Eye size={18} color="#94a3b8" />}
                    </button>
                    {errors.password && <p style={{ color: '#ef4444', fontSize: 12, marginTop: 4 }}>{errors.password}</p>}
                </div>

                <div style={{ position: 'relative' }}>
                    <Lock size={18} color="#94a3b8" style={{ position: 'absolute', left: 14, top: 16 }} />
                    <input style={inputStyle('confirmPassword')} type="password" placeholder={t('auth.signup.confirm_password')} value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} />
                    {confirmPassword && (
                        <span style={{ position: 'absolute', right: 14, top: 16 }}>
                            {password === confirmPassword ? <Check size={18} color="#10b981" /> : <X size={18} color="#ef4444" />}
                        </span>
                    )}
                    {errors.confirmPassword && <p style={{ color: '#ef4444', fontSize: 12, marginTop: 4 }}>{errors.confirmPassword}</p>}
                </div>

                <div style={{ position: 'relative' }}>
                    <User size={18} color="#94a3b8" style={{ position: 'absolute', left: 14, top: 16 }} />
                    <input style={inputStyle('fullName')} type="text" placeholder={t('auth.signup.full_name')} value={fullName} onChange={e => setFullName(e.target.value)} />
                    {errors.fullName && <p style={{ color: '#ef4444', fontSize: 12, marginTop: 4 }}>{errors.fullName}</p>}
                </div>

                <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
                    <input type="checkbox" checked={terms} onChange={e => setTerms(e.target.checked)} style={{ width: 18, height: 18, accentColor: '#10b981' }} />
                    <span style={{ fontSize: 13, color: '#475569' }}>{t('auth.signup.terms')}</span>
                </label>
                {errors.terms && <p style={{ color: '#ef4444', fontSize: 12 }}>{errors.terms}</p>}

                <button type="submit" className="btn-primary">{t('auth.signup.button')}</button>

                <div style={{ display: 'flex', alignItems: 'center', gap: 12, margin: '8px 0' }}>
                    <div style={{ flex: 1, height: 1, background: '#e2e8f0' }} />
                    <span style={{ color: '#94a3b8', fontSize: 13 }}>{t('auth.signup.or')}</span>
                    <div style={{ flex: 1, height: 1, background: '#e2e8f0' }} />
                </div>

                <button type="button" className="btn-secondary" onClick={() => { showToast('Google OAuth requires backend integration', 'error'); }}>
                    <img src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg" alt="Google" style={{ width: 20, height: 20 }} />
                    {t('auth.signup.google')}
                </button>

                <p style={{ textAlign: 'center', fontSize: 14, color: '#64748b', marginTop: 8 }}>
                    {t('auth.signup.have_account')}{' '}
                    <Link to="/login" style={{ color: '#10b981', fontWeight: 600, textDecoration: 'none' }}>{t('auth.signup.sign_in')}</Link>
                </p>
            </form>
        </div>
    );
}
