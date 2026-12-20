import { useEffect, useState } from 'react';

export function usePresentation() {
  const [presenting, setPresenting] = useState(false);
  useEffect(() => {
    const handleFullscreenChange = () => {
      if (!document.fullscreenElement) setPresenting(false);
    };
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', handleFullscreenChange);
  }, []);

  function enter() {
    setPresenting(true);
    // Embedded browsers can disallow fullscreen. The distraction-free layout still works.
    if (document.fullscreenEnabled && !document.fullscreenElement) {
      void document.documentElement.requestFullscreen().catch(() => {});
    }
  }
  function exit() {
    if (!presenting) return;
    setPresenting(false);
    if (document.fullscreenElement === document.documentElement) {
      void document.exitFullscreen().catch(() => {});
    }
  }
  return { presenting, enter, exit };
}
