import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { User } from '../types';
// import { auth } from '../lib/firebase';
// import { onAuthStateChanged, signInWithEmailAndPassword, createUserWithEmailAndPassword, signOut as firebaseSignOut, updateProfile } from 'firebase/auth';
import * as db from '../lib/db';
import * as storage from '../lib/storage'; // Keep for other sync needs if any, or seed data

interface AuthContextType {
    user: User | null;
    isLoggedIn: boolean;
    login: (email: string, password: string) => Promise<string | null>;
    signup: (email: string, password: string, fullName: string) => Promise<string | null>;
    logout: () => Promise<void>;
    refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
    const [user, setUser] = useState<User | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        // Simple local storage persistence
        const storedId = localStorage.getItem('retem_current_user_id');
        if (storedId) {
            const users = JSON.parse(localStorage.getItem('retem_users') || '[]');
            const found = users.find((u: User) => u.id === storedId);
            if (found) setUser(found);
        }
        setLoading(false);
    }, []);

    const refreshUser = async () => {
        // No-op for local
    };

    const login = async (email: string, password: string): Promise<string | null> => {
        // Mock login - allow any valid existing user or test user
        const users = JSON.parse(localStorage.getItem('retem_users') || '[]');
        const found = users.find((u: User) => u.email === email); // Ignore password for simplified local dev

        if (found) {
            setUser(found);
            localStorage.setItem('retem_current_user_id', found.id);
            return null;
        }
        return 'error.login_failed';
    };

    const signup = async (email: string, password: string, fullName: string): Promise<string | null> => {
        const users = JSON.parse(localStorage.getItem('retem_users') || '[]');
        if (users.find((u: User) => u.email === email)) return 'error.email_exists';

        const newUser: User = {
            id: crypto.randomUUID(),
            email,
            passwordHash: 'local_mock',
            fullName,
            profileImage: `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(fullName)}`,
            language: 'en', // Default
            location: '',
            verified: false,
            verificationStatus: 'none',
            trustScore: 0,
            authProvider: 'email',
            isActive: true,
            lastLoginAt: new Date().toISOString(),
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
        };

        users.push(newUser);
        localStorage.setItem('retem_users', JSON.stringify(users));
        localStorage.setItem('retem_current_user_id', newUser.id);
        setUser(newUser);
        return null;
    };

    const logout = async () => {
        setUser(null);
        localStorage.removeItem('retem_current_user_id');
    };

    return (
        <AuthContext.Provider value={{ user, isLoggedIn: !!user, login, signup, logout, refreshUser }}>
            {!loading && children}
        </AuthContext.Provider>
    );
}

export function useAuth() {
    const ctx = useContext(AuthContext);
    if (!ctx) throw new Error('useAuth must be used within AuthProvider');
    return ctx;
}
