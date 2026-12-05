import React from 'react';
import {Composition} from 'remotion';
import {GigVideo} from './GigVideo';

export const RemotionRoot: React.FC = () => (
  <>
    <Composition id="GigVideo" component={GigVideo} durationInFrames={1152} fps={30} width={1920} height={1080} />
  </>
);
