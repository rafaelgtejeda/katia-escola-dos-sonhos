// The overview uses the same geometry and interaction nodes as the live scene.
const esc=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function mapHTML(world,p,s,lockLevel,angle=0,targetId=null,route=[]){
 const {w,d}=world.bounds,inside=world.area!=='campus'&&world.area!=='city',mesh=world.mesh;
 const point=(x,z)=>'left:'+x/w*100+'%;top:'+z/d*100+'%';
 const rect=(b,cls)=>'<i aria-hidden="true" class="plan-shape '+cls+'" style="'+point(b.x-b.w/2,b.z-b.d/2)+';width:'+b.w/w*100+'%;height:'+b.d/d*100+'%"></i>';
 const surfaces=(mesh.mapSurfaces||[]).map(b=>rect(b,'plan-'+b.type)).join('');
 const blocks=world.blocks.filter(b=>!b.mapHidden).map(b=>rect(b,inside?'plan-furniture':b.w<.75&&b.d<.75?'plan-greenery':'plan-obstacle')).join('');
 const buildings=(mesh.mapBuildings||[]).map(b=>rect(b,'plan-building')).join('');
 const sites=(mesh.mapSites||[]).map(b=>rect(b,'plan-'+b.type)).join('');
 const transit=world.busStop?rect(world.busStop.footprint,'plan-transit'):'';
 const named=(mesh.mapSites||[]).map(b=>'<span class="plan-site-name" style="'+point(b.x,b.z)+'">'+esc(({library:'Biblioteca',garden:'Horta',court:'Quadra',lab:'Laboratório',canteen:'Refeitório'})[b.id]||b.label)+'</span>').join('');
 const pathDots=[];let from=p;for(const to of route){let d=Math.hypot(to.x-from.x,to.z-from.z);for(let i=.4;i<d;i+=.55)pathDots.push('<i aria-hidden="true" class="plan-route" style="'+point(from.x+(to.x-from.x)*i/d,from.z+(to.z-from.z)*i/d)+'"></i>');from=to}
 const nodes=world.nodes.map(n=>{
  const locked=s.level<lockLevel(n),construction=n.kind==='build';
  return '<button class="map-point plan-pin '+(locked?'map-locked ':construction?'plan-build ':'')+(n.id===targetId?'plan-target ':'')+(n.id===world.busStop?.id?'plan-transit-pin ':'')+'" style="'+point(n.x,n.z)+'" data-act="local:'+esc(n.id)+'" title="'+esc(n.label)+'" aria-label="Ir para '+esc(n.label)+'">'+(locked?'🔒':esc(n.icon))+'</button>';
 }).join('');
 return '<div class="plan-heading"><div><strong>'+esc(world.title)+'</strong><small>'+ (inside?'Planta do ambiente':world.area==='city'?'Vista de cima de TaquaCity':'Vista de cima do campus')+'</small></div><div class="plan-controls"><button class="plan-zoom" data-act="mapZoom" aria-label="Ampliar ou reduzir mapa">＋</button><span class="plan-north" aria-label="Norte">↑ N</span></div></div><div class="plan-scroll"><div class="mini-map local-plan '+(inside?'plan-interior':'plan-campus')+'" style="aspect-ratio:'+w+'/'+d+'">'+surfaces+blocks+buildings+sites+transit+named+pathDots.join('')+nodes+'<span class="map-player plan-katia" style="'+point(p.x,p.z)+'" title="Kátia, sua posição"><i style="transform:rotate('+Math.round(angle*180/Math.PI+180)+'deg)">▲</i>K</span></div></div><div class="plan-key"><span><i class="key-player"></i> Kátia</span><span><i class="key-path"></i> '+(inside?'Área livre':'Caminhos')+'</span><span><i class="key-building"></i> '+(inside?'Móveis':'Prédios')+'</span><span>🔒 Bloqueado</span>'+(world.busStop?'<span>🚌 Ponto de ônibus</span>':'')+(world.area==='city'?'<span><i class="key-crosswalk"></i> Faixa de pedestres</span>':'')+'</div><p class="plan-help">'+(targetId?'O ponto destacado indica o próximo destino da missão. ':'')+'Toque em um ícone para ir até o ponto de interação. Deslize o mapa se necessário.</p>';
}
