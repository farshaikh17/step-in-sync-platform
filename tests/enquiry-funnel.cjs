// Run with jsdom available to Node. All records are fictional.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { JSDOM } = require('jsdom');

const sangeetHtml = fs.readFileSync(path.join(__dirname, '../demo/sangeet-planner.html'), 'utf8');
const enquiryHtml = fs.readFileSync(path.join(__dirname, '../demo/enquiry.html'), 'utf8');

// 1. Sangeet planner carries ?ref=studio_raj&utm_campaign=reels_nov into WhatsApp and enquiry link
const dom1 = new JSDOM(sangeetHtml, {
  url: 'https://stepinsync.in/sangeet-planner.html?ref=studio_raj&utm_campaign=reels_nov',
  runScripts: 'dangerously',
});
const d1 = dom1.window.document;
assert.match(d1.getElementById('summary').textContent, /34 minutes/);
assert.match(decodeURIComponent(d1.getElementById('quote').href), /Ref: studio_raj/);
assert.match(decodeURIComponent(d1.getElementById('quote').href), /Campaign: reels_nov/);
assert.match(d1.getElementById('enquiry').href, /ref=studio_raj/);
assert.match(d1.getElementById('enquiry').href, /utm_campaign=reels_nov/);

// 2. Enquiry page carries attribution, saves one record, handles duplicate submission, and syncs to Event Desk
const attrJson = dom1.window.localStorage.getItem('step-in-sync.attribution.v1');
const dom2 = new JSDOM(enquiryHtml, {
  url: 'https://stepinsync.in/enquiry.html?ref=studio_raj&utm_campaign=reels_nov&acts=6&mins=34',
  runScripts: 'dangerously',
  beforeParse(w) {
    if (attrJson) w.localStorage.setItem('step-in-sync.attribution.v1', attrJson);
  },
});
const d2 = dom2.window.document;
d2.querySelector('[data-pkg="Planner Pro"]').click();
d2.getElementById('client').value = 'Aanya & Kabir';
d2.getElementById('phone').value = '+91 98000 12345';
d2.getElementById('eventDate').value = '2026-12-18';
d2.getElementById('consent').checked = true;
d2.getElementById('enquiryForm').requestSubmit();

assert.match(d2.getElementById('receiptDetails').textContent, /reels_nov/);
assert.match(d2.getElementById('receiptDetails').textContent, /studio_raj/);
assert.match(d2.getElementById('receiptDetails').textContent, /Planner Pro/);
assert.match(d2.getElementById('receiptDetails').textContent, /Granted/);

// Submit duplicate with same phone and date
d2.getElementById('enquiryForm').requestSubmit();
assert.match(d2.getElementById('status').textContent, /Duplicate enquiry detected/);

const enquiries = JSON.parse(dom2.window.localStorage.getItem('step-in-sync.enquiries.v1'));
assert.equal(enquiries.length, 1);

const desk = JSON.parse(dom2.window.localStorage.getItem('step-in-sync.eventdesk.1'));
assert.equal(desk['Enquiries'].length, 1);
assert.equal(desk['Enquiries'][0][2], 'Referral: studio_raj');

dom1.window.close();
dom2.window.close();
console.log('Enquiry funnel & partner attribution checks passed.');
