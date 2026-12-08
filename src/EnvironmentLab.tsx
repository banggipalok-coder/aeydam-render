import React from 'react';
import {AbsoluteFill, Audio, staticFile, useCurrentFrame} from 'remotion';
import {timeline} from './timeline';
import {worldState,worldSVG} from './environment/world.mjs';
export const EnvironmentLab:React.FC=()=>{const f=useCurrentFrame();return <AbsoluteFill><Audio src={staticFile('audio/voice-original.wav')}/><div style={{width:'100%',height:'100%'}} dangerouslySetInnerHTML={{__html:worldSVG(worldState(timeline,f))}}/></AbsoluteFill>};
