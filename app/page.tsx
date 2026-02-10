import React from 'react';

export default function Home() {
  return (
    <main className="min-h-screen bg-gradient-to-r from-red-500 via-yellow-400 to-red-700 text-white flex flex-col">
      {/* Hero Banner */}
      <section className="flex flex-col items-center justify-center flex-grow p-10 text-center">
        <h1 className="text-6xl font-bold mb-4">Chinese Chess Online</h1>
        <p className="text-xl mb-8">Play the classic game of Chinese Chess with players worldwide.</p>
        <button className="bg-black bg-opacity-50 hover:bg-opacity-70 px-6 py-3 rounded-lg text-lg font-semibold transition">
          Login / Register
        </button>
      </section>

      {/* Features Section */}
      <section className="bg-black bg-opacity-30 p-10">
        <h2 className="text-4xl font-semibold mb-6 text-center">Game Features</h2>
        <ul className="max-w-4xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-6 text-lg">
          <li className="bg-black bg-opacity-50 rounded-lg p-6">Real-time online multiplayer</li>
          <li className="bg-black bg-opacity-50 rounded-lg p-6">Matchmaking system</li>
          <li className="bg-black bg-opacity-50 rounded-lg p-6">Intuitive game interface</li>
          <li className="bg-black bg-opacity-50 rounded-lg p-6">Mobile and desktop support</li>
        </ul>
      </section>

      {/* How to Play Section */}
      <section className="p-10 text-black bg-yellow-100">
        <h2 className="text-4xl font-semibold mb-6 text-center">How to Play</h2>
        <p className="max-w-3xl mx-auto text-lg leading-relaxed">
          Chinese Chess (Xiangqi) is a strategy board game for two players. The objective is to checkmate the opponent's general (king).
          Pieces move according to specific rules, and the game features unique pieces such as the cannon and advisor.
          Players take turns moving one piece at a time.
        </p>
        <p className="max-w-3xl mx-auto mt-4 text-center text-sm text-gray-700">
          For detailed rules, please visit the <a href="#" className="text-red-600 underline">official rules page</a>.
        </p>
      </section>
    </main>
  );
}
