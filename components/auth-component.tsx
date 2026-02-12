"use client";
import React, { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { User } from '@supabase/supabase-js';

export default function AuthComponent() {
    const [loading, setLoading] = useState(false);
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [user, setUser] = useState<User | null>(null);
    const [mode, setMode] = useState<'login' | 'register'>('login');
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        supabase.auth.getUser().then(({ data: { user } }) => {
            setUser(user);
        });

        const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
            setUser(session?.user ?? null);
        });

        return () => subscription.unsubscribe();
    }, []);

    const handleAuth = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setError(null);

        const { error } = mode === 'login'
            ? await supabase.auth.signInWithPassword({ email, password })
            : await supabase.auth.signUp({ email, password });

        if (error) {
            setError(error.message);
        }
        setLoading(false);
    };

    const handleLogout = async () => {
        await supabase.auth.signOut();
    };

    if (user) {
        return (
            <div className="glass-panel p-4 flex items-center justify-between gap-4">
                <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-full bg-accent-gold flex items-center justify-center text-background font-bold uppercase">
                        {user.email?.[0]}
                    </div>
                    <span className="text-sm font-medium">{user.email}</span>
                </div>
                <button
                    onClick={handleLogout}
                    className="text-xs text-accent-red hover:underline uppercase tracking-widest font-bold"
                >
                    退出登录
                </button>
            </div>
        );
    }

    return (
        <div className="glass-panel p-8 w-full max-w-md animate-in fade-in slide-in-from-bottom-4 duration-500">
            <h2 className="traditional-text text-3xl text-accent-gold mb-6 text-center">
                {mode === 'login' ? '弈客登录' : '棋友注册'}
            </h2>

            <form onSubmit={handleAuth} className="space-y-4">
                <div>
                    <label className="block text-xs uppercase tracking-widest text-foreground/50 mb-1">电子邮箱</label>
                    <input
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className="w-full bg-white/5 border border-white/10 rounded px-4 py-2 focus:border-accent-gold/50 outline-none transition-colors"
                        required
                    />
                </div>
                <div>
                    <label className="block text-xs uppercase tracking-widest text-foreground/50 mb-1">登录密码</label>
                    <input
                        type="password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="w-full bg-white/5 border border-white/10 rounded px-4 py-2 focus:border-accent-gold/50 outline-none transition-colors"
                        required
                    />
                </div>

                {error && <p className="text-accent-red text-xs">{error}</p>}

                <button
                    type="submit"
                    disabled={loading}
                    className="w-full btn-primary py-3 mt-4"
                >
                    {loading ? '进行中...' : (mode === 'login' ? '登录' : '注册')}
                </button>
            </form>

            <div className="mt-6 text-center text-sm">
                <button
                    onClick={() => setMode(mode === 'login' ? 'register' : 'login')}
                    className="text-foreground/50 hover:text-accent-gold transition-colors"
                >
                    {mode === 'login' ? '没有账号？立即注册' : '已有账号？返回登录'}
                </button>
            </div>
        </div>
    );
}
