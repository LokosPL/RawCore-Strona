// Wyłącznie dokładne nazwy rang przekazane przez uwierzytelniony Core.
export function adminRole(rank){
  if(typeof rank!=='string')return null;
  const key=rank.trim().toLowerCase().replace(/ł/g,'l').normalize('NFD').replace(/[\u0300-\u036f]/g,'');
  return key==='wlasciciel'?'Właściciel':key==='admin'?'Admin':null;
}
