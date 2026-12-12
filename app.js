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
  $("lock").addEventListener("click", () => {
    store.del("unlocked");
    stopSpeaking();
    $("app").hidden = true;
    $("gate").hidden = false;
    $("gatePw").value = "";
    $("gatePw").focus();
  });
  if (store.get("unlocked") === PASS_HASH) unlock();

  // ---------- speech ----------
  const synth = window.speechSynthesis;
  let zhVoice = null;
  function pickVoice() {
    if (!synth) return;
    const voices = synth.getVoices();
    zhVoice = voices.find((v) => /zh[-_]CN/i.test(v.lang)) || voices.find((v) => /^zh/i.test(v.lang)) || null;
  }
  if (synth) { pickVoice(); synth.onvoiceschanged = pickVoice; }

  function stopSpeaking() { if (synth) synth.cancel(); }
  function speak(text, done) {
    if (!synth) { if (done) done(); return; }
    synth.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = "zh-CN";
    if (zhVoice) u.voice = zhVoice;
    u.rate = 0.85;
    if (done) { u.onend = done; u.onerror = done; }
    synth.speak(u);
  }

  const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  let recog = null;
  function listen(onText, onEnd, onError) {
    recog = new Recognition();
    recog.lang = "zh-CN";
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

  // ---------- helpers ----------
  const answerSpeech = (q) => {
    const list = q.azh.map((a) => a.replace(/（.*?）/g, ""));
    return q.needs ? `任意说出${q.needs}个，例如：${list.slice(0, q.needs).join("，")}` : list.join("。或者，");
  };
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
  $("officialsNote").textContent =
    `会变化的答案（议长、总统、副总统、州长）更新于 ${OFFICIALS.asOf}。考试时以面谈当天在任的官员为准。`;

  const cards = $("cards");
  QUESTIONS.forEach((q) => {
    const el = document.createElement("div");
    el.className = "card";
    el.innerHTML = `
      <div class="head">
        <span class="no">${q.no}</span>
        <div>
          <p class="qzh">${esc(q.zh)}${q.dynamic ? '<span class="badge">答案会变</span>' : ""}</p>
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
      if (act === "q") speak(q.zh);
      if (act === "a") speak(answerSpeech(q));
      if (act === "show") {
        box.hidden = !box.hidden;
        ev.target.textContent = box.hidden ? "显示答案" : "隐藏答案";
      }
    });
    cards.appendChild(el);
  });

  let allShown = false;
  $("toggleAll").addEventListener("click", () => {
    allShown = !allShown;
    cards.querySelectorAll(".answers").forEach((b) => (b.hidden = !allShown));
    cards.querySelectorAll('[data-act="show"]').forEach((b) => (b.textContent = allShown ? "隐藏答案" : "显示答案"));
    $("toggleAll").textContent = allShown ? "隐藏全部答案" : "显示全部答案";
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
    const mic = $("mic");
    mic.hidden = !Recognition;
    mic.textContent = "🎤 点击回答";
    mic.classList.remove("listening");
    $("reveal").textContent = Recognition ? "我说完了，显示答案" : "显示答案";
    speak(q.zh);
  }
  $("replay").addEventListener("click", () => speak(deck[idx].zh));

  $("mic").addEventListener("click", () => {
    const mic = $("mic");
    if (mic.classList.contains("listening")) { stopListening(); return; }
    stopSpeaking();
    heardText = "";
    $("heard").textContent = "";
    $("micMsg").textContent = "";
    mic.classList.add("listening");
    mic.textContent = "🎤 正在听……（说完请点击停止）";
    listen(
      (t) => { heardText = t; $("heard").textContent = t; },
      () => { mic.classList.remove("listening"); mic.textContent = "🎤 再说一次"; },
      (err) => {
        const msg = err === "not-allowed" || err === "service-not-allowed"
          ? "没有麦克风权限。请在浏览器设置中允许使用麦克风。"
          : err === "no-speech" ? "没有听到声音，请再试一次。"
          : "语音识别出错了，可以直接说出答案后点击“显示答案”。";
        $("micMsg").textContent = msg;
      }
    );
  });

  $("reveal").addEventListener("click", () => {
    stopListening(); stopSpeaking();
    const q = deck[idx];
    $("ansList").innerHTML = answersHtml(q);
    $("micArea").hidden = true;
    $("answerArea").hidden = false;
    speak(answerSpeech(q));
  });

  $("readAns").addEventListener("click", () => speak(answerSpeech(deck[idx])));

  function record(correct) {
    stopSpeaking();
    if (correct) score++; else missed.push(deck[idx]);
    idx++;
    if (idx < deck.length) askQuestion(); else finish();
  }
  $("missedList").addEventListener("click", (ev) => {
    const no = ev.target.dataset && ev.target.dataset.no;
    const q = no && QUESTIONS.find((x) => x.no === Number(no));
    if (q) speak(answerSpeech(q));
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
