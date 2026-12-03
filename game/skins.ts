import {useEffect,useSyncExternalStore} from 'react';
export type Skin={avatar:string;color:string};
export const COLORS=[{id:'mint',name:'Menthe',hex:'#7EE6C4'},{id:'pink',name:'Rose',hex:'#FF8BCB'},{id:'gold',name:'Or',hex:'#FFD17D'},{id:'blue',name:'Azur',hex:'#80BFFF'},{id:'violet',name:'Violet',hex:'#BF9AFF'},{id:'coral',name:'Corail',hex:'#FF927F'}];
// Every sprite has its own silhouette. 1 = outfit, 2 = light, 3 = dark, 4 = skin.
export const AVATARS=[
 {id:'robot',name:'Robot',art:['000001100000','000002200000','001111111100','012222222210','012332233210','012222222210','011222222110','001133331100','000111111000','011111111110','012111111210','011011110110']},
 {id:'ninja',name:'Ninja',art:['000111111000','001111111100','011111111110','011444444110','011434434110','011111111111','001111111001','000111111000','001113311100','011113311110','011113311110','000110011000']},
 {id:'fox',name:'Renard',art:['010000000010','012000000210','011200002110','011111111110','011111111110','011311113110','011422224110','001222222100','000223322000','000122221000','001111111100','001110011100']},
 {id:'cat',name:'Chat',art:['011000000110','012100001210','012111111210','011111111110','011311113110','011211112110','022223322220','001222222100','000111111000','000111111010','001111111110','001110011100']},
 {id:'ghost',name:'Fantôme',art:['000011110000','000111111000','001111111100','011111111110','011331133110','011331133110','011111111110','011113311110','011111111110','011111111110','011011011010','010001001000']},
 {id:'wizard',name:'Mage',art:['000001000000','000011100000','000112110000','000111111000','001111211100','011111111110','000443344000','000244442000','000222222000','001122221100','011112211110','011111111110']},
 {id:'pirate',name:'Pirate',art:['000111111000','001112211100','011113311110','011111111110','001444444100','001433434100','001444444100','000443344000','000111111000','001121121100','011121121110','011110011110']},
 {id:'cowboy',name:'Cow-boy',art:['000111111000','000111111000','000133331000','011111111110','000444444000','000434434000','000444444000','000443344000','001114411100','011121121110','011121121110','000110011000']},
 {id:'alien',name:'Alien',art:['001000000100','000100001000','000111111000','001111111100','011111111110','013311113310','011331133110','001111111100','000113311000','000111111000','001211112100','001110011100']},
 {id:'knight',name:'Chevalier',art:['000011110000','000122221000','001222222100','001111111100','001323323100','001222222100','001222222100','000222222000','001121121100','012221122210','012111111210','001110011100']},
 {id:'astronaut',name:'Astronaute',art:['000111111000','001222222100','012333333210','012338833210','012338333210','012333333210','001222222100','000111111000','001222222100','012221122210','012222222210','001220022100']},
 {id:'dragon',name:'Dragon',art:['001000000100','001100001100','001211112100','011111111110','011311113110','011112211110','001122221100','000223322000','010122221010','011112211110','001111111100','001110011100']},
];
export const DEFAULT_SKIN:Skin={avatar:'robot',color:'mint'};
export function normalizeSkin(value:unknown):Skin {const s=value as Skin|undefined;return {avatar:AVATARS.some(a=>a.id===s?.avatar)?s!.avatar:DEFAULT_SKIN.avatar,color:COLORS.some(c=>c.id===s?.color)?s!.color:DEFAULT_SKIN.color}}
let current=DEFAULT_SKIN,loaded=false;const listeners=new Set<()=>void>();
export function getSkin(){if(!loaded){loaded=true;try{if(typeof window!=='undefined')current=normalizeSkin(JSON.parse(window.localStorage.getItem('arcade.skin')||'null'))}catch{}}return current}
export function saveSkin(value:Skin){current=normalizeSkin(value);loaded=true;try{if(typeof window!=='undefined')window.localStorage.setItem('arcade.skin',JSON.stringify(current))}catch{}listeners.forEach(fn=>fn())}
const subscribe=(fn:()=>void)=>{listeners.add(fn);return()=>{listeners.delete(fn)}};
export function useSkin(){const skin=useSyncExternalStore(subscribe,()=>current,()=>DEFAULT_SKIN);useEffect(()=>{getSkin();listeners.forEach(fn=>fn())},[]);return skin}
