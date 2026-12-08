import React from 'react';
import {AbsoluteFill,Audio,staticFile,useCurrentFrame} from 'remotion';
import {timeline} from './timeline';
import {frameState,stageSVG} from './characters/choreography.mjs';
export const CharacterLab:React.FC=()=>{const f=useCurrentFrame();return <AbsoluteFill><Audio src={staticFile('audio/voice-original.wav')}/><div style={{width:'100%',height:'100%'}} dangerouslySetInnerHTML={{__html:stageSVG(frameState(timeline,f))}}/></AbsoluteFill>};
