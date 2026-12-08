import React from 'react';
import {AbsoluteFill,Audio,staticFile,useCurrentFrame} from 'remotion';
import {timeline} from './timeline';
import {graphicsFrame} from './graphics/render.mjs';
// Single mastered track already contains VO, score, SFX and ambience. No doubled VO.
export const AudioLab:React.FC=()=>{const f=useCurrentFrame();return <AbsoluteFill><Audio src={staticFile('audio/master-P07.wav')}/><div style={{width:'100%',height:'100%'}} dangerouslySetInnerHTML={{__html:graphicsFrame(timeline,f)}}/></AbsoluteFill>};
