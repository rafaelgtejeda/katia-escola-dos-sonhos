// Original character atlases with an aligned foot baseline in every cell.
// Cardinal angles use front/left/back/right; interleaved angles are diagonals.
export const APPAREL_ATLASES=Object.freeze({
 wrap:Object.freeze({file:'katia-wrap-v10.webp',rows:6}),
 summer:Object.freeze({file:'katia-summer-v10.webp',rows:6}),
 gym:Object.freeze({file:'katia-gym-v10.webp',rows:8})
});
export const SPORTSWEAR=Object.freeze({id:'gym',atlas:'gym',name:'Conjunto Movimento',desc:'Camiseta verde-menta, legging e tênis',color:'#8dd2ba'});
export function apparelFrame(kind,facing=0,pose='idle',step=0){
 const atlas=Object.hasOwn(APPAREL_ATLASES,kind)?APPAREL_ATLASES[kind]:null;if(!atlas)return null;
 const direction=((Math.floor(Number.isFinite(facing)?facing:0)%8)+8)%8;
 const gym=kind==='gym',offset=direction%2*(gym?4:3);
 const phase=((Math.floor(Number.isFinite(step)?step:0)%4)+4)%4;
 const row=offset+(pose==='walk'?[1,0,2,0][phase]:gym&&pose==='squat'?3:0);
 return {cols:4,rows:atlas.rows,col:Math.floor(direction/2),row};
}
