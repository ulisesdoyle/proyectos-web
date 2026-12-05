import React from 'react';
import {Audio} from '@remotion/media';
import {AbsoluteFill, interpolate, Sequence, staticFile} from 'remotion';
import {linearTiming, TransitionSeries} from '@remotion/transitions';
import type {TransitionPresentationComponentProps} from '@remotion/transitions';
import {Easing} from 'remotion';
import {Features, Intro, Mobile, Outro, Process, Showcase} from './scenes';

/* Liquid transition: the outgoing scene melts (blur + shrink), the new one focuses in. */
const LiquidPresentation: React.FC<TransitionPresentationComponentProps<Record<string, never>>> = ({
  children,
  presentationDirection,
  presentationProgress,
}) => {
  const p = Easing.inOut(Easing.cubic)(presentationProgress);
  if (presentationDirection === 'exiting') {
    return (
      <AbsoluteFill style={{scale: String(1 - 0.07 * p), filter: `blur(${p * 26}px)`, opacity: 1 - p * 0.3}}>
        {children}
      </AbsoluteFill>
    );
  }
  return (
    <AbsoluteFill style={{scale: String(1.1 - 0.1 * p), filter: `blur(${(1 - p) * 26}px)`, opacity: p}}>
      {children}
    </AbsoluteFill>
  );
};

const liquid = {component: LiquidPresentation, props: {}};
const T = 18; // transition length in frames

// Scene durations and their start frames (start = prev start + prev duration - T)
// Intro 150 @0 · Bar 240 @132 · Mobile 210 @354 · Patitas 180 @546 · Features 150 @708 · Process 150 @840 · Outro 180 @972 → total 1152

export const GigVideo: React.FC = () => {
  return (
    <AbsoluteFill style={{background: '#07071a'}}>
      <TransitionSeries>
        <TransitionSeries.Sequence name="Intro" durationInFrames={150}>
          <Intro offset={0} />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition presentation={liquid} timing={linearTiming({durationInFrames: T})} />
        <TransitionSeries.Sequence name="Bar Ribera" durationInFrames={240}>
          <Showcase
            offset={132}
            side="left"
            kicker="Restaurant website"
            title="Bar Ribera"
            text="Photo menu, daily specials, opening hours and a one-tap booking button."
            pills={['Photo menu', 'Table bookings', 'Mobile-first']}
            src="bar-desk.png"
            url="bar-ribera-demo.netlify.app"
            range={4006}
          />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition presentation={liquid} timing={linearTiming({durationInFrames: T})} />
        <TransitionSeries.Sequence name="Mobile" durationInFrames={210}>
          <Mobile offset={354} />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition presentation={liquid} timing={linearTiming({durationInFrames: T})} />
        <TransitionSeries.Sequence name="Patitas" durationInFrames={180}>
          <Showcase
            offset={546}
            side="right"
            kicker="Landing page"
            title="Patitas"
            text="A booking landing for a dog-walking service, with pricing, reviews and a contact form."
            pills={['Booking form', 'Pricing plans', 'Reviews']}
            src="patitas-desk.png"
            url="patitas-paseos-demo.netlify.app"
            range={3453}
          />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition presentation={liquid} timing={linearTiming({durationInFrames: T})} />
        <TransitionSeries.Sequence name="Features" durationInFrames={150}>
          <Features offset={708} />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition presentation={liquid} timing={linearTiming({durationInFrames: T})} />
        <TransitionSeries.Sequence name="Process" durationInFrames={150}>
          <Process offset={840} />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition presentation={liquid} timing={linearTiming({durationInFrames: T})} />
        <TransitionSeries.Sequence name="Outro" durationInFrames={180}>
          <Outro offset={972} />
        </TransitionSeries.Sequence>
      </TransitionSeries>

      <Audio
        src={staticFile('music.wav')}
        volume={(f) => interpolate(f, [0, 20, 1100, 1152], [0, 0.9, 0.9, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'})}
      />
      {[132, 354, 546, 708, 840, 972].map((at) => (
        <Sequence key={at} from={at - 4} durationInFrames={40} layout="none" name="Whoosh">
          <Audio src={staticFile('whoosh.wav')} volume={0.22} />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
};
