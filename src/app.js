/* ===================== SETUP ===================== */
const LEVELS = ["B1","B2","C1"];
const LVINFO = {
  B1:{name:"Trung cấp",desc:"Giao tiếp tự tin về công việc, du lịch và đời sống hằng ngày."},
  B2:{name:"Trung cao cấp",desc:"Nêu quan điểm, thảo luận, đọc hiểu báo chí."},
  C1:{name:"Cao cấp",desc:"Diễn đạt tinh tế, trang trọng và học thuật."}
};
const ICONS = {
  work:'<path d="M3 8h18v11H3zM9 8V5h6v3M3 13h18"/>',
  travel:'<path d="M2 16l20-8-5 12-4-5-5 2z"/>',
  health:'<path d="M12 21s-8-5-8-11a4.5 4.5 0 0 1 8-3 4.5 4.5 0 0 1 8 3c0 6-8 11-8 11z"/>',
  env:'<path d="M5 19c0-8 6-14 15-14 0 9-6 15-14 15M5 19l7-7"/>',
  tech:'<rect x="6" y="2" width="12" height="20" rx="2"/><path d="M11 18h2"/>',
  edu:'<path d="M2 9l10-5 10 5-10 5zM6 11v5c3 2 9 2 12 0v-5"/>',
  money:'<rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="3"/>',
  people:'<circle cx="9" cy="8" r="3.5"/><circle cx="17" cy="9" r="2.5"/><path d="M2 20c0-4 3-6 7-6s7 2 7 6M16 14c3 0 6 2 6 5"/>'
};
const TYPES = {
  "noun":["Danh từ","n.","noun"], "verb":["Động từ","v.","verb"], "adjective":["Tính từ","adj.","adjective"],
  "adverb":["Trạng từ","adv.","adverb"], "phrasal verb":["Cụm động từ","phr. v.","phrasal"],
  "collocation":["Cụm từ cố định","colloc.","collocation"], "idiom":["Thành ngữ","idiom","idiom"]
};
const WORDS = [], GROUPS = [];
TOPICS.forEach(t => t.groups.forEach((g, gi) => {
  g.topic = t.id; g.n = gi + 1; GROUPS.push(g);
  g.words.forEach(w => { w.id = t.id + ":" + w.w; w.topic = t.id; w.group = g.id; w.clean = w.w.replace(/\s*\([^)]*\)\s*/g, " ").replace(/\s+/g, " ").trim(); WORDS.push(w); });
}));

/* ===================== STATE ===================== */
const KEY = "bac-thang-progress-v1";
let P = {known:{}, grammar:{}, groups:{}, games:{}};
try { const raw = localStorage.getItem(KEY); if (raw) P = Object.assign(P, JSON.parse(raw)); } catch(e) {}
function save(){ try { localStorage.setItem(KEY, JSON.stringify(P)); } catch(e) {} }
let S = {view:"home", topic:null, group:null, tab:"learn", game:null, lesson:null, level:"B1", rlevel:"B1", rgame:null};

/* ===================== HELPERS ===================== */
const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"]/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const shuffle = a => { a = a.slice(); for (let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];} return a; };
const chip = l => `<span class="lv lv-${l}">${l}</span>`;
const tt = t => `<span class="tt t-${TYPES[t][2]}">${TYPES[t][0]}</span>`;
const bar = (v, max, c) => `<div class="bar"${c?` style="--c:var(--${c.toLowerCase()})"`:""}><i style="width:${max?Math.round(v/max*100):0}%"></i></div>`;
const canSpeak = "speechSynthesis" in window;
function speak(t){
  if (!canSpeak) return;
  try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(t.replace(/\s*\([^)]*\)/g,"")); u.lang = "en-GB"; u.rate = .9; speechSynthesis.speak(u); } catch(e) {}
}
function emojiUrl(e){
  const cps = [...e].map(c => c.codePointAt(0).toString(16));
  const name = (e.includes("‍") ? cps : cps.filter(c => c !== "fe0f")).join("-");
  return "https://cdn.jsdelivr.net/gh/jdecked/twemoji@15.1.0/assets/svg/" + name + ".svg";
}
const pic = (w, cls = "") => `<span class="pic ${cls}"><img src="${emojiUrl(w.img)}" alt="" loading="lazy" data-e="${esc(w.img)}" onerror="this.replaceWith(document.createTextNode(this.dataset.e))"></span>`;
const SPK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5L6 9H2v6h4l5 4zM15.5 8.5a5 5 0 0 1 0 7M19 5a10 10 0 0 1 0 14"/></svg>';
const CHECK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12l5 5L20 7"/></svg>';
const STAR = c => `<svg viewBox="0 0 24 24" class="${c}" stroke-width="1.5" stroke-linejoin="round"><path d="M12 2.8l2.8 5.8 6.3.9-4.6 4.4 1.1 6.3L12 17.2l-5.6 3 1.1-6.3L2.9 9.5l6.3-.9z"/></svg>`;
const starsOf = pct => pct >= 90 ? 3 : pct >= 70 ? 2 : pct >= 50 ? 1 : 0;
const stars = (n, label = true) => `<span class="stars"${label?` aria-label="${n}/3 sao"`:""}>${[0,1,2].map(i => STAR(i < n ? "on" : "off")).join("")}</span>`;
const spkBtn = t => canSpeak ? `<button class="icon-btn" data-speak="${esc(t)}" aria-label="Nghe phát âm: ${esc(t)}">${SPK}</button>` : "";
const knownBtn = w => `<button class="kbtn" data-known="${esc(w.id)}" aria-pressed="${!!P.known[w.id]}">${CHECK}${P.known[w.id]?"Đã thuộc":"Đánh dấu thuộc"}</button>`;
const wordsOf = lv => WORDS.filter(w => !lv || lv === "all" || w.lv === lv);
const knownIn = list => list.filter(w => P.known[w.id]).length;
const groupDone = g => (P.groups[g.id] || 0) >= 70;
const groupsOf = (lv, topic) => GROUPS.filter(g => (!lv || lv === "all" || g.lv === lv) && (!topic || g.topic === topic));
const lessonsOf = lv => LESSONS.filter(l => l.lv === lv);
const passed = l => (P.grammar[l.id] || 0) >= l.quiz.length - 1;
function levelPct(lv){
  const gs = groupsOf(lv), ls = lessonsOf(lv);
  return Math.round((gs.filter(groupDone).length + ls.filter(passed).length) / (gs.length + ls.length) * 100);
}
const currentLevel = () => LEVELS.find(l => levelPct(l) < 80) || "C1";
const topicOf = id => TOPICS.find(t => t.id === id);
const groupOf = id => GROUPS.find(g => g.id === id);
const glyph = id => `<span class="glyph"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${ICONS[id]}</svg></span>`;
const seg = (name, items, val) => `<div class="seg" role="group">${items.map(([v,label]) => `<button data-${name}="${v}" aria-pressed="${v===val}">${label}</button>`).join("")}</div>`;
function typeSummary(words){
  const c = {}; words.forEach(w => c[w.type] = (c[w.type] || 0) + 1);
  return Object.keys(TYPES).filter(t => c[t]).map(t => `<span class="tt t-${TYPES[t][2]}">${c[t]} ${TYPES[t][0].toLowerCase()}</span>`).join("");
}
function distract(w, pool, field, k = 3){
  const out = [], seen = new Set([w[field]]);
  const src = [...shuffle(pool.filter(x => x.group === w.group)), ...shuffle(pool), ...shuffle(WORDS.filter(x => x.topic === w.topic)), ...shuffle(WORDS)];
  for (const x of src){ if (x.id === w.id || seen.has(x[field])) continue; seen.add(x[field]); out.push(x); if (out.length === k) break; }
  return out;
}

/* ===================== VIEWS ===================== */
function viewHome(){
  const day = Math.floor(Date.now() / 864e5);
  const w = WORDS[(day * 37) % WORDS.length];
  const cur = currentLevel();
  const nextGroup = groupsOf(cur).find(g => !groupDone(g)) || groupsOf(cur)[0];
  const nextLesson = lessonsOf(cur).find(l => !passed(l)) || LESSONS.find(l => !passed(l)) || LESSONS[0];
  const today = new Date().toLocaleDateString("vi-VN", {weekday:"long", day:"numeric", month:"numeric"});
  return `<div class="stack">
  <section class="home-top">
    <article class="panel wod">
      <p class="eyebrow">Từ của hôm nay · ${today}</p>
      <div class="wod-head">${pic(w, "lg")}<div><h1 class="hw"><mark class="hl">${esc(w.w)}</mark></h1>
        <p class="row" style="gap:8px;margin-top:6px"><span class="ipa">${esc(w.ipa)}</span>${tt(w.type)}${chip(w.lv)}</p></div></div>
      <p class="def">${esc(w.vi)}</p>
      <p class="ex">${esc(w.ex)}</p>
      <div class="row">${spkBtn(w.w)}${knownBtn(w)}<a class="btn ghost" href="#/group/${w.group}">Học nhóm từ này</a></div>
    </article>
    <aside class="panel ladder" aria-label="Lộ trình theo cấp độ">
      <p class="eyebrow">Lộ trình từ dễ đến khó</p>
      <div class="steps">
        ${LEVELS.map(l => { const p = levelPct(l); return `<button class="step" data-l="${l}" data-golevel="${l}">
          <span class="fill" style="height:${p}%"></span>
          <span>${l===cur?`<span class="now">Đang học</span>`:""}<b>${l}</b><small>${LVINFO[l].name}</small></span>
          <span class="pct">${p}%</span></button>`; }).join("")}
      </div>
      <p class="note" style="margin-top:14px;font-size:.88rem">Hoàn thành 80% nhóm từ và bài ngữ pháp của một bậc để lên bậc tiếp theo.</p>
    </aside>
  </section>
  <section>
    <div class="sec-head"><h2>Học tiếp</h2><span class="note">Gợi ý cho bậc ${cur}</span></div>
    <div class="next-grid">
      <a class="next" href="#/group/${nextGroup.id}">${chip(nextGroup.lv)}<h3>${esc(topicOf(nextGroup.topic).name)}: ${esc(nextGroup.name)}</h3><p>${nextGroup.words.length} từ · học xong rồi chơi thử thách</p><span class="go">Vào nhóm từ →</span></a>
      <a class="next" href="#/lesson/${nextLesson.id}">${chip(nextLesson.lv)}<h3>${esc(nextLesson.title)}</h3><p>${esc(nextLesson.en)} · ${nextLesson.quiz.length} câu luyện tập</p><span class="go">Vào bài ngữ pháp →</span></a>
      <a class="next" href="#/review" data-rlevel-set="${cur}">${chip(cur)}<h3>Ôn tập bằng trò chơi</h3><p>Trộn từ của mọi chủ đề bậc ${cur}</p><span class="go">Chơi ngay →</span></a>
    </div>
  </section>
  <section>
    <div class="sec-head"><h2>Chủ đề từ vựng</h2><a class="btn ghost" href="#/vocab">Xem tất cả</a></div>
    ${topicGrid(cur)}
  </section></div>`;
}

function topicGrid(lv){
  return `<div class="topics">${TOPICS.map(t => {
    const gs = groupsOf(lv, t.id), done = gs.filter(groupDone).length;
    const nw = gs.reduce((a, g) => a + g.words.length, 0);
    return `<a class="topic" href="#/topic/${t.id}">${glyph(t.id)}<h3>${esc(t.name)}</h3><p class="en">${esc(t.en)}</p>
      <div class="count"><span>${done}/${gs.length} nhóm xong${lv!=="all"?` · ${lv}`:""}</span><span>${nw} từ</span></div>${bar(done, gs.length, lv!=="all"?lv:null)}</a>`;
  }).join("")}</div>`;
}

function viewVocab(){
  return `<div class="stack"><div>
    <h1>Từ vựng theo chủ đề</h1>
    <p class="lede">${WORDS.length} từ trong ${TOPICS.length} chủ đề, chia thành ${GROUPS.length} nhóm nhỏ từ B1 → B2 → C1. Gồm danh từ, động từ, tính từ, cụm động từ, cụm từ cố định và thành ngữ.</p></div>
    <div>
      <div class="toolbar">${seg("level", [["B1","B1"],["B2","B2"],["C1","C1"],["all","Tất cả"]], S.level)}
      <span class="note">${S.level!=="all"?esc(LVINFO[S.level].desc):"Hiển thị mọi cấp độ"}</span></div>
      ${topicGrid(S.level)}
    </div></div>`;
}

function viewTopic(){
  const t = topicOf(S.topic);
  const all = t.groups, done = all.filter(groupDone).length;
  return `<div class="stack"><div>
    <a class="back" href="#/vocab">← Tất cả chủ đề</a>
    <div class="row" style="margin-top:6px;gap:14px">${glyph(t.id)}<div><h1>${esc(t.name)}</h1>
      <p class="note">${esc(t.en)} · ${all.reduce((a,g)=>a+g.words.length,0)} từ · ${done}/${all.length} nhóm hoàn thành</p></div></div></div>
    ${LEVELS.map(l => { const gs = all.filter(g => g.lv === l); if (!gs.length) return ""; return `<section class="lv-block">
      <div class="lv-head">${chip(l)}<h2>${LVINFO[l].name}</h2></div>
      <div class="groups">${gs.map(groupCard).join("")}</div></section>`; }).join("")}
  </div>`;
}
function groupCard(g){
  const best = P.groups[g.id];
  return `<a class="gcard${groupDone(g)?" done":""}" href="#/group/${g.id}">
    <div class="pics">${g.words.slice(0,5).map(w => pic(w)).join("")}</div>
    <div><p class="eyebrow">Nhóm ${g.n} · ${g.words.length} từ</p><h3 style="margin-top:4px">${esc(g.name)}</h3><p class="note" style="font-size:.88rem">${esc(g.en)}</p></div>
    <div class="types">${typeSummary(g.words)}</div>
    <div class="meta"><span>${best==null?"Chưa chơi thử thách":groupDone(g)?`Hoàn thành · ${best}%`:`Thử thách ${best}% · cần 70%`}</span>${stars(starsOf(best||0))}</div></a>`;
}

const GAMES = [
  {id:"challenge", name:"Thử thách nhóm", desc:"3 vòng liên tiếp: nhìn hình, điền câu, ghép cặp. Đạt 70% để hoàn thành nhóm.", icon:'<path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0zM7 6H4a3 3 0 0 0 3 4M17 6h3a3 3 0 0 1-3 4"/>'},
  {id:"pic", name:"Nhìn hình đoán từ", desc:"Xem hình minh họa, chọn đúng từ tiếng Anh.", icon:'<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M21 16l-5-5-9 9"/>'},
  {id:"match", name:"Ghép cặp", desc:"Nối từ tiếng Anh với nghĩa tiếng Việt.", icon:'<path d="M4 6h6M4 12h6M4 18h6M14 6h6M14 12h6M14 18h6M10 6l4 6M10 12l4 6M10 18l4-12"/>'},
  {id:"memory", name:"Lật hình trí nhớ", desc:"Lật thẻ, tìm cặp hình và từ khớp nhau.", icon:'<rect x="3" y="3" width="8" height="8" rx="1.5"/><rect x="13" y="3" width="8" height="8" rx="1.5"/><rect x="3" y="13" width="8" height="8" rx="1.5"/><rect x="13" y="13" width="8" height="8" rx="1.5"/>'},
  {id:"gap", name:"Điền vào câu", desc:"Chọn từ đúng cho chỗ trống trong câu ví dụ.", icon:'<path d="M3 7h18M3 12h5M16 12h5M3 17h12M9 12h6" /><path d="M9 14h6" stroke-dasharray="2 2"/>'},
  {id:"spell", name:"Xếp chữ", desc:"Nhìn hình và nghĩa, xếp các chữ cái thành từ.", icon:'<rect x="2" y="7" width="6" height="10" rx="1"/><rect x="9" y="7" width="6" height="10" rx="1"/><rect x="16" y="7" width="6" height="10" rx="1"/>'},
  {id:"listen", name:"Nghe và chọn hình", desc:"Nghe phát âm, chọn hình minh họa đúng.", icon:'<path d="M11 5L6 9H2v6h4l5 4zM15.5 8.5a5 5 0 0 1 0 7M19 5a10 10 0 0 1 0 14"/>', speech:true},
  {id:"speed", name:"Đúng hay sai 45 giây", desc:"Từ và nghĩa có khớp không? Trả lời càng nhiều càng tốt.", icon:'<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2 2M9 2h6"/>'}
].filter(g => !g.speech || canSpeak);

function viewGroup(){
  const g = groupOf(S.group), t = topicOf(g.topic), idx = t.groups.indexOf(g);
  const tabs = seg("tab", [["learn","Học từ"],["cards","Thẻ ghi nhớ"],["games","Trò chơi"]], S.tab);
  let body = "";
  if (S.tab === "learn"){
    body = `<div class="entries">${g.words.map(entry).join("")}</div>
      <div class="cta"><div><h3>Học xong ${g.words.length} từ?</h3><p class="note">Chơi Thử thách nhóm để kiểm tra và hoàn thành nhóm này.</p></div>
      <a class="btn primary" href="#/group/${g.id}/games/challenge">Chơi thử thách</a></div>`;
  } else if (S.tab === "cards") body = `<div id="tool"></div>`;
  else if (S.game) body = `<div class="gamebar"><a class="back" href="#/group/${g.id}/games">← Chọn trò khác</a><strong>${esc(GAMES.find(x=>x.id===S.game).name)}</strong></div><div id="tool"></div>`;
  else body = gameMenu(id => `#/group/${g.id}/games/${id}`, id => id === "challenge" ? P.groups[g.id] : P.games[g.id + ":" + id]);
  const nextG = t.groups[idx + 1];
  return `<div class="stack"><div>
    <a class="back" href="#/topic/${t.id}">← ${esc(t.name)}</a>
    <p class="row" style="margin:8px 0 6px;gap:8px">${chip(g.lv)}<span class="eyebrow">Nhóm ${g.n} / ${t.groups.length}</span>${stars(starsOf(P.groups[g.id]||0))}</p>
    <h1>${esc(g.name)}</h1><p class="note" style="margin-top:4px">${esc(g.en)} · ${g.words.length} từ</p></div>
    <div><div class="toolbar">${tabs}${nextG?`<a class="btn ghost" href="#/group/${nextG.id}">Nhóm tiếp: ${esc(nextG.name)} →</a>`:""}</div>${body}</div></div>`;
}
function gameMenu(href, bestOf){
  return `<div class="games">${GAMES.map(gm => { const b = bestOf(gm.id);
    return `<a class="game${gm.id==="challenge"?" hero":""}" href="${href(gm.id)}"><span class="gi"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${gm.icon}</svg></span>
      <h3>${esc(gm.name)}</h3><p>${esc(gm.desc)}</p>${b!=null?`<span class="best">Tốt nhất: ${b}%</span>`:""}</a>`; }).join("")}</div>`;
}

function entry(w){
  return `<div class="entry${P.known[w.id]?" known":""}">${pic(w)}
    <div class="line1"><span class="w"><mark class="hl">${esc(w.w)}</mark></span><span class="ipa">${esc(w.ipa)}</span>${tt(w.type)}</div>
    <div class="vi">${esc(w.vi)}</div>
    <div><div class="ex">${esc(w.ex)}</div><div class="exvi">${esc(w.exVi)}</div></div>
    <div class="acts">${spkBtn(w.w)}${knownBtn(w)}</div></div>`;
}

function viewGrammar(){
  return `<div class="stack"><div>
    <h1>Ngữ pháp theo cấp độ</h1>
    <p class="lede">${LESSONS.length} bài, sắp theo thứ tự từ dễ đến khó. Mỗi bài có cấu trúc, ví dụ, lỗi thường gặp và bài luyện tập. Đúng từ ${LESSONS[0].quiz.length-1}/${LESSONS[0].quiz.length} câu là đạt.</p></div>
    ${LEVELS.map(l => { const ls = lessonsOf(l); return `<section class="lv-block">
      <div class="lv-head">${chip(l)}<h2>${LVINFO[l].name}</h2><span class="note">${ls.filter(passed).length}/${ls.length} bài đạt</span></div>
      <div class="lessons">${ls.map(x => { const n = LESSONS.indexOf(x)+1, sc = P.grammar[x.id];
        const st = sc==null ? `<span class="status">Chưa học</span>` : passed(x) ? `<span class="status pass">Đạt ${sc}/${x.quiz.length}</span>` : `<span class="status retry">Cần ôn ${sc}/${x.quiz.length}</span>`;
        return `<a class="lesson" href="#/lesson/${x.id}"><span class="n">${n}</span><span><span class="t">${esc(x.title)}</span><br><span class="e">${esc(x.en)}</span></span>${st}</a>`; }).join("")}</div>
    </section>`; }).join("")}</div>`;
}

function viewLesson(){
  const L = LESSONS.find(x => x.id === S.lesson), n = LESSONS.indexOf(L);
  return `<div class="doc">
    <div><a class="back" href="#/grammar">← Danh sách bài</a>
      <p class="row" style="margin:8px 0 6px;gap:8px">${chip(L.lv)}<span class="eyebrow">Bài ${n+1} / ${LESSONS.length}</span></p>
      <h1>${esc(L.title)}</h1><p class="note" style="margin-top:4px">${esc(L.en)}</p>
      <p class="lede" style="color:var(--ink);margin-top:14px">${esc(L.summary)}</p></div>
    <section><h2>Cấu trúc</h2><div class="formula">${L.form.map(f => `<p>${esc(f)}</p>`).join("")}</div></section>
    <section><h2>Cách dùng</h2><ul class="uses">${L.uses.map(u => `<li>${esc(u)}</li>`).join("")}</ul></section>
    <section><h2>Ví dụ</h2><div class="exs">${L.examples.map(([en,vi]) => `<div class="exl"><span class="en">${esc(en)}</span><span class="vi">${esc(vi)}</span>${spkBtn(en.replace(/^.*→\s*/,""))}</div>`).join("")}</div></section>
    <section><h2>Lỗi thường gặp</h2><div class="mistake"><div class="x"><small>Sai</small><p>${esc(L.mistake[0])}</p></div><div class="v"><small>Đúng</small><p>${esc(L.mistake[1])}</p></div></div><p class="note">${esc(L.mistake[2])}</p></section>
    <section><h2>Luyện tập</h2><div id="tool"></div></section>
  </div>`;
}

function viewReview(){
  const lv = S.rlevel;
  let body;
  if (S.rgame === "cards") body = `<div class="gamebar"><a class="back" href="#/review">← Chọn trò khác</a><strong>Thẻ từ chưa thuộc</strong></div><div id="tool"></div>`;
  else if (S.rgame === "grammar") body = `<div class="gamebar"><a class="back" href="#/review">← Chọn trò khác</a><strong>Ngữ pháp hỗn hợp</strong></div><div id="tool"></div>`;
  else if (S.rgame) body = `<div class="gamebar"><a class="back" href="#/review">← Chọn trò khác</a><strong>${esc(GAMES.find(x=>x.id===S.rgame).name)}</strong></div><div id="tool"></div>`;
  else body = gameMenu(id => `#/review/${id}`, () => null).replace("Thử thách nhóm", "Thử thách tổng hợp").replace("Đạt 70% để hoàn thành nhóm.", "12 từ ngẫu nhiên của bậc " + lv + ".") +
    `<div class="review-grid" style="margin-top:12px">
      <a class="next" href="#/review/grammar"><h3>Ngữ pháp hỗn hợp</h3><p>8 câu từ ${lessonsOf(lv).length} bài ngữ pháp bậc ${lv}</p><span class="go">Bắt đầu →</span></a>
      <a class="next" href="#/review/cards"><h3>Thẻ từ chưa thuộc</h3><p>${wordsOf(lv).filter(w => !P.known[w.id]).length} từ bậc ${lv} chưa đánh dấu thuộc</p><span class="go">Học thẻ →</span></a></div>`;
  return `<div class="stack"><div>
    <h1>Ôn tập</h1><p class="lede">Trộn từ vựng của mọi chủ đề trong một bậc và ôn bằng trò chơi.</p></div>
    <div><div class="toolbar">${seg("rlevel", LEVELS.map(l => [l,l]), lv)}<span class="note">${esc(LVINFO[lv].desc)}</span></div>${body}</div></div>`;
}

/* ===================== QUIZ ENGINE ===================== */
function resultHtml(score, total, msg, extra = ""){
  const pct = Math.round(score / total * 100);
  return `<div class="quiz result"><p class="eyebrow">Kết quả</p>${stars(starsOf(pct))}<p class="score">${score}/${total}</p>
    <p>${msg || (pct===100?"Hoàn hảo. Bạn đã nắm chắc phần này.":pct>=70?"Tốt lắm. Xem lại những câu sai rồi học tiếp.":pct>=50?"Khá ổn. Hãy ôn lại và chơi thêm một lượt.":"Hãy xem lại các từ rồi thử lại nhé.")}</p>
    <div class="row" style="justify-content:center"><button class="btn" data-again>Chơi lại</button>${extra}</div></div>`;
}
function bindAgain(el, fn){ const b = el.querySelector("[data-again]"); if (b) b.onclick = fn; }

// Generic multiple choice. q: {prompt, sub, options[], answer, explain, speak, optHtml(opt)->html, grid, auto}
function quiz(el, make, opts = {}){
  const qs = make().map(q => { const ord = shuffle(q.options.map((_, k) => k)); return {...q, options: ord.map(k => q.options[k]), answer: ord.indexOf(q.answer)}; });
  let i = 0, score = 0; const n = qs.length;
  if (!n){ el.innerHTML = `<p class="empty">Chưa có câu hỏi cho lựa chọn này.</p>`; return; }
  function draw(){
    if (i >= n) return finish();
    const q = qs[i];
    el.innerHTML = `<div class="quiz">
      <div class="qhead"><span>${opts.label ? opts.label + " · " : ""}Câu ${i+1} / ${n}</span><span>Đúng ${score}</span></div>${bar(i, n)}
      <div class="qprompt">${q.prompt}</div>${q.sub?`<p class="qsub">${q.sub}</p>`:""}
      <div class="opts${q.grid?" pics4":""}">${q.options.map((o,k) => `<button class="opt${q.optHtml?" picopt":""}" data-k="${k}"${q.optHtml?` aria-label="Lựa chọn ${k+1}"`:""}>${q.optHtml ? q.optHtml(o) : esc(o)}</button>`).join("")}</div>
      <div class="qfb" aria-live="polite"></div></div>`;
    el.querySelectorAll(".opt").forEach(b => b.onclick = () => pick(+b.dataset.k));
    const play = el.querySelector("[data-play]"); if (play) play.onclick = () => speak(play.dataset.play);
    if (q.auto) speak(q.auto);
  }
  function pick(k){
    const q = qs[i], ok = k === q.answer; if (ok) score++;
    el.querySelectorAll(".opt").forEach((b, j) => { b.disabled = true; if (j === q.answer) b.classList.add("right"); else if (j === k) b.classList.add("wrong"); });
    const fb = el.querySelector(".qfb");
    const ans = q.answerText || (q.optHtml ? "" : q.options[q.answer]);
    fb.innerHTML = `<p class="${ok?"ok":"no"}">${ok?"Chính xác.":"Chưa đúng."}${!ok&&ans?" Đáp án: "+esc(ans)+".":""} <span class="why">${esc(q.explain||"")}</span></p>
      <div class="row">${q.speak?spkBtn(q.speak):""}<button class="btn primary" id="qnext">${i+1<n?"Câu tiếp":opts.silent?"Tiếp tục":"Xem kết quả"}</button></div>`;
    const nx = fb.querySelector("#qnext"); nx.onclick = () => { i++; draw(); }; nx.focus({preventScroll:true});
  }
  function finish(){
    if (opts.onDone) opts.onDone(score, n);
    if (opts.silent) return;
    el.innerHTML = resultHtml(score, n, null, opts.extra || "");
    bindAgain(el, () => quiz(el, make, opts));
  }
  draw();
}

/* ===================== GAMES ===================== */
const GAME_RUNNERS = {
  pic(el, words, done, o = {}){
    quiz(el, () => shuffle(words).slice(0, o.n || 8).map(w => ({
      prompt:`<div class="qcenter">${pic(w, "xl")}<span>Đây là từ nào?</span></div>`, sub:`<span class="row" style="justify-content:center">${tt(w.type)}</span>`,
      options:[w.w, ...distract(w, words, "w").map(x => x.w)], answer:0, explain:`${w.w}: ${w.vi}`, speak:w.w
    })), {onDone:done, silent:o.silent, label:o.label, extra:o.extra});
  },
  gap(el, words, done, o = {}){
    quiz(el, () => shuffle(words).slice(0, o.n || 8).map(w => ({
      prompt: esc(w.ex).replace(esc(w.gap), '<span class="blank"></span>'), sub: esc(w.exVi),
      options:[w.gap, ...distract(w, words, "gap").map(x => x.gap)], answer:0, explain:`${w.w}: ${w.vi}`, speak:w.ex
    })), {onDone:done, silent:o.silent, label:o.label, extra:o.extra});
  },
  listen(el, words, done, o = {}){
    quiz(el, () => shuffle(words).slice(0, o.n || 8).map(w => {
      const opts = [w, ...distract(w, words, "img")];
      return {prompt:`<div class="qcenter"><button class="playbig" data-play="${esc(w.clean)}" aria-label="Nghe lại">${SPK}</button><span>Nghe và chọn hình đúng</span></div>`,
        options: opts.map(x => x.id), optHtml: id => pic(WORDS.find(x => x.id === id)), grid:true, auto:w.clean,
        answer:0, answerText:w.w, explain:`${w.w}: ${w.vi}`, speak:w.w};
    }), {onDone:done, silent:o.silent, label:o.label, extra:o.extra});
  },
  match(el, words, done, o = {}){
    const set = shuffle(words).slice(0, o.n || 6);
    const L = shuffle(set), R = shuffle(set);
    let sel = null, mistakes = 0, left = set.length; const t0 = Date.now();
    el.innerHTML = `<div class="quiz"><div class="qhead"><span>${o.label?o.label+" · ":""}Ghép từ với nghĩa</span><span id="mm">Sai 0</span></div>
      <div class="match"><div class="col">${L.map(w => `<button class="tile" data-side="L" data-id="${esc(w.id)}">${esc(w.w)}</button>`).join("")}</div>
      <div class="col">${R.map(w => `<button class="tile vi" data-side="R" data-id="${esc(w.id)}">${esc(w.vi)}</button>`).join("")}</div></div></div>`;
    el.querySelectorAll(".tile").forEach(b => b.onclick = () => {
      if (b.classList.contains("ok")) return;
      if (!sel || sel.dataset.side === b.dataset.side){ if (sel) sel.classList.remove("sel"); sel = b; b.classList.add("sel"); if (b.dataset.side === "L") speak(WORDS.find(x => x.id === b.dataset.id).clean); return; }
      if (sel.dataset.id === b.dataset.id){
        [sel, b].forEach(x => { x.classList.remove("sel"); x.classList.add("ok"); x.disabled = true; }); sel = null;
        if (--left === 0){
          const score = Math.max(0, set.length - mistakes), secs = Math.round((Date.now() - t0) / 1000);
          setTimeout(() => {
            if (done) done(score, set.length);
            if (o.silent) return;
            el.innerHTML = resultHtml(score, set.length, `Ghép xong trong ${secs} giây, sai ${mistakes} lần.`, o.extra || "");
            bindAgain(el, () => GAME_RUNNERS.match(el, words, done, o));
          }, 500);
        }
      } else {
        mistakes++; el.querySelector("#mm").textContent = "Sai " + mistakes;
        const a = sel; [a, b].forEach(x => { x.classList.remove("sel"); x.classList.add("err"); });
        setTimeout(() => [a, b].forEach(x => x.classList.remove("err")), 450); sel = null;
      }
    });
  },
  memory(el, words, done, o = {}){
    const set = shuffle(words).slice(0, 6);
    const cards = shuffle(set.flatMap(w => [{w, k:"p"}, {w, k:"w"}]));
    let open = [], moves = 0, found = 0, lock = false;
    el.innerHTML = `<div class="quiz"><div class="qhead"><span>Tìm cặp hình và từ</span><span id="mv">Lượt 0</span></div>
      <div class="mem">${cards.map((c, i) => `<button class="mcard" data-i="${i}" aria-label="Thẻ ${i+1}"><span class="q">?</span></button>`).join("")}</div></div>`;
    const btns = [...el.querySelectorAll(".mcard")];
    const face = c => c.k === "p" ? pic(c.w) : esc(c.w.w);
    btns.forEach(b => b.onclick = () => {
      const i = +b.dataset.i, c = cards[i];
      if (lock || b.classList.contains("up") || b.classList.contains("ok")) return;
      b.classList.add("up"); b.innerHTML = face(c); open.push(i);
      if (c.k === "w") speak(c.w.clean);
      if (open.length < 2) return;
      moves++; el.querySelector("#mv").textContent = "Lượt " + moves;
      const [a, z] = open.map(j => cards[j]); const ba = btns[open[0]], bz = btns[open[1]]; open = [];
      if (a.w.id === z.w.id){
        [ba, bz].forEach(x => { x.classList.remove("up"); x.classList.add("ok"); x.disabled = true; });
        if (++found === set.length){
          const score = Math.max(0, Math.round(set.length - (moves - set.length) / 2));
          setTimeout(() => { if (done) done(score, set.length); if (o.silent) return;
            el.innerHTML = resultHtml(score, set.length, `Hoàn thành sau ${moves} lượt lật (tối thiểu ${set.length}).`, o.extra || "");
            bindAgain(el, () => GAME_RUNNERS.memory(el, words, done, o)); }, 600);
        }
      } else { lock = true; setTimeout(() => { [ba, bz].forEach(x => { x.classList.remove("up"); x.innerHTML = '<span class="q">?</span>'; }); lock = false; }, 900); }
    });
  },
  spell(el, words, done, o = {}){
    const pool = words.filter(w => w.clean.replace(/[^a-z]/gi, "").length <= 12);
    const set = shuffle(pool.length >= 3 ? pool : words).slice(0, o.n || 5);
    let i = 0, score = 0;
    function draw(){
      if (i >= set.length){ if (done) done(score, set.length); if (o.silent) return;
        el.innerHTML = resultHtml(score, set.length, null, o.extra || ""); bindAgain(el, () => GAME_RUNNERS.spell(el, words, done, o)); return; }
      const w = set[i], target = w.clean.toLowerCase();
      const chars = [...target];
      const letters = shuffle(chars.map((ch, k) => ({ch, k})).filter(x => /[a-z]/.test(x.ch)));
      let filled = [], tries = 0;
      el.innerHTML = `<div class="quiz"><div class="qhead"><span>Từ ${i+1} / ${set.length}</span><span>Đúng ${score}</span></div>${bar(i, set.length)}
        <div class="qcenter">${pic(w, "lg")}<p class="qprompt" style="font-size:1.1rem">${esc(w.vi)}</p><span class="row" style="justify-content:center">${tt(w.type)}</span></div>
        <div class="slots" id="slots">${chars.map(ch => /[a-z]/.test(ch) ? `<span class="slot"></span>` : ch === " " ? `<span class="slot sp"></span>` : `<span class="slot fixed">${esc(ch)}</span>`).join("")}</div>
        <div class="letters">${letters.map((x, j) => `<button class="letter" data-j="${j}">${x.ch}</button>`).join("")}</div>
        <div class="row" style="justify-content:center"><button class="btn" id="sdel">Xóa</button><button class="btn ghost" id="sskip">Xem đáp án</button></div>
        <p class="flashfb" id="sfb" aria-live="polite"></p></div>`;
      const slotEls = [...el.querySelectorAll(".slot")].filter(s => !s.classList.contains("sp") && !s.classList.contains("fixed"));
      const lbtn = [...el.querySelectorAll(".letter")];
      const paint = () => slotEls.forEach((s, k) => s.textContent = filled[k] != null ? letters[filled[k]].ch : "");
      const next = (ok) => { if (ok) score++; setTimeout(() => { i++; draw(); }, ok ? 700 : 1600); };
      lbtn.forEach(b => b.onclick = () => {
        if (filled.length >= slotEls.length) return;
        filled.push(+b.dataset.j); b.disabled = true; paint();
        if (filled.length === slotEls.length){
          const guess = filled.map(j => letters[j].ch).join(""), want = target.replace(/[^a-z]/g, "");
          const box = el.querySelector("#slots");
          if (guess === want){ box.classList.add("ok"); el.querySelector("#sfb").textContent = "Chính xác!"; speak(w.clean); lbtn.forEach(x => x.disabled = true); next(tries === 0); }
          else { tries++; box.classList.add("err"); el.querySelector("#sfb").textContent = tries >= 2 ? "Đáp án: " + w.clean : "Chưa đúng, thử lại.";
            if (tries >= 2){ lbtn.forEach(x => x.disabled = true); next(false); }
            else setTimeout(() => { box.classList.remove("err"); filled = []; lbtn.forEach(x => x.disabled = false); paint(); }, 650); }
        }
      });
      el.querySelector("#sdel").onclick = () => { const j = filled.pop(); if (j != null){ lbtn[j].disabled = false; paint(); } };
      el.querySelector("#sskip").onclick = () => { el.querySelector("#sfb").textContent = "Đáp án: " + w.clean; speak(w.clean); lbtn.forEach(x => x.disabled = true); next(false); };
    }
    draw();
  },
  speed(el, words, done, o = {}){
    let left = 45, right = 0, total = 0, cur, truth, timer;
    el.innerHTML = `<div class="quiz qcenter"><p class="qprompt">Từ và nghĩa có khớp nhau không?</p><p class="note">45 giây. Bấm Đúng hoặc Sai, hoặc dùng phím ← →.</p><button class="btn primary" id="sgo">Bắt đầu</button></div>`;
    el.querySelector("#sgo").onclick = start;
    function nextItem(){
      cur = words[Math.floor(Math.random() * words.length)]; truth = Math.random() < .5;
      const shown = truth ? cur.vi : distract(cur, words, "vi", 1)[0].vi;
      el.querySelector("#sw").innerHTML = `${pic(cur, "lg")}<div class="qprompt"><span class="big" style="font-family:var(--f-display);font-size:1.7rem;font-weight:800">${esc(cur.w)}</span></div><p style="font-size:1.15rem">= ${esc(shown)} ?</p>`;
    }
    function answer(v){
      if (left <= 0) return; total++; const ok = v === truth; if (ok) right++;
      const fb = el.querySelector("#sfb"); fb.textContent = ok ? "Đúng!" : `Sai: ${cur.w} = ${cur.vi}`; fb.style.color = ok ? "var(--good)" : "var(--bad)";
      el.querySelector("#sc").textContent = `Đúng ${right}/${total}`; nextItem();
    }
    function key(e){ if (e.key === "ArrowLeft") answer(true); if (e.key === "ArrowRight") answer(false); }
    function start(){
      el.innerHTML = `<div class="quiz"><div class="qhead"><span class="timer" id="tm">45s</span><span id="sc">Đúng 0/0</span></div>
        <div class="qcenter" id="sw"></div><div class="tf"><button class="btn yes" id="ty">Đúng</button><button class="btn no" id="tn">Sai</button></div><p class="flashfb" id="sfb" aria-live="polite"></p></div>`;
      el.querySelector("#ty").onclick = () => answer(true); el.querySelector("#tn").onclick = () => answer(false);
      document.addEventListener("keydown", key); nextItem();
      timer = setInterval(() => {
        const tm = el.querySelector("#tm"); if (!tm){ clearInterval(timer); document.removeEventListener("keydown", key); return; }
        left--; tm.textContent = left + "s";
        if (left <= 0){ clearInterval(timer); document.removeEventListener("keydown", key);
          if (done) done(right, Math.max(total, 1));
          el.innerHTML = resultHtml(right, Math.max(total, 1), `Bạn trả lời ${total} câu trong 45 giây, đúng ${right} câu.`, o.extra || "");
          bindAgain(el, () => GAME_RUNNERS.speed(el, words, done, o)); }
      }, 1000);
    }
  },
  challenge(el, words, done, o = {}){
    const rounds = [["pic","Nhìn hình đoán từ",4],["gap","Điền vào câu",4],["match","Ghép cặp",6]];
    let r = 0, score = 0, total = 0;
    function run(){
      if (r >= rounds.length){
        const pct = Math.round(score / total * 100);
        if (done) done(score, total);
        el.innerHTML = resultHtml(score, total, pct >= 70 ? (o.passMsg || "Bạn đã hoàn thành thử thách.") : "Cần đạt 70% để hoàn thành. Ôn lại các từ rồi thử lần nữa nhé.", o.extra || "");
        bindAgain(el, () => GAME_RUNNERS.challenge(el, words, done, o)); return;
      }
      const [id, name, n] = rounds[r];
      GAME_RUNNERS[id](el, words, (s, t) => {
        score += s; total += t; r++;
        if (r < rounds.length){
          el.innerHTML = `<div class="quiz result"><p class="eyebrow">Xong vòng ${r} / ${rounds.length}</p><p class="score">${s}/${t}</p><p>Tiếp theo: ${rounds[r][1]}</p><button class="btn primary" id="cnext">Vào vòng ${r+1}</button></div>`;
          const b = el.querySelector("#cnext"); b.onclick = run; b.focus({preventScroll:true});
        } else run();
      }, {n, silent:true, label:`Vòng ${r+1}: ${name}`});
    }
    run();
  }
};

function flash(el, list){
  const deck = [...list.filter(w => !P.known[w.id]), ...list.filter(w => P.known[w.id])];
  let i = 0, got = 0, flipped = false;
  if (!deck.length){ el.innerHTML = `<p class="empty">Bạn đã thuộc hết các từ trong lựa chọn này.</p>`; return; }
  function draw(){
    if (i >= deck.length){
      el.innerHTML = `<div class="quiz result"><p class="eyebrow">Hết bộ thẻ</p><p class="score">${got}/${deck.length}</p><p>từ bạn đã nhớ trong lượt này.</p>
        <div class="row" style="justify-content:center"><button class="btn primary" data-again>Học lại từ đầu</button></div></div>`;
      bindAgain(el, () => flash(el, list)); return;
    }
    const w = deck[i]; flipped = false;
    el.innerHTML = `<div class="fc">
      <div class="fc-meta"><span>Thẻ ${i+1} / ${deck.length}</span><span>Đã nhớ ${got}</span></div>${bar(i, deck.length)}
      <div class="card" id="card" role="button" tabindex="0" aria-label="Lật thẻ" style="height:340px">
        <div class="card-in">
          <div class="face front">${pic(w, "lg")}<div class="big">${esc(w.w)}</div><div class="row" style="justify-content:center"><span class="ipa">${esc(w.ipa)}</span>${tt(w.type)}</div><span class="hint">Chạm để xem nghĩa</span></div>
          <div class="face back"><div class="vi">${esc(w.vi)}</div><div class="ex">${esc(w.ex)}</div><div class="exvi">${esc(w.exVi)}</div><span class="hint">Chạm để lật lại</span></div>
        </div></div>
      <div class="fc-ctrl">${canSpeak?spkBtn(w.w):"<span></span>"}<button class="btn" id="fno">Chưa nhớ</button><button class="btn good" id="fyes">${CHECK}Đã nhớ</button></div></div>`;
    const card = el.querySelector("#card");
    const flip = () => { flipped = !flipped; card.classList.toggle("flipped", flipped); };
    card.onclick = flip;
    card.onkeydown = e => { if (e.key === " " || e.key === "Enter"){ e.preventDefault(); flip(); } };
    el.querySelector("#fno").onclick = () => { i++; draw(); };
    el.querySelector("#fyes").onclick = () => { P.known[w.id] = true; save(); got++; i++; draw(); };
  }
  draw();
}

function grammarQuestions(lessons, n){
  const all = lessons.flatMap(l => l.quiz.map(q => ({q, l})));
  return shuffle(all).slice(0, n).map(({q, l}) => ({
    prompt: esc(q[0]).replace("___", '<span class="blank"></span>'), sub: lessons.length > 1 ? esc(l.title) : "",
    options: q[1], answer: q[2], explain: q[3]
  }));
}

/* ===================== ROUTER & RENDER ===================== */
function parse(){
  const p = location.hash.replace(/^#\/?/, "").split("/").map(decodeURIComponent);
  const v = p[0] || "home";
  S.game = null; S.rgame = null;
  if (v === "topic" && topicOf(p[1])){ S.view = "topic"; S.topic = p[1]; }
  else if (v === "group" && groupOf(p[1])){ S.view = "group"; S.group = p[1]; S.tab = ["learn","cards","games"].includes(p[2]) ? p[2] : "learn"; S.game = S.tab === "games" && GAMES.some(g => g.id === p[3]) ? p[3] : null; }
  else if (v === "lesson" && LESSONS.some(l => l.id === p[1])){ S.view = "lesson"; S.lesson = p[1]; }
  else if (v === "review"){ S.view = "review"; S.rgame = p[1] || null; }
  else if (["vocab","grammar"].includes(v)) S.view = v;
  else S.view = "home";
}
function render(){
  const v = S.view, app = $("#app");
  app.innerHTML = v==="home" ? viewHome() : v==="vocab" ? viewVocab() : v==="topic" ? viewTopic() : v==="group" ? viewGroup() : v==="grammar" ? viewGrammar() : v==="lesson" ? viewLesson() : viewReview();
  const navKey = (v==="topic"||v==="group") ? "vocab" : v==="lesson" ? "grammar" : v;
  document.querySelectorAll(".nav a, .tabbar a").forEach(a => a.getAttribute("href") === "#/" + (navKey==="home"?"":navKey) ? a.setAttribute("aria-current","page") : a.removeAttribute("aria-current"));
  const tool = $("#tool");
  if (!tool) return;
  if (v === "group"){
    const g = groupOf(S.group);
    if (S.tab === "cards") flash(tool, g.words);
    else if (S.game){
      const gi = groupOf(S.group).topic, t = topicOf(gi), nextG = t.groups[t.groups.indexOf(g) + 1];
      const extra = S.game === "challenge" && nextG ? `<a class="btn primary" href="#/group/${nextG.id}">Nhóm tiếp theo →</a>` : `<a class="btn" href="#/group/${g.id}/games">Trò khác</a>`;
      GAME_RUNNERS[S.game](tool, g.words, (s, total) => {
        const pct = Math.round(s / total * 100);
        if (S.game === "challenge") P.groups[g.id] = Math.max(P.groups[g.id] || 0, pct);
        else P.games[g.id + ":" + S.game] = Math.max(P.games[g.id + ":" + S.game] || 0, pct);
        save();
      }, {extra, passMsg:`Bạn đã hoàn thành nhóm “${g.name}”.`});
    }
  }
  if (v === "lesson"){
    const L = LESSONS.find(x => x.id === S.lesson), nx = LESSONS[LESSONS.indexOf(L) + 1];
    quiz(tool, () => grammarQuestions([L], L.quiz.length), {
      onDone: s => { P.grammar[L.id] = Math.max(P.grammar[L.id] || 0, s); save(); },
      extra: nx ? `<a class="btn primary" href="#/lesson/${nx.id}">Bài tiếp: ${esc(nx.title)}</a>` : ""
    });
  }
  if (v === "review" && S.rgame){
    const pool = wordsOf(S.rlevel), extra = `<a class="btn" href="#/review">Trò khác</a>`;
    if (S.rgame === "cards") flash(tool, pool.filter(w => !P.known[w.id]));
    else if (S.rgame === "grammar") quiz(tool, () => grammarQuestions(lessonsOf(S.rlevel), 8), {extra});
    else if (GAME_RUNNERS[S.rgame]) GAME_RUNNERS[S.rgame](tool, S.rgame === "speed" ? pool : shuffle(pool).slice(0, 12), null, {extra, passMsg:"Bạn đã vượt qua thử thách tổng hợp."});
  }
}
function route(){ parse(); render(); window.scrollTo(0, 0); }
window.addEventListener("hashchange", route);

document.addEventListener("click", e => {
  const t = e.target.closest("button,a");
  if (!t) return;
  const d = t.dataset;
  if (d.rlevelSet) S.rlevel = d.rlevelSet;
  if (t.tagName === "A") return;
  if (d.speak){ speak(d.speak); return; }
  if (d.known){ P.known[d.known] = !P.known[d.known]; save(); const y = window.scrollY; render(); window.scrollTo(0, y); return; }
  if (d.golevel){ S.level = d.golevel; location.hash = "#/vocab"; return; }
  if (d.level){ S.level = d.level; render(); return; }
  if (d.rlevel){ S.rlevel = d.rlevel; render(); return; }
  if (d.tab){ location.hash = `#/group/${S.group}${d.tab === "learn" ? "" : "/" + d.tab}`; return; }
});

S.level = S.rlevel = currentLevel();
route();
