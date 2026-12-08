import React from 'react';
import {AbsoluteFill, Audio, staticFile, useCurrentFrame} from 'remotion';
import {timeline} from './timeline';
import {animationState,animatedSVG} from './animation/world.mjs';
export const AnimationLab:React.FC=()=>{const f=useCurrentFrame();return <AbsoluteFill><Audio src={staticFile('audio/voice-original.wav')}/><div style={{width:'100%',height:'100%'}} dangerouslySetInnerHTML={{__html:animatedSVG(animationState(timeline,f))}}/></AbsoluteFill>};
