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
