export const GAME_VERSION='10.0.0-beta.17';
export const RELEASE_DESCRIPTION='NPCs ilustrados, alunos com rotinas na quadra, parquinho, salas e TaquaCity; atividades visíveis e horários integrados.';

// Releases use major.minor.patch and optional numbered alpha/beta/rc channels.
// Invalid metadata and older builds must never prompt a downgrade.
export function isNewerVersion(candidate,current){
 const parse=value=>{
  if(typeof value!=='string')return null;
  const m=/^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-(alpha|beta|rc)\.(0|[1-9]\d*))?$/.exec(value);
  if(!m)return null;
  const parts=[+m[1],+m[2],+m[3],{alpha:0,beta:1,rc:2}[m[4]]??3,+(m[5]||0)];
  return parts.every(Number.isSafeInteger)?parts:null
 };
 const a=parse(candidate),b=parse(current);if(!a||!b)return false;
 for(let i=0;i<a.length;i++)if(a[i]!==b[i])return a[i]>b[i];
 return false
}
