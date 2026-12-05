import React from 'react';
import {AbsoluteFill, Easing, Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {
  Background,
  Browser,
  Bubble,
  Chip,
  fontFamily,
  Glass,
  GRAD,
  Kicker,
  Phone,
  scrollKeys,
  sweep,
  useIn,
  Words,
} from './kit';

const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const base: React.CSSProperties = {fontFamily, color: '#f5f5fb'};

/* =============== 1. INTRO =============== */
export const Intro: React.FC<{offset: number}> = ({offset}) => {
  const frame = useCurrentFrame();
  const card = useIn(0, 18);
  return (
    <AbsoluteFill style={base}>
      <Background offset={offset} />
      <Bubble size={150} x={250} y={170} phase={0} delay={8} />
      <Bubble size={90} x={1620} y={210} phase={2} delay={14} />
      <Bubble size={200} x={1560} y={760} phase={4} delay={20} />
      <Bubble size={70} x={330} y={820} phase={1} delay={26} />
      <AbsoluteFill style={{alignItems: 'center', justifyContent: 'center', perspective: 1800}}>
        <div
          style={{
            transform: `rotateX(${(1 - card) * 22}deg)`,
            scale: String(0.82 + 0.18 * card),
            opacity: Math.min(1, card * 1.5),
          }}
        >
          <Glass radius={56} sheen={sweep(frame, 30, 45)} style={{width: 1340, padding: '80px 90px 86px'}}>
            <div style={{position: 'relative'}}>
              <Kicker text="Landing pages & websites" delay={10} />
              <Words
                text="Fast, modern websites that win you customers"
                delay={18}
                stagger={4}
                gradientFrom={4}
                style={{fontSize: 108, fontWeight: 800, letterSpacing: '-0.035em', lineHeight: 1.02, marginTop: 34}}
              />
              <div
                style={{
                  marginTop: 34,
                  fontSize: 34,
                  fontWeight: 600,
                  color: 'rgba(255,255,255,.75)',
                  opacity: interpolate(frame, [62, 82], [0, 1], clamp),
                  translate: `0 ${interpolate(frame, [62, 82], [18, 0], clamp)}px`,
                }}
              >
                Custom design · Mobile-first · Published live
              </div>
            </div>
          </Glass>
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

/* =============== 2/4. PROJECT SHOWCASE (desktop) =============== */
export const Showcase: React.FC<{
  offset: number;
  side: 'left' | 'right';
  kicker: string;
  title: string;
  text: string;
  pills: string[];
  src: string;
  url: string;
  range: number;
}> = ({offset, side, kicker, title, text, pills, src, url, range}) => {
  const frame = useCurrentFrame();
  const {durationInFrames} = useVideoConfig();
  const win = useIn(4, 20);
  const textLeft = side === 'left';
  const scroll = scrollKeys(
    frame,
    [36, 76, 96, 136, 156, durationInFrames - 30],
    [0, range * 0.28, range * 0.28, range * 0.62, range * 0.62, range],
  );
  const tilt = textLeft ? -1 : 1;
  return (
    <AbsoluteFill style={base}>
      <Background offset={offset} />
      {/* text column */}
      <div style={{position: 'absolute', top: 250, width: 520, left: textLeft ? 110 : 1300}}>
        <Kicker text={kicker} delay={10} />
        <Words
          text={title}
          delay={16}
          style={{fontSize: 104, fontWeight: 800, letterSpacing: '-0.04em', lineHeight: 1, marginTop: 30}}
          gradientFrom={0}
        />
        <div
          style={{
            fontSize: 29,
            lineHeight: 1.45,
            fontWeight: 500,
            color: 'rgba(255,255,255,.78)',
            marginTop: 26,
            opacity: interpolate(frame, [30, 50], [0, 1], clamp),
            translate: `0 ${interpolate(frame, [30, 50], [16, 0], clamp)}px`,
          }}
        >
          {text}
        </div>
        <div style={{display: 'flex', flexDirection: 'column', gap: 16, marginTop: 40}}>
          {pills.map((p, i) => (
            <Chip key={p} text={p} icon delay={48 + i * 9} />
          ))}
        </div>
      </div>
      {/* browser */}
      <AbsoluteFill style={{perspective: 2200}}>
        <div
          style={{
            position: 'absolute',
            top: 110,
            left: textLeft ? 680 : 90,
            transform: `translateY(${(1 - win) * 520}px) rotateY(${tilt * (6 + (1 - win) * 22)}deg) rotateX(${(1 - win) * 14}deg)`,
            transformOrigin: textLeft ? 'right center' : 'left center',
            opacity: Math.min(1, win * 1.6),
          }}
        >
          <Browser src={src} url={url} width={1160} viewport={760} pageWidth={1440} scroll={scroll} sheen={sweep(frame, 22, 40)} />
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

/* =============== 3. MOBILE =============== */
const PhoneSlot: React.FC<{
  x: number;
  y: number;
  rot: number;
  delay: number;
  src: string;
  from: number;
  to: number;
  scale?: number;
}> = ({x, y, rot, delay, src, from, to, scale = 1}) => {
  const frame = useCurrentFrame();
  const {fps, durationInFrames} = useVideoConfig();
  const p = spring({frame: frame - delay, fps, config: {damping: 16, mass: 0.9}});
  const float = Math.sin((frame + delay * 7) / 28) * 8;
  const scroll = interpolate(frame, [delay + 40, durationInFrames - 20], [from, to], {
    ...clamp,
    easing: Easing.inOut(Easing.cubic),
  });
  return (
    <div
      style={{
        position: 'absolute',
        left: x,
        top: y + (1 - p) * 700 + float,
        rotate: `${rot * (0.6 + (1 - p) * 2)}deg`,
        scale: String(scale),
      }}
    >
      <Phone src={src} width={340} height={700} scroll={scroll} sheen={sweep(frame, delay + 20, 36)} />
    </div>
  );
};

export const Mobile: React.FC<{offset: number}> = ({offset}) => (
  <AbsoluteFill style={base}>
    <Background offset={offset} />
    <div style={{position: 'absolute', top: 70, left: 0, right: 0, display: 'flex', flexDirection: 'column', alignItems: 'center'}}>
      <Kicker text="Mobile-first design" delay={4} />
      <Words
        text="Looks perfect on every phone"
        delay={10}
        gradientFrom={2}
        style={{fontSize: 88, fontWeight: 800, letterSpacing: '-0.035em', marginTop: 22, justifyContent: 'center'}}
      />
    </div>
    <PhoneSlot x={420} y={340} rot={-6} delay={14} src="bar-mob.png" from={0} to={1700} />
    <PhoneSlot x={790} y={300} rot={0} delay={20} src="patitas-mob-card.png" from={0} to={540} scale={1.06} />
    <PhoneSlot x={1160} y={340} rot={6} delay={26} src="bar-mob.png" from={3200} to={4900} />
  </AbsoluteFill>
);

/* =============== 5. FEATURES =============== */
const icons: Record<string, React.ReactNode> = {
  design: <path d="M12 3l2.4 5.6L20 11l-5.6 2.4L12 19l-2.4-5.6L4 11l5.6-2.4z" />,
  mobile: (
    <>
      <rect x="7" y="2.5" width="10" height="19" rx="2.5" />
      <path d="M11 18.5h2" />
    </>
  ),
  fast: <path d="M13 2L4 14h7l-1 8 9-12h-7z" />,
  form: (
    <>
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <path d="M3 7l9 6 9-6" />
    </>
  ),
  seo: (
    <>
      <circle cx="11" cy="11" r="6.5" />
      <path d="M16 16l5 5" />
    </>
  ),
  live: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M3 12h18M12 3c3 3.2 3 14.8 0 18M12 3c-3 3.2-3 14.8 0 18" />
    </>
  ),
};

const Tile: React.FC<{icon: string; title: string; text: string; delay: number}> = ({icon, title, text, delay}) => {
  const frame = useCurrentFrame();
  const p = useIn(delay, 13);
  return (
    <div style={{scale: String(0.7 + 0.3 * p), opacity: Math.min(1, p * 1.5), translate: `0 ${(1 - p) * 60}px`}}>
      <Glass radius={34} sheen={sweep(frame, delay + 18, 30)} style={{width: 500, height: 230, padding: '34px 36px'}}>
        <div style={{position: 'relative', display: 'flex', flexDirection: 'column', gap: 18}}>
          <div
            style={{
              width: 70,
              height: 70,
              borderRadius: 22,
              background: GRAD,
              display: 'grid',
              placeItems: 'center',
              boxShadow: '0 10px 30px rgba(255,122,217,.35)',
            }}
          >
            <svg width="38" height="38" viewBox="0 0 24 24" fill="none" stroke="#0b0b1a" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              {icons[icon]}
            </svg>
          </div>
          <div style={{fontSize: 36, fontWeight: 800, letterSpacing: '-0.02em'}}>{title}</div>
          <div style={{fontSize: 24, fontWeight: 500, color: 'rgba(255,255,255,.72)', marginTop: -8}}>{text}</div>
        </div>
      </Glass>
    </div>
  );
};

export const Features: React.FC<{offset: number}> = ({offset}) => (
  <AbsoluteFill style={base}>
    <Background offset={offset} />
    <div style={{position: 'absolute', top: 80, left: 0, right: 0, display: 'flex', flexDirection: 'column', alignItems: 'center'}}>
      <Kicker text="What you get" delay={2} />
      <Words
        text="Everything you need to win customers"
        delay={8}
        gradientFrom={4}
        style={{fontSize: 80, fontWeight: 800, letterSpacing: '-0.035em', marginTop: 22, justifyContent: 'center'}}
      />
    </div>
    <div
      style={{
        position: 'absolute',
        top: 360,
        left: 0,
        right: 0,
        display: 'grid',
        gridTemplateColumns: 'repeat(3, 500px)',
        gap: 36,
        justifyContent: 'center',
      }}
    >
      <Tile icon="design" title="Custom design" text="Made for your brand" delay={24} />
      <Tile icon="mobile" title="Mobile-first" text="Perfect on every screen" delay={29} />
      <Tile icon="fast" title="Fast loading" text="Clean, lightweight code" delay={34} />
      <Tile icon="form" title="Contact forms" text="Leads straight to you" delay={39} />
      <Tile icon="seo" title="SEO basics" text="Ready to be found on Google" delay={44} />
      <Tile icon="live" title="Published live" text="Hosting set up for you" delay={49} />
    </div>
  </AbsoluteFill>
);

/* =============== 6. PROCESS =============== */
const Step: React.FC<{n: number; title: string; delay: number}> = ({n, title, delay}) => {
  const frame = useCurrentFrame();
  const p = useIn(delay, 14);
  return (
    <div style={{scale: String(0.75 + 0.25 * p), opacity: Math.min(1, p * 1.5), translate: `0 ${(1 - p) * 80}px`}}>
      <Glass radius={36} sheen={sweep(frame, delay + 14, 30)} style={{width: 380, height: 330, padding: '44px 38px'}}>
        <div style={{position: 'relative'}}>
          <div
            style={{
              width: 84,
              height: 84,
              borderRadius: '50%',
              background: GRAD,
              display: 'grid',
              placeItems: 'center',
              fontSize: 40,
              fontWeight: 800,
              color: '#0b0b1a',
              boxShadow: '0 12px 34px rgba(154,166,255,.4)',
            }}
          >
            {n}
          </div>
          <div style={{fontSize: 40, fontWeight: 800, letterSpacing: '-0.025em', lineHeight: 1.12, marginTop: 38}}>{title}</div>
        </div>
      </Glass>
    </div>
  );
};

export const Process: React.FC<{offset: number}> = ({offset}) => {
  const frame = useCurrentFrame();
  const line = interpolate(frame, [26, 96], [0, 1], {...clamp, easing: Easing.inOut(Easing.cubic)});
  return (
    <AbsoluteFill style={base}>
      <Background offset={offset} />
      <div style={{position: 'absolute', top: 110, left: 0, right: 0, display: 'flex', flexDirection: 'column', alignItems: 'center'}}>
        <Kicker text="How it works" delay={2} />
        <Words
          text="From idea to live website"
          delay={8}
          gradientFrom={3}
          style={{fontSize: 88, fontWeight: 800, letterSpacing: '-0.035em', marginTop: 22, justifyContent: 'center'}}
        />
      </div>
      <div
        style={{
          position: 'absolute',
          top: 615,
          left: 230,
          width: 1460 * line,
          height: 6,
          borderRadius: 3,
          background: GRAD,
          boxShadow: '0 0 30px rgba(255,122,217,.7)',
        }}
      />
      <div style={{position: 'absolute', top: 450, left: 0, right: 0, display: 'flex', gap: 40, justifyContent: 'center'}}>
        <Step n={1} title="Tell me about your business" delay={22} />
        <Step n={2} title="Get your first version fast" delay={40} />
        <Step n={3} title="Refine it together" delay={58} />
        <Step n={4} title="Go live on the web" delay={76} />
      </div>
    </AbsoluteFill>
  );
};

/* =============== 7. OUTRO =============== */
export const Outro: React.FC<{offset: number}> = ({offset}) => {
  const frame = useCurrentFrame();
  const photo = useIn(4, 15);
  const cta = useIn(58, 12);
  const pulse = 1 + Math.sin(frame / 9) * 0.018 * cta;
  return (
    <AbsoluteFill style={base}>
      <Background offset={offset} />
      <Bubble size={120} x={240} y={200} phase={1} delay={20} />
      <Bubble size={180} x={1600} y={720} phase={3} delay={28} />
      <AbsoluteFill style={{alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 90}}>
        {/* photo with rotating liquid ring */}
        <div style={{position: 'relative', width: 440, height: 440, scale: String(0.6 + 0.4 * photo), opacity: Math.min(1, photo * 1.5)}}>
          <div
            style={{
              position: 'absolute',
              inset: -10,
              borderRadius: '50%',
              background: `conic-gradient(from ${frame * 3}deg, #9aa6ff, #ff7ad9, #ffb36b, #19c9a0, #9aa6ff)`,
              filter: 'blur(18px)',
              opacity: 0.85,
            }}
          />
          <Glass radius={999} strong style={{position: 'absolute', inset: 0, padding: 16}}>
            <div style={{position: 'relative', width: '100%', height: '100%', borderRadius: '50%', overflow: 'hidden', background: '#eee'}}>
              <Img
                src={staticFile('foto.webp')}
                style={{width: '100%', height: '100%', objectFit: 'cover', objectPosition: '50% 30%', scale: '1.35', transformOrigin: '50% 35%'}}
              />
            </div>
          </Glass>
        </div>
        <div style={{width: 900}}>
          <Words text="Ulises Doyle" delay={14} stagger={6} style={{fontSize: 120, fontWeight: 800, letterSpacing: '-0.045em', lineHeight: 1}} />
          <div
            style={{
              fontSize: 38,
              fontWeight: 700,
              marginTop: 22,
              opacity: interpolate(frame, [30, 48], [0, 1], clamp),
              translate: `0 ${interpolate(frame, [30, 48], [16, 0], clamp)}px`,
            }}
          >
            Full stack web developer
          </div>
          <div
            style={{
              fontSize: 30,
              fontWeight: 600,
              color: 'rgba(255,255,255,.7)',
              marginTop: 10,
              opacity: interpolate(frame, [40, 58], [0, 1], clamp),
            }}
          >
            Master's degree in web development
          </div>
          <div style={{marginTop: 52, scale: String((0.6 + 0.4 * cta) * pulse), opacity: Math.min(1, cta * 1.5), transformOrigin: 'left center', display: 'inline-block'}}>
            <Glass radius={999} strong sheen={sweep(frame % 70, 10, 40)} style={{padding: '26px 46px', display: 'inline-block'}}>
              <span style={{position: 'relative', fontSize: 40, fontWeight: 800, letterSpacing: '-0.02em'}}>
                Let's build your website{' '}
                <span style={{backgroundImage: GRAD, WebkitBackgroundClip: 'text', backgroundClip: 'text', color: 'transparent'}}>→</span>
              </span>
            </Glass>
          </div>
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
