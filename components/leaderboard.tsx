"use client";
import React, { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';

interface Profile {
    id: string;
    username: string;
    elo_rating: number;
    total_wins: number;
}

export default function Leaderboard() {
    const [leaders, setLeaders] = useState<Profile[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        let isMounted = true;
        async function fetchLeaders() {
            try {
                const { data, error } = await supabase
                    .from('profiles')
                    .select('id, username, elo_rating, total_wins')
                    .order('elo_rating', { ascending: false })
                    .limit(10);

                if (isMounted) {
                    if (!error && data) setLeaders(data);
                    setLoading(false);
                }
            } catch (e) {
                if (isMounted) setLoading(false);
            }
        }
        fetchLeaders();
        return () => { isMounted = false; };
    }, []);

    return (
        <section className="w-full max-w-4xl mx-auto py-20 px-4">
            <div className="flex flex-col items-center mb-12">
                <h2 className="traditional-text text-5xl text-accent-gold mb-2">名士榜</h2>
                <div className="w-24 h-1 bg-accent-gold/50 rounded-full"></div>
                <p className="text-foreground/50 mt-4 uppercase tracking-[0.3em] text-sm">Hall of Fame</p>
            </div>

            <div className="glass-panel overflow-hidden border-accent-gold/20 shadow-[0_0_50px_rgba(212,175,55,0.05)] relative min-h-[400px]">
                {loading && (
                    <div className="absolute inset-0 z-20 bg-black/40 backdrop-blur-sm flex items-center justify-center">
                        <div className="flex flex-col items-center gap-4">
                            <div className="w-12 h-12 border-4 border-accent-gold border-t-transparent rounded-full animate-spin"></div>
                            <p className="text-accent-gold/70 text-sm animate-pulse tracking-widest">正在寻访名士...</p>
                        </div>
                    </div>
                )}

                <table className="w-full text-left border-collapse">
                    <thead>
                        <tr className="bg-black/40 border-b border-accent-gold/10">
                            <th className="px-6 py-4 text-accent-gold font-bold uppercase tracking-wider text-sm">排名</th>
                            <th className="px-6 py-4 text-accent-gold font-bold uppercase tracking-wider text-sm">侠客</th>
                            <th className="px-6 py-4 text-accent-gold font-bold uppercase tracking-wider text-sm">战意 (ELO)</th>
                            <th className="px-6 py-4 text-accent-gold font-bold uppercase tracking-wider text-sm">捷报 (WINS)</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5">
                        {leaders.map((profile, index) => (
                            <tr
                                key={profile.id}
                                className="hover:bg-accent-gold/5 transition-colors group cursor-default animate-in fade-in slide-in-from-left duration-500 fill-mode-both"
                                style={{ animationDelay: `${index * 50}ms` }}
                            >
                                <td className="px-6 py-5">
                                    <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-sm
                    ${index === 0 ? 'bg-accent-gold text-background shadow-[0_0_15px_rgba(212,175,55,0.5)]' :
                                            index === 1 ? 'bg-slate-300 text-background' :
                                                index === 2 ? 'bg-orange-600/80 text-white' : 'bg-white/5 text-foreground/50'}`}
                                    >
                                        {index + 1}
                                    </div>
                                </td>
                                <td className="px-6 py-5">
                                    <span className="font-medium text-foreground group-hover:text-accent-gold transition-colors">
                                        {profile.username || '匿名英雄'}
                                    </span>
                                </td>
                                <td className="px-6 py-5">
                                    <span className="text-accent-gold font-bold">{profile.elo_rating}</span>
                                </td>
                                <td className="px-6 py-5 text-foreground/70">
                                    {profile.total_wins}
                                </td>
                            </tr>
                        ))}
                        {!loading && leaders.length === 0 && (
                            <tr>
                                <td colSpan={4} className="px-6 py-20 text-center text-foreground/30 italic">
                                    虚位以待，首战即刻开启...
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>
        </section>
    );
}
