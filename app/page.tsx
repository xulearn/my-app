"use client";
import React from 'react';
import Link from 'next/link';
import Navigation from './navigation';
import NextImage from 'next/image';
import AuthComponent from '../components/auth-component';
import Leaderboard from '../components/leaderboard';

export default function Home() {
  return (
    <main className="h-screen relative flex flex-col items-center overflow-hidden bg-[#0a0a0a]">
      {/* Hero Section */}
      <section className="relative w-full flex-1 flex flex-col items-center justify-center overflow-hidden py-4 shrink-0">
        {/* Hero Background */}
        <div className="absolute inset-0 z-0">
          <NextImage
            src="/hero-bg.png"
            alt="Chinese Chess Hero"
            fill
            className="object-cover opacity-40"
            priority
          />
          <div className="absolute inset-0 hero-gradient" />
        </div>

        {/* Hero Content */}
        <div className="relative z-10 text-center px-4 max-w-4xl animate-in fade-in slide-in-from-bottom-8 duration-1000 flex flex-col items-center">
          <h1 className="traditional-text text-5xl md:text-7xl text-accent-gold mb-2 drop-shadow-2xl">
            中国象棋
          </h1>
          <p className="text-lg md:text-xl text-foreground font-light mb-6 tracking-widest uppercase opacity-80">
            Chinese Chess Online
          </p>

          <div className="w-full flex flex-col items-center gap-4 mt-2">
            {/* Primary CTA */}
            <Link
              href="/battle-interface"
              className="btn-primary px-10 py-3 text-lg shadow-[0_0_30px_rgba(212,175,55,0.3)] hover:shadow-[0_0_50px_rgba(212,175,55,0.5)] transition-all duration-500 scale-105 hover:scale-115 group relative overflow-hidden"
            >
              <span className="relative z-10 flex items-center gap-3">
                <span className="text-xl group-hover:rotate-12 transition-transform">⚔️</span>
                进入对战大厅
              </span>
              <div className="absolute inset-0 bg-gradient-to-r from-accent-gold/0 via-white/20 to-accent-gold/0 -translate-x-full group-hover:animate-[shimmer_2s_infinite] pointer-events-none" />
            </Link>

            <AuthComponent />
          </div>
        </div>
      </section>

      {/* CSS for Shimmer effect */}
      <style jsx global>{`
        @keyframes shimmer {
          100% { transform: translateX(100%); }
        }
      `}</style>

      {/* Leaderboard Section - Compact */}
      <div className="w-full bg-black/40 py-6 relative overflow-hidden flex-1 flex flex-col items-center justify-center border-t border-white/5">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[1000px] h-[300px] bg-accent-gold/5 blur-[120px] rounded-full pointer-events-none" />
        <div className="w-full h-full overflow-hidden flex flex-col items-center justify-center scale-90 -my-8">
          <Leaderboard />
        </div>
      </div>

      {/* Compact Features & Navigation */}
      <footer className="w-full py-4 border-t border-white/5 flex flex-col items-center bg-black/40 shrink-0">
        <div className="hidden md:flex gap-12 mb-4 text-[10px] uppercase tracking-widest text-foreground/40 font-bold">
          <div className="flex items-center gap-2 px-4 py-1 glass-panel border-none bg-white/5"><span>⚔️</span> 实时对战</div>
          <div className="flex items-center gap-2 px-4 py-1 glass-panel border-none bg-white/5"><span>🏠</span> 智能匹配</div>
          <div className="flex items-center gap-2 px-4 py-1 glass-panel border-none bg-white/5"><span>📱</span> 多端适配</div>
        </div>
        <Navigation />
        <p className="mt-4 text-foreground/40 text-[10px]">
          © 2026 Chinese Chess Online. 保留所有权利。
        </p>
      </footer>
    </main>
  );
}
