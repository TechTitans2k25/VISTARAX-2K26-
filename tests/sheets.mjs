// Run the deployed source unchanged against in-memory Apps Script services.
import { readFileSync } from "node:fs";
import vm from "node:vm";
import { randomBytes, randomUUID, createHmac } from "node:crypto";
import assert from "node:assert/strict";
const SECRET = randomBytes(32).toString("hex");
const properties = {WEBHOOK_SECRET: SECRET, SPREADSHEET_ID: "fixture"};
const rows = [];
let locked = false;
let writes = 0;
const sheet = {
  getLastRow: () => rows.length,
  getMaxRows: () => 1000,
  setFrozenRows() {},
  getRange(start, col, n, width) {
    return {
      setValues(values) {
        assert(locked);
        assert.equal(n, values.length);
        writes++;
        values.forEach((row, i) => {
          assert.equal(width, row.length);
          rows[start-1+i] = row.map(v => typeof v === "string" ? v.replace(/^'/,"") : v);
        });
      },
      getValues() {return rows.slice(start-1, start-1+n).map(r=>[r[0]]);},
      clearContent() { rows.splice(start-1,n); },
      setFontWeight(){return this;}, setBackground(){return this;}, setFontColor(){return this;},
    };
  }
};
const ctx = vm.createContext({
  PropertiesService: {getScriptProperties: () => ({
    getProperty:k=>properties[k],getProperties:()=>({...properties}),
    setProperty:(k,v)=>properties[k]=v,deleteProperty:k=>delete properties[k],
  })},
  ContentService: {MimeType:{JSON:"json"},createTextOutput:text=>({setMimeType:()=>JSON.parse(text)})},
  LockService: { getScriptLock:()=>({tryLock:()=>locked=true,releaseLock:()=>locked=false}) },
  Utilities: {Charset:{UTF_8:"utf8"},computeHmacSha256Signature:(text,key)=>new Int8Array(createHmac("sha256",key).update(text).digest())},
  SpreadsheetApp: {openById:id=>({getSheetByName:()=>id==="fixture"?sheet:null}),flush(){}}
});
vm.runInContext(readFileSync("google-sheets/Code.gs","utf8"),ctx);
const send=envelope=>ctx.doPost({postData:{contents:JSON.stringify(envelope)}});
const row=["VX26-ABCDEF","TEAM","=example",...Array(20).fill("text")];
row[17]="012345678901";
function sign(overrides) {
  const message=JSON.stringify({spreadsheetId:"fixture",nonce:randomUUID(),timestamp:Date.now(),action:"UPSERT_ROW",headers:Array(23).fill("title"),values:[row],...overrides});
  return {message,signature:createHmac("sha256",SECRET).update(message).digest("hex")};
}
const accepted=sign();
assert(!send({secret:SECRET}).ok);
assert(!send({...accepted,message:accepted.message+" "}).ok);
assert(!send(sign({timestamp:Date.now()-300000})).ok);
assert(!send(sign({timestamp:Date.now()+300000})).ok);
assert(!send(sign({spreadsheetId:"other"})).ok);
assert(!send(sign({values:[["short"]]})).ok);
assert.equal(writes,0);
assert(send(accepted).ok);
assert(!send(accepted).ok);
assert.equal(writes,1);
assert.equal(ctx.safeCell("=example"),"'=example");
assert.equal(rows[1][17],"012345678901");
assert(send(sign()).ok);
assert.equal(rows.length,2);
assert(send(sign({action:"SYNC_ALL",values:[row,["VX26-ZZZZZZ",...row.slice(1)]]})).ok);
assert.equal(rows.length,3);
assert(send(sign({action:"SYNC_ALL"})).ok);
assert.equal(rows.length,2);
assert(!locked);
console.log("Apps Script simulator passed signature, expiry, replay, schema, text, upsert and full sync checks.");
