import React from 'react';
import Navigation from './navigation';

export default function Home() {
  return (
    <main style={{ padding: '2rem', maxWidth: '800px', margin: '0 auto' }}>
      <header style={{ textAlign: 'center', marginBottom: '2rem' }}>
        <h1>Welcome to Chinese Chess Online</h1>
        <p>Experience the classic Chinese Chess game online with real-time multiplayer battles.</p>
      </header>

      {/* Placeholder for login component */}
      <section style={{ marginBottom: '2rem' }}>
        <h2>Login</h2>
        {/* Login form or component goes here */}
      </section>

      {/* Features showcase */}
      <section style={{ marginBottom: '2rem' }}>
        <h2>Game Features</h2>
        <ul>
          <li>Real-time online multiplayer</li>
          <li>Standard Chinese Chess rules enforcement</li>
          <li>Matchmaking queue with estimated wait time</li>
          <li>Responsive design for desktop and mobile</li>
          <li>Resign, offer draw, and game status indicators</li>
        </ul>
      </section>

      {/* Navigation to other pages */}
      <Navigation />
    </main>
  );
}
