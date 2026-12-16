'use strict';
/* systems/stubs.js — placeholders for the remaining major systems.
   Each registers a definition with available:false, so it appears in the UI
   as a locked chip with its planned scope. To implement one, copy the full
   contract documented in README.md ("Adding a system") into
   js/systems/<id>.js — you can delete its entry here once it exists. */

function registerStub(def) {
  registerSystem(Object.assign({ available: false }, def));
}

registerStub({
  id: 'skeletal', name: 'Skeletal System', short: 'Skeletal',
  icon: '🦴', color: '#e7e2d5',
  blurb: '206 bones plus cartilage, ligaments and tendons — frame, shield and mineral bank.',
  planned: ['interactive skeleton layer', 'bone-marrow blood cell output (EPO from the kidneys!)', 'calcium store dynamics'],
});

registerStub({
  id: 'reproductive', name: 'Reproductive System', short: 'Reproductive',
  icon: '🧬', color: '#f78fb3',
  blurb: 'Sex cells and hormones — the only system not required to keep the individual alive.',
  planned: ['cycle-phase hormone model', 'gonad-endocrine coupling', 'prenatal overview mode'],
});
