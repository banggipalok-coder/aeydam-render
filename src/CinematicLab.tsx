import React from 'react';
import {AbsoluteFill,Audio,staticFile,useCurrentFrame} from 'remotion';
import {timeline} from './timeline';
import {animationState,cinematicSVG} from './cinematic/render.mjs';
export const CinematicLab:React.FC=()=>{const f=useCurrentFrame();return <AbsoluteFill><Audio src={staticFile('audio/voice-original.wav')}/><div style={{width:'100%',height:'100%'}} dangerouslySetInnerHTML={{__html:cinematicSVG(animationState(timeline,f))}}/></AbsoluteFill>};
