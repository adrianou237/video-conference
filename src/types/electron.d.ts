export {};

declare global {
  interface Window {
    electron?: {
      minimize: () => void;
      maximizeToggle: () => void;
      close: () => void;
      isMaximized: () => Promise<boolean>;
      onMaximizedChange: (cb: (isMaximized: boolean) => void) => () => void;
      platform: string;
    };
  }
}
