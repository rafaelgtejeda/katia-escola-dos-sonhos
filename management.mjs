// Shared network-wide financial ledger; historic saves start with their actual balance.
export const CASH_CATEGORIES=Object.freeze({
 recycling:'Reciclagem',garden:'Horta',meals:'Merenda',books:'Biblioteca',lessons:'Aulas',
 staff:'Atividades da equipe',rewards:'Missões e recompensas',construction:'Construções e expansão',
 supplies:'Estoque',payroll:'Folha e substituições',improvements:'Melhorias e manutenção',bag:'Mochila',hiring:'Contratações',decor:'Decoração'
});
const METRICS=['sold','served','organized','lessons'];
const n=x=>Number.isFinite(x)&&x>=0?x:0;
const counters=s=>Object.fromEntries(METRICS.map(k=>[k,n(s[k])]));
const sane=r=>r&&Number.isInteger(r.day)&&r.day>0&&Number.isFinite(r.opening)&&r.opening>=0&&r.base&&typeof r.base==='object'&&r.categories&&typeof r.categories==='object'&&!Array.isArray(r.categories)&&Object.entries(r.categories).every(([k,v])=>Object.hasOwn(CASH_CATEGORIES,k)&&v&&Number.isFinite(v.in)&&v.in>=0&&Number.isFinite(v.out)&&v.out>=0);
export function startReport(s){
 if(!s.management||typeof s.management!=='object'||Array.isArray(s.management))s.management={};
 const m=s.management;
 if(!Array.isArray(m.history))m.history=[];
 m.history=m.history.filter(r=>sane(r)&&Number.isFinite(r.closing)&&Number.isFinite(r.income)&&Number.isFinite(r.expenses)&&r.day<s.day).slice(-7);
 if(!sane(m.current)||m.current.day!==s.day)m.current={day:s.day,opening:n(s.cash),base:counters(s),categories:{}};
 return m.current;
}
export function changeCash(s,delta,category){
 if(!Number.isFinite(delta)||!Object.hasOwn(CASH_CATEGORIES,category))throw new TypeError('Movimento financeiro inválido');
 if(!delta)return 0;
 const r=startReport(s),v=r.categories[category]??={in:0,out:0};
 if(delta>0)v.in+=delta;else v.out-=delta;
 s.cash+=delta;return delta;
}
export function currentReport(s){
 const r=startReport(s),entries=Object.entries(r.categories).filter(([k])=>Object.hasOwn(CASH_CATEGORIES,k));
 const income=entries.reduce((a,[,v])=>a+v.in,0),expenses=entries.reduce((a,[,v])=>a+v.out,0);
 return {...r,closing:n(s.cash),income,expenses,activity:Object.fromEntries(METRICS.map(k=>[k,Math.max(0,n(s[k])-n(r.base[k]))]))};
}
export function closeReport(s){
 const r=currentReport(s);
 s.management.history=[...s.management.history.filter(v=>v.day!==r.day),JSON.parse(JSON.stringify(r))].slice(-7);
 return r;
}
