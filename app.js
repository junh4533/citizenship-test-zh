(() => {
  "use strict";

  const PASS_HASH = "1ed2b38c11c70aa02adedf9fe807482472daef00689af3eeb6141346ec3f3c70"; // SHA-256
  const EXAM_SIZE = 10;
  const PASS_MARK = 6;
  const $ = (id) => document.getElementById(id);

  // ---------- storage (works without it) ----------
  const store = {
    get(k) { try { return localStorage.getItem(k); } catch { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch { /* ignore */ } },
    del(k) { try { localStorage.removeItem(k); } catch { /* ignore */ } },
  };

  // ---------- password gate ----------
  async function sha256(text) {
    const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
    return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
  }
  function unlock() {
    $("gate").hidden = true;
    $("app").hidden = false;
  }
  $("gateForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const ok = (await sha256($("gatePw").value.trim())) === PASS_HASH;
    $("gateErr").hidden = ok;
    if (ok) { store.set("unlocked", PASS_HASH); unlock(); }
    else { $("gatePw").select(); }
  });
  if (store.get("unlocked") === PASS_HASH) unlock();

  // ---------- speech ----------
  const synth = window.speechSynthesis;
  let zhVoice = null;
  let enVoice = null;
  function pickVoice() {
    if (!synth) return;
    const voices = synth.getVoices();
    const zh = voices.filter((v) => /^zh/i.test(v.lang));
    const cn = zh.filter((v) => /zh[-_]CN/i.test(v.lang));
    // The API has no gender field, so prefer known female voices and skip known male ones.
    const female = /ting-?ting|tian-?tian|xiaoxiao|xiaoyi|xiaohan|huihui|yaoyao|google.*(普通话|mandarin|chinese)|female|女/i;
    const male = /kangkang|yunxi|yunyang|yunjian|male(?!.*female)|男/i;
    zhVoice = cn.find((v) => female.test(v.name)) || zh.find((v) => female.test(v.name))
      || cn.find((v) => !male.test(v.name)) || zh.find((v) => !male.test(v.name)) || null;

    const en = voices.filter((v) => /^en[-_]US/i.test(v.lang));
    const enFemale = /samantha|ava|allison|susan|zira|aria|jenny|google us english|female/i;
    const enMale = /alex|fred|daniel|david|mark|guy|male(?!.*female)/i;
    enVoice = en.find((v) => enFemale.test(v.name)) || en.find((v) => !enMale.test(v.name)) || null;
  }
  if (synth) { pickVoice(); synth.onvoiceschanged = pickVoice; }

  let lastCancel = 0; // time of the last cancel(), to avoid starting speech right on top of it
  function stopSpeaking() { speakToken++; if (synth) { synth.cancel(); lastCancel = Date.now(); } }
  // Voices stumble on name dots ("乔治·华盛顿"), title marks and "J.D.", so drop them from what is spoken.
  const spokenZh = (t) => t.replace(/[·•・《》“”"]/g, "").replace(/\./g, " ");
  const QUESTION_RATE = 0.85;
  const ANSWER_RATE = 0.65;
  function makeUtterance(text, rate, lang) {
    const u = new SpeechSynthesisUtterance(lang === "en" ? text : spokenZh(text));
    u.lang = lang === "en" ? "en-US" : "zh-CN";
    const v = lang === "en" ? enVoice : zhVoice;
    if (v) u.voice = v;
    u.rate = rate;
    u.pitch = 1.1;
    return u;
  }

  // Plays utterances in order, replacing whatever is playing. Browsers can silently drop speech that starts
  // right after cancel(), so when something is playing we cancel first and start a moment later.
  let speakToken = 0;
  function play(utterances) {
    const token = ++speakToken;
    const go = () => {
      if (token !== speakToken) return; // a newer request replaced this one
      synth.resume();
      utterances.forEach((u) => synth.speak(u));
    };
    if (synth.speaking || synth.pending) {
      synth.cancel();
      lastCancel = Date.now();
    }
    const wait = 80 - (Date.now() - lastCancel);
    if (wait > 0) setTimeout(go, wait); else go();
  }

  function speak(text, done, rate = QUESTION_RATE, lang = "zh") {
    if (!synth) { if (done) done(); return; }
    const u = makeUtterance(text, rate, lang);
    if (done) { u.onend = done; u.onerror = done; }
    play([u]);
  }

  // Language she answers in during the exam: "zh" or "en".
  let answerLang = store.get("answerLang") === "en" ? "en" : "zh";

  // Read a question in Chinese, then in English. The English utterance queues behind the Chinese one,
  // and the next speak() or stopSpeaking() cancels both.
  function speakQuestion(q) {
    if (!synth) return;
    play([makeUtterance(q.zh, QUESTION_RATE, "zh"), makeUtterance(q.en, QUESTION_RATE, "en")]);
  }

  const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  let recog = null;
  function listen(onText, onEnd, onError) {
    recog = new Recognition();
    recog.lang = answerLang === "en" ? "en-US" : "zh-CN";
    recog.interimResults = true;
    recog.continuous = false;
    recog.onresult = (ev) => {
      let t = "";
      for (const r of ev.results) t += r[0].transcript;
      onText(t);
    };
    recog.onerror = (ev) => onError(ev.error);
    recog.onend = onEnd;
    recog.start();
  }
  function stopListening() { if (recog) { try { recog.stop(); } catch { /* ignore */ } } }
  function abortListening() { if (recog) { try { recog.abort(); } catch { /* ignore */ } } }

  // ---------- helpers ----------
  const answerSpeech = (q) => {
    const list = q.azh.map((a) => a.replace(/（.*?）/g, ""));
    return q.needs ? `任意说出${q.needs}个，例如：${list.slice(0, q.needs).join("，")}` : list.join("。或者，");
  };
  const answerSpeechEn = (q) => {
    const list = q.aen.map((a) => a.replace(/\(.*?\)/g, "").trim());
    return q.needs ? `Say any ${q.needs}. For example: ${list.slice(0, q.needs).join(", ")}` : list.join(". Or, ");
  };
  // Reads an answer in the language she is answering in during the exam.
  const speakExamAnswer = (q) =>
    answerLang === "en" ? speak(answerSpeechEn(q), null, ANSWER_RATE, "en") : speak(answerSpeech(q), null, ANSWER_RATE);

  function answersHtml(q) {
    const lis = q.azh.map((z, i) => `<li>${esc(z)}<span class="en">${esc(q.aen[i] || "")}</span></li>`).join("");
    const extra = q.needs ? `<div class="en">任意说出 ${q.needs} 个 / Any ${q.needs}</div>` : "";
    return `${extra}<ul>${lis}</ul>`;
  }
  function esc(s) {
    return String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  }

  // ---------- tabs ----------
  function showTab(name) {
    stopSpeaking(); stopListening();
    $("viewStudy").hidden = name !== "study";
    $("viewExam").hidden = name !== "exam";
    $("tabStudy").classList.toggle("active", name === "study");
    $("tabExam").classList.toggle("active", name === "exam");
    if (name === "exam") showExamStart();
  }
  $("tabStudy").addEventListener("click", () => showTab("study"));
  $("tabExam").addEventListener("click", () => showTab("exam"));

  // ---------- study ----------
  const cards = $("cards");
  QUESTIONS.forEach((q) => {
    const el = document.createElement("div");
    el.className = "card";
    el.innerHTML = `
      <div class="head">
        <span class="no">${q.no}</span>
        <div>
          <p class="qzh">${esc(q.zh)}${q.dynamic ? '<span class="badge">会变</span>' : ""}</p>
          <p class="qen">${esc(q.en)}</p>
        </div>
      </div>
      <div class="acts">
        <button class="btn" data-act="q">🔊 听问题</button>
        <button class="btn" data-act="show">显示答案</button>
      </div>
      <div class="answers" hidden>
        ${answersHtml(q)}
        <div class="acts"><button class="btn" data-act="a">🔊 听答案</button></div>
      </div>`;
    el.addEventListener("click", (ev) => {
      const act = ev.target.dataset && ev.target.dataset.act;
      if (!act) return;
      const box = el.querySelector(".answers");
      if (act === "q") speakQuestion(q);
      if (act === "a") speak(answerSpeech(q), null, ANSWER_RATE);
      if (act === "show") {
        box.hidden = !box.hidden;
        ev.target.textContent = box.hidden ? "显示答案" : "隐藏答案";
      }
    });
    cards.appendChild(el);
  });

  // ---------- exam ----------
  let deck = [];
  let idx = 0;
  let score = 0;
  let missed = [];
  let heardText = "";

  function shuffle(a) {
    a = a.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function showExamStart() {
    $("examStart").hidden = false;
    $("examRun").hidden = true;
    $("examResult").hidden = true;
    renderHistory();
  }

  function renderHistory() {
    let h = [];
    try { h = JSON.parse(store.get("history") || "[]"); } catch { h = []; }
    $("history").innerHTML = h.length
      ? "<strong>最近成绩</strong><br>" + h.slice(-5).reverse().map((r) => `${esc(r.date)}：${r.score}/${r.total} ${r.score >= PASS_MARK ? "通过" : "未通过"}`).join("<br>")
      : "";
  }

  function startExam(questions) {
    deck = questions;
    idx = 0; score = 0; missed = [];
    $("examStart").hidden = true;
    $("examResult").hidden = true;
    $("examRun").hidden = false;
    askQuestion();
  }
  $("startExam").addEventListener("click", () => startExam(shuffle(QUESTIONS).slice(0, EXAM_SIZE)));
  $("again").addEventListener("click", () => startExam(shuffle(QUESTIONS).slice(0, EXAM_SIZE)));
  $("retryMissed").addEventListener("click", () => startExam(shuffle(missed)));

  function askQuestion() {
    const q = deck[idx];
    heardText = "";
    $("qNum").textContent = `第 ${idx + 1} / ${deck.length} 题`;
    $("qScore").textContent = score;
    $("bar").style.width = `${(idx / deck.length) * 100}%`;
    $("qZh").textContent = q.zh;
    $("qEn").textContent = q.en;
    $("heard").textContent = "";
    $("micMsg").textContent = "";
    $("answerArea").hidden = true;
    $("micArea").hidden = false;
    $("micRow").hidden = !Recognition;
    resetMics();
    $("reveal").textContent = Recognition ? "我说完了，显示答案" : "显示答案";
    speak(q.zh);
  }
  $("replay").addEventListener("click", () => speakQuestion(deck[idx]));

  const MIC = {
    zh: { btn: "micZh", idle: "🎤 用中文回答", again: "🎤 再说一次（中文）", live: "🎤 正在听…… 点击停止" },
    en: { btn: "micEn", idle: "🎤 Answer in English", again: "🎤 Try again (English)", live: "🎤 Listening… tap to stop" },
  };
  let listeningLang = null;
  function resetMics() {
    listeningLang = null;
    for (const l of ["zh", "en"]) {
      const b = $(MIC[l].btn);
      b.classList.remove("listening");
      b.textContent = MIC[l].idle;
    }
  }

  function startAnswer(lang) {
    if (listeningLang === lang) { stopListening(); return; }
    const switching = listeningLang !== null;
    abortListening(); stopSpeaking();
    resetMics();
    answerLang = lang; // the answer is read back in the language she used
    store.set("answerLang", lang);
    heardText = "";
    $("heard").textContent = "";
    $("micMsg").textContent = "";
    listeningLang = lang;
    const b = $(MIC[lang].btn);
    b.classList.add("listening");
    b.textContent = MIC[lang].live;
    // The previous recognition may still hold the microphone for a moment, so wait before starting the new one.
    setTimeout(() => {
      if (listeningLang !== lang) return; // tapped again or moved on during the wait
      beginListening(lang, b);
    }, switching ? 400 : 0);
  }

  function beginListening(lang, b) {
    listen(
      (t) => { heardText = t; $("heard").textContent = t; },
      () => {
        if (listeningLang !== lang) return; // another button took over
        listeningLang = null;
        b.classList.remove("listening");
        b.textContent = MIC[lang].again;
      },
      (err) => {
        if (err === "aborted") return; // we cancelled it ourselves
        $("micMsg").textContent = err === "not-allowed" || err === "service-not-allowed"
          ? "没有麦克风权限。请在浏览器设置中允许使用麦克风。"
          : err === "no-speech" ? "没有听到声音，请再试一次。"
          : err === "language-not-supported"
          ? "这台设备不支持这种语言的语音识别。可以直接说出答案后点击“显示答案”。"
          : `语音识别出错了（${err}）。可以直接说出答案后点击“显示答案”。`;
      }
    );
  }
  $("micZh").addEventListener("click", () => startAnswer("zh"));
  $("micEn").addEventListener("click", () => startAnswer("en"));

  $("reveal").addEventListener("click", () => {
    stopListening(); stopSpeaking();
    const q = deck[idx];
    $("ansList").innerHTML = answersHtml(q);
    $("micArea").hidden = true;
    $("answerArea").hidden = false;
    speakExamAnswer(q);
  });

  $("readAns").addEventListener("click", () => speakExamAnswer(deck[idx]));

  function record(correct) {
    stopSpeaking();
    if (correct) score++; else missed.push(deck[idx]);
    idx++;
    if (idx < deck.length) askQuestion(); else finish();
  }
  $("missedList").addEventListener("click", (ev) => {
    const no = ev.target.dataset && ev.target.dataset.no;
    const q = no && QUESTIONS.find((x) => x.no === Number(no));
    if (q) speakExamAnswer(q);
  });
  $("gotIt").addEventListener("click", () => record(true));
  $("missed").addEventListener("click", () => record(false));

  function finish() {
    const total = deck.length;
    const pass = total === EXAM_SIZE ? score >= PASS_MARK : score / total >= PASS_MARK / EXAM_SIZE;
    $("examRun").hidden = true;
    $("examResult").hidden = false;
    $("bar").style.width = "100%";
    const msg = pass ? "恭喜你，通过了！" : "还需要再练习，加油！";
    $("verdict").className = `verdict ${pass ? "pass" : "fail"}`;
    $("verdict").innerHTML = `<div class="score">${score} / ${total}</div><div class="msg">${msg}</div>` +
      `<div class="qen">答对 ${PASS_MARK} 题即通过（共 ${EXAM_SIZE} 题）</div>`;
    $("missedList").innerHTML = missed.length
      ? "<h2>答错的题</h2>" + missed.map((q) =>
          `<div class="card"><p class="qzh">${q.no}. ${esc(q.zh)}</p><div class="answers">${answersHtml(q)}` +
          `<div class="acts"><button class="btn" data-no="${q.no}">🔊 听答案</button></div></div></div>`).join("")
      : "";
    $("retryMissed").hidden = missed.length === 0;
    speak(`你答对了${total}题中的${score}题。${msg}`);

    if (total === EXAM_SIZE) {
      let h = [];
      try { h = JSON.parse(store.get("history") || "[]"); } catch { h = []; }
      h.push({ date: new Date().toLocaleDateString("zh-CN"), score, total });
      store.set("history", JSON.stringify(h.slice(-20)));
    }
  }
})();
