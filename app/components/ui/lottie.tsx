'use client';

import React from 'react';
import LottiePlayer from 'react-lottie-player';

interface LottieProps {
  animationData: any;
  loop?: boolean;
  play?: boolean;
  style?: React.CSSProperties;
}

export const Lottie: React.FC<LottieProps> = ({ animationData, loop = true, play = true, style }) => {
  return (
    <LottiePlayer
      loop={loop}
      play={play}
      animationData={animationData}
      style={style}
    />
  );
};
