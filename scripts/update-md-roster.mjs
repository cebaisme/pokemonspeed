import {readFile,writeFile,mkdir} from 'node:fs/promises';

// Regulation M-D adds these species. Battle Bond Greninja is already represented
// by Greninja: its ability does not create a different speed entry.
const dexes=[326,330,335,336,352,377,378,379,380,381,474,485,486,615,638,639,640,894,895,945,973,977,978];
const mega={380:{speed:110},381:{speed:110},485:{speed:67},978:{speed:92}};
const typeNames={normal:'一般',fire:'火',water:'水',electric:'電',grass:'草',ice:'冰',fighting:'格鬥',poison:'毒',ground:'地面',flying:'飛行',psychic:'超能力',bug:'蟲',rock:'岩石',ghost:'幽靈',dragon:'龍',dark:'惡',steel:'鋼',fairy:'妖精'};
const root=new URL('../',import.meta.url);
const rosterUrl=new URL('src/data/pokemon.json',root);
const metaUrl=new URL('src/data/roster-meta.json',root);
const sourceUrl=new URL('scripts/roster-sources/m-d-2026-12-02.json',root);
const imageDir=new URL('src/assets/pokemon/champions-hd/',root);
const sourceListUrl=new URL('src/assets/pokemon/sources.json',root);
const roster=JSON.parse(await readFile(rosterUrl,'utf8'));
const sourceList=JSON.parse(await readFile(sourceListUrl,'utf8'));
const existing=new Set(roster.map(p=>p.id));
const additions=[];
const records=[];

async function getJson(path){const response=await fetch(`https://pokeapi.co/api/v2/${path}`,{signal:AbortSignal.timeout(20000)});if(!response.ok)throw Error(`${path}: HTTP ${response.status}`);return response.json()}
function generation(dex){return dex<=151?1:dex<=251?2:dex<=386?3:dex<=493?4:dex<=649?5:dex<=721?6:dex<=809?7:dex<=905?8:9}
function imageUrl(dex,isMega){return `https://www.serebii.net/${isMega?'legendsz-a':'pokemonhome'}/pokemon/${dex}${isMega?'-m':''}.png`}
await mkdir(imageDir,{recursive:true});
for(const dex of dexes){
  const [species,pokemon]=await Promise.all([getJson(`pokemon-species/${dex}`),getJson(`pokemon/${dex}`)]);
  const name=species.names.find(n=>n.language.name==='zh-hant')?.name;
  const en=species.names.find(n=>n.language.name==='en')?.name;
  if(!name||!en)throw Error(`Missing name for ${dex}`);
  for(const isMega of [false,...(mega[dex]?[true]:[])]){
    const id=`${species.name}${isMega?'-mega':''}`;
    if(existing.has(id))throw Error(`${id} already in roster`);
    const url=imageUrl(dex,isMega);
    const response=await fetch(url,{signal:AbortSignal.timeout(20000)});
    if(!response.ok)throw Error(`${id} image: HTTP ${response.status}`);
    const image=Buffer.from(await response.arrayBuffer());
    if(image.subarray(0,8).toString('hex')!=='89504e470d0a1a0a'||image.readUInt32BE(16)<128||image.readUInt32BE(20)<128)throw Error(`${id}: invalid image`);
    await writeFile(new URL(`${id}.png`,imageDir),image);
    const entry={id,dex,name:isMega?`超級${name}`:name,en:isMega?`Mega ${en}`:en,types:pokemon.types.map(t=>typeNames[t.type.name]),generation:generation(dex),speed:isMega?mega[dex].speed:pokemon.stats.find(s=>s.stat.name==='speed').base_stat,fullyEvolved:true,available:true,mega:isMega,image:`./assets/pokemon/champions-hd/${id}.png`};
    if(isMega)entry.megaDebut=dex===485||dex===978?'ZA DLC':'ORAS';
    additions.push(entry);
    records.push({id,dex,speed:entry.speed,image:url});
    sourceList.push({id,file:`champions-hd/${id}.png`,format:'PNG',url});
  }
}
const updated=[...roster,...additions];
if(updated.length!==372)throw Error(`Expected 372 displayed forms; got ${updated.length}`);
const meta=JSON.parse(await readFile(metaUrl,'utf8'));
Object.assign(meta,{asOf:'2026-12-02',gameVersion:'1.3.0',regulation:'M-D',forms:updated.length,mdAddedForms:additions.length,mdSource:'https://www.serebii.net/pokemonchampions/rankedbattle/regulationm-d.shtml',mdSpeedSource:'https://www.serebii.net/pokedex-champions/'});
await writeFile(rosterUrl,JSON.stringify(updated,null,2)+'\n');
await writeFile(metaUrl,JSON.stringify(meta,null,2)+'\n');
await writeFile(sourceUrl,JSON.stringify(records,null,2)+'\n');
await writeFile(sourceListUrl,JSON.stringify(sourceList,null,2)+'\n');
console.log(`Added ${additions.length} M-D speed entries; ${updated.length} total.`);
