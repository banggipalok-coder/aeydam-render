import React from 'react';
import {AbsoluteFill, Audio, staticFile, useCurrentFrame} from 'remotion';
import {timeline} from './timeline';
import {spatialState,spatialSVG} from './spatial/world.mjs';
export const SpatialLab:React.FC=()=>{const f=useCurrentFrame();return <AbsoluteFill><Audio src={staticFile('audio/voice-original.wav')}/><div style={{width:'100%',height:'100%'}} dangerouslySetInnerHTML={{__html:spatialSVG(spatialState(timeline,f))}}/></AbsoluteFill>};
