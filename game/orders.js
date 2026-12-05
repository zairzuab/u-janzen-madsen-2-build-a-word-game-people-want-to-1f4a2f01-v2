export const DAY_PLANS = [
  [{word:'rain',name:'The ranger',role:'A blade for the road'},{word:'paint',name:'The sentinel',role:'Guard the north gate'},{word:'painter',name:'The young queen',role:'A crown for a new reign'}],
  ['stone','planet','garden','silver','quiet'].map((word,i)=>({word,name:['The mason','The astronomer','The herbalist','The moon guard','The scribe'][i],role:i===4?'A word containing Q':'Equipment for the expedition',letter:i===4?'q':null})),
  ['cat','bread','orange','blanket','crystal','journey','lantern'].map((word,i)=>({word,name:['The scout','The baker','The orchard keeper','The traveler','The alchemist','The explorer','The lamplighter'][i],role:i===5?'A word containing J':'The final royal commission',letter:i===5?'j':null}))
];
export function createOrders(day){return DAY_PLANS[day-1].map((p,i)=>({...p,id:i,length:p.letter?null:p.word.length,status:'waiting',remaining:75+i*16,max:75+i*16}));}
export function orderMatches(order,word){return order.status==='active' && (order.letter?word.includes(order.letter):word.length===order.length);}
export function activateOrders(orders){let count=orders.filter(o=>o.status==='active').length;for(const order of orders)if(count<3 && order.status==='waiting'){order.status='active';count++;}}
export function expireOrders(orders,seconds){const expired=[];for(const o of orders)if(o.status==='active'){o.remaining=Math.max(0,o.remaining-seconds);if(!o.remaining){o.status='expired';expired.push(o);}}return expired;}
