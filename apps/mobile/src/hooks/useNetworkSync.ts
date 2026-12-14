import { useEffect, useState } from 'react';
import NetInfo from '@react-native-community/netinfo';

export function useNetworkSync(onReconnect?: () => void) {
  const [isOnline, setIsOnline] = useState(true);

  useEffect(() => {
    let wasOffline = false;
    const unsubscribe = NetInfo.addEventListener((state) => {
      const reachable = Boolean(state.isConnected && state.isInternetReachable !== false);
      setIsOnline(reachable);
      if (wasOffline && reachable) {
        onReconnect?.();
      }
      wasOffline = !reachable;
    });
    return () => unsubscribe();
  }, [onReconnect]);

  return { isOnline };
}
