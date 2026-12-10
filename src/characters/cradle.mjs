// Shared bundle coordinate system. Stage coordinates, angle in degrees.
const rotate=([x,y],angle)=>{let r=angle*Math.PI/180;return [x*Math.cos(r)-y*Math.sin(r),x*Math.sin(r)+y*Math.cos(r)];};
export const WRISTS=[[-66,38],[57,43]];
export function bundlePoint(b,p){let q=rotate(p,b.angle||0);return [b.center[0]+q[0]*b.scale,b.center[1]+q[1]*b.scale];}
export const cradleTargets=b=>WRISTS.map(p=>bundlePoint(b,p));
export function carryBundle(a,phase=0){const bob=2.4*Math.sin(phase*2*Math.PI);return {center:[a.x+(a.hip[0]+12*a.facing)*a.scale,a.y+(a.hip[1]-108+bob)*a.scale],scale:a.scale,angle:-7+2*Math.sin(phase*2*Math.PI)};}
