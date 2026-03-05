import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Mail, Lock, Eye, EyeOff } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useLanguage } from '../contexts/LanguageContext';
import { useToast } from '../contexts/ToastContext';

export default function LoginPage() {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [error, setError] = useState('');
    const { login } = useAuth();
    const { t } = useLanguage();
    const { showToast } = useToast();
    const navigate = useNavigate();

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            const err = await login(email, password);
            if (err) {
                setError(t(err) || 'Login failed');
            } else {
                showToast(t('toast.login_success'));
                navigate('/home');
            }
        } catch (e) {
            setError('Login failed');
        }
    };

    return (
        <div className="app-container" style={{ minHeight: '100vh', padding: '24px', display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
            <div style={{ textAlign: 'center', marginBottom: 40 }}>
                <h1 style={{ fontSize: 42, fontWeight: 800, color: '#10b981', marginBottom: 8 }}>Re;Tem</h1>
                <h2 style={{ fontSize: 22, fontWeight: 700, marginBottom: 4 }}>{t('auth.login.title')}</h2>
                <p style={{ color: '#64748b', fontSize: 14 }}>{t('auth.login.subtitle')}</p>
            </div>

            <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                {error && (
                    <div style={{ background: '#fef2f2', border: '1px solid #fca5a5', borderRadius: 12, padding: '12px 16px', color: '#dc2626', fontSize: 14 }}>
                        {error}
                    </div>
                )}

                <div style={{ position: 'relative' }}>
                    <Mail size={18} color="#94a3b8" style={{ position: 'absolute', left: 14, top: 16 }} />
                    <input className="input-field" style={{ paddingLeft: 44 }} type="email" placeholder={t('auth.signup.email')} value={email} onChange={e => setEmail(e.target.value)} />
                </div>

                <div style={{ position: 'relative' }}>
                    <Lock size={18} color="#94a3b8" style={{ position: 'absolute', left: 14, top: 16 }} />
                    <input className="input-field" style={{ paddingLeft: 44 }} type={showPassword ? 'text' : 'password'} placeholder={t('auth.signup.password')} value={password} onChange={e => setPassword(e.target.value)} />
                    <button type="button" onClick={() => setShowPassword(!showPassword)} style={{ position: 'absolute', right: 14, top: 14, background: 'none', border: 'none', cursor: 'pointer' }}>
                        {showPassword ? <EyeOff size={18} color="#94a3b8" /> : <Eye size={18} color="#94a3b8" />}
                    </button>
                </div>

                <button type="submit" className="btn-primary" style={{ marginTop: 8 }}>{t('auth.login.button')}</button>

                <div style={{ display: 'flex', alignItems: 'center', gap: 12, margin: '8px 0' }}>
                    <div style={{ flex: 1, height: 1, background: '#e2e8f0' }} />
                    <span style={{ color: '#94a3b8', fontSize: 13 }}>{t('auth.signup.or')}</span>
                    <div style={{ flex: 1, height: 1, background: '#e2e8f0' }} />
                </div>

                <button type="button" className="btn-secondary" onClick={() => { showToast('Google OAuth requires backend integration', 'error'); }}>
                    <img src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg" alt="Google" style={{ width: 20, height: 20 }} />
                    {t('auth.signup.google')}
                </button>

                <p style={{ textAlign: 'center', fontSize: 14, color: '#64748b', marginTop: 16 }}>
                    {t('auth.login.no_account')}{' '}
                    <Link to="/signup" style={{ color: '#10b981', fontWeight: 600, textDecoration: 'none' }}>{t('auth.login.sign_up')}</Link>
                </p>

                <div style={{ marginTop: 16, padding: 16, background: '#f0fdf4', borderRadius: 12, border: '1px solid #d1fae5' }}>
                    <p style={{ fontSize: 13, color: '#065f46', fontWeight: 600, marginBottom: 8 }}>🧪 Demo Accounts:</p>
                    <p style={{ fontSize: 12, color: '#047857' }}>sarah@example.com / Test1234</p>
                    <p style={{ fontSize: 12, color: '#047857' }}>james@example.com / Test1234</p>
                </div>
            </form>
        </div>
    );
}
