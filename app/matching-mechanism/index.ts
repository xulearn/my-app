import { useState, useEffect, useCallback, useRef } from 'react';
import { supabase } from '../../lib/supabase';
import { RealtimeChannel } from '@supabase/supabase-js';

interface MatchmakingProps {
  onMatchFound: (matchId: string, opponentId: string, opponentName: string, role: 'red' | 'black') => void;
}

const useMatchmaking = ({ onMatchFound }: MatchmakingProps) => {
  const [waiting, setWaiting] = useState(false);
  const [duration, setDuration] = useState(0);
  const [channel, setChannel] = useState<RealtimeChannel | null>(null);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  const startTimer = () => {
    setDuration(0);
    timerRef.current = setInterval(() => {
      setDuration(prev => prev + 1);
    }, 1000);
  };

  const stopTimer = () => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  };

  const enterQueue = useCallback(async (userId: string) => {
    setWaiting(true);
    startTimer();

    const lobby = supabase.channel('lobby', {
      config: {
        presence: {
          key: userId,
        },
      },
    });

    lobby
      .on('presence', { event: 'sync' }, async () => {
        const state = lobby.presenceState();
        const users = Object.keys(state).sort();

        // If I am the second player, I create the room
        if (users.length >= 2 && users[1] === userId) {
          const opponentId = users[0];
          const roomId = `${opponentId}_${userId}_${Date.now()}`;

          // Create room record
          const { data: roomData } = await supabase.from('rooms').insert({
            id: roomId,
            player_red: opponentId,
            player_black: userId,
            status: 'playing'
          }).select().single();

          if (roomData) {
            // Fetch opponent name
            const { data: profile } = await supabase.from('profiles').select('username').eq('id', opponentId).single();
            const opponentName = profile?.username || '神秘棋手';

            // Notify lobby that a match is found
            lobby.send({
              type: 'broadcast',
              event: 'match_found',
              payload: { matchId: roomId, players: [opponentId, userId] }
            });

            onMatchFound(roomId, opponentId, opponentName, 'black');
            setWaiting(false);
            stopTimer();
            lobby.unsubscribe();
          }
        }
      })
      .on('broadcast', { event: 'match_found' }, async ({ payload }) => {
        const { matchId, players } = payload;
        if (players[0] === userId) {
          const opponentId = players[1];
          const { data: profile } = await supabase.from('profiles').select('username').eq('id', opponentId).single();
          const opponentName = profile?.username || '神秘棋手';

          onMatchFound(matchId, opponentId, opponentName, 'red');
          setWaiting(false);
          stopTimer();
          lobby.unsubscribe();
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
    stopTimer();
  }, [channel]);

  useEffect(() => {
    return () => {
      if (channel) channel.unsubscribe();
      stopTimer();
    };
  }, [channel]);

  return { waiting, duration, enterQueue, leaveQueue };
};

export default useMatchmaking;
