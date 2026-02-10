import Link from 'next/link';
import React from 'react';

const Navigation: React.FC = () => {
  return (
    <nav style={{ marginTop: '1rem' }}>
      <ul>
        <li>
          <Link href="/battle-interface">Go to Battle Interface</Link>
        </li>
      </ul>
    </nav>
  );
};

export default Navigation;
