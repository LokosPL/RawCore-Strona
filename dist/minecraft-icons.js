/* Przedmioty i postacie z klocków: własne ilustracje SVG do interfejsu RawCraft. */
(() => {
  let sequence=0;
  const r=(x,y,w,h,fill,extra='')=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}" ${extra}/>`;
  const p=(points,fill,extra='')=>`<polygon points="${points}" fill="${fill}" ${extra}/>`;
  const path=(d,fill,extra='')=>`<path d="${d}" fill="${fill}" ${extra}/>`;
  const g=(content,transform)=>`<g transform="${transform}">${content}</g>`;

  function draw(name) {
    // Jedna rodzina złotych symboli sekcji na stronie głównej i podstronach.
    name=({shield:'nova-crest',users:'nova-community',scroll:'nova-document',news:'nova-news',help:'nova-help',mail:'nova-mail',profile:'nova-profile',receipt:'nova-receipt',wallet:'nova-wallet'})[name]||name;
    const rendered={
      'server-stable':{cell:0,box:'163 28 337 586'},
      'shield-game':{cell:1,box:'31 66 562 552'},
      crafting:{cell:2,box:'50 0 566 604'},
      'bonus-game':{cell:3,box:'26 17 577 566'}
    }[name];
    if(rendered)return `<svg class="icon site-symbol crafted-symbol rendered-item" data-item-kind="${name}" viewBox="${rendered.box}" aria-hidden="true"><image href="assets/rawcraft-przedmioty-v1.png" x="${-(rendered.cell%2)*627}" y="${-Math.floor(rendered.cell/2)*627}" width="1254" height="1254"/></svg>`;
    const id=`rc-item-${name}-${++sequence}`;
    if(name==='discord')return `<svg class="icon discord-mark" viewBox="0 0 24 24" aria-hidden="true"><defs><mask id="${id}-eyes" maskUnits="userSpaceOnUse" x="0" y="0" width="24" height="24"><rect width="24" height="24" fill="#fff"/><g class="discord-voxel-eye discord-eye--left" fill="#000"><ellipse cx="8.2" cy="12.1" rx="1.55" ry="1.8"/></g><g class="discord-voxel-eye discord-eye--right" fill="#000"><ellipse cx="15.8" cy="12.1" rx="1.55" ry="1.8"/></g></mask></defs><path fill="currentColor" stroke="none" mask="url(#${id}-eyes)" d="M19.4 5.1c-1.4-.7-2.8-1.1-4.2-1.3l-.5 1.1a15 15 0 0 0-5.4 0l-.5-1.1c-1.4.2-2.8.6-4.2 1.3C2 9 1.3 12.7 1.5 16.4c1.7 1.3 3.4 2.1 5.1 2.6l1-1.6-1.6-.8.4-.3c3.6 1.6 7.6 1.6 11.2 0l.4.3-1.6.8 1 1.6c1.7-.5 3.4-1.3 5.1-2.6.2-3.7-.5-7.4-3.1-11.3Z"/></svg>`;
    let definitions='',part=0;
    const shade=(key,colors)=>{
      definitions+=`<linearGradient id="${id}-${key}" x2=".3" y2="1">${colors.map((color,index)=>`<stop offset="${index/(colors.length-1)}" stop-color="${color}"/>`).join('')}</linearGradient>`;
      return `url(#${id}-${key})`;
    };
    const oak=shade('oak',['#c49450','#9b6632','#825026']);
    const leather=shade('leather',['#b47c44','#89522f','#653e28']);
    const iron=shade('iron',['#f5f5dc','#bdc8be','#788d88']);
    const gold=shade('gold',name.startsWith('nova-')?['#ffdb71','#efb438','#c68221']:['#fff0a2','#edbc45','#b87623']);
    const aqua=shade('aqua',['#befff0','#4fe0cf','#169a9c']);
    const paper=shade('paper',['#fff3ce','#e7d4a4','#b9a279']);
    const skin=shade('skin',['#e5b584','#ca8f5f','#ad7049']);
    const grass=shade('grass',['#9abf47','#6a9e33','#477c2f']);
    const blue=shade('blue',['#53b5b7','#29898f','#22616c']);
    const emerald=shade('emerald',['#b3f695','#4ac66e','#208d58']);
    // Granularna faktura pozostaje wewnątrz płaszczyzny; nie zmienia ostrego obrysu bryły.
    const texture=(shape,color,seed=1)=>{
      const clip=`${id}-surface-${++part}`;definitions+=`<clipPath id="${clip}">${shape}</clipPath>`;
      let cells='';for(let i=0;i<26;i++){
        const x=(i*31+seed*13)%122,y=(i*47+seed*19)%120;
        cells+=r(x,y,3+(i%3)*3,2+(i%2)*3,color,`opacity="${.06+(i%4)*.025}"`);
      }
      return `<g clip-path="url(#${clip})">${cells}</g>`;
    };
    const cube=(x,y,w,h,d,front,top,right,grain=false)=>{
      const face=r(x,y,w,h,front);
      return p(`${x},${y} ${x+d},${y-d} ${x+w+d},${y-d} ${x+w},${y}`,top)+
        p(`${x+w},${y} ${x+w+d},${y-d} ${x+w+d},${y+h-d} ${x+w},${y+h}`,right)+face+
        (grain?texture(face,'#fff1bf',part+2):'')+
        path(`M${x} ${y}h${w}v${h}`,'none','stroke="#211c18" stroke-opacity=".28" stroke-width="1.2"')+
        path(`M${x} ${y}h${w}l${d}-${d}`,'none','stroke="#fff9d5" stroke-opacity=".45" stroke-width="1"');
    };
    const gem=(x,y,s=1)=>g(
      p('27,3 61,3 78,22 70,44 44,76 14,43 6,22','#15554f')+
      p('29,7 59,7 73,23 65,43 44,70 19,41 11,23',aqua)+
      p('29,7 23,24 11,23','#84f5d6')+p('29,7 49,7 55,24 23,24','#c5fff0')+
      p('49,7 59,7 73,23 55,24','#38bbbc')+p('11,23 23,24 44,70 19,41','#299b99')+
      p('23,24 55,24 44,70','#71ead6')+p('55,24 73,23 65,43 44,70','#158b91')+
      p('26,27 40,57 45,29','#b9ffe6','opacity=".6"')+
      path('M29 8 23 24h32L49 8M11 23h12l21 46 11-45 18-1','none','stroke="#d3fff0" stroke-width="1.2" stroke-opacity=".65"'),`translate(${x} ${y}) scale(${s})`);
    const ingot=(x,y,s=1)=>g(
      p('8,15 25,3 67,3 81,19 74,32 16,32','#75491e')+
      p('9,16 26,5 66,5 77,18 62,24 20,24','#fff0a0')+
      p('9,16 20,24 62,24 62,30 17,30','#d79a2d')+
      p('62,24 77,18 73,29 62,30','#ad7324')+
      p('26,7 64,7 71,16 59,20 25,20 16,15',gold)+
      path('m27 9 31 0m-33 4h11','none','stroke="#fff8c6" stroke-width="1.4"')+
      r(32,18,10,1,'#a9752b','opacity=".45"'),`translate(${x} ${y}) scale(${s})`);
    const head=(x,y,s=1,hair='#59402d',shirt=blue)=>g(
      cube(11,59,58,34,10,shirt,'#6dc4bd','#175763',true)+
      r(30,56,19,9,skin)+r(35,63,10,5,'#b57d53')+
      cube(20,17,40,38,12,skin,'#806044','#8e5839',true)+
      r(20,17,40,11,hair)+r(20,25,7,11,hair)+r(53,25,7,7,hair)+
      p('60,17 72,5 72,25 60,36',hair)+
      p('20,17 32,5 72,5 60,17','#735036')+
      r(24,19,11,3,'#8f6440','opacity=".65"')+r(43,21,12,3,'#3c2b23','opacity=".4"')+
      r(26,34,11,6,'#f8f1df')+r(45,34,11,6,'#f8f1df')+
      r(31,34,5,6,'#477f95')+r(45,34,5,6,'#477f95')+
      r(37,40,8,5,'#b67548')+r(30,46,19,6,'#76503a')+
      r(36,46,7,3,'#d79868')+r(20,75,5,14,'#55b3ac','opacity=".45"')+
      r(55,74,7,16,'#155b68','opacity=".45"')+
      path('M14 92h53','none','stroke="#153d46" stroke-width="2"'),`translate(${x} ${y}) scale(${s})`);
    const chest=()=>{
      const front=r(14,46,74,55,oak);
      return cube(14,46,74,55,24,oak,'#d4a461','#633d22',true)+
        texture(p('88,46 112,22 112,77 88,101','#633d22'),'#dbac6b',4)+
        p('14,46 38,22 112,22 88,46','#d7a765')+
        p('20,41 40,26 105,26 85,41','#ba8343')+
        path('M33 32h65M27 37h65M88 57l23-23m-23 39 23-23m-23 40 23-23M17 66h68M17 83h68','none','stroke="#59391f" stroke-width="2" stroke-opacity=".6"')+
        r(14,46,74,7,'#49301d')+p('88,46 112,22 112,29 88,53','#38271c')+
        r(16,49,5,51,iron)+r(80,49,7,51,iron)+r(16,94,70,6,iron)+
        p('16,46 40,22 46,22 22,46',iron)+p('79,46 103,22 110,22 86,46',iron)+
        p('106,32 112,27 112,77 106,83','#8d9c91')+
        r(45,46,18,28,'#453c27')+r(47,47,14,24,iron)+r(50,50,7,8,'#f2f0cf')+
        r(52,59,5,8,'#6b735e')+r(17,51,2,39,'#f3f3d7','opacity=".7"')+
        r(24,58,11,3,'#e8b772','opacity=".5"')+r(61,80,13,3,'#784b27','opacity=".6"');
    };
    const book=(question=false)=>{
      const cover=question?'#356f64':'#9c493c';
      return p('19,25 42,10 105,24 105,96 81,114 19,97','#2e2623')+
        p('24,30 44,16 101,28 81,43',paper)+
        p('81,43 101,28 101,93 81,108','#c9bb94')+
        path('m85 46 12-9m-12 19 12-9m-12 19 12-9m-12 19 12-9m-12 19 12-9','none','stroke="#8d876b" stroke-width="1"')+
        p('19,25 40,11 102,24 81,39',cover)+
        p('19,25 81,39 81,111 19,97',cover)+
        p('19,25 30,28 30,100 19,97','#593c2b')+
        p('22,30 27,31 27,95 22,94','#bc8b55')+
        p('33,34 75,43 75,102 33,93','#301f20','opacity=".35"')+
        path('m35 37 37 8v53l-37-8z','none','stroke="#ebca84" stroke-width="1.5"')+
        r(21,43,8,5,gold)+r(21,78,8,5,gold)+
        (question?
          path('M43 53v-5h16v5h6v13h-6v6h-7v9h-6V68h7v-6h6v-8H43zM46 87h7v7h-7z',gold):
          path('m42 49 23 5v4l-23-5zm0 12 23 5v4l-23-5zm0 12 17 4v4l-17-4z',paper))+
        p('59,105 68,107 68,120 63,115 59,117','#bd8f44')+
        path('m20 25 60 14 23-15','none','stroke="#f4c98d" stroke-width="1" stroke-opacity=".6"');
    };
    const wallet=()=>{
      const stack=(x,y)=>g(
        p('4,9 16,2 48,2 60,9 60,20 48,27 16,27 4,20','#785020')+
        p('6,10 18,4 47,4 58,10 47,17 18,17',gold)+
        p('6,10 18,17 47,17 58,10 58,18 47,24 18,24 6,18','#cc902b')+
        path('M19 18v5m9-5v5m10-5v5m9-6v5','none','stroke="#f3ca67" stroke-width="1.5"')+
        path('m12 9 8-3h24l8 3-8 4H20z','none','stroke="#fff1af" stroke-width="1.5"'),`translate(${x} ${y})`);
      return stack(54,82)+stack(54,69)+stack(54,56)+
        p('24,41 50,41 69,60 69,94 50,113 24,113 5,94 5,60','#60431e')+
        p('50,41 76,53 76,91 57,113 50,113 69,94 69,60','#a46a23')+
        p('25,39 49,39 67,57 67,91 49,109 25,109 8,91 8,57',gold)+
        p('27,47 46,47 59,60 59,88 46,101 28,101 16,88 16,60','#9b6724')+
        p('29,51 44,51 55,62 55,86 44,97 30,97 20,86 20,62',gold)+
        path('M26 40h22M10 59v30m20 13h15','none','stroke="#fff4bd" stroke-width="2"')+
        p('36,62 47,74 36,86 25,74','#b57a28')+
        p('36,64 43,74 36,81 30,74','#ffe392')+
        path('M84 8h16v18h18v17h-18v18H83V43H65V26h19z','#234b36')+
        path('M86 6h13v18h18v14H99v18H85V38H67V24h19z',emerald)+
        path('M86 7h12v4h-8v17H71v10h-4V24h19z','#d4f9aa')+
        path('M99 38h18v4h-14v17H85v-4h14z','#287447');
    };
    const coin=()=>
      p('35,10 80,10 109,39 109,79 80,108 35,108 8,79 8,39','#654321')+
      p('40,8 82,8 109,35 109,76 82,103 40,103 13,76 13,35',gold)+
      p('82,8 116,27 116,76 89,109 82,103 109,76 109,35','#ac7224')+
      p('40,17 77,17 99,39 99,71 77,94 44,94 22,72 22,39','#956123')+
      p('43,21 75,21 95,41 95,69 75,89 46,89 27,70 27,41',gold)+
      path('M69 31h9L44 81h-9z','#a97528')+
      path('M37 30h16v18H37zm5 5v8h6v-8zM68 65h16v18H68zm5 5v8h6v-8z','#9d6825','fill-rule="evenodd"')+
      path('M38 30h14v3H41v12h-3zM69 65h14v3H72v12h-3z','#fff2aa')+
      path('M40 9h40M16 37v34m28 21h30','none','stroke="#fff5b6" stroke-width="2"');
    const shield=()=>{
      const face=p('24,16 80,16 80,78 52,111 24,78',oak);
      return p('19,12 84,12 95,3 95,76 63,117 52,123 19,85','#2c302d')+
        p('84,12 95,3 95,76 63,117 52,123 84,84','#65716b')+
        p('19,12 84,12 84,83 52,121 19,84',iron)+
        face+texture(face,'#fce1af',6)+
        path('M25 34h54M25 53h54M25 72h54M39 19v73M64 19v73','none','stroke="#5a3d26" stroke-width="1.6" stroke-opacity=".65"')+
        p('19,12 84,12 95,3 30,3','#eff1d6')+
        p('48,17 56,17 56,106 52,111 48,106','#b8c6bb')+
        p('26,45 77,45 77,53 26,53',iron)+
        p('51,35 65,48 52,63 39,49','#3f624a')+
        p('51,39 61,48 52,59 43,49',emerald)+
        r(25,19,4,4,'#eff6dc')+r(74,19,4,4,'#eff6dc')+
        r(25,74,4,4,'#536d62')+r(74,74,4,4,'#536d62')+
        path('M21 14h61v66l-30 36','none','stroke="#fff9da" stroke-width="1.2" stroke-opacity=".55"');
    };
    const icons={
      'nova-player':()=>
        '<g data-player-head>'+path('M46 13h38l6 6v32l-6 6H46l-6-6V19z','#a16d24')+
          path('M43 10h38l6 6v32l-6 6H43l-6-6V16z',gold)+
          path('M45 13h34l4 4H41z','#ffe59c')+'</g>'+
        '<g data-player-body>'+path('M25 116V91c0-35 78-35 78 0v25z','#a16d24')+
          path('M23 112V87c0-35 78-35 78 0v25z',gold)+
          path('M28 87c0-15 14-22 27-24','none','stroke="#ffe19a" stroke-width="3" stroke-linecap="round"')+'</g>',
      'nova-bonus':()=>
        path('m18 54 43-21 47 21v48l-44 23-46-23z','#9b681e')+
        path('m14 48 43-21 47 21v48l-44 23-46-23z',gold)+
        path('m14 48 46 23 44-23-44-21z','#ffe08a')+
        path('m60 71 44-23v48l-44 23z','#c38a2b')+
        path('m34 37 46 23v48l-13 7V67L22 44z','#997027')+
        path('m37 56 45-23 12 6-45 23v51l-12-6z','#a77526')+
        path('M91 6h13v14h14v13h-14v14H91V33H77V20h14z','#a36d1f')+
        path('M88 3h13v14h14v13h-14v14H88V30H74V17h14z','#ffda65')+
        path('M90 5h8v4h-8zM76 19h12v4H76z','#fff0b7'),
      'nova-document':()=>
        path('M28 12h52l23 23v80H28z','#9b681e')+path('M24 8h52l23 23v80H24z',gold)+
        path('M76 8v27h23','#ffe18a')+path('M38 50h47M38 66h47M38 82h34','none','stroke="#70541e" stroke-width="7" stroke-linecap="round"'),
      'nova-news':()=>
        path('M18 22h94v86H18z','#9f6d21')+path('M12 16h94v86H12z',gold)+
        r(23,28,70,9,'#806020')+r(23,47,29,32,'#b27f28')+r(58,47,35,6,'#806020')+r(58,60,35,6,'#806020')+r(58,73,35,6,'#806020')+r(23,87,70,5,'#806020'),
      'nova-help':()=>
        '<circle cx="64" cy="64" r="52" fill="'+gold+'"/><circle cx="64" cy="64" r="40" fill="#20271e"/>'+
        path('M49 48q0-14 16-14 18 0 18 15 0 9-12 16-8 4-8 15','none','stroke="#ffd65b" stroke-width="9" stroke-linecap="round"')+'<circle cx="63" cy="94" r="5" fill="#ffd65b"/>',
      'nova-mail':()=>
        path('M12 32h104v71H12z','#a87221')+path('M10 26h104v71H10z',gold)+
        path('m13 29 49 37 49-37M13 94l34-29m64 29L77 65','none','stroke="#886020" stroke-width="6" stroke-linejoin="round"')+
        path('M15 29h92','none','stroke="#ffe291" stroke-width="3"'),
      'nova-profile':()=>
        path('M16 21h100v90H16z','#99651e')+path('M12 17h100v90H12z',gold)+
        '<circle cx="43" cy="48" r="13" fill="#74551f"/>'+path('M23 85v-8c0-19 40-19 40 0v8z','#74551f')+
        path('M73 45h25M73 62h25M73 79h18','none','stroke="#74551f" stroke-width="7" stroke-linecap="round"'),
      'nova-receipt':()=>
        path('M26 12h75v100l-13-7-12 7-12-7-13 7-12-7-13 7z','#a57420')+
        path('M22 8h75v100l-13-7-12 7-12-7-13 7-12-7-13 7z',gold)+
        path('M37 31h46M37 47h46M37 63h31','none','stroke="#77571e" stroke-width="6" stroke-linecap="round"')+
        '<circle cx="87" cy="88" r="24" fill="#b1771c"/><circle cx="87" cy="85" r="21" fill="#ffd65f"/>'+path('m87 73 8 12-8 12-8-12z','#a7751f'),
      'nova-wallet':()=>
        path('M16 35 85 16v23h23v67H16z','#a17120')+path('M12 31 81 12v23h23v67H12z',gold)+
        path('m17 32 58-15v17H17z','#7f5d22')+path('M75 58h35v26H75z','#ffd85d')+
        '<circle cx="87" cy="71" r="5" fill="#805b1c"/>'+path('M15 39h86','none','stroke="#ffe695" stroke-width="3"'),
      'nova-pickaxe':()=>
        g(path('M58 34h14v77H58z','#9f6a24')+path('M58 34h10v75H58z',gold)+
          path('M59 39h3v66h-3z','#ffe18a')+
          g(path('M15 49 23 34 40 23 56 19h16l16 4 17 11 8 15-15-6-14-9-12-3H56l-12 3-14 9z','#a86c1d'),'translate(0 3)')+
          '<path data-pickaxe-head fill="'+gold+'" d="M15 49 23 34 40 23 56 19h16l16 4 17 11 8 15-15-6-14-9-12-3H56l-12 3-14 9z"/>'+
          path('m23 35 18-11 15-4h16l15 4 18 11','none','stroke="#ffe69c" stroke-width="2.5" stroke-linejoin="round"')+
          path('M56 28h16v18H56z','#bb8227')+path('M58 28h12v15H58z',gold)+
          path('M59 29h10v3H59z','#ffdf86'),'rotate(35 64 42)'),
      'nova-crest':()=>
        p('64,12 109,29 104,72 85,98 64,115 43,98 24,72 19,29','#a76c21')+
        p('64,8 107,25 102,68 83,94 64,111 45,94 26,68 21,25',gold)+
        p('64,23 94,35 90,64 77,84 64,95 51,84 38,64 34,35','#23261d')+
        p('64,23 64,58 37,58 34,35','#f5d474')+
        p('64,58 91,58 90,64 77,84 64,95','#d4a23d')+
        path('M64 23v72M37 58h54','none','stroke="#ad832f" stroke-width="3"')+
        p('26,28 64,13 64,18 30,32 34,64 30,62','#ffe89a'),
      'nova-cube':()=>
        path('m64 12 49 26v53l-49 25-49-25V38z','#28251a')+
        path('m64 12 49 26v53l-49 25-49-25V38zm0 12L27 43v41l37 19 37-19V43z',gold)+
        path('m20 41 44 23 44-23M64 64v46','none','stroke="#f5cb62" stroke-width="9" stroke-linejoin="round"')+
        path('m24 36 40-21 40 21','none','stroke="#ffe5a0" stroke-width="3" stroke-linejoin="round"'),
      'nova-guard':()=>path('M64 14 104 31v31c0 24-40 49-40 49S24 86 24 62V31z','#d7b963')+path('M64 24 94 37v25c0 17-30 37-30 37S34 79 34 62V37z','#21251d')+path('m45 60 13 13 24-29','none','stroke="#f4d56e" stroke-width="9" stroke-linecap="square"'),
      'nova-community':()=>
        '<g data-person="left">'+path('M8 101V85c0-24 36-24 36 0v16z','#ae7826')+
          path('M8 98V82c0-24 36-24 36 0v16z',gold)+'<circle cx="26" cy="47" r="12" fill="'+gold+'"/>'+
          path('M17 43a10 10 0 0 1 15-5','none','stroke="#ffe7a3" stroke-width="2" stroke-linecap="round"')+'</g>'+
        '<g data-person="right">'+path('M84 101V85c0-24 36-24 36 0v16z','#ae7826')+
          path('M84 98V82c0-24 36-24 36 0v16z',gold)+'<circle cx="102" cy="47" r="12" fill="'+gold+'"/>'+
          path('M93 43a10 10 0 0 1 15-5','none','stroke="#ffe7a3" stroke-width="2" stroke-linecap="round"')+'</g>'+
        '<g data-person="center">'+path('M39 110V80c0-28 50-28 50 0v30z','#a46d20')+
          path('M39 107V77c0-28 50-28 50 0v30z',gold)+'<circle cx="64" cy="34" r="16" fill="'+gold+'"/>'+
          path('M52 29a13 13 0 0 1 20-5M44 79c0-13 10-19 20-19','none','stroke="#ffe7a3" stroke-width="2.5" stroke-linecap="round"')+'</g>',
      home:()=>{
        const front=p('11,46 62,69 62,117 11,94','#88603d');
        const side=p('62,69 115,42 115,89 62,117','#573c29');
        return front+side+texture(front,'#e7bd88',2)+texture(side,'#caa473',3)+
          p('11,46 63,18 115,42 62,69',grass)+
          p('11,46 62,69 62,84 51,80 51,88 39,83 39,74 25,69 25,75 11,68','#5c9233')+
          p('62,69 115,42 115,61 106,66 106,60 96,66 96,75 83,82 83,77 72,83 72,92 62,97','#3e752d')+
          p('20,46 63,23 105,42 62,64','#85b443')+
          p('27,45 38,39 49,44 38,50','#a2c95a')+p('68,33 80,29 93,35 82,40','#71a638')+
          p('60,47 72,41 82,46 70,52','#a4c85a')+
          p('18,77 27,81 27,87 18,83','#b68c5d')+p('42,88 52,92 52,99 42,95','#ac8253')+
          p('70,99 80,94 80,102 70,107','#8b6846')+p('99,73 107,69 107,77 99,81','#91704c')+
          path('m11 46 51 23 53-27M62 69v48','none','stroke="#c6d782" stroke-width="1.1" stroke-opacity=".5"');
      },
      chest,
      scroll:()=>book(false),
      news:()=>g(book(false),'translate(-6 4) scale(.9)')+
        p('62,90 67,68 92,20 111,8 110,31 83,77','#2c4146')+
        p('67,79 72,60 96,19 107,13 105,30 80,74',paper)+
        p('74,67 96,25 102,20 81,70','#fff7dc')+
        path('m65 94 34-68','none','stroke="#d7b45e" stroke-width="3"'),
      receipt:()=>
        p('25,13 42,5 105,18 88,28',paper)+p('88,28 105,18 105,101 88,115','#aa9b78')+
        p('25,13 88,28 88,115 78,107 68,113 57,104 47,110 36,101 25,105',paper)+
        p('25,13 31,15 31,98 25,105','#fff1c9')+
        path('m38 38 36 8m-36 8 36 8m-36 8 23 5','none','stroke="#857452" stroke-width="4"')+
        g(p('91,66 104,72 109,85 104,99 91,105 78,99 73,85 78,72','#82551d')+
          p('91,69 102,75 106,85 102,96 91,102 80,96 76,85 80,75',gold)+
          p('91,75 99,85 91,95 83,85','#ac7524')+p('91,78 96,85 91,92 86,85','#ffe99d'),'translate(-4 0)'),
      help:()=>book(true),
      mail:()=>{
        const board=p('13,40 94,51 94,101 13,90',paper);
        return p('13,40 30,25 111,36 94,51',iron)+p('94,51 111,36 111,86 94,101','#94846b')+
          board+texture(board,'#b19a73',3)+
          p('17,44 54,76 90,54','#fff2ce')+
          path('m15 87 26-20m24 4 27 27M17 44l37 32 36-22','none','stroke="#b49a66" stroke-width="2"')+
          p('46,69 59,71 64,79 59,89 46,87 41,78','#734e2b')+
          p('47,72 57,73 61,79 57,86 47,84 44,78',emerald)+
          r(49,76,5,5,'#c8efa3')+
          path('M13 40 94 51l17-15','none','stroke="#ffedbb" stroke-width="1.5"');
      },
      bolt:()=>
        p('58,6 89,6 70,43 102,43 49,116 29,122 43,74 17,74','#715020')+
        p('55,5 83,5 62,43 94,43 31,116 44,69 17,69',gold)+
        p('83,5 89,6 70,43 62,43','#9f6d23')+
        p('94,43 102,43 49,116 31,116','#a36b24')+
        p('55,5 83,5 78,12 58,12 28,61 48,61 44,69 17,69','#fff3b1')+
        p('62,43 94,43 86,51 57,51','#ffdf74')+
        p('48,61 57,51 40,95 31,116 44,69','#cc8f2b')+
        r(51,26,4,9,'#fff6c5','opacity=".6"'),
      diamond:()=>gem(4,5,1.4),
      wallet,
      funds:()=>g(chest(),'translate(-2 -4) scale(.83)')+
        g(p('31,6 67,6 91,30 91,66 67,90 31,90 7,66 7,30','#805521')+
          p('34,4 66,4 89,27 89,63 66,86 34,86 11,63 11,27',gold)+
          p('37,14 62,14 79,31 79,59 62,76 37,76 21,59 21,31','#aa7528')+
          p('39,19 60,19 74,33 74,57 60,71 39,71 26,57 26,33',gold)+
          p('50,29 65,45 50,61 35,45','#ba7e28')+
          p('50,32 60,45 50,54 40,45','#fff1ac')+
          path('M34 5h31M13 29v31','none','stroke="#fff4b9" stroke-width="2"'),'translate(59 60) scale(.68)'),
      reward:coin,
      bonus:()=>ingot(4,79,1.1)+ingot(17,59,1)+
        p('74,4 95,4 95,24 115,24 115,46 95,46 95,66 74,66 74,46 54,46 54,24 74,24','#715123')+
        path('M77 8h14v20h20v14H91v20H77V42H58V28h19z',emerald)+
        path('M77 8h14v4H81v20H62v10h-4V28h19z','#d2f8ad'),
      shield,
      profile:()=>
        cube(13,29,93,77,8,oak,'#dbb47b','#69472d',true)+
        r(20,36,79,63,'#60442b')+r(23,39,73,57,paper)+
        r(24,40,71,3,'#fff6d8')+r(24,93,71,3,'#c4ab7b')+
        cube(46,20,28,19,4,iron,'#f5f5d9','#75867a')+
        r(52,23,16,5,'#53675a')+r(48,34,23,2,'#f4f0cf')+
        r(29,51,20,20,skin)+r(29,49,20,7,'#5e4934')+
        r(29,55,4,7,'#5e4934')+r(45,55,4,7,'#5e4934')+
        r(33,61,4,3,'#f4f2d9')+r(41,61,4,3,'#f4f2d9')+
        r(35,61,2,3,'#366b74')+r(41,61,2,3,'#366b74')+
        r(36,70,7,5,skin)+p('29,74 36,74 40,78 44,74 50,74 54,89 25,89',blue)+
        r(59,51,28,5,'#75623c')+r(59,63,23,4,'#aa956d')+
        r(59,74,28,4,'#aa956d')+r(59,85,18,4,'#aa956d'),
      refresh:()=>
        path('M101 50A39 39 0 0 0 35 31L23 44M27 78a39 39 0 0 0 66 19l12-13','none',`stroke="${iron}" stroke-width="9" stroke-linecap="square"`)+
        path('M23 22v22h22M105 106V84H83','none',`stroke="${gold}" stroke-width="10" stroke-linecap="square" stroke-linejoin="miter"`),
      guest:()=>
        cube(21,73,59,33,12,iron,'#d5dfcf','#51675e',true)+
        r(30,80,40,22,'#304d46')+p('30,80 49,88 70,80 66,94 49,104 33,94','#476b58')+
        r(43,63,20,12,'#91a397')+
        cube(29,24,39,36,12,iron,'#f2f1d7','#627b6d',true)+
        r(35,35,27,19,'#213934')+
        p('35,35 62,35 59,40 38,40','#172a27')+
        r(29,24,39,9,iron)+r(29,32,6,22,iron)+r(62,32,6,22,iron)+r(29,54,39,6,iron)+
        r(32,26,29,2,'#fff9df')+r(31,36,2,14,'#dbe8d1')+
        cube(13,70,18,16,6,iron,'#f1ebcf','#5b7163')+
        cube(70,70,14,16,6,iron,'#dbe2c9','#4d6659')+
        path('M80 88V77l7-7h14l7 7v11h-7v-9l-3-3h-8l-3 3v9z','#4b4128')+
        path('M82 87V78l6-6h12l6 6v9h-5v-7l-3-3h-8l-3 3v7z',iron)+
        cube(76,88,34,27,5,gold,'#fff2ad','#a06c27')+
        r(78,90,29,2,'#fff2b2')+r(90,98,8,6,'#795126')+r(92,104,4,7,'#795126'),
      user:()=>head(8,4,1.25),
      users:()=>head(57,10,.77,'#a76a35',grass)+head(0,19,1.04),
      star:()=>
        p('60,8 75,42 112,45 85,71 93,108 60,90 25,108 33,71 7,45 45,42','#815a24')+
        p('58,5 73,39 108,42 81,67 89,102 58,85 27,102 34,67 8,42 43,39',gold)+
        p('58,5 58,60 43,39','#fff1a4')+p('8,42 58,60 34,67','#ffe291')+
        p('58,60 27,102 58,85','#c78a28')+p('58,60 89,102 81,67','#a77324')+
        p('58,60 108,42 73,39','#e8b342'),
      crown:()=>
        p('10,28 36,46 61,14 83,46 111,28 103,102 20,102','#68451e')+
        p('13,29 38,48 61,19 82,48 108,29 100,96 22,96',gold)+
        p('13,29 22,96 29,88 24,48','#fff0a3')+
        p('61,19 61,87 38,48','#ffe58d')+
        p('82,48 108,29 100,96 91,89','#b37a25')+
        r(22,79,78,17,'#b87e2a')+r(22,80,78,5,'#ffe79a')+
        p('58,64 68,74 58,86 49,75',aqua)+r(31,66,6,8,'#5bba92')+r(82,66,6,8,'#5bba92'),
      key:()=>g(
        p('18,3 50,3 61,14 61,47 50,58 42,58 42,107 34,115 18,115 18,94 27,94 27,83 18,83 18,73 27,73 27,58 18,58 7,47 7,14','#775021')+
        path('M20 7h27l10 10v27L47 54H37v51l-6 6h-9V99h9V79h-9v-3h9V54H20L11 44V17z',gold)+
        r(22,18,23,22,'#66532c')+r(25,21,17,16,'#152127')+
        path('M20 8h27l8 9H22v25h-9V18z','#fff0ad')+
        r(32,55,3,49,'#ffe28d'),
        'translate(8 5) rotate(25 36 56)')
    };
    const content=icons[name]();
    // Nie dokładamy nieużywanych gradientów do każdej ikony: mniej węzłów i pracy przy wejściu strony.
    const definitionsById=new Map([...definitions.matchAll(/<(linearGradient|clipPath)\b[^>]*id="([^"]+)"[^>]*>[\s\S]*?<\/\1>/g)].map(match=>[match[2],match[0]]));
    const used=new Set([...content.matchAll(/url\(#([^)]+)\)/g)].map(match=>match[1]));
    for(const key of used)for(const reference of (definitionsById.get(key)||'').matchAll(/url\(#([^)]+)\)/g))used.add(reference[1]);
    definitions=[...definitionsById].filter(([key])=>used.has(key)).map(([,value])=>value).join('');
    const large=name==='wallet'||name==='bonus';
    return `<svg class="icon site-symbol crafted-symbol voxel-symbol${name.startsWith('nova-')?' nova-symbol':''}${name==='guest'?' guest-symbol':''}${large?' item-illustration':''}" data-symbol="${name}" viewBox="${name==='nova-pickaxe'?'-8 -8 144 144':'0 0 128 128'}" fill="none" shape-rendering="geometricPrecision" aria-hidden="true"><defs>${definitions}</defs>${content}</svg>`;
  }
  window.RawCraftSprites={};
  for(const name of ['home','chest','scroll','news','receipt','help','mail','discord','bolt','diamond','wallet','funds','reward','bonus','shield','profile','refresh','guest','user','users','star','crown','key','server-stable','shield-game','crafting','bonus-game','nova-guard','nova-community','nova-pickaxe','nova-crest','nova-cube','nova-document','nova-news','nova-help','nova-mail','nova-profile','nova-receipt','nova-wallet','nova-player','nova-bonus']){
    Object.defineProperty(window.RawCraftSprites,name,{enumerable:true,get:()=>draw(name)});
  }
})();
