import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../../lib/supabase';
import { RealtimeChannel } from '@supabase/supabase-js';

interface MatchmakingProps {
  onMatchFound: (matchId: string, opponentId: string, role: 'red' | 'black') => void;
}

const useMatchmaking = ({ onMatchFound }: MatchmakingProps) => {
  const [waiting, setWaiting] = useState(false);
  const [channel, setChannel] = useState<RealtimeChannel | null>(null);

  const enterQueue = useCallback(async (userId: string) => {
    setWaiting(true);

    // Create a matchmaking channel
    const lobby = supabase.channel('lobby', {
      config: {
        presence: {
          key: userId,
        },
      },
    });

    lobby
      .on('presence', { event: 'sync' }, () => {
        const state = lobby.presenceState();
        const users = Object.keys(state);

        // Simple matching logic: if there are at least 2 users, match the first two
        if (users.length >= 2) {
          const sortedUsers = users.sort();
          if (sortedUsers[0] === userId || sortedUsers[1] === userId) {
            const opponentId = sortedUsers[0] === userId ? sortedUsers[1] : sortedUsers[0];
            const matchId = [sortedUsers[0], sortedUsers[1]].join('_');
            const role = sortedUsers[0] === userId ? 'red' : 'black';

            onMatchFound(matchId, opponentId, role);
            setWaiting(false);
            lobby.unsubscribe();
          }
        }
      })
      .subscribe(async (status) => {
        if (status === 'SUBSCRIBED') {
          await lobby.track({
            user_id: userId,
            online_at: new Date().toISOString()
          });
        }
      });

    setChannel(lobby);
  }, [onMatchFound]);

  const leaveQueue = useCallback(() => {
    if (channel) {
      channel.unsubscribe();
      setChannel(null);
    }
    setWaiting(false);
  }, [channel]);

  useEffect(() => {
    return () => {
      if (channel) channel.unsubscribe();
    };
  }, [channel]);

  return { waiting, enterQueue, leaveQueue };
};

export default useMatchmaking;
