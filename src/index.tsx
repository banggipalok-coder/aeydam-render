import React, {useLayoutEffect, useRef} from 'react';
import {AbsoluteFill, Audio, Composition, registerRoot, staticFile, useCurrentFrame,
  delayRender, continueRender, cancelRender} from 'remotion';
import {drawFrame} from './renderer';
import {DURATION, FPS, WIDTH, HEIGHT} from './timeline.mjs';
import {HAS_MASTER_AUDIO} from './audioFlag';

let fontsReady: Promise<void> | null = null;
const loadFonts = () => (fontsReady ??= (async () => {
  const bold = new FontFace('DejaVuSans', `url(${staticFile('fonts/DejaVuSans-Bold.ttf')})`, {weight: '700 800'});
  const reg = new FontFace('DejaVuSans', `url(${staticFile('fonts/DejaVuSans.ttf')})`, {weight: '400'});
  await Promise.all([bold.load(), reg.load()]);
  document.fonts.add(bold); document.fonts.add(reg);
})());

const Episode: React.FC = () => {
  const frame = useCurrentFrame();
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const handle = delayRender(`EP04 frame ${frame}`, {timeoutInMilliseconds: 180000});
    let live = true, done = false;
    const release = () => { if (!done) { done = true; continueRender(handle); } };
    (async () => {
      await loadFonts();
      if (!live || !ref.current) return;
      const ctx = ref.current.getContext('2d');
      if (!ctx) throw new Error('Missing 2d context');
      await drawFrame(ctx, frame);
      if (live) release();
    })().catch((e) => { if (live) cancelRender(e instanceof Error ? e : new Error(String(e))); });
    return () => { live = false; release(); };
  }, [frame]);
  return (
    <AbsoluteFill style={{background: '#141c33'}}>
      <canvas ref={ref} width={WIDTH} height={HEIGHT} />
      {HAS_MASTER_AUDIO ? <Audio src={staticFile('audio/master.wav')} /> : null}
    </AbsoluteFill>
  );
};

const Root: React.FC = () => (
  <Composition id="AEY-WI-EP04" component={Episode} durationInFrames={DURATION}
    fps={FPS} width={WIDTH} height={HEIGHT} />
);
registerRoot(Root);
