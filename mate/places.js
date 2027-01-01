// The places behind the coach on Home. Each has a backdrop (360 x 270, standing on its bottom edge and running on
// upwards), and furniture drawn in the coach's own box (120 x 120) so that it fits at every screen size.
// Nothing here moves, and nothing is a filter or gradient: it is painted once.
const box = (x, y, w, h, fill, o = 1, r = 0) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}"${o < 1 ? ` opacity="${o}"` : ''}/>`;
const dot = (x, y, r, fill, o = 1) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"${o < 1 ? ` opacity="${o}"` : ''}/>`;
const shape = (d, fill, o = 1) => `<path d="${d}" fill="${fill}"${o < 1 ? ` opacity="${o}"` : ''}/>`;
const line = (d, stroke, width, o = 1) => `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${width}" stroke-linecap="round"${o < 1 ? ` opacity="${o}"` : ''}/>`;
const many = (n, draw) => Array.from({ length: n }, (_, i) => draw(i)).join('');
const wall = fill => box(-200, -420, 760, 676, fill);
const ground = (fill, edge) => box(-200, 256, 760, 60, fill) + box(-200, 256, 760, 6, edge) + box(-200, 310, 760, 8, '#140c3c', .4);

const banner = (x, y, cloth, h = 76) => shape(`M${x} ${y}h30v${h}l-15-12-15 12z`, cloth) + box(x + 3, y, 3, h - 10, '#fff', .18) + box(x - 4, y - 5, 38, 7, '#ffd27a', 1, 3)
  + shape(`M${x + 7} ${y + 34}l3-11 5 7 5-7 3 11z`, '#ffe6a8');
const torch = (x, y) => dot(x, y, 22, '#ffad1f', .16) + dot(x, y, 13, '#ffad1f', .22) + shape(`M${x} ${y - 14}q10 12 0 22q-10-10 0-22z`, '#ffd23f') + shape(`M${x} ${y - 5}q5 6 0 12q-5-6 0-12z`, '#ff7a2f')
  + shape(`M${x - 7} ${y + 9}h14l-4 14h-6z`, '#ffad1f');
// a pawn standing guard
const guard = (x, y, body, trim) => line(`M${x + 14} ${y - 38}V${y + 24}`, '#ffd27a', 3) + shape(`M${x + 14} ${y - 50}l6 12-6 5-6-5z`, '#e9e8f8')
  + dot(x, y - 18, 10, body) + box(x - 11, y - 9, 22, 6, trim, 1, 3) + shape(`M${x - 8} ${y - 4}h16l6 24h-28z`, body) + box(x - 17, y + 19, 34, 8, trim, 1, 3);
// rows of people, as heads and shoulders
const crowd = (y, n, r, o, shift) => many(n, i => {
  const x = (i + .5) * 360 / n + shift, up = (i * 7) % 5, tint = ['#fff', '#c7baff', '#ffd27a', '#ff9ab0', '#fff'][(i * 3 + y) % 5];
  return dot(x, y + up, r, tint, o) + box(x - r * 1.3, y + up + r, r * 2.6, r * 2.2, tint, o, r) + (i % 6 === 2 ? line(`M${x - r} ${y + up + r * 2}l-${r}-${r * 2.4}M${x + r} ${y + up + r * 2}l${r}-${r * 2.4}`, tint, 2.4, o) : '');
});
const bunting = (y, sag) => line(`M-10 ${y}Q90 ${y + sag} 180 ${y}T370 ${y}`, '#fff', 1.5, .55) + many(14, i => {
  const x = 6 + i * 26, k = (x % 180) / 180, at = y + (x < 180 ? 1 : -1) * 2 * k * (1 - k) * sag;
  return shape(`M${x - 6} ${at}h12l-6 13z`, ['#ffad1f', '#d8455a', '#e9e8f8'][i % 3]);
});
const bricks = (x, y, w, h, o) => many(Math.floor(h / 14), r => many(Math.floor(w / 28), i => box(x + i * 28 + (r % 2 ? 14 : 0), y + r * 14, 24, 11, '#fff', ((i * 5 + r * 3) % 4) * o, 2)));
const platform = (top, face, trim) => `<ellipse cx="60" cy="116" rx="82" ry="17" fill="${face}"/><ellipse cx="60" cy="110" rx="74" ry="14" fill="${trim}"/><ellipse cx="60" cy="109" rx="58" ry="10" fill="${top}"/>`;

/* ---------- the arena ---------- */
const arena = {
  back: wall('#5a3fd6') + shape('M96-420L34 256h108zM264-420l62 676H218z', '#fff', .07) + shape('M180-420L128 256h104z', '#fff', .06)
    + bunting(22, 30) + crowd(74, 20, 5.5, .17, 0) + box(-200, 92, 760, 8, '#fff', .18) + crowd(108, 18, 6.5, .25, 9) + box(-200, 128, 760, 9, '#fff', .24) + crowd(148, 15, 8, .34, 0) + box(-200, 176, 760, 10, '#fff', .3)
    + box(-200, 186, 760, 70, '#2b1f7a') + box(-200, 186, 760, 8, '#ffd27a') + many(9, i => dot(20 + i * 40, 190, 2, '#fff'))
    + [16, 88, 242, 314].map(x => shape(`M${x} 256v-36q15-22 30 0v36z`, '#171240', .75) + line(`M${x + 8} 256v-40M${x + 15} 256v-46M${x + 22} 256v-40`, '#8a76e8', 2, .7)).join('')
    + banner(12, -8, '#d8455a') + banner(318, -8, '#d8455a') + torch(46, 214) + torch(314, 214) + ground('#6a4cf0', '#8a76e8')
    + many(26, i => box((i * 67) % 356, 6 + (i * 41) % 190, 4, 7, ['#ffd27a', '#ff9ab0', '#fff'][i % 3], .7, 1)),
  under: platform('#c7baff', '#2b1f7a', '#e9e8f8') + line('M-6 112q66 18 132 0', '#ffad1f', 2.5),
};

/* ---------- the stables ---------- */
const hay = (x, y, w, h) => box(x, y, w, h, '#e0a531', 1, 5) + box(x, y, w, 5, '#f4c65a', 1, 3) + line(`M${x + w * .3} ${y}v${h}M${x + w * .7} ${y}v${h}`, '#8a4f16', 2.5) + line(`M${x + 5} ${y + h * .45}h9M${x + w - 16} ${y + h * .7}h10M${x + w * .45} ${y + h * .3}h8`, '#a86f1c', 1.5);
const stall = x => box(x, 150, 74, 106, '#6b3a54') + box(x + 6, 160, 62, 96, '#8a4d5e') + line(`M${x + 8} 252L${x + 66} 170M${x + 8} 170l58 82`, '#6b3a54', 5) + box(x + 6, 160, 62, 7, '#a96a6e') + box(x - 5, 140, 10, 116, '#4a2745') + box(x + 69, 140, 10, 116, '#4a2745');
const horseshoe = (x, y, s) => line(`M${x - 6 * s} ${y + 8 * s}C${x - 14 * s} ${y - 12 * s} ${x + 14 * s} ${y - 12 * s} ${x + 6 * s} ${y + 8 * s}`, '#d9d6f2', 4 * s);
const lantern = (x, drop) => line(`M${x} -420V${drop}`, '#2a1740', 2) + dot(x, drop + 14, 24, '#ffad1f', .18) + shape(`M${x - 9} ${drop + 4}h18l-5-7h-8z`, '#2a1740') + box(x - 8, drop + 4, 16, 20, '#ffd23f', 1, 4) + line(`M${x} ${drop + 4}v20M${x - 8} ${drop + 14}h16`, '#8a4f16', 1.5) + box(x - 9, drop + 23, 18, 5, '#2a1740', 1, 2);
const stables = {
  back: wall('#5b3566') + many(15, i => box(i * 26 - 10, -420, 2, 676, '#000', .13)) + shape('M-20 78L180-6l200 84v18L180 12-20 96z', '#3a1f46') + box(-200, 112, 760, 12, '#3a1f46') + line('M92 40v72M268 40v72M180 12v30', '#3a1f46', 9)
    + dot(180, 74, 22, '#ffd27a') + line('M180 52v44M158 74h44', '#3a1f46', 4)
    + stall(14) + stall(272) + horseshoe(51, 136, 1) + horseshoe(309, 136, 1) + horseshoe(120, 140, .8) + horseshoe(240, 140, .8)
    + lantern(106, 22) + lantern(254, 22) + ground('#8a5a2b', '#c98a3a') + hay(2, 226, 52, 30) + hay(16, 198, 40, 28) + hay(304, 226, 52, 30)
    + many(34, i => line(`M${(i * 53) % 358} ${259 + (i * 7) % 9}l${(i % 3) * 5 - 5} -5`, '#f4c65a', 1.5, .8)),
  under: hay(-18, 101, 54, 25) + hay(84, 101, 54, 25) + hay(30, 105, 60, 23),
};

/* ---------- the courtyard ---------- */
const arch = x => box(x, 96, 72, 160, '#8f7fe0') + shape(`M${x + 11} 256V148q25-40 50 0v108z`, '#4a36b0') + line(`M${x + 11} 148q25-40 50 0`, '#c7baff', 6) + box(x + 6, 150, 9, 106, '#b3a5f2') + box(x + 57, 150, 9, 106, '#b3a5f2');
const tree = (x, y) => box(x - 3, y, 6, 26, '#6b3a54') + dot(x, y - 10, 18, '#2f8f6b') + dot(x - 11, y - 1, 12, '#2f8f6b') + dot(x + 11, y - 1, 12, '#3aa57c') + dot(x - 5, y - 17, 5, '#6fd0a4', .8) + shape(`M${x - 11} ${y + 22}h22l-4 14h-14z`, '#c9636b');
const courtyard = {
  back: wall('#6fa8f0') + dot(262, 40, 22, '#ffe6a8') + dot(262, 40, 32, '#ffe6a8', .3) + [[70, 34], [132, 66], [304, 80]].map(([x, y]) => dot(x, y, 13, '#fff', .75) + dot(x + 14, y + 3, 10, '#fff', .75) + dot(x - 14, y + 4, 9, '#fff', .75) + box(x - 20, y + 4, 40, 9, '#fff', .75, 4)).join('')
    + box(-200, 92, 760, 14, '#b3a5f2') + [0, 72, 216, 288].map(arch).join('') + box(144, 96, 72, 160, '#8f7fe0') + bricks(146, 110, 68, 140, .05)
    + line('M180 176q-34 6-38 46M180 176q34 6 38 46M180 176q-16 2-18 24M180 176q16 2 18 24', '#dcefff', 3, .8) + box(176, 176, 8, 60, '#d9d6f2') + box(160, 172, 40, 8, '#e9e8f8', 1, 4) + box(132, 226, 96, 30, '#c7c2ec', 1, 10) + box(126, 220, 108, 10, '#e9e8f8', 1, 5)
    + bunting(100, 24) + tree(44, 218) + tree(316, 218) + ground('#a59bd8', '#d9d6f2') + many(12, i => line(`M${i * 34 - 6} 262l-14 40`, '#fff', 1.5, .3))
    + many(18, i => dot((i * 79) % 352 + 4, 250 + (i * 5) % 7, 2.4, ['#ff9ab0', '#ffd23f', '#fff'][i % 3])),
  under: platform('#f4f3ff', '#6f62b8', '#d9d6f2') + [-14, 4, 116, 134].map((x, i) => dot(x, 110 + (i % 2) * 4, 3.5, '#ff9ab0') + dot(x, 110 + (i % 2) * 4, 1.3, '#ffd23f')).join(''),
};

/* ---------- the castle ---------- */
const tower = (x, top) => box(x, top, 66, 256 - top, '#3b2a99') + bricks(x + 4, top + 8, 56, 246 - top, .045) + many(3, i => box(x - 3 + i * 27, top - 14, 18, 16, '#3b2a99')) + box(x - 5, top, 76, 7, '#5a47c4')
  + [top + 30].map(y => box(x + 26, y, 14, 26, '#ffd23f', .95, 7) + line(`M${x + 33} ${y}v26`, '#3b2a99', 2)).join('') + line(`M${x + 33} ${top - 14}v-30`, '#e9e8f8', 2.5) + shape(`M${x + 34} ${top - 44}h26l-8 8 8 8h-26z`, '#ffad1f');
const castle = {
  back: wall('#2b2378') + many(34, i => dot((i * 97) % 356 + 2, -150 + (i * 53) % 270, .8 + (i % 3) * .5, '#fff', .75)) + dot(118, 40, 19, '#fff3c4') + dot(127, 34, 16, '#2b2378')
    + box(52, 142, 256, 114, '#4b36b8') + bricks(56, 148, 244, 108, .05) + many(10, i => box(52 + i * 26, 126, 17, 18, '#4b36b8')) + box(52, 142, 256, 6, '#6a52d6')
    + tower(-6, 72) + tower(300, 72) + shape('M128 256v-66q52-56 104 0v66z', '#171240') + line('M128 190q52-56 104 0', '#8a76e8', 7) + line('M144 178v78M162 165v91M180 161v95M198 165v91M216 178v78M130 206h100M130 232h100', '#6a52d6', 2.5)
    + banner(12, 158, '#d8455a', 66) + banner(318, 158, '#d8455a', 66) + torch(80, 214) + torch(280, 214) + ground('#5a4aa8', '#8a7cd0'),
  under: shape('M-6 106h132l10 12H-16z', '#a9a3d8') + box(-16, 118, 152, 11, '#7d75b8') + line('M22 118v11M60 118v11M98 118v11', '#5a4aa8', 2) + box(-6, 103, 132, 5, '#d9d6f2', 1, 2),
};

/* ---------- the throne room ---------- */
const column = x => box(x, -420, 24, 676, '#5a43cf') + box(x + 4, -420, 4, 676, '#fff', .16) + box(x - 5, 240, 34, 16, '#7a63e8') + box(x - 5, 44, 34, 10, '#7a63e8') + box(x - 7, 38, 38, 7, '#ffd27a', 1, 3);
const window_ = x => shape(`M${x} 176V92q22-36 44 0v84z`, '#ffd27a') + shape(`M${x + 5} 171V95q17-27 34 0v76z`, '#7fd8ff', .85) + shape(`M${x + 5} 171v-34l34 34z`, '#ff9ab0', .9) + shape(`M${x + 39} 137v-42l-34 42z`, '#c7baff') + line(`M${x + 22} 74v97M${x + 5} 137h34`, '#37258f', 3);
const throne = {
  back: wall('#37258f') + many(30, i => shape(`M${(i * 71) % 350 + 5} ${(i * 47) % 200 - 60}l5 7-5 7-5-7z`, '#fff', .07)) + window_(92) + window_(224)
    + column(4) + column(66) + column(270) + column(332) + banner(32, 8, '#d8455a', 100) + banner(298, 8, '#d8455a', 100) + torch(46, 158) + torch(314, 158)
    + box(-200, 246, 760, 10, '#4b36b8') + ground('#4b36b8', '#ffd27a') + many(14, i => box(i * 30 - 20 + (i % 2) * 4, 262, 26, 20, '#fff', i % 2 ? .1 : .04))
    + shape('M158 256h44l14 14h-72z', '#a62f58') + guard(62, 229, '#c7baff', '#ffd27a') + guard(296, 229, '#c7baff', '#ffd27a'),
  under: shape('M8 104V26Q8-6 60-14q52 8 52 40v78z', '#ffb32e') + shape('M19 102V30q0-24 41-31 41 7 41 31v72z', '#a62f58') + line('M27 98V34q2-19 33-25 31 6 33 25v64', '#c9436b', 2.5)
    + [[40, 30], [60, 22], [80, 30], [40, 54], [80, 54]].map(([x, y]) => dot(x, y, 2.4, '#ffd23f')).join('')
    + shape('M60-30l7 12 13-7-4 19H44l-4-19 13 7z', '#ffd23f') + dot(60, -13, 2.6, '#d8455a') + dot(8, 24, 6, '#ffd23f') + dot(112, 24, 6, '#ffd23f')
    + box(4, 102, 112, 14, '#c98a16') + box(12, 100, 96, 9, '#c9436b') + box(-12, 116, 144, 9, '#8a76e8') + box(-22, 125, 164, 9, '#6f59d8') + shape('M40 116h40l8 30H32z', '#a62f58') + line('M40 116l-8 30M80 116l8 30', '#ffd27a', 2),
  over: [-2, 100].map(x => box(x, 82, 22, 34, '#ffb32e', 1, 6) + box(x + 4, 90, 14, 20, '#c98a16', 1, 4) + dot(x + 11, 82, 10, '#ffd23f') + dot(x + 8, 79, 3, '#fff', .7)).join(''),
  // the goal follows the shape of the throne's back, clear of the crown and the armrests
  arc: { d: 'M-9 58V30C-9-12 22-40 60-46C98-40 129-12 129 30V58', ends: [[-9, 73], [129, 73]], top: -46 },
};

export const PLACE = { classic: arena, stables, courtyard, castle, throne };
// elsewhere the goal is a round arc
export const ROUND = { d: 'M-5 73.5A66 66 0 1 1 125 73.5', ends: [[-3, 89], [123, 89]], top: -4 };
