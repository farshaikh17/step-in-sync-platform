// Run with jsdom 26 available to Node. All records are fictional.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { JSDOM } = require('jsdom');
const html = fs.readFileSync(path.join(__dirname, '../demo/event-desk.html'),'utf8');
const dom = new JSDOM(html, {url:'https://studio.example', runScripts:'dangerously'});
const d = dom.window.document;
function tab(name) { [...d.querySelectorAll('nav button')].find(b=>b.textContent===name).click(); }
function enter(values) {
  const form = d.getElementById('entry');
  values.forEach((value,index)=>form.elements.namedItem('field'+index).value=value);
  form.requestSubmit();
}
const summary=()=>d.getElementById('summary').textContent;
assert.equal(d.querySelectorAll('nav button').length,8);
enter(['Family A','3','2','Table 3','Station']);assert.match(summary(),/3 confirmed · 2 vegetarian/);
enter(['Family A','5','3','Table 3','Airport']);assert.match(summary(),/5 confirmed · 3 vegetarian/);
assert.equal(d.querySelectorAll('tbody tr').length,1);
assert.match(d.getElementById('status').textContent,/Updated existing household RSVP/);
enter(['Family C','2','1','Table 3','']);assert.match(d.getElementById('status').textContent,/already assigned to Family A/);
assert.ok(d.body.classList.contains('hide-pickup-print'));
assert.ok(d.querySelectorAll('.pickup-col').length>=2);
enter(['Family B','1','3','','']);assert.match(d.getElementById('status').textContent,/exceed/);
tab('Vendor budget');enter(['Venue','Hall','5000','6000','1000']);assert.match(summary(),/5,000 outstanding/);
d.querySelector('tbody button').click();enter(['Venue','Hall','5000','6000','2000']);assert.match(summary(),/4,000 outstanding/);
tab('Social drafts');enter(['2026-12-01','Instagram','Demo','Pending','Ready for review']);assert.equal(d.querySelectorAll('tbody tr').length,0);
enter(['2026-12-01','Instagram','Demo','Cleared','Ready for review']);assert.equal(d.querySelectorAll('tbody tr').length,1);
tab('Enquiries');enter(['Customer A','2026-12-02','Website planner','Booked','15000','12000']);assert.match(summary(),/1 booked · ₹12,000/);
const saved=dom.window.localStorage.getItem('step-in-sync.eventdesk.1');
const restored=new JSDOM(html,{url:'https://studio.example',runScripts:'dangerously',beforeParse(w){w.localStorage.setItem('step-in-sync.eventdesk.1',saved)}});
assert.match(restored.window.document.getElementById('summary').textContent,/7 confirmed/);
assert.equal(dom.window.csvCell('=FORMULA'),'"\'=FORMULA"');
assert.equal(dom.window.csvCell('He said "yes"'),'"He said ""yes"""');
dom.window.close();restored.window.close();console.log('Event desk DOM checks passed.');
