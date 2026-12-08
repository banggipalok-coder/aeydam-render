import React from 'react';
import {AbsoluteFill,Audio,staticFile,useCurrentFrame} from 'remotion';
import {timeline} from './timeline';
import {graphicsFrame} from './graphics/render.mjs';
export const GraphicsLab:React.FC=()=>{const f=useCurrentFrame();return <AbsoluteFill><Audio src={staticFile('audio/voice-original.wav')}/><div style={{width:'100%',height:'100%'}} dangerouslySetInnerHTML={{__html:graphicsFrame(timeline,f)}}/></AbsoluteFill>};
