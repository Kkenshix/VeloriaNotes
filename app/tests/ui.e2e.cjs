'use strict';

// Runs the real desktop UI against disposable data, never the user's desktop.
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const os = require('node:os');
const { _electron } = require('playwright');
const appDir = path.resolve(__dirname, '..');

function workbookFixture(label,number,wide=false) {
  const ns='http://schemas.openxmlformats.org/spreadsheetml/2006/main',rel='http://schemas.openxmlformats.org/officeDocument/2006/relationships',pkg='http://schemas.openxmlformats.org/package/2006/relationships';
  const parts={
    '[Content_Types].xml':'<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/worksheets/sheet2.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>',
    '_rels/.rels':'<Relationships xmlns="'+pkg+'"><Relationship Id="rId1" Type="'+rel+'/officeDocument" Target="xl/workbook.xml"/></Relationships>',
    'xl/workbook.xml':'<workbook xmlns="'+ns+'" xmlns:r="'+rel+'"><sheets><sheet name="Stok" sheetId="1" r:id="rId1"/><sheet name="Toplam" sheetId="2" r:id="rId2"/></sheets></workbook>',
    'xl/_rels/workbook.xml.rels':'<Relationships xmlns="'+pkg+'"><Relationship Id="rId1" Type="'+rel+'/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="'+rel+'/worksheet" Target="worksheets/sheet2.xml"/><Relationship Id="rId3" Type="'+rel+'/styles" Target="styles.xml"/></Relationships>',
    'xl/styles.xml':'<styleSheet xmlns="'+ns+'"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><i/><sz val="14"/><color rgb="FF112233"/><name val="Arial"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFFFFF00"/></patternFill></fill></fills><borders count="2"><border/><border><bottom style="medium"><color rgb="FF008000"/></bottom></border></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="3"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/><xf numFmtId="0" fontId="1" fillId="2" borderId="1" applyAlignment="1"><alignment horizontal="center" vertical="center" wrapText="1"/></xf><xf numFmtId="2" fontId="0" fillId="0" borderId="0" applyNumberFormat="1"/></cellXfs></styleSheet>',
    'xl/worksheets/sheet1.xml':'<worksheet xmlns="'+ns+'"><dimension ref="'+(wide?'A1:AZ100':'A1:C3')+'"/><sheetFormatPr defaultRowHeight="15"/><cols><col min="1" max="1" width="25" customWidth="1"/></cols><sheetData><row r="1" ht="30" customHeight="1"><c r="A1" s="1" t="inlineStr"><is><t>'+label+'</t></is></c></row><row r="2"><c r="A2" s="2"><v>'+number+'</v></c><c r="B2"><f>A2*2</f><v>'+(number*2)+'</v></c></row><row r="3"><c r="C3" t="b"><v>1</v></c></row></sheetData><mergeCells count="1"><mergeCell ref="A1:B1"/></mergeCells></worksheet>',
    'xl/worksheets/sheet2.xml':'<worksheet xmlns="'+ns+'"><dimension ref="A1"/><sheetData><row r="1"><c r="A1" t="inlineStr"><is><t>İkinci çalışma sayfası</t></is></c></row></sheetData></worksheet>'
  };
  const locals=[],centers=[];let offset=0;
  for(const [name,value] of Object.entries(parts)){
    const n=Buffer.from(name),d=Buffer.from(value),l=Buffer.alloc(30),c=Buffer.alloc(46);let crc=0xffffffff;
    for(const byte of d){crc^=byte;for(let i=0;i<8;i++)crc=(crc>>>1)^((crc&1)?0xedb88320:0)}crc=(crc^0xffffffff)>>>0;
    l.writeUInt32LE(0x04034b50);l.writeUInt16LE(20,4);l.writeUInt32LE(crc,14);l.writeUInt32LE(d.length,18);l.writeUInt32LE(d.length,22);l.writeUInt16LE(n.length,26);
    c.writeUInt32LE(0x02014b50);c.writeUInt16LE(20,4);c.writeUInt16LE(20,6);c.writeUInt32LE(crc,16);c.writeUInt32LE(d.length,20);c.writeUInt32LE(d.length,24);c.writeUInt16LE(n.length,28);c.writeUInt32LE(offset,42);
    locals.push(l,n,d);centers.push(c,n);offset+=l.length+n.length+d.length;
  }
  const dir=Buffer.concat(centers),end=Buffer.alloc(22);end.writeUInt32LE(0x06054b50);end.writeUInt16LE(Object.keys(parts).length,8);end.writeUInt16LE(Object.keys(parts).length,10);end.writeUInt32LE(dir.length,12);end.writeUInt32LE(offset,16);
  return Buffer.concat([...locals,dir,end]);
}


(async () => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'veloria-ui-'));
  const system = path.join(root, '_Veloria');
  const data = path.join(system, 'local-data');
  await fs.mkdir(data, { recursive: true });
  const attachment = path.join(root, 'sample.txt');
  await fs.writeFile(attachment, 'original');
  const oldMirror = path.join(root, 'Genel', 'Eski', 'Dosyalar', 'Eski.txt');
  const conflict = path.join(root, 'Genel', 'Çakışma', 'Çakışma.txt');
  for (const file of [oldMirror, conflict]) await fs.mkdir(path.dirname(file), { recursive: true });
  await fs.writeFile(oldMirror, 'old');
  await fs.writeFile(conflict, 'DO NOT OVERWRITE');
  const category = { id: 'cat', name: 'Genel', parentId: null, order: 0 };
  const note = (id, title, html = '') => ({ id, title, categoryId: 'cat', order: 0, blocks: [{ id: `${id}-block`, type: 'richtext', html }] });
  const notes = [note('a', 'Birinci'), note('b', 'İkinci'), note('old', 'Eski'), note('collision', 'Çakışma'),
    note('file', 'Dosya Eki', `<span class="v692-inline-file" contenteditable="false" data-veloria-inline-file="1" data-native-path="${attachment}" data-name="sample.txt" data-kind="file"><span>sample.txt</span></span> `)];
  const state = { schema: 68, workspaceSystem: { activeId: 'ws', items: [{ id: 'ws', name: 'Test', categories: [category], pages: notes }] }, categories: [category], pages: notes };
  await fs.writeFile(path.join(data, 'veloria-state.json'), JSON.stringify(state));
  await fs.writeFile(path.join(system, 'veloria-native.json'), JSON.stringify({ noteFiles: { old: oldMirror } }));
  let app, win, originalClipboard;
  const errors = [], checks = [];
  const start = async () => {
    app = await _electron.launch({ executablePath: require('electron'), args: [appDir], env: { ...process.env, VELORIA_DEV_DATA_ROOT: root } });
    win = await app.firstWindow();
    win.on('pageerror', e => errors.push(e.message));
    await win.locator('.page-row').first().waitFor();
  };
  const open = async title => { await win.locator('.page-row .row-main').filter({ hasText: title }).dblclick(); return win.locator('[data-edit="rich"]').first(); };
  const paste = async (area, text) => { await app.evaluate(({ clipboard }, value) => clipboard.writeText(value), text); await area.press('Control+v'); };
  const clipboardText = async () => (await app.evaluate(({ clipboard }) => clipboard.readText())).replace(/\r\n?/g, '\n');
  const selectChars = async (area, start, length) => { await area.press('Control+Home'); for(let i=0;i<start;i++)await area.press('ArrowRight'); for(let i=0;i<length;i++)await area.press('Shift+ArrowRight'); };
  const stage = async (area, html) => { await area.evaluate((node, value) => { node.innerHTML=value; node.dispatchEvent(new InputEvent('input',{bubbles:true,inputType:'insertText'})); }, html); await area.click(); };
  const restoreClipboard = async (snapshot=originalClipboard) => { await app.evaluate(async ({ clipboard, ClipboardItem }, saved) => { const items=saved.filter(item=>item.length);if(!items.length){await clipboard.clear();return;} await clipboard.write(items.map(item => new ClipboardItem(Object.fromEntries(item.map(value => [value.type, value.bookmark || new Blob([new Uint8Array(value.bytes)], {type:value.type})]))))); }, snapshot); };
  const closeWindow = async () => { const closed = win.waitForEvent('close'); await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0].close()); await closed; await app.close().catch(() => {}); app = null; };
  try {
    await start();
    originalClipboard = await app.evaluate(async ({ clipboard }) => Promise.all((await clipboard.read()).map(item => Promise.all(item.types.map(async type => { const value=await item.getType(type); return type==='electron application/bookmark'?{type,bookmark:value}:{type,bytes:Array.from(new Uint8Array(await value.arrayBuffer()))}; })))));
    await restoreClipboard([[]]);assert.equal(await clipboardText(),'');checks.push('empty clipboard restoration');
    assert.equal(await win.locator('.tab').count(), 0);
    let rich = await open('Birinci');
    await rich.click(); await win.keyboard.type('metin +'); await rich.press('Space'); await rich.press('Enter'); await win.keyboard.type('+'); await rich.press('Space'); await win.keyboard.type('ikinci');
    assert.equal(await rich.innerText(), 'metin + \n+ ikinci');
    assert.equal(await rich.locator('ul,ol').count(), 0); checks.push('literal typing');
    await rich.press('Control+a'); await paste(rich, 'bir\niki\nüç');
    assert.equal(await rich.innerText(), 'bir\niki\nüç'); checks.push('three-line paste');
    await rich.press('Control+z'); assert.equal(await rich.innerText(), 'metin + \n+ ikinci');
    await rich.press('Control+y'); assert.equal(await rich.innerText(), 'bir\niki\nüç'); checks.push('paste undo and redo');
    await rich.press('End'); await rich.press('Enter'); await paste(rich, 'alfa\nbeta\ngama');
    assert.equal(await rich.innerText(), 'bir\niki\nüç\nalfa\nbeta\ngama'); checks.push('paste after Enter');
    await rich.press('Control+a'); await paste(rich, '\nbir\n\niki\n');
    assert.equal(await rich.innerText(), '\nbir\n\niki\n'); checks.push('intentional blank lines');
    await stage(rich,'<p>bir</p><p>iki</p><p>üç</p>');
    await rich.press('Control+a'); await rich.press('Control+c');
    assert.equal(await clipboardText(),'bir\niki\nüç'); checks.push('paragraph copy has one line separator');
    await rich.press('Control+x'); assert.equal(await clipboardText(),'bir\niki\nüç'); await rich.press('Control+v');
    assert.equal(await rich.innerText(),'bir\niki\nüç'); checks.push('three-paragraph cut and paste');
    for(let i=0;i<10;i++){await rich.press('Control+a');await rich.press('Control+x');await rich.press('Control+v');assert.equal(await rich.innerText(),'bir\niki\nüç');} checks.push('ten repeated cuts do not accumulate blank lines');
    await stage(rich,'<p>ilk orta son</p>'); await selectChars(rich,4,4); await rich.press('Control+x');
    assert.equal(await rich.innerText(),'ilk son'); assert.equal(await clipboardText(),'orta'); checks.push('word cut leaves exactly one space');
    await rich.press('Control+z'); assert.equal(await rich.innerText(),'ilk orta son'); await rich.press('Control+y'); assert.equal(await rich.innerText(),'ilk son'); checks.push('cut and spacing share one undo step');
    await rich.press('Control+v'); assert.equal(await rich.innerText(),'ilk orta son'); checks.push('paste back into normalized cut gap');
    await stage(rich,'<p>ilk orta son</p>'); await selectChars(rich,3,6); await rich.press('Control+x');
    assert.equal(await rich.innerText(),'ilk son'); assert.equal(await clipboardText(),' orta '); await rich.press('Control+v'); assert.equal(await rich.innerText(),'ilk orta son'); checks.push('cut including both separators preserves one gap');
    await stage(rich,'<p>ilk  orta   son</p>'); await selectChars(rich,5,4); await rich.press('Control+x'); assert.equal(await rich.innerText(),'ilk son'); await rich.press('Control+z'); assert.equal(await rich.innerText(),'ilk  orta   son'); checks.push('cut boundary cleanup preserves original spacing on undo');
    await rich.press('Control+a');
    await app.evaluate(async ({clipboard,ClipboardItem}) => clipboard.write([new ClipboardItem({'text/plain':'alfa\r\n\r\nbeta\r\n\r\ngama','text/html':'<html><body><p>alfa</p><p>beta</p><p>gama</p></body></html>'})]));
    await rich.press('Control+v'); assert.equal(await rich.innerText(),'alfa\nbeta\ngama'); checks.push('external HTML paragraphs have no extra blank lines');
    await stage(rich,'<p>bir</p><p><br></p><p>üç</p>'); await rich.press('Control+a'); await rich.press('Control+c'); assert.equal(await clipboardText(),'bir\n\nüç'); await rich.press('Control+v'); assert.equal(await rich.innerText(),'bir\n\nüç'); checks.push('one intentional empty paragraph stays one blank line');
    await stage(rich,'<pre><code>  alpha  beta\n    gamma</code></pre>'); await rich.press('Control+a'); await rich.press('Control+c'); assert.equal(await clipboardText(),'  alpha  beta\n    gamma'); checks.push('copy preserves code indentation and deliberate spaces');
    await stage(rich,'<p>ilk alfa<br>beta<br>gama son</p>'); await selectChars(rich,4,14); await rich.press('Control+x'); assert.equal(await rich.innerText(),'ilk son'); assert.equal(await clipboardText(),'alfa\nbeta\ngama'); await rich.press('Control+v'); assert.equal(await rich.innerText(),'ilk alfa\nbeta\ngama son'); checks.push('multiline cut normalizes only the joining gap');
    await stage(rich,`önce <span contenteditable="false" data-veloria-inline-file="1" data-native-path="${attachment}" data-name="sample.txt">sample.txt</span> sonra`);
    await win.evaluate(()=>document.addEventListener('copy',event=>{window.mediaCopyPrevented=event.defaultPrevented;},{once:true}));
    await rich.press('Control+a');await rich.press('Control+c');assert.equal(await win.evaluate(()=>window.mediaCopyPrevented),false);checks.push('media selections retain native clipboard handling');
    await rich.press('Control+a'); await win.keyboard.type('https://example.com');
    assert.equal(await rich.locator('a').getAttribute('href'), 'https://example.com/');
    await rich.press('Enter'); await win.keyboard.type('ikinci satir');
    assert.equal(await rich.innerText(), 'https://example.com\nikinci satir'); checks.push('typed link and next line');
    await app.evaluate(({ shell }) => { global.uiLinks = []; global.originalOpenExternal = shell.openExternal; shell.openExternal = async url => { global.uiLinks.push(url); }; });
    await rich.locator('a').click(); assert.deepEqual(await app.evaluate(() => global.uiLinks), ['https://example.com/']); checks.push('single click external dispatch');
    await rich.click(); await rich.press('Control+a'); await paste(rich, 'www.google.com veloria.com');
    assert.equal(await rich.locator('a').count(), 2); checks.push('pasted domain links');
    await rich.press('Home'); await rich.press('ArrowRight'); await win.keyboard.type('X'); await rich.press('Control+z');
    assert.equal(await rich.evaluate(() => getSelection().anchorOffset), 1); checks.push('undo caret');
    await open('İkinci'); await win.locator('.folder-row .row-main').first().dblclick();
    assert.equal(await win.locator('.tab').count(), 3);
    await win.locator('.tab').nth(1).click({ button: 'right' }); await win.getByRole('button', { name: 'Sağdaki sekmeleri kapat', exact: true }).click();
    assert.equal(await win.locator('.tab').count(), 2);
    await win.locator('.tab').last().click({ button: 'right' }); await win.getByRole('button', { name: 'Soldaki sekmeleri kapat', exact: true }).click();
    assert.equal(await win.locator('.tab').count(), 1); checks.push('left and right tab closure');
    await open('Birinci'); await win.locator('.tab').last().click({ button: 'right' }); await win.getByRole('button', { name: 'Diğer sekmeleri kapat', exact: true }).click();
    assert.equal(await win.locator('.tab').count(), 1);
    await win.locator('.tab').first().click({ button: 'middle' }); assert.equal(await win.locator('.tab').count(), 0); checks.push('other and middle-click closure');
    rich = await open('Dosya Eki');
    assert.equal(await rich.locator('[data-veloria-inline-file]').getAttribute('data-native-path'), attachment);
    await rich.click(); await rich.press('End'); await win.keyboard.type(' ek');
    await rich.locator('[data-veloria-inline-file]').dblclick();
    const code = win.locator('#codeArea'); await code.waitFor(); await code.click(); await code.press('End'); await win.keyboard.type('(');
    assert.equal(await code.inputValue(), 'original()'); await code.press('Control+z'); assert.equal(await code.inputValue(), 'original'); await code.press('Control+y'); assert.equal(await code.inputValue(), 'original()'); checks.push('text-file custom edit undo and redo');
    rich = await open('Eski'); await rich.click(); await win.keyboard.type('legacy updated');
    rich = await open('Çakışma'); await rich.click(); await win.keyboard.type('new mirror');
    rich = await open('Birinci'); await rich.click(); await rich.press('End'); await win.keyboard.type(' CLOSE-FLUSH');
    await closeWindow();
    const disk = JSON.parse(await fs.readFile(path.join(data, 'veloria-state.json'), 'utf8'));
    assert.ok(disk.pages.find(p => p.id === 'a').blocks[0].html.includes('CLOSE-FLUSH')); checks.push('immediate-close save');
    assert.equal(await fs.readFile(conflict, 'utf8'), 'DO NOT OVERWRITE');
    const config = JSON.parse(await fs.readFile(path.join(system, 'veloria-native.json'), 'utf8'));
    assert.equal(config.noteFiles.old, oldMirror); assert.ok((await fs.readFile(oldMirror, 'utf8')).includes('legacy updated'));
    assert.equal(path.basename(path.dirname(config.noteFiles.collision)), 'Çakışma');
    assert.notEqual(config.noteFiles.collision, conflict); checks.push('flat layout, legacy paths and collision preservation');
    await start(); assert.equal(await win.locator('.tab').count(), 0); checks.push('restart with closed tabs');
    rich = await open('Dosya Eki'); assert.equal(await rich.locator('[data-veloria-inline-file]').getAttribute('data-native-path'), attachment); checks.push('attachment persistence');
    await win.emulateMedia({ reducedMotion: 'reduce' }); await open('İkinci');
    assert.equal(await win.locator('#content').evaluate(n => n.firstElementChild.getAnimations().filter(a => a.playState === 'running').length), 0); checks.push('reduced motion');

    // Exercise real workbook bytes through the renderer, preload, IPC, filesystem and ZIP parser.
    const first=workbookFixture('Renkli başlık',12.5,true),second=workbookFixture('İkinci kitap',3.25);
    const dropExcel=async(selector,files)=>win.locator(selector).evaluate((target,items)=>{
      const dt=new DataTransfer();
      for(const item of items)dt.items.add(new File([new Uint8Array(item.bytes)],item.name,{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}));
      target.dispatchEvent(new DragEvent('drop',{bubbles:true,cancelable:true,dataTransfer:dt}));
    },files.map(([name,bytes])=>({name,bytes:Array.from(bytes)})));
    await open('İkinci');
    await dropExcel('[data-edit="rich"]',[['Stok.xlsx',first],['Fiyat.xlsx',second]]);
    const inline=win.locator('[data-vx-attachment]');
    await inline.nth(1).waitFor({timeout:20000});
    assert.equal(await inline.count(),2);
    const firstLink=win.locator('[data-vx-attachment][data-name="Stok.xlsx"]');
    const secondLink=win.locator('[data-vx-attachment][data-name="Fiyat.xlsx"]');
    assert.equal(await win.locator('.vx-grid').count(),0);
    for(const [link,bytes] of [[firstLink,first],[secondLink,second]])assert.deepEqual(await fs.readFile(await link.getAttribute('data-path')),bytes);
    await firstLink.click();
    const firstBook=win.locator('.vx-full-host');
    await firstBook.locator('td').first().waitFor({timeout:15000});
    assert.equal(await firstBook.count(),1);
    assert.equal(await firstBook.locator('.vx-grid').evaluate(n=>getComputedStyle(n).overflow),'visible');
    assert.equal(await firstBook.getByRole('button',{name:'↓ Satır'}).count(),0);
    assert.equal(await firstBook.locator('td').first().innerText(),'Renkli başlık');
    const style=await firstBook.locator('td').first().evaluate(n=>{const s=getComputedStyle(n);return {bg:s.backgroundColor,fg:s.color,bold:s.fontWeight,italic:s.fontStyle,align:s.textAlign,span:n.colSpan,border:s.borderBottomColor,wrap:s.whiteSpace}});
    assert.deepEqual(style,{bg:'rgb(255, 255, 0)',fg:'rgb(17, 34, 51)',bold:'700',italic:'italic',align:'center',span:2,border:'rgb(0, 128, 0)',wrap:'pre-wrap'});
    assert.ok(await firstBook.locator('tbody tr').first().evaluate(n=>n.getBoundingClientRect().height)>=39);
    assert.equal(await firstBook.locator('col').nth(1).evaluate(n=>n.style.width),'180px');
    assert.equal(await firstBook.locator('td').filter({hasText:/^12,50$/}).count(),1);
    await firstBook.locator('td[title="=A2*2"]').click();
    assert.match(await firstBook.locator('.vx-formula').innerText(),/=A2\*2/);
    await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows()[0].setSize(800,500));
    const layout=()=>win.locator('#content').evaluate(n=>({width:n.clientWidth,height:n.clientHeight,scrollWidth:n.scrollWidth,scrollHeight:n.scrollHeight,view:n.firstElementChild.getBoundingClientRect().toJSON(),content:n.getBoundingClientRect().toJSON()}));
    const before=await layout();
    assert.ok(before.scrollWidth>before.width&&before.scrollHeight>before.height);
    await win.locator('#sidebarToggle').click();
    assert.equal(await win.locator('#sidebar').isVisible(),false);
    const after=await layout();
    assert.ok(after.width>before.width);
    assert.equal(after.view.x,after.content.x);
    assert.equal(after.view.width,after.width);
    await win.locator('#content').evaluate(n=>{n.scrollLeft=500;n.scrollTop=300});
    assert.ok(await win.locator('#content').evaluate(n=>n.scrollLeft>0&&n.scrollTop>0));
    await firstBook.getByRole('button',{name:'Excel küçült'}).click();
    assert.equal(await firstBook.locator('table').evaluate(n=>n.style.zoom),'0.9');
    await firstBook.getByRole('button',{name:'Excel büyüt'}).click();
    assert.equal(await firstBook.locator('table').evaluate(n=>n.style.zoom),'1');
    await firstBook.getByRole('button',{name:'Genişliğe sığdır'}).click();
    assert.ok(await firstBook.locator('table').evaluate(n=>Number(n.style.zoom)<1));
    await win.locator('#sidebarToggle').click();
    await firstBook.getByRole('button',{name:'Toplam',exact:true}).click();
    await firstBook.locator('td').filter({hasText:'İkinci çalışma sayfası'}).waitFor();
    await open('İkinci');
    await secondLink.click();
    await win.locator('.vx-full-host td').first().waitFor();
    assert.equal(await win.locator('.vx-full-host td').first().innerText(),'İkinci kitap');
    checks.push('single workbook tab, wide laptop scroll, sidebar, fit/zoom, styles, formulas, original bytes');
    await win.locator('.folder-row .row-main').first().click();
    await dropExcel('.folder-view',[['Klasor.xlsx',first]]);
    const direct=path.join(root,'Genel','Klasor.xlsx');
    const row=win.locator('.file-row').filter({hasText:'Klasor.xlsx'});
    await row.waitFor({timeout:20000});assert.deepEqual(await fs.readFile(direct),first);
    assert.equal(await win.locator('.vx-grid').count(),0);
    await row.locator('.vx-file-open').click();
    try{await win.locator('.vx-full-host td').filter({hasText:'Renkli başlık'}).waitFor({timeout:15000})}
    catch(e){console.error('FOLDER EXCEL DIAGNOSTICS',await win.locator('#content').evaluate(n=>({text:n.innerText.slice(0,1000),host:n.querySelector('.vx-full-host')?.shadowRoot?.textContent?.slice(-1000)})));throw e}
    checks.push('direct folder drop and single Veloria file tab');
    await open('İkinci');
    const drag=async(type,selector='#content')=>win.locator(selector).evaluate((n,eventType)=>{
      const dt=new DataTransfer();dt.items.add(new File(['sample'],'sample.txt'));
      n.dispatchEvent(new DragEvent(eventType,{bubbles:true,cancelable:true,dataTransfer:dt}));
    },type);
    await drag('dragover');
    assert.ok(await win.locator('#content').evaluate(n=>n.classList.contains('v690-drop-ready')));
    await drag('dragleave');
    assert.ok(await win.locator('#content').evaluate(n=>!n.classList.contains('v690-drop-ready')));
    await drag('dragover');await win.keyboard.press('Escape');
    assert.ok(await win.locator('#content').evaluate(n=>!n.classList.contains('v690-drop-ready')));
    await drag('dragover');
    await win.waitForFunction(()=>!document.querySelector('#content').classList.contains('v690-drop-ready'));
    checks.push('external drag indicator resets on leave, Escape, and canceled drag timeout');
    await closeWindow();await start();await open('İkinci');
    await win.locator('[data-vx-attachment]').nth(1).waitFor();
    assert.equal(await win.locator('[data-vx-attachment]').count(),2);
    assert.equal(await win.locator('.vx-grid').count(),0);
    checks.push('Excel file links persist without embedded workbooks');

    assert.deepEqual(errors, []);
    await restoreClipboard();
    await closeWindow();
    console.log(JSON.stringify({ passed: checks.length, checks }, null, 2));
  } finally {
    if (app) { if (originalClipboard !== undefined) await restoreClipboard().catch(() => {}); await app.close().catch(() => {}); }
    await fs.rm(root, { recursive: true, force: true });
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
