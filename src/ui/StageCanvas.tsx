import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import {computeStageScale} from './stageScale';

export type TemaPanggung = 'materi' | 'arena';

interface StageContextValue {
  scale: number;
  viewport: {width: number; height: number};
}

const StageContext = createContext<StageContextValue>({
  scale: 1,
  viewport: {width: 1920, height: 1080},
});

export function useStageScale(): StageContextValue {
  return useContext(StageContext);
}

interface StageCanvasProps {
  tema: TemaPanggung;
  kurangiGerak: boolean;
  children: ReactNode;
}

export function StageCanvas({tema, kurangiGerak, children}: StageCanvasProps) {
  const [viewport, setViewport] = useState(() => ({
    width: typeof window !== 'undefined' ? window.innerWidth : 1920,
    height: typeof window !== 'undefined' ? window.innerHeight : 1080,
  }));

  useEffect(() => {
    const perbarui = () => {
      setViewport({
        width: window.innerWidth,
        height: window.innerHeight,
      });
    };

    perbarui();
    window.addEventListener('resize', perbarui);
    window.addEventListener('orientationchange', perbarui);
    document.addEventListener('fullscreenchange', perbarui);

    return () => {
      window.removeEventListener('resize', perbarui);
      window.removeEventListener('orientationchange', perbarui);
      document.removeEventListener('fullscreenchange', perbarui);
    };
  }, []);

  const scale = computeStageScale(viewport.width, viewport.height);

  return (
    <StageContext.Provider value={{scale, viewport}}>
      <div
        className="stage-viewport"
        data-reduced-motion={kurangiGerak ? 'true' : 'false'}
      >
        <div
          className="stage-frame"
          style={{transform: `translate(-50%, -50%) scale(${scale})`}}
          data-testid="stage-frame"
        >
          <main className="stage-surface" data-theme={tema}>
            {children}
          </main>
        </div>
      </div>
    </StageContext.Provider>
  );
}
