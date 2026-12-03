import { readFile, writeFile } from 'node:fs/promises';
import { stat, modified, freshState } from '../src/js/speed.js';
const fixture = await readFile(new URL('../tests/reference-table.test.js', import.meta.url), 'utf8');
const rows = fixture.match(/const rows = `([\s\S]*?)`/)[1].trim().split('\n').map(line => line.split(' ').map(Number));
const roster=JSON.parse(await readFile(new URL('../src/data/pokemon.json',import.meta.url),'utf8'));
const existing=new Set(rows.map(row=>row[0]));
for(const speed of new Set(roster.map(p=>p.speed))){
 if(existing.has(speed))continue;
 rows.push([speed,stat(speed,32,1.1),stat(speed,32,1),stat(speed,0,1),stat(speed,0,.9),modified(stat(speed,32,1.1),freshState(),1.5),modified(stat(speed,32,1),freshState(),1.5)]);
}
rows.sort((a,b)=>b[0]-a[0]);
const headings = ['速度種族值','極速','滿速','0 點中性','0 點減速','圍巾極速','圍巾滿速','黑色鐵球 0 速'];
const html = `<!doctype html><html lang="zh-Hant"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Champions 速度數值總表</title><style>
body{font-family:system-ui,'Microsoft JhengHei',sans-serif;background:#101a22;color:#e5f0f1;margin:0;padding:30px}main{max-width:1050px;margin:auto}h1{font-size:26px}p{line-height:1.8;color:#b3c9ce}input,button{font:inherit;padding:10px;border-radius:6px;border:1px solid #628c88;background:#21343e;color:#fff}button{cursor:pointer}table{border-collapse:collapse;width:100%;font-variant-numeric:tabular-nums;text-align:right}th,td{padding:12px;border-bottom:1px solid #38515b}thead{position:sticky;top:0;background:#245958}th{font-size:13px}tbody tr:nth-child(even){background:#192e38}td:first-child{color:#99e6bb;font-weight:bold}td:nth-child(2),td:nth-child(6){color:#ffc1a4}.wrap{overflow:auto;margin-top:18px}.bar{display:flex;gap:14px;align-items:center;flex-wrap:wrap}@media print{body{background:#fff;color:#111;padding:0}p{color:#444}thead{background:#ddd;position:static}tbody tr:nth-child(even){background:#eee}td:first-child,td:nth-child(2),td:nth-child(6){color:#111}.bar{display:none}th,td{padding:5px}}
</style><main><h1>Champions 速度數值總表</h1><p>已包含 M-D 名單所有寶可夢型態的速度種族值。原始截圖的 91 個區段已核對，其餘區段依同一公式計算。</p><p>投入上限 32 點；速度 = ⌊（種族值 + 20 + 投入點數）× 性格⌋。極速為 32 點加速性格，滿速為 32 點中性性格。黑色鐵球欄為額外計算。道具欄僅供可持有該道具的普通型態參考，Mega 不適用。</p><div class="bar"><label>查速度種族值 <input id="base" type="number" placeholder="例如 110"></label><button id="reset">顯示全部</button><span id="count">${rows.length} 列</span></div><div class="wrap"><table><thead><tr>${headings.map(h=>`<th>${h}</th>`).join('')}</tr></thead><tbody>${rows.map(row=>`<tr data-base="${row[0]}">${[...row,modified(stat(row[0],0,.9),freshState(),.5)].map(v=>`<td>${v}</td>`).join('')}</tr>`).join('')}</tbody></table></div></main><script>const input=document.querySelector('#base');function filter(){let n=0;document.querySelectorAll('tbody tr').forEach(r=>{r.hidden=input.value!==''&&Number(r.dataset.base)!==Number(input.value);if(!r.hidden)n++});document.querySelector('#count').textContent=n+' 列'}input.addEventListener('input',filter);document.querySelector('#reset').onclick=()=>{input.value='';filter()};</script></html>`;
await writeFile(new URL('../../Champions-速度數值總表.html', import.meta.url), html);
console.log(`Built ${rows.length}-row reference table.`);
