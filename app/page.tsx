"use client";
import React from 'react';
import Link from 'next/link';
import Navigation from './navigation';
import NextImage from 'next/image';
import AuthComponent from '../components/auth-component';
import Leaderboard from '../components/leaderboard';

export default function Home() {
  return (
    <main className="min-h-screen relative flex flex-col items-center">
      {/* Hero Section */}
      <section className="relative w-full min-h-[90vh] flex flex-col items-center justify-center overflow-hidden py-20">
        {/* Hero Background */}
        <div className="absolute inset-0 z-0">
          <NextImage
            src="/hero-bg.png"
            alt="Chinese Chess Hero"
            fill
            className="object-cover opacity-60"
            priority
          />
          <div className="absolute inset-0 hero-gradient" />
        </div>

        {/* Hero Content */}
        <div className="relative z-10 text-center px-4 max-w-4xl animate-in fade-in slide-in-from-bottom-8 duration-1000 flex flex-col items-center">
          <h1 className="traditional-text text-6xl md:text-8xl text-accent-gold mb-4 drop-shadow-2xl">
            中国象棋
          </h1>
          <p className="text-xl md:text-2xl text-foreground font-light mb-12 tracking-widest uppercase">
            Chinese Chess Online
          </p>

          <div className="w-full flex flex-col items-center gap-6 mt-4">
            {/* Primary CTA */}
            <Link
              href="/battle-interface"
              className="btn-primary px-12 py-4 text-xl shadow-[0_0_30px_rgba(212,175,55,0.3)] hover:shadow-[0_0_50px_rgba(212,175,55,0.5)] transition-all duration-500 scale-110 hover:scale-125 group relative overflow-hidden"
            >
              <span className="relative z-10 flex items-center gap-3">
                <span className="text-2xl group-hover:rotate-12 transition-transform">⚔️</span>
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

      {/* Leaderboard Section */}
      <div className="w-full bg-black/40 py-20 relative overflow-hidden">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[1000px] h-[500px] bg-accent-gold/5 blur-[120px] rounded-full pointer-events-none" />
        <Leaderboard />
      </div>

      {/* Features Section */}
      <section className="w-full max-w-6xl px-6 py-20 grid grid-cols-1 md:grid-cols-3 gap-8">
        <div className="glass-panel p-8 text-center hover:border-accent-gold/30 transition-all duration-300">
          <div className="text-accent-gold text-4xl mb-4">⚔️</div>
          <h3 className="text-xl font-bold mb-3">实时在线对战</h3>
          <p className="text-foreground/70 text-sm leading-relaxed">
            与全球玩家实时博弈，体验最纯粹的象棋竞技快感。稳定的同步技术确保毫秒级响应。
          </p>
        </div>
        <div className="glass-panel p-8 text-center hover:border-accent-gold/30 transition-all duration-300">
          <div className="text-accent-gold text-4xl mb-4">🏠</div>
          <h3 className="text-xl font-bold mb-3">智能匹配系统</h3>
          <p className="text-foreground/70 text-sm leading-relaxed">
            快速寻找旗鼓相当的对手，支持等待时长预估，让每一场对局都充满挑战。
          </p>
        </div>
        <div className="glass-panel p-8 text-center hover:border-accent-gold/30 transition-all duration-300">
          <div className="text-accent-gold text-4xl mb-4">📱</div>
          <h3 className="text-xl font-bold mb-3">多端完美适配</h3>
          <p className="text-foreground/70 text-sm leading-relaxed">
            无论是在桌面端大屏还是移动端小屏，都能享受流畅、优雅的操作体验。
          </p>
        </div>
      </section>

      {/* Navigation Footer */}
      <footer className="w-full py-12 border-t border-white/5 flex flex-col items-center bg-black/20">
        <Navigation />
        <p className="mt-8 text-foreground/40 text-xs">
          © 2026 Chinese Chess Online. 保留所有权利。
        </p>
      </footer>
    </main>
  );
}
