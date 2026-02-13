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

  // Robust Timer using useEffect
  useEffect(() => {
    let interval: NodeJS.Timeout | null = null;
    if (waiting) {
      setDuration(0);
      interval = setInterval(() => {
        setDuration(d => d + 1);
      }, 1000);
    } else {
      setDuration(0);
    }
    return () => { if (interval) clearInterval(interval); };
  }, [waiting]);

  const enterQueue = useCallback(async (userId: string) => {
    console.log('[Matchmaking] Entering queue for user:', userId);
    setWaiting(true);

    const lobby = supabase.channel('lobby', {
      config: { presence: { key: userId } },
    });

    lobby
      .on('presence', { event: 'sync' }, async () => {
        const state = lobby.presenceState();
        const users = Object.keys(state).sort();
        console.log('[Matchmaking] Presence Sync. Online users:', users);

        // Deterministic Lead-Follower logic
        // If I am the second player in the sorted list, I am the Initiator
        if (users.length >= 2 && users[1] === userId) {
          const opponentId = users[0];
          console.log('[Matchmaking] Acting as Initiator. Opponent:', opponentId);

          const roomId = `room_${opponentId}_${userId}_${Date.now()}`;

          // 1. Create room record (Database contract)
          const { error: insertError } = await supabase.from('rooms').insert({
            id: roomId,
            player_red: opponentId,
            player_black: userId,
            status: 'playing'
          });

          if (insertError) {
            console.error('[Matchmaking] Failed to create room in DB:', insertError.message);
            return;
          }

          // 2. Fetch opponent name
          const { data: profile } = await supabase.from('profiles').select('username').eq('id', opponentId).single();
          const opponentName = profile?.username || '神秘棋手';

          // 3. Notify the waiting Follower via Broadcast
          console.log('[Matchmaking] Room created. Broadcasting match_found...');
          lobby.send({
            type: 'broadcast',
            event: 'match_found',
            payload: { matchId: roomId, players: [opponentId, userId] }
          });

          onMatchFound(roomId, opponentId, opponentName, 'black');
          setWaiting(false);
          lobby.unsubscribe();
        }
      })
      .on('broadcast', { event: 'match_found' }, async ({ payload }) => {
        const { matchId, players } = payload;
        // If I am the player at the first position, I am the Follower
        if (players[0] === userId) {
          console.log('[Matchmaking] Received match_found broadcast. Joining match:', matchId);
          const opponentId = players[1];
          const { data: profile } = await supabase.from('profiles').select('username').eq('id', opponentId).single();
          const opponentName = profile?.username || '神秘棋手';

          onMatchFound(matchId, opponentId, opponentName, 'red');
          setWaiting(false);
          lobby.unsubscribe();
        }
      })
      .subscribe(async (status) => {
        if (status === 'SUBSCRIBED') {
          console.log('[Matchmaking] Successfully subscribed to lobby');
          await lobby.track({ user_id: userId, joined_at: new Date().toISOString() });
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

  return { waiting, duration, enterQueue, leaveQueue };
};

export default useMatchmaking;
