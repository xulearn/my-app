// Simplified matchmaking mechanism
import { useState, useEffect } from 'react';

interface MatchmakingProps {
  onMatchFound: (opponentId: string) => void;
}

const useMatchmaking = ({ onMatchFound }: MatchmakingProps) => {
  const [queue, setQueue] = useState<string[]>([]); // user IDs in queue
  const [waiting, setWaiting] = useState(false);

  useEffect(() => {
    if (queue.length >= 2) {
      // Match first two users
      const [player1, player2] = queue;
      onMatchFound(player2);
      setQueue((prev) => prev.slice(2));
      setWaiting(false);
    } else if (queue.length === 1) {
      setWaiting(true);
    } else {
      setWaiting(false);
    }
  }, [queue, onMatchFound]);

  const enterQueue = (userId: string) => {
    setQueue((prev) => [...prev, userId]);
  };

  const leaveQueue = (userId: string) => {
    setQueue((prev) => prev.filter((id) => id !== userId));
  };

  return { queue, waiting, enterQueue, leaveQueue };
};

export default useMatchmaking;
