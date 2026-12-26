/* Mod Simple Voice Chat dla graczy: spis plikow z modrinth.com. Serwer strony odswieza go sam (backend/voicechat.mjs),
   a ten spis dziala od razu i wtedy, gdy Modrinth nie odpowiada. Plikow nie trzymamy u siebie: licencja moda na to nie pozwala. */
((root)=>{
 'use strict';
 const cdn='https://cdn.modrinth.com/data/9eGKb6K1/versions/';
 const loaders=[
  {id:'fabric',name:'Fabric',note:'Najprostszy wybór',site:'https://fabricmc.net/use/installer/',installer:'Fabric Installer'},
  {id:'neoforge',name:'NeoForge',note:'Do paczek z NeoForge',site:'https://neoforged.net/',installer:'instalator NeoForge'},
  {id:'forge',name:'Forge',note:'Do paczek z Forge',site:'https://files.minecraftforge.net/',installer:'instalator Forge'}
 ];
 const games=['26.4.1','26.4','26.3','26.2','26.1.2','26.1.1','26.1','1.21.11','1.21.10','1.21.9','1.21.8','1.21.7','1.21.6'];
 const file=(loader,version,list,path,size)=>({loader,version,games:list,url:cdn+path,size});
 const files=[
  file('fabric','2.6.28',['26.4.1','26.4'],'yAnufIxa/voicechat-fabric-2.6.28%2B26.4.1.jar',5691089),
  file('neoforge','2.6.28',['26.4.1'],'hE04JCgJ/voicechat-neoforge-2.6.28%2B26.4.1.jar',4938789),
  file('forge','2.6.28',['26.4.1','26.4'],'3aljjZiF/voicechat-forge-2.6.28%2B26.4.jar',4932116),
  file('fabric','2.6.28',['26.3'],'6mgv79ZZ/voicechat-fabric-2.6.28%2B26.3.jar',5611486),
  file('neoforge','2.6.28',['26.3'],'AHBh1N7Y/voicechat-neoforge-2.6.28%2B26.3.jar',4939439),
  file('forge','2.6.28',['26.3'],'FvhMNVle/voicechat-forge-2.6.28%2B26.3.jar',4932920),
  file('fabric','2.6.28',['26.2'],'N9zgYMIP/voicechat-fabric-2.6.28%2B26.2.jar',5595456),
  file('neoforge','2.6.28',['26.2'],'WPCErtHM/voicechat-neoforge-2.6.28%2B26.2.jar',4939175),
  file('forge','2.6.28',['26.2'],'cKVlKAhs/voicechat-forge-2.6.28%2B26.2.jar',4932701),
  file('fabric','2.6.28',['26.1.2','26.1.1','26.1'],'9lI4aQ4y/voicechat-fabric-2.6.28%2B26.1.2.jar',5544687),
  file('neoforge','2.6.28',['26.1.2','26.1.1','26.1'],'GOfxDIvP/voicechat-neoforge-2.6.28%2B26.1.2.jar',4936760),
  file('forge','2.6.28',['26.1.2','26.1.1','26.1'],'gK3pcdfh/voicechat-forge-2.6.28%2B26.1.2.jar',4930316),
  file('fabric','2.6.28',['1.21.11'],'uaXPjKjo/voicechat-fabric-1.21.11-2.6.28.jar',5609608),
  file('neoforge','2.6.28',['1.21.11'],'kDFaTifY/voicechat-neoforge-1.21.11-2.6.28.jar',4936079),
  file('forge','2.6.28',['1.21.11'],'blXWmEbx/voicechat-forge-1.21.11-2.6.28.jar',4929308),
  file('fabric','2.6.28',['1.21.10'],'DJa09Bon/voicechat-fabric-1.21.10-2.6.28.jar',5547827),
  file('neoforge','2.6.28',['1.21.10'],'TI8unZt3/voicechat-neoforge-1.21.10-2.6.28.jar',4935743),
  file('forge','2.6.28',['1.21.10'],'lasPR2Yh/voicechat-forge-1.21.10-2.6.28.jar',4928969),
  file('fabric','2.6.4',['1.21.9'],'pTfXZIdn/voicechat-fabric-1.21.9-2.6.4.jar',5499137),
  file('neoforge','2.6.4',['1.21.9'],'GIyvcqq8/voicechat-neoforge-1.21.9-2.6.4.jar',4872265),
  file('forge','2.6.4',['1.21.9'],'FmQkKMRD/voicechat-forge-1.21.9-2.6.4.jar',4864193),
  file('fabric','2.6.28',['1.21.8'],'AOtUzPNt/voicechat-fabric-1.21.8-2.6.28.jar',5509117),
  file('neoforge','2.6.28',['1.21.8'],'eFh9VkVM/voicechat-neoforge-1.21.8-2.6.28.jar',4934695),
  file('forge','2.6.28',['1.21.8'],'mWfavAmy/voicechat-forge-1.21.8-2.6.28.jar',4927912),
  file('fabric','2.5.34',['1.21.7'],'YjxCZ3Wx/voicechat-fabric-1.21.7-2.5.34.jar',7419955),
  file('neoforge','2.5.34',['1.21.7'],'cuBeZEHw/voicechat-neoforge-1.21.7-2.5.34.jar',6836792),
  file('forge','2.5.34',['1.21.7'],'x5oc0UaR/voicechat-forge-1.21.7-2.5.34.jar',6830114),
  file('fabric','2.5.32',['1.21.6'],'CG0sCxee/voicechat-fabric-1.21.6-2.5.32.jar',7416547),
  file('neoforge','2.5.32',['1.21.6'],'DtuPswKw/voicechat-neoforge-1.21.6-2.5.32.jar',6836257),
  file('forge','2.5.32',['1.21.6'],'M37I2pp7/voicechat-forge-1.21.6-2.5.32.jar',6830094)
 ];
 /** Obslugiwane wersje gry: od 1.21.6, tylko wydania. */
 const supported=game=>/^1\.21\.(?:[6-9]|1\d)$/.test(game)||/^2[6-9]\.\d{1,2}(?:\.\d{1,2})?$/.test(game);
 const number=game=>game.split('.').map(Number);
 const newestFirst=(a,b)=>{const x=number(a),y=number(b);for(let i=0;i<3;i++){const d=(y[i]||0)-(x[i]||0);if(d)return d;}return 0;};
 /** "1.26.3" i "26.3" to dla gracza to samo. */
 const game=value=>{const text=String(value||'').trim().replace(/^1\.(?=2[6-9]\.)/,'');return supported(text)?text:null;};
 const find=(list,wanted,loader)=>list.find(item=>item.loader===loader&&item.games.includes(wanted))||null;
 const page=(wanted,loader)=>'https://modrinth.com/mod/simple-voice-chat/versions?g='+encodeURIComponent(wanted)+(loader?'&l='+loader:'');
 const name=item=>decodeURIComponent(item.url.slice(item.url.lastIndexOf('/')+1));
 const megabytes=size=>(size/1048576).toFixed(1).replace('.',',')+' MB';
 root.RawCraftVoiceMod={loaders,games,files,supported,newestFirst,game,find,page,name,megabytes,author:'https://modrinth.com/mod/simple-voice-chat'};
})(typeof window==='object'?window:globalThis);
