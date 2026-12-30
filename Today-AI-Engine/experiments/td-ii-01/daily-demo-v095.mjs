/** Two closed fictional days. No actual date, personal answer, event or persistence. */
export function createDailyDemo(){
 let day=1, entries=[false,false];
 function view(){
  const count=entries.filter(Boolean).length;
  return Object.freeze({syntheticOnly:true,day,count,recorded:entries[day-1],canAdvance:day===1,
   status:entries[day-1]?'recorded':day===2&&!entries[0]?'optional-return':'empty'});
 }
 function dispatch(action){
  switch(action){
   case 'record':entries[day-1]=true;break;
   case 'undo':entries[day-1]=false;break;
   case 'next':if(day===1)day=2;break;
   case 'reset':day=1;entries=[false,false];break;
   default:throw new TypeError('Unknown fictional day control');
  }
  return view();
 }
 return Object.freeze({view,dispatch});
}
export function explainObservation(answer){
 if(answer==='together')return Object.freeze({correct:true,text:'Doğru. Bu örnek dönemde birlikte değişim görüldü; neden-sonuç kanıtlanmadı.'});
 if(answer==='cause')return Object.freeze({correct:false,text:'Birlikte değişim, tek başına neden-sonuç kanıtı değildir. Ortak etkenler incelenmedi.'});
 throw new TypeError('Unknown example answer');
}
