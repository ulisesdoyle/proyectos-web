import React, {CSSProperties} from 'react';
import {
  AbsoluteFill,
  Easing,
  Img,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import {loadFont} from '@remotion/google-fonts/PlusJakartaSans';

export const {fontFamily} = loadFont('normal', {
  weights: ['500', '600', '700', '800'],
  subsets: ['latin'],
});

export const GRAD = 'linear-gradient(110deg, #9aa6ff 0%, #ff7ad9 55%, #ffb36b 100%)';
const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;

/* ---------- Spring helpers ---------- */
export const useIn = (delay = 0, damping = 200, durationInFrames?: number) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  return spring({frame: frame - delay, fps, config: {damping}, durationInFrames});
};

/* ---------- Liquid animated background ---------- */
// `offset` is the scene's start frame so blobs keep moving continuously across cuts.
export const Background: React.FC<{offset: number}> = ({offset}) => {
  const f = useCurrentFrame() + offset;
  const blob = (
    color: string,
    size: number,
    x0: number,
    y0: number,
    ax: number,
    ay: number,
    sp: number,
    ph: number,
    op: number,
  ) => {
    const x = x0 + Math.sin(f * sp + ph) * ax;
    const y = y0 + Math.cos(f * sp * 0.8 + ph) * ay;
    const s = 1 + Math.sin(f * sp * 1.3 + ph) * 0.12;
    return (
      <div
        style={{
          position: 'absolute',
          width: size,
          height: size,
          left: x - size / 2,
          top: y - size / 2,
          borderRadius: '50%',
          background: color,
          filter: 'blur(110px)',
          opacity: op,
          scale: String(s),
        }}
      />
    );
  };
  return (
    <AbsoluteFill style={{background: '#07071a', overflow: 'hidden'}}>
      {blob('#4d5bff', 950, 320, 180, 220, 140, 0.011, 0, 0.9)}
      {blob('#ff4fc3', 820, 1650, 920, 240, 150, 0.0095, 1.2, 0.75)}
      {blob('#19c9a0', 720, 900, 1150, 320, 110, 0.013, 2.4, 0.55)}
      {blob('#ff9a3d', 560, 1420, 140, 260, 140, 0.012, 3.6, 0.4)}
      {blob('#7b3dff', 600, 1000, 520, 300, 200, 0.008, 5, 0.35)}
      <AbsoluteFill
        style={{
          backgroundImage:
            'radial-gradient(rgba(255,255,255,.07) 1px, transparent 1px)',
          backgroundSize: '34px 34px',
          maskImage: 'radial-gradient(ellipse at center, black 30%, transparent 75%)',
        }}
      />
    </AbsoluteFill>
  );
};

/* ---------- Liquid glass panel ---------- */
export const Glass: React.FC<{
  style?: CSSProperties;
  radius?: number;
  sheen?: number; // 0..1 progress of the light sweep
  strong?: boolean;
  children?: React.ReactNode;
}> = ({style, radius = 32, sheen, strong, children}) => (
  <div
    style={{
      position: 'relative',
      borderRadius: radius,
      background: strong
        ? 'linear-gradient(135deg, rgba(255,255,255,.24), rgba(255,255,255,.07) 45%, rgba(255,255,255,.14))'
        : 'linear-gradient(135deg, rgba(255,255,255,.17), rgba(255,255,255,.045) 45%, rgba(255,255,255,.1))',
      backdropFilter: 'blur(30px) saturate(190%)',
      WebkitBackdropFilter: 'blur(30px) saturate(190%)',
      border: '1.5px solid rgba(255,255,255,.26)',
      boxShadow:
        'inset 0 1.5px 0 rgba(255,255,255,.6), inset 0 -1px 0 rgba(255,255,255,.12), inset 0 0 40px rgba(255,255,255,.05), 0 40px 90px rgba(0,0,0,.45)',
      overflow: 'hidden',
      ...style,
    }}
  >
    {/* refraction highlight */}
    <div
      style={{
        position: 'absolute',
        inset: 0,
        borderRadius: radius,
        background:
          'radial-gradient(120% 70% at 12% 0%, rgba(255,255,255,.22), transparent 55%), radial-gradient(80% 50% at 100% 100%, rgba(255,255,255,.08), transparent 60%)',
        pointerEvents: 'none',
      }}
    />
    {children}
    {sheen !== undefined && sheen > 0 && sheen < 1 ? (
      <div
        style={{
          position: 'absolute',
          top: '-60%',
          left: `${-45 + sheen * 190}%`,
          width: '28%',
          height: '220%',
          rotate: '18deg',
          background:
            'linear-gradient(90deg, transparent, rgba(255,255,255,.32), rgba(255,255,255,.08) 60%, transparent)',
          pointerEvents: 'none',
        }}
      />
    ) : null}
  </div>
);

/* ---------- Floating glass bubble ---------- */
export const Bubble: React.FC<{
  size: number;
  x: number;
  y: number;
  phase: number;
  delay?: number;
}> = ({size, x, y, phase, delay = 0}) => {
  const f = useCurrentFrame();
  const p = useIn(delay, 14);
  return (
    <div
      style={{
        position: 'absolute',
        left: x + Math.sin(f / 40 + phase) * 26,
        top: y + Math.cos(f / 50 + phase) * 30,
        width: size,
        height: size,
        borderRadius: '50%',
        scale: String(p),
        background:
          'radial-gradient(circle at 30% 28%, rgba(255,255,255,.75), rgba(255,255,255,.14) 22%, rgba(255,255,255,.03) 55%, rgba(255,255,255,.12) 100%)',
        backdropFilter: 'blur(8px) saturate(180%)',
        border: '1px solid rgba(255,255,255,.35)',
        boxShadow: 'inset -10px -14px 30px rgba(255,255,255,.12), 0 20px 50px rgba(0,0,0,.3)',
      }}
    />
  );
};

/* ---------- Word-by-word reveal with blur ---------- */
export const Words: React.FC<{
  text: string;
  delay?: number;
  stagger?: number;
  gradientFrom?: number;
  style?: CSSProperties;
}> = ({text, delay = 0, stagger = 4, gradientFrom = 999, style}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  return (
    <div style={{display: 'flex', flexWrap: 'wrap', columnGap: '0.26em', ...style}}>
      {text.split(' ').map((w, i) => {
        const p = spring({frame: frame - delay - i * stagger, fps, config: {damping: 200}});
        return (
          <span
            key={i}
            style={{
              display: 'inline-block',
              opacity: p,
              translate: `0 ${(1 - p) * 50}px`,
              filter: `blur(${(1 - p) * 14}px)`,
              ...(i >= gradientFrom
                ? {
                    backgroundImage: GRAD,
                    WebkitBackgroundClip: 'text',
                    backgroundClip: 'text',
                    color: 'transparent',
                    paddingBottom: '0.08em',
                  }
                : {}),
            }}
          >
            {w}
          </span>
        );
      })}
    </div>
  );
};

/* ---------- Glass chip ---------- */
export const Chip: React.FC<{text: string; delay?: number; style?: CSSProperties; icon?: boolean}> = ({
  text,
  delay = 0,
  style,
  icon,
}) => {
  const p = useIn(delay, 13);
  return (
    <div style={{scale: String(0.6 + 0.4 * p), opacity: Math.min(1, p * 1.4), transformOrigin: 'left center', ...style}}>
      <Glass radius={999} style={{display: 'inline-flex', alignItems: 'center', gap: 14, padding: '16px 26px'}}>
        {icon ? (
          <span
            style={{
              width: 30,
              height: 30,
              borderRadius: '50%',
              background: '#3ee07f',
              color: '#07071a',
              display: 'grid',
              placeItems: 'center',
              fontSize: 17,
              fontWeight: 800,
            }}
          >
            ✓
          </span>
        ) : null}
        <span style={{fontSize: 26, fontWeight: 700, color: 'white', position: 'relative'}}>{text}</span>
      </Glass>
    </div>
  );
};

export const Kicker: React.FC<{text: string; delay?: number; style?: CSSProperties}> = ({text, delay = 0, style}) => {
  const p = useIn(delay);
  return (
    <div style={{opacity: p, translate: `0 ${(1 - p) * 20}px`, ...style}}>
      <Glass radius={999} style={{display: 'inline-block', padding: '12px 24px'}}>
        <span
          style={{
            position: 'relative',
            fontSize: 20,
            fontWeight: 800,
            letterSpacing: '.18em',
            textTransform: 'uppercase',
            color: 'rgba(255,255,255,.88)',
          }}
        >
          {text}
        </span>
      </Glass>
    </div>
  );
};

/* ---------- Browser window with scrolling page ---------- */
export const Browser: React.FC<{
  src: string;
  url: string;
  width: number;
  viewport: number;
  pageWidth: number; // original screenshot width
  scroll: number; // px of scaled page scrolled
  sheen?: number;
}> = ({src, url, width, viewport, pageWidth, scroll, sheen}) => {
  const s = width / pageWidth;
  return (
    <Glass radius={28} sheen={sheen} strong style={{padding: 14}}>
      <div style={{display: 'flex', alignItems: 'center', gap: 10, padding: '6px 8px 16px', position: 'relative'}}>
        {['#ff5f57', '#febc2e', '#28c840'].map((c) => (
          <span key={c} style={{width: 15, height: 15, borderRadius: '50%', background: c}} />
        ))}
        <div
          style={{
            marginLeft: 24,
            flex: 1,
            maxWidth: 520,
            borderRadius: 999,
            padding: '8px 20px',
            background: 'rgba(255,255,255,.12)',
            border: '1px solid rgba(255,255,255,.18)',
            color: 'rgba(255,255,255,.85)',
            fontSize: 19,
            fontWeight: 600,
          }}
        >
          🔒 {url}
        </div>
      </div>
      <div
        style={{
          position: 'relative',
          width: width - 28,
          height: viewport,
          borderRadius: 16,
          overflow: 'hidden',
          background: '#000',
        }}
      >
        <Img
          src={staticFile(src)}
          style={{
            position: 'absolute',
            left: 0,
            top: 0,
            width: width - 28,
            translate: `0 ${-scroll}px`,
          }}
        />
      </div>
    </Glass>
  );
};

/* ---------- Phone with scrolling page ---------- */
export const Phone: React.FC<{src: string; width: number; height: number; scroll: number; sheen?: number}> = ({
  src,
  width,
  height,
  scroll,
  sheen,
}) => (
  <Glass radius={62} sheen={sheen} strong style={{padding: 13, width, height}}>
    <div
      style={{
        position: 'relative',
        width: width - 26,
        height: height - 26,
        borderRadius: 50,
        overflow: 'hidden',
        background: '#000',
      }}
    >
      <Img
        src={staticFile(src)}
        style={{position: 'absolute', left: 0, top: 0, width: width - 26, translate: `0 ${-scroll}px`}}
      />
      <div
        style={{
          position: 'absolute',
          top: 12,
          left: '50%',
          translate: '-50% 0',
          width: 110,
          height: 32,
          borderRadius: 999,
          background: '#050510',
        }}
      />
    </div>
  </Glass>
);

/* ---------- Easing helpers ---------- */
export const scrollKeys = (frame: number, input: number[], output: number[]) =>
  interpolate(frame, input, output, {...clamp, easing: Easing.inOut(Easing.cubic)});

export const sweep = (frame: number, start: number, dur = 40) =>
  interpolate(frame, [start, start + dur], [0, 1], {...clamp, easing: Easing.inOut(Easing.quad)});

export const fadeOutLate = clamp;
