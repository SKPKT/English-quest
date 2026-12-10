// Standalone adapter. The host game owns position, collision, profile and camera.
export const SPEC = Object.freeze({frame:128, anchorX:64, anchorY:118, fps:8, rows:Object.freeze({down:0,left:1,right:2,up:3}), walk:Object.freeze([1,2,3,0])});
export function directionFromDelta(dx,dy,last='down') {
  if (Math.hypot(dx,dy)<0.0001) return last;
  return Math.abs(dx)>Math.abs(dy)?(dx<0?'left':'right'):(dy<0?'up':'down');
}
export function frameRect(direction='down',moving=false,elapsedMs=0) {
  const row=SPEC.rows[direction]??0;
  const index=moving?SPEC.walk[Math.floor(Math.max(0,elapsedMs)*SPEC.fps/1000)%SPEC.walk.length]:0;
  return {x:index*128,y:row*128,w:128,h:128};
}
export async function loadAvatar(id,base='assets/characters/') {
  if(!['leo','luna'].includes(id)) throw new Error('Unknown avatar');
  const image=new Image(); image.src=base+id+'/spritesheet.png'; await image.decode();
  if(image.naturalWidth!==512||image.naturalHeight!==512) throw new Error('Invalid sprite atlas dimensions');
  return image;
}
export function drawAvatar(ctx,image,groundX,groundY,{direction='down',moving=false,elapsedMs=0,scale=1}={}) {
  const r=frameRect(direction,moving,elapsedMs);ctx.save();ctx.imageSmoothingEnabled=false;
  ctx.drawImage(image,r.x,r.y,r.w,r.h,groundX-SPEC.anchorX*scale,groundY-SPEC.anchorY*scale,128*scale,128*scale);ctx.restore();
}
// DOM alternative: use a dedicated sprite layer inside the existing avatar element.
// Parent positions the ground point. Do not attach this transform to the world/camera container.
export function renderDomSprite(el,imageUrl,{direction='down',moving=false,elapsedMs=0,scale=1}={}) {
  const r=frameRect(direction,moving,elapsedMs);
  Object.assign(el.style,{position:'absolute',left:(-64*scale)+'px',top:(-118*scale)+'px',width:(128*scale)+'px',height:(128*scale)+'px',backgroundImage:`url("${imageUrl}")`,backgroundRepeat:'no-repeat',backgroundSize:`${512*scale}px ${512*scale}px`,backgroundPosition:`${-r.x*scale}px ${-r.y*scale}px`,imageRendering:'pixelated',pointerEvents:'none'});
}
