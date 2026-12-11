import '@firebase/auth';

declare module '@firebase/auth' {
  export interface ReactNativeAsyncStorageInterface {
    getItem(key: string): Promise<string | null>;
    setItem(key: string, value: string): Promise<void>;
    removeItem(key: string): Promise<void>;
  }

  export function getReactNativePersistence(
    storage: ReactNativeAsyncStorageInterface
  ): import('@firebase/auth').Persistence;
}
