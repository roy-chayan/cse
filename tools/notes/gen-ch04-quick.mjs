// Writes the "দ্রুত কৌশল" section (shortcuts and K-map) of the chapter ৪ note, notes/ch04.js, between its two marker comments.
// Run from the project folder:  node tools/notes/gen-ch04-quick.mjs   (safe to run again: it replaces the section)
// Every K-map is drawn from the past question's own equation. The script stops if a group has a 0 in it, isn't a
// power of two, misses a 1, isn't as large as it could be, or if the answer differs from the equation in any row.
import fs from "node:fs";
const FILE = new URL("../../notes/ch04.js", import.meta.url);
const ok = (c, m) => { if (!c) { console.error("check failed: " + m); process.exit(1); } };
const bn = v => String(v).replace(/\d/g, d => "০১২৩৪৫৬৭৮৯"[d]);
const bar = s => `<span class="ov">${s}</span>`;
const [a, b, c] = ["A", "B", "C"].map(bar);
const COLS = ["00", "01", "11", "10"], ROWS = [0, 1, 2, 3, 4, 5, 6, 7];
const bits = m => [m >> 2 & 1, m >> 1 & 1, m & 1];
const cell = (r, k) => r * 4 + parseInt(COLS[k], 2);
const bin = m => m.toString(2).padStart(3, "0");

/* The variables that stay the same in a group make its term. */
const term = ms => ["A", "B", "C"].map((v, i) => { const s = new Set(ms.map(m => bits(m)[i])); return s.size > 1 ? "" : s.has(1) ? v : bar(v); }).join("");
const groupCells = g => g.rows.flatMap(r => g.cols.map(k => cell(r, k)));

function kmap(name, f, groups, answer, label) {
  const on = ROWS.filter(m => f(...bits(m)));
  const covered = new Set();
  for (const g of groups) {
    const ms = groupCells(g);
    ok([1, 2, 4, 8].includes(ms.length), `${name}: group size`);
    ms.forEach(m => { ok(on.includes(m), `${name}: a 0 in a group`); covered.add(m); });
    for (const bit of [4, 2, 1]) if (new Set(ms.map(m => m & bit)).size === 1) ok(!ms.every(m => on.includes(m ^ bit)), `${name}: group ${term(ms)} could be twice as large`);
  }
  if (groups.length) ok(on.every(m => covered.has(m)), `${name}: a 1 is left out`);
  ROWS.forEach(m => ok(!!answer(...bits(m)) === on.includes(m), `${name}: answer differs in row ${bin(m)}`));
  // drawing
  const X = 46, Y = 44, CW = 62, CH = 50, DASH = ["", "7 4", "2 4"];
  let s = `<text x="${X - 32}" y="${Y - 2}" text-anchor="middle">A</text><text x="${X + 2 * CW}" y="14" text-anchor="middle">BC</text><path class="w" d="M${X - 26} ${Y - 26}L${X} ${Y}"/>`;
  COLS.forEach((h, k) => { s += `<text x="${X + (k + .5) * CW}" y="${Y - 9}" text-anchor="middle">${h}</text>`; });
  for (const r of [0, 1]) {
    s += `<text x="${X - 14}" y="${Y + (r + .5) * CH + 5}" text-anchor="middle">${r}</text>`;
    COLS.forEach((_, k) => { const v = on.includes(cell(r, k)); s += `<text x="${X + (k + .5) * CW}" y="${Y + (r + .5) * CH + 6}" text-anchor="middle" style="font-size:18px;${v ? "font-weight:600" : "fill:var(--ink-3)"}">${v ? 1 : 0}</text>`; });
  }
  s += `<path d="M${X} ${Y}H${X + 4 * CW}V${Y + 2 * CH}H${X}ZM${X} ${Y + CH}H${X + 4 * CW}${[1, 2, 3].map(k => `M${X + k * CW} ${Y}V${Y + 2 * CH}`).join("")}" style="fill:none;stroke:var(--rule-2);stroke-width:1"/>`;
  groups.forEach((g, i) => {
    const p = 5 + i * 4, y1 = Y + g.rows[0] * CH + p, y2 = Y + (g.rows.at(-1) + 1) * CH - p, wrap = g.cols[0] > g.cols.at(-1);
    const x1 = X + g.cols[0] * CW + p, x2 = X + (g.cols.at(-1) + 1) * CW - p, end = X + 4 * CW + 9, start = X - 7;
    const d = wrap ? `M${end} ${y1}H${x1}V${y2}H${end}M${start} ${y1}H${x2}V${y2}H${start}` : `M${x1} ${y1}H${x2}V${y2}H${x1}Z`;
    const by = g.at[1] === "t" ? y1 : y2, bx = g.at[0] === "l" ? x1 : x2;
    s += `<path d="${d}" style="fill:none;stroke:var(--form);stroke-width:2;stroke-dasharray:${DASH[i] || "none"}"/>` +
      `<circle cx="${bx}" cy="${by}" r="8.5" style="fill:var(--paper);stroke:var(--form);stroke-width:1.2"/><text x="${bx}" y="${by + 4.2}" text-anchor="middle" style="font-size:12px">${bn(i + 1)}</text>`;
  });
  const plain = groups.map((g, i) => `দল ${bn(i + 1)}: ${groupCells(g).map(bin).join(", ")}`).join("; ");
  const svg = `<figure class="fig eqfig"><svg viewBox="0 0 312 156" width="359" role="img" aria-label="${label} K-map। যে ঘরে 1: ${on.map(bin).join(", ")}।${plain ? " " + plain + "।" : " কোনো দুটি 1 পাশাপাশি নেই।"}">${s}</svg></figure>`;
  if (!groups.length) return svg;
  const keep = ms => ["A", "B", "C"].map((v, i) => { const t = new Set(ms.map(m => bits(m)[i])); return t.size > 1 ? "" : `${v} = ${[...t][0]}`; }).filter(Boolean).join(", ");
  return svg + `
        <table class="rt cmp eqtab"><thead><tr><th>দল</th><th>ঘর (ABC)</th><th>যা একই থাকে</th><th>পদ</th></tr></thead><tbody>
${groups.map((g, i) => { const ms = groupCells(g).sort((p, q) => p - q); return `          <tr><td>${bn(i + 1)}</td><td>${ms.map(bin).join(", ")}</td><td class="m">${keep(ms)}</td><td class="m">${term(ms)}</td></tr>`; }).join("\n")}
        </tbody></table>`;
}
const n = x => x ? 0 : 1;
const G = (rows, cols, at) => ({ rows, cols, at });

const m18 = kmap("18th Q10", (A, B, C) => n(A) & B & C | A & n(B) & C | A & B & n(C) | A & B & C,
  [G([0, 1], [2], "lt"), G([1], [1, 2], "lb"), G([1], [2, 3], "rb")], (A, B, C) => A & B | B & C | C & A, "১৮তম প্রশ্ন ১০-এর");
const m14 = kmap("14th Q4", (A, B, C) => n(A & B & C) | n(A) & C | A & n(B) & C,
  [G([0], [0, 1, 2, 3], "rt"), G([0, 1], [0, 1], "rb"), G([0, 1], [3, 0], "lb")], (A, B, C) => n(A & B & C), "১৪তম প্রশ্ন ৪-এর");
const m3 = kmap("3rd Q4", (A, B, C) => (A | B) & n(C) | n(A) & C,
  [G([0], [1, 2], "lt"), G([1], [3, 0], "lb"), G([0, 1], [3], "rt")], (A, B, C) => A & n(C) | B & n(C) | n(A) & C, "৩য় প্রশ্ন ৪-এর");
const m14x = kmap("14th Q5", (A, B, C) => n(A) & n(B) & C | n(A) & B & n(C) | A & n(B) & n(C) | A & B & C, [], (A, B, C) => A ^ B ^ C, "১৪তম প্রশ্ন ৫-এর");

/* The value-testing example: every option is worked out in all four rows. */
const F = (A, B) => n(A & B) & (A | B);
const OPTS = [["A + B", (A, B) => A | B], ["A ⊕ B", (A, B) => A ^ B], [bar("A + B"), (A, B) => n(A | B)], [bar("A ⊕ B"), (A, B) => n(A ^ B)]];
const AB4 = [[0, 0], [0, 1], [1, 0], [1, 1]];
ok(OPTS.filter(([, g]) => AB4.every(r => F(...r) === g(...r))).length === 1 && AB4.every(r => F(...r) === OPTS[1][1](...r)), "value test: only option 2 fits");
ok(F(1, 1) === 0 && OPTS[0][1](1, 1) === 1 && OPTS[3][1](1, 1) === 1 && F(0, 1) === 1 && OPTS[2][1](0, 1) === 0, "value test: the two rows used are enough");
/* The time-saving rules hold in every row. */
[[(A, B) => A | A & B, A => A], [(A, B) => A | n(A) & B, (A, B) => A | B], [(A, B) => A & B | A & n(B), A => A], [(A, B) => (A | B) & (A | n(B)), A => A]]
  .forEach(([l, r], i) => AB4.forEach(v => ok(l(...v) === r(...v), `rule ${i + 1}`)));
ROWS.forEach(m => { const [A, B, C] = bits(m); ok(((A | B) & (A | C)) === (A | B & C), "rule 5"); });

const html = `    <!-- quick: made by tools/notes/gen-ch04-quick.mjs; edit the script, not this part -->
    <section class="blk" id="quick">
      <p class="blk-no">কৌশল<small>দ্রুত উপায় ও K-map</small></p>
      <div class="body">
        <h2>দ্রুত কৌশল: সরল করুন, মিলিয়ে নিন</h2>
        <p class="prose">এই কৌশলগুলো MCQ-তে সময় বাঁচায়, আর লিখিত অঙ্কে নিজের উত্তর মিলিয়ে নিতে কাজে লাগে।</p>

        <h3 class="sub"><span>ক</span>পদ দেখেই সারি</h3>
        <p class="prose">সত্যক সারণির সব কলাম হিসাব না করেও Y বসানো যায়। পদে চলকের ওপর বার থাকলে <b>0</b>, না থাকলে <b>1</b> লিখুন; সেই সারিতেই Y = 1। সব পদ শেষ হলে বাকি সারিতে 0।</p>
        <p class="expand"><span>A${b}C</span> → সারি <b>101</b></p>
        <p class="expand"><span>AB</span> → C নেই, তাই দুটি সারি: <b>110</b> ও <b>111</b></p>
        <p class="expand"><span>${a}</span> → B ও C নেই, তাই চারটি সারি: <b>000, 001, 010, 011</b></p>

        <h3 class="sub"><span>খ</span>এক চলকে অমিল হলে জোড়া</h3>
        <p class="prose">দুটি পদ যদি শুধু একটি চলকে আলাদা হয়, সেই চলকটি বাদ দিয়ে একটি পদ লিখুন: ABC + AB${c} = AB। একই পদ যতবার দরকার, ততবার জোড়ায় নেওয়া যায়।</p>

        <h3 class="sub"><span>গ</span>যে সূত্রগুলো সবচেয়ে বেশি সময় বাঁচায়</h3>
        <table class="rt cmp eqtab"><thead><tr><th>দেখলে</th><th>সঙ্গে সঙ্গে লিখুন</th><th>কেন</th></tr></thead><tbody>
          <tr><td class="m">A + AB</td><td class="m">A</td><td>A(1 + B) = A</td></tr>
          <tr><td class="m">A + ${a}B</td><td class="m">A + B</td><td>(A + ${a})(A + B)</td></tr>
          <tr><td class="m">AB + A${b}</td><td class="m">A</td><td>B + ${b} = 1</td></tr>
          <tr><td class="m">(A + B)(A + ${b})</td><td class="m">A</td><td>A + B${b} = A</td></tr>
          <tr><td class="m">(A + B)(A + C)</td><td class="m">A + BC</td><td>বণ্টন সূত্র</td></tr>
        </tbody></table>

        <h3 class="sub"><span>ঘ</span>মান বসিয়ে MCQ-র বিকল্প বাদ</h3>
        <p class="prose">সরল না করেই উত্তর বের করা যায়: চলকে ০ ও ১ বসিয়ে মূল রাশি আর বিকল্পের মান মেলান। কোনো একটি সারিতে না মিললেই সেই বিকল্প বাদ।</p>
        <p class="prose">উদাহরণ: ${bar("AB")}·(A + B) কোনটির সমান? বিকল্প: <span style="white-space:nowrap">A + B</span>, A ⊕ B, ${bar("A + B")}, ${bar("A ⊕ B")}।</p>
        <ul class="pts">
          <li><b>A = 1, B = 1:</b> মূল রাশি 0·1 = 0। A + B আর ${bar("A ⊕ B")} দুটিই 1 দেয়, তাই বাদ।</li>
          <li><b>A = 0, B = 1:</b> মূল রাশি 1·1 = 1। ${bar("A + B")} দেয় 0, তাই বাদ।</li>
          <li>টিকে থাকল <b>A ⊕ B</b>, এটিই উত্তর।</li>
        </ul>
        <p class="tip"><b>সাবধান:</b> এক সারিতে মিললেই দুটি রাশি সমান হয় না; সমান প্রমাণ করতে সব সারিতে মিলতে হয়। কিন্তু এক সারিতে না মিললে নিশ্চিতভাবে সমান নয়।</p>

        <h3 class="sub" id="kmap"><span>ঙ</span>K-map: ছক দেখে সরলীকরণ</h3>
        <p class="prose">কারনফ ম্যাপ (Karnaugh map, K-map) হলো সত্যক সারণিকেই এমন ছকে সাজানো, যেখানে পাশাপাশি দুটি ঘরে শুধু একটি চলক বদলায়। তাই কৌশল খ-এর জোড়াগুলো চোখে দেখেই ধরা যায়। সিলেবাসে K-map-এর নাম নেই; এখানে এটি উত্তর মেলানোর হাতিয়ার।</p>
        <ol class="algo">
          <li><b>ছক আঁকুন:</b> তিন চলকে ২ সারি (A = 0, 1) আর ৪ কলাম। কলামের ক্রম <b>00, 01, 11, 10</b>।</li>
          <li><b>1 বসান:</b> কৌশল ক দিয়ে প্রতিটি পদের ঘরে 1, বাকিগুলোতে 0।</li>
          <li><b>দল করুন:</b> পাশাপাশি 1-গুলো নিয়ে ১, ২, ৪ বা ৮ ঘরের আয়তাকার দল; যত বড় সম্ভব। এক ঘর একাধিক দলে থাকতে পারে। একেবারে বাঁ আর একেবারে ডান কলামও পাশাপাশি ধরা হয়।</li>
          <li><b>পদ লিখুন:</b> দলের ভেতরে যে চলক বদলায়, তা বাদ; যেটি একই থাকে, তা 1 হলে সোজা, 0 হলে বারসহ।</li>
          <li><b>যোগ করুন:</b> প্রতিটি 1 অন্তত একটি দলে এলে থামুন, আর পদগুলো যোগ করুন।</li>
        </ol>

        <h4 class="sub-h"><span>১৮তম · প্রশ্ন ১০</span><span>X = ${a}BC + A${b}C + AB${c} + ABC</span></h4>
        <p class="prose">চারটি পদের সারি 011, 101, 110 ও 111। তিনটি জোড়া হয়, আর 111 তিনটিতেই আছে; বীজগণিতে এ জন্যই ABC তিনবার লিখতে হয় (<a href="#/note/logic-gates/ex-majority">অংশ ৬.২</a>)।</p>
        ${m18}
        <p class="final"><b>সরলীকৃত মান</b>X = BC + AC + AB</p>

        <h4 class="sub-h"><span>১৪তম · প্রশ্ন ৪ খ</span><span>Y = ${bar("ABC")} + ${a}C + A${b}C</span></h4>
        <p class="prose">${bar("ABC")} পদটি 111 ছাড়া সব সারিতে 1, তাই ছকে সাতটি 1। চার ঘরের তিনটি দল হয়; ৩ নম্বর দলটি বাঁ ও ডান কিনারা জুড়ে।</p>
        ${m14}
        <p class="final"><b>সরলীকৃত মান</b>Y = ${a} + ${b} + ${c} = ${bar("ABC")}</p>
        <p class="prose">অর্থাৎ পুরো সার্কিটের কাজ একটি তিন-ইনপুট NAND গেটই করে।</p>

        <h4 class="sub-h"><span>৩য় · প্রশ্ন ৪</span><span>Y = (A + B)${c} + ${a}C</span></h4>
        <p class="prose">বন্ধনী খুললে A${c} + B${c} + ${a}C। ছকে দেখা যায় তিনটি জোড়ার কমে সব 1 ঢাকা যায় না, তাই পদ আর কমে না।</p>
        ${m3}
        <p class="final"><b>সরলীকৃত মান</b>Y = ${a}C + A${c} + B${c}</p>
        <p class="prose">010 ঘরটিকে 110-এর বদলে 011-এর সঙ্গে জোড়া দিলে শেষ পদটি হয় ${a}B; তাতেও তিনটি পদ, দুটি উত্তরই ঠিক।</p>

        <h4 class="sub-h"><span>১৪তম · প্রশ্ন ৫ (অথবা) খ</span><span>Y = ${a}·${b}·C + ${a}·B·${c} + A·${b}·${c} + ABC</span></h4>
        <p class="prose">কোনো দুটি 1 পাশাপাশি নেই, ছকটি দাবার বোর্ডের মতো। এমন দেখলেই বুঝবেন জোড়া হবে না, উত্তর XOR।</p>
        ${m14x}
        <p class="final"><b>সরলীকৃত মান</b>Y = A ⊕ B ⊕ C</p>

        <p class="tip"><b>লিখিত পরীক্ষায়:</b> প্রশ্নে “বুলিয়ান অ্যালজেবরার সাহায্যে” থাকলে সূত্রসহ ধাপগুলোই লিখুন; K-map পাশে রাফ করে উত্তরটি মিলিয়ে নিন।</p>
        <p class="practice"><button class="btn line sm" type="button" data-practice="46,57,58,97,120-124,126-129" data-name="দ্রুত সরলীকরণ">এই কৌশলে MCQ অনুশীলন <span></span></button><a href="#/mcq/ch04/q120">তালিকায় পড়ুন →</a></p>
      </div>
      <aside class="side">
        <p><b>কলামের ক্রম</b>00, 01, 11, 10: শেষ দুটি উল্টো মনে হলেও এটিই ঠিক। 00, 01, 10, 11 লিখলে পাশাপাশি ঘরে দুটি চলক বদলে যায়, দল ভুল হয়।</p>
        <p><b>দলের মাপ</b>১, ২, ৪, ৮। তিনটি 1 পাশাপাশি থাকলে তিনের একটি দল নয়, দুটি জোড়া।</p>
      </aside>
    </section>
    <!-- /quick -->

`;
ok(!/`|\$\{/.test(html), "no backtick or ${ in the note");
let note = fs.readFileSync(FILE, "utf8");
const start = note.indexOf("    <!-- quick: made by"), stop = note.indexOf("<!-- /quick -->");
if (start > 0) note = note.slice(0, start) + html + note.slice(stop + "<!-- /quick -->\n\n".length);
else {
  const at = '    <section class="blk" id="mistakes">', nav = '      <a href="#/note/logic-gates/mistakes">';
  ok(note.split(at).length === 2 && note.split(nav).length === 2, "the places to insert");
  note = note.replace(at, () => html + at).replace(nav, () => '      <a href="#/note/logic-gates/quick">দ্রুত কৌশল</a>\n' + nav).replace("পড়তে <b>৩০ মিনিট</b>", "পড়তে <b>৪০ মিনিট</b>");
}
fs.writeFileSync(FILE, note);
console.log("ok: 4 K-maps and the shortcuts checked, notes/ch04.js written");
