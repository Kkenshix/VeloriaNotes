'use strict';
(() => {
const api=window.veloriaDesktop;
const isExcel=n=>/\.(xlsx|xlsm|xltx|xltm|xls|xlsb)$/i.test(String(n||''));
const xml=s=>{if(!s)return null;const d=new DOMParser().parseFromString(s,'application/xml');if(d.querySelector('parsererror'))throw Error('Excel XML içeriği okunamadı.');return d};
const all=(n,t)=>n?Array.from(n.getElementsByTagNameNS('*',t)):[];
const one=(n,t)=>all(n,t)[0];
const children=(n,t)=>Array.from(n?.children||[]).filter(x=>x.localName===t);
const at=(n,k,d='')=>n?.getAttribute(k)??d;
const num=(n,d=0)=>Number.isFinite(Number(n))?Number(n):d;
const text=(n,t)=>one(n,t)?.textContent||'';
const colName=n=>{let s='';for(n++;n>0;n=Math.floor((n-1)/26))s=String.fromCharCode(65+(n-1)%26)+s;return s};
const coord=s=>{const m=/^([A-Z]{1,3})([1-9]\d{0,6})$/i.exec(s||'');if(!m)return null;let c=0;for(const k of m[1].toUpperCase())c=c*26+k.charCodeAt(0)-64;const r=Number(m[2])-1;return c<=16384&&r<1048576?[r,c-1]:null};
const range=s=>{const [a,b]=String(s||'').split(':').map(coord);return a?[a,b||a]:null};
const make=(tag,cls,txt)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(txt!=null)e.textContent=txt;return e};
const button=(label,fn)=>{const b=make('button','vx-btn',label);b.type='button';b.addEventListener('click',e=>{e.stopPropagation();fn()});return b};
const css='.vx{display:block;font:13px "Segoe UI",sans-serif;color:var(--text);background:transparent;overflow:visible;min-width:0;box-sizing:border-box}.vx *{box-sizing:border-box}.vx-head,.vx-tabs,.vx-nav{display:flex;align-items:center;gap:8px;padding:8px 0;flex-wrap:wrap;background:transparent}.vx-head strong{flex:1;overflow-wrap:anywhere;color:var(--text)}.vx-btn{font:inherit;border:1px solid var(--line);background:var(--panel2);color:var(--text);border-radius:8px;padding:6px 10px;cursor:pointer;white-space:nowrap}.vx-btn:hover,.vx-btn.active{border-color:#3b82f6;background:var(--panel3)}.vx-grid{overflow:visible;min-height:32px;background:transparent}.vx table{table-layout:fixed;border-collapse:collapse;min-width:0;color:#111;background:#fff;font:11pt Calibri,Arial,sans-serif}.vx td,.vx th{padding:1px 4px;border:1px solid #d4d4d4;white-space:nowrap;overflow:hidden;font-weight:normal;vertical-align:bottom}.vx th{font:12px "Segoe UI",sans-serif;background:#e9e9e9;text-align:center;color:#555;position:sticky;z-index:1}.vx thead th{top:0;height:23px}.vx tbody th{left:0}.vx thead th:first-child{left:0;z-index:2}.vx-msg{padding:12px 0;color:var(--muted);white-space:normal}.vx-nav span{flex:1;color:var(--muted)}.vx-formula{background:var(--panel2);color:var(--text);border-bottom:1px solid var(--line);padding:6px 8px;min-height:26px;white-space:pre-wrap;overflow-wrap:anywhere}.vx td:focus{outline:2px solid #217346;outline-offset:-2px}';
const fullCss='.vx.full{display:flex;flex-direction:column;min-height:100%;background:#fff;color:#111}.vx.full .vx-toolbar{position:sticky;top:0;left:0;width:var(--vx-viewport-width,100%);z-index:5;background:var(--panel);color:var(--text);border-bottom:1px solid var(--line);min-width:0}.vx.full .vx-head,.vx.full .vx-tabs{padding:5px 8px;gap:5px}.vx.full .vx-head strong{min-width:0}.vx.full .vx-grid{flex:1;min-height:0;background:#fff}.vx.full .vx-nav{width:var(--vx-viewport-width,100%);padding:4px 8px;color:var(--text);background:var(--panel);position:sticky;left:0}.vx.full .vx-msg{padding:12px;color:#444}.vx.full thead th{top:var(--vx-toolbar-height,0px)}.vx.full .vx-zoom{display:flex;align-items:center;gap:4px;white-space:nowrap}.vx.full .vx-zoom span{min-width:42px;text-align:center}';
const palette=['000000','FFFFFF','FF0000','00FF00','0000FF','FFFF00','FF00FF','00FFFF','000000','FFFFFF','FF0000','00FF00','0000FF','FFFF00','FF00FF','00FFFF','800000','008000','000080','808000','800080','008080','C0C0C0','808080'];
function color(n,theme){let v=at(n,'rgb');if(!v&&n?.hasAttribute('theme'))v=theme[Number(at(n,'theme'))];if(!v&&n?.hasAttribute('indexed'))v=palette[Number(at(n,'indexed'))];if(!/^(?:[a-f\d]{6}|[a-f\d]{8})$/i.test(v||''))return '';v=v.slice(-6);const tint=Math.max(-1,Math.min(1,num(at(n,'tint',0))));return '#'+[0,2,4].map(i=>{const k=parseInt(v.slice(i,i+2),16);return Math.round(tint<0?k*(1+tint):k+(255-k)*tint).toString(16).padStart(2,'0')}).join('')}
function parseBook(data){
 const book=xml(data.workbook),rels=xml(data.relationships),styles=xml(data.styles),strings=xml(data.strings),themeDoc=xml(data.theme);
 const scheme=one(themeDoc,'clrScheme'),theme=['lt1','dk1','lt2','dk2','accent1','accent2','accent3','accent4','accent5','accent6','hlink','folHlink'].map(k=>{const c=children(scheme,k)[0]?.firstElementChild;return at(c,'lastClr')||at(c,'val')});
 const paths=new Map(all(rels,'Relationship').filter(x=>at(x,'TargetMode')!=='External'&&at(x,'Type').endsWith('/worksheet')).map(x=>{let target=at(x,'Target').replace(/^\/?/,'');if(!target.startsWith('xl/'))target='xl/'+target;return [at(x,'Id'),target]}));
 const sheets=all(book,'sheet').filter(x=>at(x,'state','visible')==='visible').map(x=>({name:at(x,'name'),part:paths.get(x.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships','id')||at(x,'r:id'))})).filter(x=>x.part);
 const fmt=new Map(all(styles,'numFmt').map(x=>[num(at(x,'numFmtId')),at(x,'formatCode')]));
 const fonts=children(one(styles,'fonts'),'font'),fills=children(one(styles,'fills'),'fill'),borders=children(one(styles,'borders'),'border'),xfs=children(one(styles,'cellXfs'),'xf');
 const shared=all(strings,'si').map(x=>all(x,'t').map(t=>t.textContent).join(''));
 return {sheets,fmt,fonts,fills,borders,xfs,shared,theme,date1904:at(one(book,'workbookPr'),'date1904')==='1'};
}
function formatValue(v,type,id,book){
 if(type==='b')return v==='1'?'TRUE':'FALSE';if(type==='e'||type==='s'||type==='inlineStr'||type==='str'||type==='d'||v===''||!Number.isFinite(Number(v)))return v;
 const n=Number(v),code=book.fmt.get(id)||'',clean=code.replace(/"[^"]*"|\\.|_\S|\*./g,'');
 if((id>=14&&id<=22)||(id>=45&&id<=47)||(/[ymdhis]/i.test(clean)&&!/[#0]/.test(clean)&&!/[eE][+-]/.test(clean))){
   const date=new Date((n-(book.date1904?24107:25569))*86400000);if(!Number.isFinite(date.getTime()))return v;
   const d=new Intl.DateTimeFormat('tr-TR',{timeZone:'UTC',year:'numeric',month:'2-digit',day:'2-digit'}).format(date);
   const t=new Intl.DateTimeFormat('tr-TR',{timeZone:'UTC',hour:'2-digit',minute:'2-digit',second:'2-digit'}).format(date);
   return id>=45&&id<=47||id>=18&&id<=21||(!/[yd]/i.test(clean)&&/[hs]/i.test(clean))?t:id===22||/[hs]/i.test(clean)?d+' '+t:d;
 }
 if(id===9||id===10||clean.includes('%')){const decimals=id===10?2:Math.min(12,(clean.match(/\.([0#]+)/)?.[1]||'').length);return new Intl.NumberFormat('tr-TR',{style:'percent',minimumFractionDigits:decimals,maximumFractionDigits:decimals}).format(n)}
 if(id>=1&&id<=4||/[#0]/.test(clean)){const decimals=id===2||id===4?2:Math.min(12,(clean.match(/\.([0#]+)/)?.[1]||'').length);let out=new Intl.NumberFormat('tr-TR',{useGrouping:id===3||id===4||clean.includes(','),minimumFractionDigits:decimals,maximumFractionDigits:decimals}).format(n);const currency=code.match(/[₺€$£¥]/)?.[0];if(currency)out+=' '+currency;return out}
 return v;
}
function applyStyle(td,id,book,type){
 const xf=book.xfs[id];if(!xf){if(type==='n')td.style.textAlign='right';return}
 const font=book.fonts[num(at(xf,'fontId'))],fill=one(book.fills[num(at(xf,'fillId'))],'patternFill'),border=book.borders[num(at(xf,'borderId'))],align=one(xf,'alignment');
 const fg=color(one(font,'color'),book.theme),bg=color(one(fill,'fgColor'),book.theme);if(fg)td.style.color=fg;if(bg&&at(fill,'patternType')!=='none')td.style.backgroundColor=bg;
 const fname=at(one(font,'name'),'val');if(fname)td.style.fontFamily=fname.slice(0,100);const size=num(at(one(font,'sz'),'val',11));if(size>0&&size<=100)td.style.fontSize=size+'pt';
 const enabled=k=>!!one(font,k)&&at(one(font,k),'val','1')!=='0';if(enabled('b'))td.style.fontWeight='bold';if(enabled('i'))td.style.fontStyle='italic';td.style.textDecoration=[enabled('u')?'underline':'',enabled('strike')?'line-through':''].filter(Boolean).join(' ');
 const h=at(align,'horizontal'),v=at(align,'vertical');td.style.textAlign=['left','right','center','justify'].includes(h)?h:type==='n'?'right':'left';if(['top','center','bottom'].includes(v))td.style.verticalAlign=v==='center'?'middle':v;if(at(align,'wrapText')==='1')td.style.whiteSpace='pre-wrap';
 for(const side of ['top','right','bottom','left']){const b=one(border,side),s=at(b,'style');if(!s||s==='none')continue;const col=color(one(b,'color'),book.theme)||'#111';td.style.setProperty('border-'+side,(/thick|medium/i.test(s)?'2px':'1px')+' '+(s==='double'?'double':/dash/i.test(s)?'dashed':/dot/i.test(s)?'dotted':'solid')+' '+col)}
}
function parseSheet(data,book){
 const d=xml(data.sheet),cells=new Map(),rows=new Map(),cols=[],merges=[];let maxR=0,maxC=0;const dim=range(at(one(d,'dimension'),'ref'));if(dim){maxR=dim[1][0];maxC=dim[1][1]}
 for(const r of all(d,'row')){const i=num(at(r,'r'))-1;if(i<0)continue;rows.set(i,{height:num(at(r,'ht',15))*4/3,hidden:at(r,'hidden')==='1'});for(const c of children(r,'c')){const p=coord(at(c,'r'));if(!p)continue;const [ri,ci]=p;maxR=Math.max(maxR,ri);maxC=Math.max(maxC,ci);let type=at(c,'t','n'),v=text(c,'v');if(type==='s')v=book.shared[Number(v)]??'';if(type==='inlineStr')v=all(one(c,'is'),'t').map(t=>t.textContent).join('');const style=num(at(c,'s'));cells.set(ri+':'+ci,{v,type,style,f:text(c,'f')});}}
 for(const c of all(d,'col'))cols.push({a:num(at(c,'min'))-1,b:num(at(c,'max'))-1,width:Math.max(8,Math.min(1500,num(at(c,'width',8.43))*7+5)),hidden:at(c,'hidden')==='1'});
 for(const m of all(d,'mergeCell')){const rr=range(at(m,'ref'));if(rr){merges.push(rr);maxR=Math.max(maxR,rr[1][0]);maxC=Math.max(maxC,rr[1][1])}}
 return {cells,rows,cols,merges,maxR:Math.min(1048575,maxR),maxC:Math.min(16383,maxC),defaultW:num(at(one(d,'sheetFormatPr'),'defaultColWidth',8.43))*7+5,defaultH:num(at(one(d,'sheetFormatPr'),'defaultRowHeight',15))*4/3,grid:at(one(d,'sheetView'),'showGridLines','1')!=='0'};
}
function mount(host,file,name,full=false){
 if(!host||!file||!isExcel(name))return;
 const root=host.shadowRoot||host.attachShadow({mode:'open'});if(root.firstChild)return;host.classList.add('vx-host');
 const style=make('style');style.textContent=css+(full?fullCss:'');const box=make('div','vx'+(full?' full':''));const head=make('div','vx-head'),tabs=make('div','vx-tabs'),formula=make('div','vx-formula','Hücre seçerek değeri / formülü görebilirsin.'),grid=make('div','vx-grid'),nav=make('div','vx-nav'),message=make('div','vx-msg','Excel yükleniyor…');grid.append(message);
 head.append(make('strong','',name),button('Yenile',()=>void load()));
 const toolbar=make('div','vx-toolbar');toolbar.append(head,tabs,formula);
 let zoom=100;const zoomLabel=make('span','','100%'),viewport=host.closest('#content');
 const setZoom=value=>{zoom=Math.max(10,Math.min(200,Math.round(value)));zoomLabel.textContent=zoom+'%';const table=grid.querySelector('table');if(table){table.style.zoom=String(zoom/100);if(full)host.style.width='max(100%, '+Math.ceil(parseFloat(table.style.width)*zoom/100)+'px)'}};
 if(full){
   const controls=make('div','vx-zoom');
   const minus=button('−',()=>setZoom(zoom-10)),plus=button('+',()=>setZoom(zoom+10)),fit=button('Genişliğe sığdır',()=>{const table=grid.querySelector('table');if(table)setZoom((viewport?.clientWidth||host.clientWidth)/parseFloat(table.style.width)*100)});
   minus.setAttribute('aria-label','Excel küçült');plus.setAttribute('aria-label','Excel büyüt');
   controls.append(minus,zoomLabel,plus,button('100%',()=>setZoom(100)),fit);head.append(controls);
 }
 box.append(toolbar,grid,nav);root.append(style,box);
 if(full&&typeof ResizeObserver!=='undefined'){const update=()=>{if(viewport)box.style.setProperty('--vx-viewport-width',viewport.clientWidth+'px');box.style.setProperty('--vx-toolbar-height',toolbar.offsetHeight+'px')};update();const ro=new ResizeObserver(()=>{if(!host.isConnected){ro.disconnect();return}update()});ro.observe(toolbar);if(viewport)ro.observe(viewport);}
 for(const ev of ['click','dblclick','mousedown','pointerdown','dragstart','keydown','contextmenu'])box.addEventListener(ev,e=>e.stopPropagation());
 let book=null,sheet=null,selected=0,generation=0;
 function draw(){
  if(!sheet)return;const {maxR,maxC}=sheet;const endR=maxR,endC=maxC,offsetR=0,offsetC=0;
  if((maxR+1)*(maxC+1)>250000)throw Error('Bu çalışma sayfası 250.000 hücrelik güvenli görüntüleme sınırını aşıyor. Dosya değiştirilmedi.');
  const rr=[],cc=[];for(let r=offsetR;r<=endR;r++)if(!sheet.rows.get(r)?.hidden)rr.push(r);
  for(let c=offsetC;c<=endC;c++)if(!sheet.cols.find(x=>c>=x.a&&c<=x.b)?.hidden)cc.push(c);
  const table=make('table'),cg=make('colgroup'),indexCol=make('col');indexCol.style.width='47px';cg.append(indexCol);let totalWidth=47;
  for(const c of cc){const el=make('col'),w=sheet.cols.find(x=>c>=x.a&&c<=x.b)?.width||Math.max(8,Math.min(1500,sheet.defaultW));el.style.width=w+'px';totalWidth+=w;cg.append(el)}table.style.width=totalWidth+'px';table.append(cg);
  const th=make('thead'),tr=make('tr');tr.append(make('th','',''));for(const c of cc)tr.append(make('th','',colName(c)));th.append(tr);table.append(th);
  const coverage=new Map();for(const [[r0,c0],[r1,c1]] of sheet.merges){if(r1<offsetR||r0>endR||c1<offsetC||c0>endC)continue;const rs=rr.filter(r=>r>=r0&&r<=r1),cs=cc.filter(c=>c>=c0&&c<=c1);if(!rs.length||!cs.length)continue;for(const r of rs)for(const c of cs)coverage.set(r+':'+c,r===rs[0]&&c===cs[0]?{r:r0,c:c0,rs:rs.length,cs:cs.length}:false)}
  const body=make('tbody');for(const r of rr){const row=make('tr');row.style.height=Math.max(4,Math.min(500,sheet.rows.get(r)?.height||sheet.defaultH))+'px';row.append(make('th','',String(r+1)));for(const c of cc){const key=r+':'+c,m=coverage.get(key);if(m===false)continue;const cell=sheet.cells.get(m?m.r+':'+m.c:key)||{v:'',style:0,type:'n',f:''},td=make('td');if(m){td.rowSpan=m.rs;td.colSpan=m.cs}if(!sheet.grid)td.style.borderColor='transparent';applyStyle(td,cell.style,book,cell.type);const fmtId=num(at(book.xfs[cell.style],'numFmtId'));td.textContent=formatValue(cell.v,cell.type,fmtId,book);td.tabIndex=0;td.title=cell.f?'='+cell.f:cell.v;td.addEventListener('click',()=>{formula.textContent=colName(m?m.c:c)+((m?m.r:r)+1)+'  |  '+(cell.f?'='+cell.f:cell.v)});row.append(td)}body.append(row)}table.append(body);grid.replaceChildren(table);setZoom(zoom);host.dispatchEvent(new CustomEvent('vx-layout',{bubbles:true}));
  nav.replaceChildren(make('span','',(maxR+1)+' satır · '+(maxC+1)+' sütun'));
 }
 async function select(i){
  const token=++generation;selected=i;sheet=null;if(full)host.style.removeProperty('width');formula.textContent='Hücre seçerek değeri / formülü görebilirsin.';message.textContent='Çalışma sayfası yükleniyor…';grid.replaceChildren(message);nav.replaceChildren();
  for(const [j,b] of Array.from(tabs.children).entries())b.classList.toggle('active',j===i);
  try{const data=await api.readExcel(file,book.sheets[i].part);if(token!==generation||!host.isConnected)return;sheet=parseSheet(data,book);draw()}catch(e){if(token===generation){message.textContent=e.message;grid.replaceChildren(message)}}
 }
 async function load(){
  const token=++generation;message.textContent='Excel yükleniyor…';grid.replaceChildren(message);tabs.replaceChildren();nav.replaceChildren();sheet=null;if(full)host.style.removeProperty('width');
  try{const d=await api.readExcel(file);if(token!==generation||!host.isConnected)return;book=parseBook(d);if(!book.sheets.length)throw Error('Görüntülenebilir çalışma sayfası bulunamadı.');book.sheets.forEach((s,i)=>tabs.append(button(s.name,()=>void select(i))));await select(Math.min(selected,book.sheets.length-1))}catch(e){if(token===generation){message.textContent=e.message;grid.replaceChildren(message)}}
 }
 void load();
}
window.VeloriaExcel={isExcel,mount};
})();