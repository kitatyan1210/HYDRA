mergeInto(LibraryManager.library,{
 HydraKit:function(){
   var kit=new URLSearchParams(location.search).get('kit');
   return window.parent!==window && kit!==null && /^\d+$/.test(kit) && +kit<128 ? +kit : -1;
 },
 HydraResult:function(win,damage){
   window.parent.postMessage({type:'hydra-result',win:!!win,damage:damage},location.origin);
 }
});
