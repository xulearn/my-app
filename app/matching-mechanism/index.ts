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
        // Filter out any invalid IDs (ensure they are UUIDs or at least not "anonymous")
        const users = Object.keys(state).filter(id => id.length > 20).sort();
        console.log('[Matchmaking] Presence Sync. Valid online users:', users);

        // Deterministic Lead-Follower logic
        // If I am the second player in the sorted list, I am the Initiator
        if (users.length >= 2 && users[1] === userId) {
          const opponentId = users[0];
          console.log('[Matchmaking] Acting as Initiator. Opponent:', opponentId);

          // 1. Create room record (Database contract)
          // Let Supabase generate the UUID for the room to avoid "invalid input" errors
          const { data: roomData, error: insertError } = await supabase.from('rooms').insert({
            player_red: opponentId,
            player_black: userId,
            status: 'playing'
          }).select().single();

          if (insertError) {
            console.error('[Matchmaking] Failed to create room in DB:', insertError.message);
            return;
          }

          const roomId = roomData.id;

          // 2. Fetch opponent name
          const { data: profile } = await supabase.from('profiles').select('username').eq('id', opponentId).maybeSingle();
          const opponentName = profile?.username || '名士';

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
          console.log('[Matchmaking] Follower received match_found broadcast. Opponent joining...');
          const opponentId = players[1];
          const { data: profile } = await supabase.from('profiles').select('username').eq('id', opponentId).maybeSingle();
          const opponentName = profile?.username || '名士';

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
