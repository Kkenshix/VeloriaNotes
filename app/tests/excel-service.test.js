'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {isExcel,isXmlExcel,allowedPart,readWorkbook}=require('../excel-service');
const {pageFolderFromMeta}=require('../file-service');
const path=require('node:path');
test('Excel extensions and allowed workbook XML parts',()=>{
 assert.equal(isExcel('Test.XLSX'),true);assert.equal(isExcel('Test.xls'),true);assert.equal(isExcel('Test.zip'),false);
 assert.equal(isXmlExcel('Test.xls'),false);assert.equal(allowedPart('xl/worksheets/sheet1.xml'),true);
 assert.equal(allowedPart('xl/worksheets/../../secret.xml'),false);assert.equal(allowedPart('xl/vbaProject.bin'),false);
});
test('legacy binary files fail closed without modifying source',async()=>{await assert.rejects(readWorkbook('missing.xls'),/Excel/);});
test('direct folder import preserves normal page path',()=>{
 const meta={categoryPath:['A','B'],pageTitle:'C'};
 assert.equal(pageFolderFromMeta(meta),path.join('A','B','C'));
 assert.equal(pageFolderFromMeta({...meta,directFolder:true}),path.join('A','B'));
});

const fs=require('node:fs/promises'),os=require('node:os');
function zip(parts){
 const local=[],central=[];let offset=0;
 for(const [name,value] of Object.entries(parts)){
  const n=Buffer.from(name),data=Buffer.from(value),l=Buffer.alloc(30),c=Buffer.alloc(46);
  l.writeUInt32LE(0x04034b50);l.writeUInt16LE(20,4);l.writeUInt32LE(data.length,18);l.writeUInt32LE(data.length,22);l.writeUInt16LE(n.length,26);
  c.writeUInt32LE(0x02014b50);c.writeUInt16LE(20,4);c.writeUInt16LE(20,6);c.writeUInt32LE(data.length,20);c.writeUInt32LE(data.length,24);c.writeUInt16LE(n.length,28);c.writeUInt32LE(offset,42);
  local.push(l,n,data);central.push(c,n);offset+=l.length+n.length+data.length;
 }
 const dir=Buffer.concat(central),end=Buffer.alloc(22);end.writeUInt32LE(0x06054b50);end.writeUInt16LE(Object.keys(parts).length,8);end.writeUInt16LE(Object.keys(parts).length,10);end.writeUInt32LE(dir.length,12);end.writeUInt32LE(offset,16);
 return Buffer.concat([...local,dir,end]);
}
test('read multiple worksheet parts without changing original workbook',async t=>{
 const root=await fs.mkdtemp(path.join(os.tmpdir(),'veloria-excel-'));t.after(()=>fs.rm(root,{recursive:true,force:true}));
 const file=path.join(root,'book.xlsx'),original=zip({'xl/workbook.xml':'<workbook><sheets><sheet name="A"/><sheet name="B"/></sheets></workbook>','xl/_rels/workbook.xml.rels':'<Relationships/>','xl/worksheets/sheet1.xml':'<worksheet><sheetData><row r="1"><c r="A1"><v>42</v></c></row></sheetData></worksheet>','xl/worksheets/sheet2.xml':'<worksheet><sheetData/></worksheet>','xl/vbaProject.bin':'not executable'});
 await fs.writeFile(file,original);
 const book=await readWorkbook(file);assert.match(book.workbook,/name="B"/);
 assert.match((await readWorkbook(file,'xl/worksheets/sheet1.xml')).sheet,/<v>42/);
 assert.match((await readWorkbook(file,'xl/worksheets/sheet2.xml')).sheet,/sheetData/);
 await assert.rejects(readWorkbook(file,'xl/vbaProject.bin'),/Geçersiz/);
 assert.deepEqual(await fs.readFile(file),original);
});
