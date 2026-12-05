import {WORD_SET} from './words.js';
import {createOrders,activateOrders,expireOrders,orderMatches} from './orders.js';
export const TIERS=['Dagger','Sword','Shield','Helm','Crown'];
export const VALUES=[12,24,42,68,110];
export function itemTier(length){return TIERS[Math.min(4,Math.max(0,length-3))];}
export function rackContains(rack,word){const pool=[...rack];for(const c of word){const i=pool.indexOf(c);if(i<0)return false;pool.splice(i,1);}return true;}
export class ForgeGame {
 constructor(){this.day=1;this.gold=0;this.dayGold=0;this.heat=0;this.cooldown=0;this.combo=0;this.bestCombo=0;this.missed=0;this.history=[];this.used=new Set();this.bestWord='';this.screen='title';this.paused=false;this.startDay();this.screen='title';}
 startDay(){this.orders=createOrders(this.day);activateOrders(this.orders);this.dayStartGold=this.gold;this.heat=0;this.cooldown=0;this.reshuffles=1;this.screen='forge';this.newRack();}
 newRack(){const target=(this.day===1?this.orders.find(o=>o.status==='active'&&o.word==='painter'):null)||this.orders.find(o=>o.status==='active');if(!target)return;let seed=target.word;if(this.used.has(seed))seed=[...WORD_SET].find(w=>!this.used.has(w)&&orderMatches(target,w))||seed; if(this.day===1 && this.history.length===0)seed='painter';const letters=(seed+'esatoin').slice(0,7).split('');this.rack=letters.map((_,i)=>letters[(i*3)%7]);}
 hint(){return [...WORD_SET].find(w=>!this.used.has(w)&&rackContains(this.rack,w)&&this.orders.some(o=>orderMatches(o,w)));}
 reshuffle(){if(this.screen!=='forge'||this.paused||!this.reshuffles)return false;this.reshuffles--;const possible=[...WORD_SET].filter(w=>!this.used.has(w)&&this.orders.some(o=>orderMatches(o,w)));const seed=possible.find(w=>w.length===7)||possible[0];if(seed)this.rack=(seed+'earston').slice(0,7).split('').reverse();return true;}
 forge(raw){const word=raw.toLowerCase();const fail=message=>({ok:false,message});if(this.screen!=='forge'||this.paused)return fail('The forge is paused');if(this.cooldown>0)return fail(`Too hot — cooling for ${Math.ceil(this.cooldown)}s`);if(word.length<3)return fail('Use at least 3 letters');if(!WORD_SET.has(word))return fail('Not a word — try again');if(!rackContains(this.rack,word))return fail('Use only the letters on your anvil');if(this.used.has(word))return fail('Already forged — try a fresh word');
 this.used.add(word);this.combo++;this.bestCombo=Math.max(this.combo,this.bestCombo);const multiplier=Math.min(5,this.combo);const order=this.orders.find(o=>orderMatches(o,word));const base=VALUES[Math.min(4,word.length-3)];const gold=(base+(order?word.length*5:0))*multiplier;this.gold+=gold;this.dayGold=this.gold-this.dayStartGold;this.heat=Math.min(100,this.heat+18+word.length*4);if(this.heat>=100)this.cooldown=10;
 if(word.length>this.bestWord.length)this.bestWord=word;const result={ok:true,word,tier:itemTier(word.length),gold,multiplier,fulfilled:!!order};this.history.push(result);if(order){order.status='fulfilled';activateOrders(this.orders);}this.newRack();this.checkDay();return result;}
 tick(seconds){if(this.screen!=='forge'||this.paused)return [];const wasCooling=this.cooldown>0;this.cooldown=Math.max(0,this.cooldown-seconds);this.heat=Math.max(0,this.heat-seconds*(wasCooling?10:3));const expired=expireOrders(this.orders,seconds);if(expired.length){this.missed+=expired.length;this.combo=0;activateOrders(this.orders);this.newRack();if(this.missed>=3)this.screen='defeat';else this.checkDay();}return expired;}
 checkDay(){if(this.screen==='defeat')return;if(this.orders.every(o=>['fulfilled','expired'].includes(o.status)))this.screen=this.day===3?'victory':'day-complete';}
 nextDay(){if(this.screen==='day-complete'){this.day++;this.startDay();}}
}
