import Link from 'next/link';
import React from 'react';

const Navigation: React.FC = () => {
  return (
    <nav className="flex items-center gap-6 text-sm uppercase tracking-[0.2em] font-medium">
      <Link href="/" className="hover:text-accent-gold transition-colors">首页</Link>
      <Link href="/battle-interface" className="hover:text-accent-gold transition-colors">对战大厅</Link>
    </nav>
  );
};

export default Navigation;
