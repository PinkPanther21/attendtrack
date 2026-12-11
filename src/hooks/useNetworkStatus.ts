import { useEffect, useState } from 'react';
import NetInfo from '@react-native-community/netinfo';

export interface NetworkStatus {
  isConnected: boolean;
  isInternetReachable: boolean | null;
  isOffline: boolean;
}

export const useNetworkStatus = (): NetworkStatus => {
  const [status, setStatus] = useState<NetworkStatus>({
    isConnected: true,
    isInternetReachable: true,
    isOffline: false,
  });

  useEffect(() => {
    const updateFromState = (state: {
      isConnected: boolean | null;
      isInternetReachable: boolean | null;
    }) => {
      const connected = state.isConnected !== false;
      const reachable = state.isInternetReachable;
      const offline = !connected || reachable === false;
      setStatus({
        isConnected: connected,
        isInternetReachable: reachable,
        isOffline: offline,
      });
    };

    void NetInfo.fetch().then(updateFromState);
    const unsubscribe = NetInfo.addEventListener(updateFromState);
    return unsubscribe;
  }, []);

  return status;
};
