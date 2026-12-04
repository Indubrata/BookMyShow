function seatRate(show,id){
 const sport=['Cricket','Football'].includes(show.kind);
 const seat=id.slice(2);
 const multiplier=sport?(/^K[3-8]$/.test(seat)?2:seat[0]>'F'?1:1.25):[1,1.15,1.25,1.5][Number(id[0])-1];
 return Math.round(show.price*multiplier)
}
if(typeof module!=='undefined')module.exports=seatRate;
