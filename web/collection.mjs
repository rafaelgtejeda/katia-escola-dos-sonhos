// Collection is an activity, not a side effect of passing through a resource node.
// A small settling interval prevents the last walking frame and held movement at
// an obstacle from being misinterpreted as intentional collection.
export const COLLECTION_SETTLE_SECONDS=.16;
export function collectionReady({near,walking=false,moving=false,encounter=false,stationary=0,automatic=false,holdNode=null,manual=false}){
 return near?.kind==='collect'&&!walking&&!moving&&!encounter
  && (manual||stationary>=COLLECTION_SETTLE_SECONDS&&(automatic||holdNode===near.id));
}
export function stationaryTime(previous,dt,walking,moving){
 return walking||moving?0:Math.min(COLLECTION_SETTLE_SECONDS,previous+Math.max(0,dt));
}
