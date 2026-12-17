/* Layer C: illustration engine. Each generator renders an asset from parameters in media.json.
   Nothing here knows anything about species — only shapes and colours. */
window.MX = window.MX || {};
(function (MX) {
  'use strict';
  const esc = MX.esc;
  const art = MX.art;

  // ---------------------------------------------------------------- portrait
  const FACES = {
    heart: { plate: 'M100 58C86 54 68 62 63 84C58 108 70 150 100 160C130 150 142 108 137 84C132 62 114 54 100 58Z', eye: [[79, 95], [121, 95]], noseY: 112, mouthY: 130, mouthW: 14, brow: ['M66 86Q79 76 92 84', 'M108 84Q121 76 134 86'] },
    round: { plate: 'M100 60C78 60 62 78 62 102C62 128 80 152 100 152C120 152 138 128 138 102C138 78 122 60 100 60Z', eye: [[79, 97], [121, 97]], noseY: 112, mouthY: 128, mouthW: 14, brow: ['M66 88Q79 80 92 86', 'M108 86Q121 80 134 88'] },
    narrow: { plate: 'M100 60C84 60 72 76 70 98C68 124 82 152 100 162C118 152 132 124 130 98C128 76 116 60 100 60Z', eye: [[82, 96], [118, 96]], noseY: 116, mouthY: 136, mouthW: 12, brow: ['M70 88Q82 80 94 86', 'M106 86Q118 80 130 88'] },
    small: { plate: 'M100 72C86 72 76 84 74 100C72 120 82 142 100 150C118 142 128 120 126 100C124 84 114 72 100 72Z', eye: [[84, 102], [116, 102]], noseY: 118, mouthY: 134, mouthW: 11, brow: ['M72 92Q84 84 96 90', 'M104 90Q116 84 128 92'] },
    mandrill: { plate: 'M100 56C82 56 66 68 64 88C62 104 66 118 74 132C82 146 90 160 100 162C110 160 118 146 126 132C134 118 138 104 136 88C134 68 118 56 100 56Z', eye: [[80, 92], [120, 92]], noseY: 124, mouthY: 142, mouthW: 16, brow: ['M66 84Q80 74 94 82', 'M106 82Q120 74 134 84'] }
  };
  const HEAD = 'M100 24C62 24 34 54 34 96C34 134 60 168 100 168C140 168 166 134 166 96C166 54 138 24 100 24Z';
  const BODY = 'M14 200C22 166 58 154 100 154C142 154 178 166 186 200Z';
  const DEFAULT_PORTRAIT = {
    fur: '#5a4634', furDark: '#3b2d22', furLight: '#7c6449', skin: '#d9a77c', skinDark: '#b98459', skinLight: '#ecc39b',
    iris: '#7a4a1e', eye: '#1b0f08', faceShape: 'heart', earSize: 1, eyeSize: 1, eyeRing: null, crest: null, crestColor: null,
    fringe: null, beard: null, cheekPouches: false, browRidge: true, muzzle: true, stripes: false, chest: null, headWide: 1,
    flatNose: false, lipWidth: 1.8, lipColor: '#3a2416', detail: false, bg: null, bgDark: null, par: 'xMidYMid slice'
  };

  art.portrait = function (spec, opts) {
    opts = opts || {};
    const s = Object.assign({}, DEFAULT_PORTRAIT, spec);
    const f = FACES[s.faceShape] || FACES.heart;
    const uid = opts.uid || ('p' + Math.random().toString(36).slice(2, 8));
    const es = s.eyeSize, ear = s.earSize, wide = s.headWide || 1;
    const wrap = wide === 1 ? '' : ` transform="translate(100 0) scale(${wide} 1) translate(-100 0)"`;
    let o = `<svg viewBox="0 0 200 200" preserveAspectRatio="${s.par}" ${opts.label ? `role="img" aria-label="${esc(opts.label)}"` : 'aria-hidden="true" focusable="false"'}>`;
    o += `<defs>
      <linearGradient id="${uid}f" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${s.furLight}"/><stop offset=".5" stop-color="${s.fur}"/><stop offset="1" stop-color="${s.furDark}"/></linearGradient>
      <radialGradient id="${uid}v" cx="50%" cy="42%" r="62%"><stop offset=".5" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".26"/></radialGradient>
      <radialGradient id="${uid}s" cx="50%" cy="40%" r="60%"><stop offset="0" stop-color="${s.skinLight}" stop-opacity=".7"/><stop offset=".75" stop-color="${s.skinLight}" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".14"/></radialGradient>
      ${s.bg ? `<radialGradient id="${uid}b" cx="50%" cy="36%" r="78%"><stop offset="0" stop-color="${s.bg}"/><stop offset="1" stop-color="${s.bgDark || s.bg}"/></radialGradient>` : ''}
    </defs>`;
    if (s.bg) o += `<rect width="200" height="200" fill="url(#${uid}b)"/>`;
    o += `<path d="${BODY}" fill="url(#${uid}f)"/>`;
    if (s.chest) o += `<path d="M100 164C88 164 78 178 74 200H126C122 178 112 164 100 164Z" fill="${s.chest}"/>`;
    // ears
    o += `<g data-part="ears">`;
    [[34, 100, 1], [166, 100, -1]].forEach(([x, y, dir]) => {
      o += `<ellipse cx="${x}" cy="${y}" rx="${11 * ear}" ry="${14 * ear}" fill="${s.skin}"/>`;
      o += `<ellipse cx="${x + dir * 1.5}" cy="${y + 1}" rx="${6 * ear}" ry="${8.5 * ear}" fill="${s.skinDark}" opacity=".5"/>`;
    });
    o += `</g>`;
    // head
    o += `<g${wrap}><path d="${HEAD}" fill="url(#${uid}f)"/><path d="${HEAD}" fill="url(#${uid}v)"/></g>`;
    // crest
    if (s.crest === 'tamarin') {
      o += `<path d="M56 84C40 50 58 14 100 6C142 14 160 50 144 84C134 56 120 40 100 40C80 40 66 56 56 84Z" fill="${s.crestColor}"/>`;
      o += `<path d="M64 30L58 10L72 24ZM80 16L78 2L90 16ZM100 12V-2V12ZM120 16L122 2L110 16ZM136 30L142 10L128 24Z" fill="${s.crestColor}"/>`;
      if (s.detail) o += `<path d="M70 60C80 46 120 46 130 60M84 44L80 26M116 44L120 26" stroke="#d8d0c0" stroke-width="1" fill="none" opacity=".7"/>`;
    } else if (s.crest === 'pointed') {
      o += `<path d="M84 36C90 22 96 14 100 8C104 14 110 22 116 36C108 30 92 30 84 36Z" fill="${s.crestColor || s.furLight}"/>`;
    }
    // face plate
    o += `<g${wrap}>`;
    o += `<path d="${f.plate}" fill="${s.skin}"/>`;
    o += `<path d="${f.plate}" fill="url(#${uid}s)"/>`;
    if (s.stripes) {
      o += `<path d="M100 60L95 92L96 124L100 138L104 124L105 92Z" fill="#c42b1c"/>`;
      o += `<path d="M66 84C48 92 46 124 64 150C56 126 56 104 66 84Z" fill="#3a6fd8"/><path d="M134 84C152 92 154 124 136 150C144 126 144 104 134 84Z" fill="#3a6fd8"/>`;
      o += `<path d="M60 96C54 110 56 126 62 138M62 92C56 108 58 128 66 142M140 96C146 110 144 126 138 138M138 92C144 108 142 128 134 142" stroke="#9bbcff" stroke-width="1.2" fill="none" opacity=".75"/>`;
      o += `<ellipse cx="100" cy="134" rx="24" ry="17" fill="#e8a6a2" opacity=".5"/>`;
    }
    o += `</g>`;
    if (s.fringe) o += `<path d="M62 72C40 78 32 114 46 146C52 158 60 166 72 166C60 140 56 108 66 76Z" fill="${s.fringe}"/><path d="M138 72C160 78 168 114 154 146C148 158 140 166 128 166C140 140 144 108 134 76Z" fill="${s.fringe}"/>`;
    if (s.browRidge) f.brow.forEach((d) => { o += `<path d="${d}" stroke="${s.skinDark}" stroke-width="3" fill="none" stroke-linecap="round" opacity=".55"/>`; });
    // eyes
    const ny = f.noseY, my = f.mouthY, mw = f.mouthW;
    o += `<g data-part="eyes">`;
    f.eye.forEach(([x, y]) => {
      o += `<g data-eye data-cx="${x}" data-cy="${y}">`;
      if (s.eyeRing) o += `<ellipse cx="${x}" cy="${y}" rx="${10.5 * es}" ry="${8.5 * es}" fill="${s.eyeRing}" opacity=".9"/>`;
      o += `<ellipse cx="${x}" cy="${y}" rx="${8 * es}" ry="${6.4 * es}" fill="${s.eye}"/>`;
      o += `<circle cx="${x}" cy="${y}" r="${5 * es}" fill="${s.iris}"/>`;
      o += `<circle cx="${x}" cy="${y}" r="${2.4 * es}" fill="#000"/>`;
      o += `<circle cx="${x + 1.6 * es}" cy="${y - 1.6 * es}" r="${1.2 * es}" fill="#fff" opacity=".92"/>`;
      o += `<path d="M${x - 8 * es} ${y - 1}Q${x} ${y - 7 * es} ${x + 8 * es} ${y - 1}" stroke="${s.skinDark}" stroke-width="1.2" fill="none" opacity=".7"/>`;
      o += `</g>`;
    });
    o += `</g>`;
    // nose
    if (!s.flatNose) {
      o += `<path d="M100 ${ny - 18}L100 ${ny - 5}" stroke="${s.skinDark}" stroke-width="1.2" opacity=".35"/>`;
      o += `<ellipse cx="95.5" cy="${ny}" rx="2.3" ry="1.7" fill="${s.lipColor}"/><ellipse cx="104.5" cy="${ny}" rx="2.3" ry="1.7" fill="${s.lipColor}"/>`;
      o += `<path d="M93 ${ny - 3}Q100 ${ny - 7} 107 ${ny - 3}" stroke="${s.skinDark}" stroke-width="1.4" fill="none" opacity=".6"/>`;
    } else {
      o += `<ellipse cx="92" cy="${ny}" rx="3" ry="2.2" fill="${s.lipColor}"/><ellipse cx="108" cy="${ny}" rx="3" ry="2.2" fill="${s.lipColor}"/>`;
      o += `<path d="M88 ${ny - 5}Q100 ${ny - 10} 112 ${ny - 5}" stroke="${s.skinDark}" stroke-width="1.4" fill="none" opacity=".6"/>`;
    }
    // muzzle + mouth
    if (s.muzzle) o += `<ellipse cx="100" cy="${my - 7}" rx="${mw + 7}" ry="11" fill="${s.skinLight}" opacity=".45"/>`;
    o += `<g data-part="mouth" data-cx="100" data-cy="${my}" data-w="${mw}"><path data-role="mouth" d="M${100 - mw} ${my}Q100 ${my + 5} ${100 + mw} ${my}" stroke="${s.lipColor}" stroke-width="${s.lipWidth}" fill="none" stroke-linecap="round"/><path data-role="teethline" d="" fill="none" stroke="#b9a890" stroke-width="0.9" opacity="0"/></g>`;
    if (s.cheekPouches) o += `<ellipse cx="68" cy="${my - 2}" rx="9" ry="7" fill="${s.skinLight}" opacity=".55"/><ellipse cx="132" cy="${my - 2}" rx="9" ry="7" fill="${s.skinLight}" opacity=".55"/>`;
    if (s.beard) o += `<path d="M${100 - mw - 7} ${my + 3}C${100 - mw - 5} ${my + 22} 88 ${my + 32} 100 ${my + 37}C112 ${my + 32} ${100 + mw + 5} ${my + 22} ${100 + mw + 7} ${my + 3}C${100 + mw} ${my + 16} ${100 - mw} ${my + 16} ${100 - mw - 7} ${my + 3}Z" fill="${s.beard}" opacity=".85"/>`;
    if (s.detail) {
      o += `<g stroke="${s.furDark}" stroke-width="1.1" stroke-linecap="round" opacity=".45" fill="none">`;
      [[84, 30, 80, 18], [92, 26, 90, 12], [100, 24, 100, 10], [108, 26, 110, 12], [116, 30, 120, 18], [72, 40, 64, 30], [128, 40, 136, 30], [60, 62, 50, 54], [140, 62, 150, 54], [52, 110, 42, 106], [148, 110, 158, 106], [56, 140, 46, 140], [144, 140, 154, 140]].forEach(([a, b, c, d]) => { o += `<path d="M${a} ${b}L${c} ${d}"/>`; });
      o += `</g>`;
    }
    o += `</svg>`;
    return o;
  };

  // ---------------------------------------------------------------- human face (for the AU12 decoder)
  art.humanFace = function (spec, opts) {
    opts = opts || {};
    const s = Object.assign({ skin: '#e9c3a6', skinDark: '#c99578', hair: '#3b2a1e', iris: '#5b6b3c', shirt: '#2d6b52', bg: null, bgDark: null }, spec);
    const uid = opts.uid || ('hf' + Math.random().toString(36).slice(2, 8));
    let o = `<svg viewBox="0 0 200 200" preserveAspectRatio="xMidYMid slice" ${opts.label ? `role="img" aria-label="${esc(opts.label)}"` : 'aria-hidden="true" focusable="false"'}>`;
    o += `<defs>${s.bg ? `<radialGradient id="${uid}b" cx="50%" cy="36%" r="78%"><stop offset="0" stop-color="${s.bg}"/><stop offset="1" stop-color="${s.bgDark || s.bg}"/></radialGradient>` : ''}
      <radialGradient id="${uid}s" cx="50%" cy="42%" r="60%"><stop offset=".6" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".16"/></radialGradient></defs>`;
    if (s.bg) o += `<rect width="200" height="200" fill="url(#${uid}b)"/>`;
    o += `<path d="M28 200C34 176 64 166 100 166C136 166 166 176 172 200Z" fill="${s.shirt}"/>`;
    o += `<path d="M86 150L84 176L116 176L114 150Z" fill="${s.skin}"/>`;
    o += `<path d="M50 104m-7 0a7 10 0 1 0 14 0a7 10 0 1 0 -14 0" fill="${s.skin}"/><path d="M150 104m-7 0a7 10 0 1 0 14 0a7 10 0 1 0 -14 0" fill="${s.skin}"/>`;
    // hair behind
    o += `<path d="M100 20C60 20 34 48 34 96C34 120 40 136 50 146L54 108C56 68 76 46 100 46C124 46 144 68 146 108L150 146C160 136 166 120 166 96C166 48 140 20 100 20Z" fill="${s.hair}"/>`;
    // face
    o += `<path d="M100 36C72 36 54 58 54 94C54 128 72 160 100 164C128 160 146 128 146 94C146 58 128 36 100 36Z" fill="${s.skin}"/>`;
    o += `<path d="M100 36C72 36 54 58 54 94C54 128 72 160 100 164C128 160 146 128 146 94C146 58 128 36 100 36Z" fill="url(#${uid}s)"/>`;
    o += `<path d="M56 76C62 50 82 38 100 40C118 38 138 50 144 76C130 60 114 52 100 54C86 52 70 60 56 76Z" fill="${s.hair}"/>`;
    // brows
    o += `<path d="M70 86Q82 80 94 85" stroke="${s.hair}" stroke-width="2.6" fill="none" stroke-linecap="round"/><path d="M106 85Q118 80 130 86" stroke="${s.hair}" stroke-width="2.6" fill="none" stroke-linecap="round"/>`;
    // eyes
    o += `<g data-part="eyes">`;
    [[82, 98], [118, 98]].forEach(([x, y]) => {
      o += `<g data-eye data-cx="${x}" data-cy="${y}">`;
      o += `<ellipse cx="${x}" cy="${y}" rx="9" ry="5.6" fill="#fff"/>`;
      o += `<circle cx="${x}" cy="${y}" r="4.3" fill="${s.iris}"/><circle cx="${x}" cy="${y}" r="2" fill="#000"/><circle cx="${x + 1.4}" cy="${y - 1.4}" r="1" fill="#fff"/>`;
      o += `<path d="M${x - 9} ${y - 1}Q${x} ${y - 7} ${x + 9} ${y - 1}" stroke="${s.hair}" stroke-width="1.6" fill="none"/>`;
      o += `</g>`;
    });
    o += `</g>`;
    o += `<g data-part="cheeks" opacity="0"><ellipse cx="76" cy="118" rx="9" ry="5" fill="#e39a86" opacity=".5"/><ellipse cx="124" cy="118" rx="9" ry="5" fill="#e39a86" opacity=".5"/><path d="M70 112Q76 116 82 112" stroke="${s.skinDark}" stroke-width="1.2" fill="none"/><path d="M118 112Q124 116 130 112" stroke="${s.skinDark}" stroke-width="1.2" fill="none"/></g>`;
    o += `<path d="M100 96L98 116Q100 119 102 116" stroke="${s.skinDark}" stroke-width="1.6" fill="none" stroke-linecap="round"/>`;
    o += `<ellipse cx="96" cy="117" rx="1.4" ry="1" fill="${s.skinDark}"/><ellipse cx="104" cy="117" rx="1.4" ry="1" fill="${s.skinDark}"/>`;
    o += `<g data-part="mouth" data-cx="100" data-cy="132" data-w="13"><path data-role="mouth" d="M87 132Q100 136 113 132" stroke="#b5574a" stroke-width="2" fill="none" stroke-linecap="round"/><path data-role="teeth" d="" fill="#fff" opacity="0"/></g>`;
    o += `</svg>`;
    return o;
  };

  // ---------------------------------------------------------------- schematic head (Kindchenschema morph)
  art.schematicHead = function (p, opts) {
    opts = opts || {};
    const uid = opts.uid || ('sh' + Math.random().toString(36).slice(2, 8));
    const { top, chin, headW, chinW, browY, eyeY, eyeR, noseTop, noseY, mouthY, mouthW } = p;
    const fw = p.faceW / 2, hw = headW / 2, cw = chinW / 2, h = chin - top;
    const skin = p.skin, skinDark = p.skinDark, fur = p.furColor, furDark = p.furDark;
    const head = `M100 ${top}C${100 + hw * 0.7} ${top} ${100 + hw} ${top + h * 0.22} ${100 + hw} ${top + h * 0.45}C${100 + hw} ${top + h * 0.7} ${100 + cw} ${top + h * 0.92} 100 ${chin}C${100 - cw} ${top + h * 0.92} ${100 - hw} ${top + h * 0.7} ${100 - hw} ${top + h * 0.45}C${100 - hw} ${top + h * 0.22} ${100 - hw * 0.7} ${top} 100 ${top}Z`;
    const ft = top + h * (p.fur ? 0.15 : 0.19);
    const face = `M100 ${ft}C${100 + fw * 0.42} ${ft} ${100 + fw * 0.64} ${ft + (eyeY - ft) * 0.45} ${100 + fw * 0.98} ${eyeY}C${100 + fw * 0.9} ${eyeY + (chin - eyeY) * 0.5} ${100 + cw * 0.92} ${eyeY + (chin - eyeY) * 0.82} 100 ${chin}C${100 - cw * 0.92} ${eyeY + (chin - eyeY) * 0.82} ${100 - fw * 0.9} ${eyeY + (chin - eyeY) * 0.5} ${100 - fw * 0.98} ${eyeY}C${100 - fw * 0.64} ${ft + (eyeY - ft) * 0.45} ${100 - fw * 0.42} ${ft} 100 ${ft}Z`;
    let o = `<svg viewBox="0 0 200 210" preserveAspectRatio="xMidYMid meet" ${opts.label ? `role="img" aria-label="${esc(opts.label)}"` : 'aria-hidden="true" focusable="false"'}>`;
    o += `<defs><radialGradient id="${uid}v" cx="50%" cy="40%" r="62%"><stop offset=".55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".22"/></radialGradient></defs>`;
    // ears
    o += `<ellipse cx="${100 - hw - 2}" cy="${eyeY}" rx="8" ry="10" fill="${p.fur ? fur : skin}"/><ellipse cx="${100 + hw + 2}" cy="${eyeY}" rx="8" ry="10" fill="${p.fur ? fur : skin}"/>`;
    // head
    o += `<path d="${head}" fill="${p.fur ? fur : p.coat || skin}"/><path d="${head}" fill="url(#${uid}v)"/>`;
    // face plate
    o += `<path d="${face}" fill="${skin}"/>`;
    if (p.fur) {
      // fluffy fur edge strokes
      o += `<g stroke="${furDark}" stroke-width="1.4" stroke-linecap="round" fill="none" opacity=".5">`;
      for (let i = 0; i < 14; i++) {
        const a = Math.PI * (1.08 + i / 13 * 0.84);
        const x = 100 + Math.cos(a) * hw, y = top + h * 0.45 + Math.sin(a) * (h * 0.45);
        o += `<path d="M${x.toFixed(1)} ${y.toFixed(1)}l${(Math.cos(a) * 7).toFixed(1)} ${(Math.sin(a) * 7).toFixed(1)}"/>`;
      }
      o += `</g>`;
    } else {
      // infant hair cap + curl
      o += `<path d="M100 ${top}C${100 - hw * 0.5} ${top} ${100 - hw * 0.86} ${top + h * 0.1} ${100 - hw * 0.95} ${top + h * 0.3}C${100 - hw * 0.7} ${top + h * 0.2} ${100 - hw * 0.3} ${top + h * 0.14} 100 ${top + h * 0.14}C${100 + hw * 0.3} ${top + h * 0.14} ${100 + hw * 0.7} ${top + h * 0.2} ${100 + hw * 0.95} ${top + h * 0.3}C${100 + hw * 0.86} ${top + h * 0.1} ${100 + hw * 0.5} ${top} 100 ${top}Z" fill="${p.hairColor}"/>`;
      o += `<path d="M100 ${top}C96 ${top - 8} 104 ${top - 12} 108 ${top - 6}" stroke="${p.hairColor}" stroke-width="2.4" fill="none" stroke-linecap="round"/>`;
    }
    // brow ridge shading
    if (p.browRidge) o += `<path d="M${100 - fw * 0.95} ${eyeY - 4}C${100 - fw * 0.6} ${browY + 2} ${100 - fw * 0.2} ${browY + 2} 100 ${browY + 6}C${100 + fw * 0.2} ${browY + 2} ${100 + fw * 0.6} ${browY + 2} ${100 + fw * 0.95} ${eyeY - 4}C${100 + fw * 0.6} ${eyeY - 10} ${100 + fw * 0.3} ${eyeY - 10} 100 ${eyeY - 9}C${100 - fw * 0.3} ${eyeY - 10} ${100 - fw * 0.6} ${eyeY - 10} ${100 - fw * 0.95} ${eyeY - 4}Z" fill="${skinDark}" opacity=".5"/>`;
    // muzzle shading
    if (p.fur) o += `<path d="M${100 - fw * 0.62} ${noseTop}C${100 - fw * 0.6} ${noseTop + 10} ${100 - fw * 0.4} ${chin - 6} 100 ${chin}C${100 + fw * 0.4} ${chin - 6} ${100 + fw * 0.6} ${noseTop + 10} ${100 + fw * 0.62} ${noseTop}Z" fill="#fff" opacity=".16"/>`;
    // ridges (mandrill)
    if (p.ridges) {
      o += `<path d="M100 ${browY - 2}L96 ${eyeY + 14}L97 ${noseTop + 10}L100 ${noseTop + 22}L103 ${noseTop + 10}L104 ${eyeY + 14}Z" fill="#c42b1c"/>`;
      o += `<path d="M${100 - fw * 0.98} ${eyeY - 2}C${100 - fw * 1.25} ${eyeY + 10} ${100 - fw * 1.2} ${eyeY + 40} ${100 - fw * 0.9} ${eyeY + 60}C${100 - fw * 1.02} ${eyeY + 38} ${100 - fw * 1.02} ${eyeY + 14} ${100 - fw * 0.98} ${eyeY - 2}Z" fill="#3a6fd8"/>`;
      o += `<path d="M${100 + fw * 0.98} ${eyeY - 2}C${100 + fw * 1.25} ${eyeY + 10} ${100 + fw * 1.2} ${eyeY + 40} ${100 + fw * 0.9} ${eyeY + 60}C${100 + fw * 1.02} ${eyeY + 38} ${100 + fw * 1.02} ${eyeY + 14} ${100 + fw * 0.98} ${eyeY - 2}Z" fill="#3a6fd8"/>`;
      o += `<path d="M${100 - mouthW - 6} ${mouthY + 2}C${100 - mouthW - 4} ${mouthY + 20} ${100 - 6} ${mouthY + 30} 100 ${mouthY + 32}C${100 + 6} ${mouthY + 30} ${100 + mouthW + 4} ${mouthY + 20} ${100 + mouthW + 6} ${mouthY + 2}C${100 + mouthW} ${mouthY + 14} ${100 - mouthW} ${mouthY + 14} ${100 - mouthW - 6} ${mouthY + 2}Z" fill="#e3c04c"/>`;
    }
    // eyes
    o += `<g data-part="eyes">`;
    [[100 - p.eyeGapX, eyeY], [100 + p.eyeGapX, eyeY]].forEach(([x, y]) => {
      o += `<ellipse cx="${x}" cy="${y}" rx="${eyeR}" ry="${eyeR * 0.82}" fill="#1b0f08"/><circle cx="${x}" cy="${y}" r="${eyeR * 0.62}" fill="#7a4a1e"/><circle cx="${x}" cy="${y}" r="${eyeR * 0.3}" fill="#000"/><circle cx="${x + eyeR * 0.2}" cy="${y - eyeR * 0.2}" r="${eyeR * 0.16}" fill="#fff"/>`;
    });
    o += `</g>`;
    // nose + mouth
    o += `<ellipse cx="${100 - (p.fur ? 6 : 3.5)}" cy="${noseY}" rx="2.2" ry="1.6" fill="#3a2416"/><ellipse cx="${100 + (p.fur ? 6 : 3.5)}" cy="${noseY}" rx="2.2" ry="1.6" fill="#3a2416"/>`;
    if (p.fur) o += `<path d="M${100 - (p.fur ? 9 : 6)} ${noseY - 4}Q100 ${noseY - 9} ${100 + (p.fur ? 9 : 6)} ${noseY - 4}" stroke="#b98459" stroke-width="1.4" fill="none" opacity=".6"/>`;
    o += `<path d="M${100 - mouthW} ${mouthY}Q100 ${mouthY + 6} ${100 + mouthW} ${mouthY}" stroke="#3a2416" stroke-width="2" fill="none" stroke-linecap="round"/>`;
    if (p.canines) o += `<path d="M${100 - mouthW + 2} ${mouthY + 2}L${100 - mouthW + 5} ${mouthY + 12}L${100 - mouthW + 8} ${mouthY + 3}Z" fill="#f4efe4"/><path d="M${100 + mouthW - 8} ${mouthY + 3}L${100 + mouthW - 5} ${mouthY + 12}L${100 + mouthW - 2} ${mouthY + 2}Z" fill="#f4efe4"/>`;
    // guides
    const gx = 100 + hw + 10, lx = 100 - hw - 10;
    o += `<g class="morph__guides${opts.guides ? ' is-on' : ''}" data-part="guides">`;
    o += `<line x1="${lx}" y1="${top}" x2="${gx}" y2="${top}" stroke-dasharray="3 3"/>`;
    o += `<line class="m-w" x1="${lx}" y1="${browY}" x2="${gx}" y2="${browY}" stroke-dasharray="3 3"/>`;
    o += `<line x1="${lx}" y1="${chin}" x2="${gx}" y2="${chin}" stroke-dasharray="3 3"/>`;
    o += `<path d="M${lx} ${top}V${browY}M${lx - 3} ${top}H${lx + 3}M${lx - 3} ${browY}H${lx + 3}"/>`;
    o += `<path d="M${gx} ${noseTop}V${chin}M${gx - 3} ${noseTop}H${gx + 3}M${gx - 3} ${chin}H${gx + 3}"/>`;
    o += `<line class="m-w" x1="${100 - fw}" y1="${eyeY}" x2="${100 + fw}" y2="${eyeY}"/><path class="m-w" d="M${100 - fw} ${eyeY - 4}V${eyeY + 4}M${100 + fw} ${eyeY - 4}V${eyeY + 4}"/>`;
    o += `<circle class="m-eye" cx="${100 - p.eyeGapX}" cy="${eyeY}" r="${eyeR}" fill="none"/><line class="m-eye" x1="${100 - p.eyeGapX - eyeR}" y1="${eyeY}" x2="${100 - p.eyeGapX + eyeR}" y2="${eyeY}"/>`;
    o += `</g>`;
    o += `</svg>`;
    const metrics = {
      eyeRatio: eyeR / fw,
      forehead: (browY - top) / (chin - top),
      muzzle: (chin - noseTop) / (chin - top),
      headRatio: headW / (chin - top)
    };
    return { svg: o, metrics };
  };

  // ---------------------------------------------------------------- brain (lateral schematic)
  art.brainLateral = function (p, opts) {
    opts = opts || {};
    let o = `<svg class="brain-svg" viewBox="0 0 300 224" preserveAspectRatio="xMidYMid meet" ${opts.label ? `role="img" aria-label="${esc(opts.label)}"` : 'aria-hidden="true" focusable="false"'}>`;
    o += `<defs><radialGradient id="brainShade" cx="50%" cy="40%" r="60%"><stop offset=".6" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".12"/></radialGradient></defs>`;
    // brainstem + cerebellum first (behind)
    o += `<path d="M118 168L114 208H138L138 168Z" class="brain-outline"/>`;
    o += `<path d="M146 168C146 190 176 200 198 188C210 182 214 170 208 160C200 150 170 150 146 168Z" class="brain-outline"/>`;
    // cerebrum
    o += `<path d="M38 118C30 96 40 62 68 46C96 30 150 22 196 30C236 36 264 58 268 92C272 122 258 150 232 160C214 168 196 170 176 170L128 170C104 170 76 168 60 154C48 144 42 132 38 118Z" class="brain-outline"/>`;
    o += `<path d="M38 118C30 96 40 62 68 46C96 30 150 22 196 30C236 36 264 58 268 92C272 122 258 150 232 160C214 168 196 170 176 170L128 170C104 170 76 168 60 154C48 144 42 132 38 118Z" fill="url(#brainShade)"/>`;
    // gyri
    o += `<g class="gyrus">
      <path d="M62 64C78 54 92 60 96 76C100 90 92 100 78 100"/>
      <path d="M110 44C124 36 140 40 144 54C148 66 140 76 128 76"/>
      <path d="M160 40C178 36 194 44 194 60C194 72 184 80 172 78"/>
      <path d="M212 50C230 54 246 68 248 86C250 100 240 108 228 104"/>
      <path d="M66 120C80 112 96 116 102 130C106 142 98 152 86 150"/>
      <path d="M124 96C138 88 154 94 156 110C158 122 148 132 136 128"/>
      <path d="M176 104C192 98 208 106 208 122C208 134 198 142 186 138"/>
      <path d="M226 122C240 118 252 128 248 142C244 152 232 154 224 148"/>
      <path d="M116 150C128 144 142 148 144 160"/>
      <path d="M158 150C170 144 184 148 186 160"/>
    </g>`;
    o += `<g data-part="regions"></g>`;
    o += `</svg>`;
    return o;
  };

  // ---------------------------------------------------------------- silhouettes
  art.silhouette = function () { return ''; };
  art.MONKEY_BODY = 'M3 24C2 29 6 32 11 31C16 34 20 40 26 44C30 48 32 54 33 58L31 68L40 68L43 54C50 56 60 55 68 52L72 56L68 68L77 68L82 50C90 46 97 40 98 32C99 22 92 16 80 14C64 10 48 12 38 16C36 8 30 3 22 3C12 3 4 12 3 20Z';
  art.tailPath = function (ratio) {
    if (ratio == null) return '';
    if (ratio < 0.15) return 'M96 25C101 23 104 20 105 16';
    const L = Math.min(ratio, 2.2) * 100;
    const x0 = 96, y0 = 26;
    const c1x = x0 + L * 0.3, c1y = y0 - L * 0.55;
    const c2x = x0 + L * 0.9, c2y = y0 - L * 0.32;
    const x1 = x0 + L * 0.8, y1 = y0 + L * 0.1;
    return `M${x0} ${y0}C${c1x.toFixed(1)} ${c1y.toFixed(1)} ${c2x.toFixed(1)} ${c2y.toFixed(1)} ${x1.toFixed(1)} ${y1.toFixed(1)}`;
  };
  art.HUMAN = 'M30 2C36 2 41 7 41 13C41 18 38 22 35 24L40 27C46 30 50 38 51 48L56 86C57 92 50 94 48 88L43 58L43 100L40 168L35 168L33 112L27 112L25 168L20 168L17 100L17 58L12 88C10 94 3 92 4 86L9 48C10 38 14 30 20 27L25 24C22 22 19 18 19 13C19 7 24 2 30 2Z';

  // ---------------------------------------------------------------- hand (line art)
  art.hand = function (spec, opts) {
    opts = opts || {};
    const s = Object.assign({ skin: '#dbb6a8', line: '#3a2416' }, spec);
    let o = `<svg viewBox="0 0 128 200" preserveAspectRatio="xMidYMid meet" ${opts.label ? `role="img" aria-label="${esc(opts.label)}"` : 'aria-hidden="true" focusable="false"'}>`;
    o += `<path d="M30 196L30 176C22 168 18 156 18 146C8 138 4 118 12 104C16 94 26 92 30 100C34 106 32 116 30 124L36 112L36 56C36 46 54 46 54 56L54 112L56 112L56 44C56 34 74 34 74 44L74 112L76 112L76 50C76 40 94 40 94 50L94 112L96 112L96 70C96 60 112 60 112 70L112 146C112 166 104 184 90 196Z" fill="${s.skin}" stroke="${s.line}" stroke-width="2" stroke-linejoin="round"/>`;
    o += `<g stroke="${s.line}" stroke-width="1.2" fill="none" opacity=".45" stroke-linecap="round">
      <path d="M40 66L50 66M60 56L70 56M80 62L90 62M100 80L108 80"/>
      <path d="M38 112L52 112M58 112L72 112M78 112L92 112"/>
      <path d="M44 132C52 146 66 152 80 148"/>
    </g>`;
    o += `<g stroke="${s.line}" stroke-width="1" fill="none" opacity=".25"><circle cx="45" cy="58" r="6"/><circle cx="65" cy="46" r="6"/><circle cx="85" cy="52" r="6"/><circle cx="104" cy="72" r="5"/></g>`;
    if (s.telemetry) o += `<g fill="none" stroke="#e2a83d" stroke-width="1.2" stroke-dasharray="3 3"><circle cx="45" cy="57" r="11"/><circle cx="65" cy="45" r="11"/><circle cx="85" cy="51" r="11"/><circle cx="104" cy="72" r="9"/><circle cx="21" cy="101" r="12"/></g><g stroke="#e2a83d" stroke-width="1"><path d="M8 200V64M5 64H11"/><path d="M120 200V52M117 52H123"/></g>`;
    o += `</svg>`;
    return o;
  };

  // ---------------------------------------------------------------- biohazard icon
  art.biohazard = function () {
    return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="2.4"/><path d="M12 9.6V4.5M10.2 13.2l-4.4 2.6M13.8 13.2l4.4 2.6"/><circle cx="12" cy="4" r="2"/><circle cx="5" cy="16.5" r="2"/><circle cx="19" cy="16.5" r="2"/></svg>`;
  };
})(window.MX);
