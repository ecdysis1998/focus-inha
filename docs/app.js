"use strict";
const $ = (s) => document.querySelector(s),
  dlg = $("dialog"),
  uuid = () => crypto.randomUUID(),
  read = (k, v) =>
    JSON.parse(localStorage.getItem("fi:" + API_URL + k) || "null") ?? v,
  save = (k, v) => localStorage.setItem("fi:" + API_URL + k, JSON.stringify(v));
const identity = read("id", { userId: uuid(), token: uuid() + uuid() });
save("id", identity);
let demoNight = false;
let data = read("last", null),
  pending = read("pending", null),
  rest = read("rest", 0),
  offset = read("offset", 0),
  theme = read("theme", "dark"),
  reduce = read("reduce", false),
  busy = false,
  error = "",
  connected = false,
  minutes = 25,
  subject = "",
  goal = "",
  period = 0,
  demo = null,
  install,
  update,
  toastTimer,
  lastDraw = "",
  lastPoll = 0;
const icons = {
  home: "M3 10 12 3l9 7v11h-6v-7H9v7H3Z",
  clock: "M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 6v6l4 2",
  tree: "M12 2 5 11h3l-5 7h18l-5-7h3ZM12 18v4",
  leaf: "M20 3C13 6 3 4 4 14c1 10 18 8 16-11ZM3 21l12-12",
  chart: "M4 20V9m7 11V4m7 16V12",
  cup: "M6 3h12v6a6 6 0 0 1-12 0ZM6 5H2q0 7 5 7m11-7h4q0 7-5 7m-5 3v5m-5 1h10",
  flag: "M5 22V3q4-2 8 0t7 0v11q-4 2-7 0t-8 0",
  user: "M16 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0M4 21a8 8 0 0 1 16 0",
  users:
    "M14 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0M3 21a7 7 0 0 1 14 0M17 5q6 3 0 7m2 3q3 1 3 6",
  sun: "M17 12a5 5 0 1 1-10 0 5 5 0 0 1 10 0M12 1v2m0 18v2M1 12h2m18 0h2M4 4l1.5 1.5m13 13L20 20M4 20l1.5-1.5m13-13L20 4",
  moon: "M20 16A9 9 0 0 1 8 4a9 9 0 1 0 12 12Z",
  arrow: "M4 12h16m-7-7 7 7-7 7",
  play: "M6 4v16l14-8Z",
  plus: "M12 4v16M4 12h16",
  more: "M4 12h1m6 0h1m6 0h1",
  download: "M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5",
  book: "M12 6Q7 3 2 5v15q5-2 10 1 5-3 10-1V5q-5-2-10 1v15",
  spark: "M12 2q1 9 10 10-9 1-10 10-1-9-10-10Q11 11 12 2Z",
  close: "M5 5l14 14M19 5 5 19",
  check: "M4 12l5 5L20 6",
  target:
    "M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M17 12a5 5 0 1 1-10 0 5 5 0 0 1 10 0M12 12h.1",
};
const I = (k) =>
    '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="' +
    (icons[k] || icons.leaf) +
    '"/></svg>',
  E = (v) =>
    String(v ?? "").replace(/[&<>"']/g, (c) => "&#" + c.charCodeAt(0) + ";"),
  B = (a, t, cl = "", attr = "") =>
    '<button class="' +
    cl +
    '" data-a="' +
    a +
    '" ' +
    attr +
    ">" +
    t +
    "</button>",
  pages = {
    home: "홈",
    clock: "집중실",
    tree: "공동 숲",
    leaf: "내 정원",
    chart: "학습 분석",
    cup: "랭킹",
    flag: "챌린지",
    user: "내 프로필",
  },
  page = () =>
    Object.hasOwn(pages, location.hash.slice(1))
      ? location.hash.slice(1)
      : "home";
const now = () => Date.now() + offset,
  fmt = (t) =>
    t >= 3600
      ? Math.floor(t / 3600) + "시간 " + Math.floor((t % 3600) / 60) + "분"
      : Math.floor(t / 60) +
        "분" +
        (t % 60 ? " " + Math.floor(t % 60) + "초" : ""),
  pct = (v, t) => (t ? +((100 * v) / t).toFixed(2) : 0),
  date = (k) => new Date(k * 86400000).toISOString().slice(0, 10),
  stamp = (t) =>
    new Date(t).toLocaleString("ko-KR", {
      timeZone: "Asia/Seoul",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }),
  bar = (v, t) =>
    '<progress value="' +
    Math.min(v, t) +
    '" max="' +
    t +
    '" aria-label="달성률 ' +
    pct(v, t) +
    '%"></progress>',
  empty = (t) => '<p class="empty">' + t + "</p>",
  row = (a, b) =>
    '<div class="row"><span>' + a + "</span><span>" + b + "</span></div>",
  card = (title, content, link = "", cl = "") =>
    '<section class="' +
    cl +
    '"><div class="head"><h2>' +
    title +
    "</h2>" +
    link +
    "</div>" +
    content +
    "</section>",
  go = (k, t) => B("go:" + k, t + " " + I("arrow"), "link"),
  metric = (i, t, v) =>
    '<div class="metric"><small>' +
    I(i) +
    t +
    "</small><strong>" +
    v +
    "</strong></div>",
  grid = (s, cl = "") => '<div class="grid ' + cl + '">' + s + "</div>",
  field = (name, label, v, max, type = "text", min = "") =>
    "<label>" +
    label +
    '<input name="' +
    name +
    '" type="' +
    type +
    '" value="' +
    E(v) +
    '" ' +
    (type === "number" ? 'min="1" max=' : "maxlength=") +
    '"' +
    max +
    '" ' +
    min +
    "></label>";
const levels = [10, 30, 50, 100, 200, 500, 1000],
  labels = [
    "첫 나무",
    "작은 숲",
    "꽃과 나비",
    "새로운 활엽수",
    "연못과 새",
    "울창한 생태계",
    "황금 나무",
  ],
  stage = (f) =>
    !f ? "씨앗" : f < 0.25 ? "새싹" : f < 0.6 ? "묘목" : "성장한 나무",
  motion = () =>
    reduce || matchMedia("(prefers-reduced-motion: reduce)").matches;
function toast(t) {
  $("#toast").textContent = t;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => ($("#toast").textContent = ""), 4000);
}
function celebrate(t) {
  toast(t);
  if (motion()) return;
  for (let i = 0; i < 40; i++) {
    let el = document.createElement("i");
    el.className = "confetti";
    el.style.cssText =
      "left:" +
      Math.random() * 100 +
      "%;background:" +
      ["#e5b95b", "#a7d5a5", "#f59579"][i % 3] +
      ";animation-delay:" +
      Math.random() * 0.5 +
      "s";
    document.body.append(el);
    setTimeout(() => el.remove(), 3000);
  }
}
function modal(title, html) {
  dlg.innerHTML =
    '<div class="head"><h2>' +
    title +
    "</h2>" +
    B("close", I("close"), "icon", 'aria-label="닫기"') +
    "</div>" +
    html;
  if (!dlg.open) dlg.showModal();
  dlg.scrollTop = 0;
}
const submit = (t) => '<button class="primary wide">' + t + "</button>";
function welcome() {
  modal(
    "함께 숲을 키워요",
    '<p>50분마다 내 정원에 한 그루, 모두의 10시간마다 공동 숲에 한 그루가 자라요.</p><form id="register">' +
      field("nickname", "공개 닉네임", "", 16, "text", "required autofocus") +
      "<small>로그인 없이 이 브라우저에 연결돼요. 실명이나 연락처는 쓰지 마세요. 랭킹 공개는 선택할 수 있어요.</small>" +
      submit("숲에 들어가기") +
      "</form>",
  );
}
function send(action, props = {}) {
  pending = read("pending", null);
  if (pending || (busy && action === "sync"))
    return toast("이전 요청을 처리하고 있어요.");
  pending = { action, requestId: uuid(), issued: now(), ...props };
  save("pending", pending);
  render();
  sync();
}
async function sync() {
  if (busy || !API_URL || (!data && !pending)) return;
  busy = true;
  lastPoll = Date.now();
  const job = pending,
    ctrl = new AbortController(),
    timeout = setTimeout(() => ctrl.abort(), 25000);
  try {
    const res = await fetch(API_URL, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=UTF-8" },
      body: JSON.stringify({
        ...identity,
        rest: rest > now(),
        ...(job || { action: "sync" }),
      }),
      signal: ctrl.signal,
      redirect: "follow",
      credentials: "omit",
      cache: "no-store",
    });
    if (!res.ok)
      throw Error(
        "!서버 HTTP " + res.status + " · 배포 주소와 공개 권한을 확인하세요.",
      );
    const r = await res.json().catch(() => {
      throw Error(
        "!JSON 응답이 없습니다. /exec 배포 주소와 모든 사용자 권한을 확인하세요.",
      );
    });
    if (!r || (!r.ok && !r.error))
      throw Error("!응답 형식이 다릅니다. 기존 배포를 새 버전으로 갱신하세요.");
    if (
      r.ok &&
      (r.data?.version !== 3 ||
        !r.data.user ||
        !Array.isArray(r.data.challenges))
    )
      throw Error(
        "!서버 버전이 다릅니다. v3 Code.gs를 저장하고 기존 배포에서 새 버전을 선택하세요.",
      );
    if (!r.ok) {
      if (!r.retry && job) {
        pending = null;
        if (read("pending", null)?.requestId === job.requestId)
          save("pending", null);
        toast(r.error);
      }
      throw Error("!" + (r.error || "처리 오류"));
    }
    const old = data;
    data = r.data;
    if (!Number.isFinite(data?.now)) {
      data = old;
      throw Error();
    }
    offset = data.now - Date.now();
    save("offset", offset);
    save("last", data);
    connected = true;
    error = "";
    if (job) {
      pending = null;
      if (read("pending", null)?.requestId === job.requestId)
        save("pending", null);

      toast(
        job.action === "finish" ? "서버 기록을 확인했어요." : "저장했어요.",
      );
      if (job.action === "start") {
        subject = "";
        goal = "";
      }
    }
    if (
      old &&
      data.challenges.some(
        (x) =>
          x.seconds >= x.target &&
          !old.challenges.some((y) => y.key === x.key && y.seconds >= y.target),
      )
    )
      celebrate("공동 챌린지 달성!");
    else if (
      old &&
      Math.floor(data.total / 36000) > Math.floor(old.total / 36000)
    )
      celebrate("공동 숲에 새 나무가 자랐어요!");
    else if (old && data.badges.length > old.badges.length)
      celebrate("새 업적을 달성했어요!");
  } catch (e) {
    connected = false;
    error = e.message.startsWith("!")
      ? e.message.slice(1)
      : "서버 응답을 확인하지 못했어요. 연결과 배포 권한을 확인하세요.";
    if (dlg.open) toast(error);
  } finally {
    clearTimeout(timeout);
    busy = false;
    render();
    if (!job && pending) sync();
  }
}
function scene(t, personal = false, preview = false) {
  const unit = personal ? 3000 : 36000,
    n = Math.floor(t / unit),
    rem = t % unit,
    lev = 1 + levels.filter((x) => t >= x * 3600).length;
  return (
    '<article class="scene"><canvas data-t="' +
    t +
    '" data-unit="' +
    unit +
    '" aria-label="숲 풍경과 성장 중인 ' +
    stage(rem / unit) +
    '"></canvas><div class="shade"></div><div class="caption"><em>' +
    I(personal ? "leaf" : "tree") +
    (preview
      ? "DEMO · " + demo + "시간 체험"
      : personal
        ? "MY GARDEN"
        : "COMMUNITY FOREST") +
    "</em><h2>" +
    (personal ? "나의 정원" : "인하의 숲") +
    "</h2><p>" +
    (personal
      ? "50분마다 한 그루"
      : "Lv. " + lev + "　·　공동 나무 " + n + "그루") +
    '</p><div class="growth">' +
    row(n + 1 + "번째 " + stage(rem / unit), pct(rem, unit) + "%") +
    bar(rem, unit) +
    "<small>다음 나무까지 " +
    fmt(unit - rem) +
    "</small></div></div>" +
    (page() === "home" && !preview
      ? B("go:tree", "숲 둘러보기 " + I("arrow"), "glass")
      : "") +
    "</article>"
  );
}
function timer() {
  const a = data?.active,
    active = a || rest > now();
  return card(
    I("clock") + (rest > now() && !a ? "휴식 타이머" : "집중 타이머"),
    '<div class="timer"><div class="dial"><strong id="time"></strong><small>' +
      (a ? E(a.subject) : active ? "잠시 쉬어 가세요" : "FOCUS TIME") +
      "</small></div></div>" +
      (active
        ? "<p>" +
          E(a?.goal || "") +
          "</p>" +
          (a
            ? '<div class="mini" aria-label="저장 전 나무 미리보기">' +
              I("tree") +
              "</div>"
            : "") +
          '<small id="preview"></small>' +
          B(a ? "cancel" : "stopRest", a ? "집중 취소" : "휴식 끝내기", "wide")
        : '<div class="chips">' +
          [25, 50, 90]
            .map((n) =>
              B("min:" + n, n + "분", minutes === n ? "selected" : ""),
            )
            .join("") +
          B(
            "custom",
            [25, 50, 90].includes(minutes) ? "직접 설정" : minutes + "분",
            ![25, 50, 90].includes(minutes) ? "selected" : "",
          ) +
          "</div>" +
          B("setup", I("play") + " 집중 시작", "primary wide") +
          '<div class="center">' +
          B("min:1", "1분 시연", "link") +
          B("break", "휴식 타이머", "link") +
          "</div>"),
    "",
    "timerCard",
  );
}
function rooms(short = false) {
  let list = data.rooms.slice(0, short ? 3 : undefined);
  return card(
    I("users") + (short ? "인기 스터디룸" : "스터디룸"),
    (data.room && !short
      ? row(
          "참여 중 · " +
            E(data.rooms.find((x) => x.id === data.room)?.name || "종료된 방"),
          B("leave", "나가기"),
        )
      : "") +
      (list
        .map(
          (r) =>
            '<div class="room">' +
            row(
              "<b>" + E(r.name) + "</b>",
              data.room === r.id
                ? "<em>참여 중</em>"
                : B("join:" + r.id, "입장"),
            ) +
            "<small>" +
            E(r.description) +
            "</small>" +
            row(
              r.count + "명 집중 중 · " + r.members.length + "명 접속",
              fmt(r.seconds) + " / " + fmt(r.target),
            ) +
            bar(r.seconds, r.target) +
            "<small>" +
            pct(r.seconds, r.target) +
            "% 달성</small>" +
            (!short
              ? r.members.map((x) => row(E(x.name), x.state)).join("")
              : "") +
            "</div>",
        )
        .join("") ||
        empty("아직 열린 방이 없어요. 첫 스터디룸을 만들어 보세요.")),
    B("create", I("plus") + " 방 만들기", "link"),
  );
}
const activity = () =>
  card(
    I("spark") + "최근 숲 활동",
    data.feed
      .map((x) =>
        row(
          E(x.name) + " · " + fmt(x.t) + " 기여",
          "<small>" + stamp(x.time) + "</small>",
        ),
      )
      .join("") || empty("첫 집중을 마치면 여기에 기록돼요."),
  );
const challenge = (x) =>
  '<div class="challenge">' +
  row(
    "<b>" + E(x.title) + "</b>",
    "<em>" + pct(x.seconds, x.target) + "%</em>",
  ) +
  bar(x.seconds, x.target) +
  row(
    fmt(x.seconds) + " / " + fmt(x.target),
    x.seconds >= x.target ? "달성 완료" : E(x.description),
  ) +
  "</div>";
const summary = () =>
  card(
    I("target") + "오늘의 내 공부",
    row(
      "<strong>" + fmt(data.days[data.d] || 0) + "</strong>",
      "목표 " + data.user.dailyGoal + "분",
    ) +
      bar(data.days[data.d] || 0, data.user.dailyGoal * 60) +
      row("연속 " + data.streak + "일", "누적 " + fmt(data.personal)),
    go("chart", "분석"),
  );
function badges() {
  return card(
    I("cup") + "나의 업적",
    Object.entries({
      "First Seed": "첫 집중 완료",
      "Deep Focus": "한 번에 50분 이상",
      "Forest Builder": "10시간 기여",
      Consistency: "7일 연속",
      Century: "누적 100시간",
      Together: "스터디룸 참여",
    })
      .map(([k, t]) =>
        row(
          I(data.badges.includes(k) ? "check" : "target") + k,
          t + (data.badges.includes(k) ? " · 달성" : " · 잠김"),
        ),
      )
      .join("") +
      data.badges
        .filter((x) => x.startsWith("Challenge "))
        .map((x) =>
          row(
            I("cup") + "공동 목표 달성",
            x.startsWith("Challenge daily-")
              ? "일간 · " + date(+x.split("-").pop())
              : x.startsWith("Challenge weekly-")
                ? "주간 · " + date(+x.split("-").pop())
                : "공동 숲",
          ),
        )
        .join(""),
  );
}
function analytics() {
  const { days, d, w, history, personal, user } = data,
    range = (n, f) => Array.from({ length: n }, (_, i) => f(i - n + 1)),
    sum = (a, b) =>
      Object.entries(days).reduce(
        (s, [k, v]) => s + (+k >= a && +k <= b ? v : 0),
        0,
      ),
    last = sum(w - 7, w - 1),
    week = sum(w, d),
    subjects = new Map();
  history.forEach((x) =>
    subjects.set(x.subject, (subjects.get(x.subject) || 0) + x.t),
  );
  const list = [...subjects].sort((a, b) => b[1] - a[1]),
    colors = ["#a7d5a5", "#e5b95b", "#74b6cb", "#cf94b4", "#9d99dd", "#74aa87"];
  function bars(title, arr) {
    let max = Math.max(1, ...arr.map((x) => x[1]));
    return card(
      title,
      arr.some((x) => x[1])
        ? '<div class="bars">' +
            arr
              .map(
                ([l, v]) =>
                  '<div title="' +
                  fmt(v) +
                  '"><small>' +
                  Math.floor(v / 60) +
                  '</small><i style="height:' +
                  (v / max) * 105 +
                  'px"></i>' +
                  l +
                  "</div>",
              )
              .join("") +
            "</div>"
        : empty("이 기간에 저장된 공부가 없어요."),
    );
  }
  let pos = 0;
  const slices = list
    .map(([, t], i) => {
      let start = pos;
      pos += (100 * t) / personal;
      return colors[i % 6] + " " + start + "% " + pos + "%";
    })
    .join(",");
  return (
    grid(
      metric(
        "clock",
        "평균 집중",
        history.length ? fmt(Math.round(personal / history.length)) : "—",
      ) +
        metric(
          "chart",
          "지난주 전체 대비",
          last ? ((week / last - 1) * 100).toFixed(1) + "%" : "비교 전",
        ) +
        metric("book", "최다 과목", E(list[0]?.[0] || "—")) +
        metric(
          "target",
          "오늘 목표",
          pct(days[d] || 0, user.dailyGoal * 60) + "%",
        ),
      "four",
    ) +
    grid(
      bars(
        "최근 7일 · 분",
        range(7, (i) => [date(d + i).slice(5), days[d + i] || 0]),
      ) +
        bars(
          "최근 6주 · 분",
          range(6, (i) => [
            date(w + i * 7).slice(5),
            sum(w + i * 7, w + i * 7 + 6),
          ]),
        ) +
        bars(
          "월별 추세 · 분",
          range(6, (i) => {
            let t = new Date(d * 86400000);
            t.setUTCDate(1);
            t.setUTCMonth(t.getUTCMonth() + i);
            let a = +t / 86400000;
            t.setUTCMonth(t.getUTCMonth() + 1);
            return [date(a).slice(5, 7) + "월", sum(a, +t / 86400000 - 1)];
          }),
        ) +
        card(
          "과목별 비중",
          list.length
            ? '<div class="donut" style="background:conic-gradient(' +
                slices +
                ')"></div>' +
                list
                  .map(([s, t], i) =>
                    row(
                      '<b style="border-left:5px solid ' +
                        colors[i % 6] +
                        ';padding-left:8px">' +
                        E(s) +
                        "</b>",
                      fmt(t) + " · " + pct(t, personal) + "%",
                    ),
                  )
                  .join("")
            : empty("집중 기록이 쌓이면 비중을 보여 드려요."),
        ),
    ) +
    card(
      "최근 12주 · 월요일부터 일요일까지",
      '<div class="heat">' +
        range(84, (i) => {
          let k = w + 6 + i,
            v = days[k] || 0;
          return B(
            "heat:" + k,
            "",
            "cell",
            'aria-label="' +
              date(k) +
              " " +
              fmt(v) +
              '" title="' +
              date(k) +
              " " +
              fmt(v) +
              '" style="opacity:' +
              (k > d ? 0.09 : v ? 0.36 + 0.64 * Math.min(1, v / 7200) : 0.18) +
              '"',
          );
        }).join("") +
        "</div><small>왼쪽부터 한 주씩 표시해요. 진할수록 공부 시간이 길어요. 칸을 누르면 시간을 확인할 수 있어요.</small>",
    )
  );
}
function content(k) {
  if (!data)
    return (
      (pending && !error
        ? '<section class="skeleton">숲을 불러오는 중…</section>'
        : "") +
      '<article class="scene"><canvas data-t="0" data-unit="36000" aria-label="시작 풍경"></canvas><div class="shade"></div><div class="caption"><em>FOCUS INHA</em><h2>Together<br>We Grow</h2><p>연결 전 · 예시 풍경</p></div></article>' +
      card(
        "Together We Grow",
        "<p>집중한 시간이 모여 우리만의 숲이 됩니다.</p>" +
          B("welcome", "닉네임으로 시작", "primary") +
          " " +
          B("demo", "DEMO · 숲 체험") +
          B("diagnose", "연결 점검"),
      )
    );
  const { total, today, personal, history, user, streak } = data;
  if (k === "home")
    return (
      grid(
        metric("users", "지금 집중 중", data.count + "명") +
          metric("clock", "오늘 함께 공부한 시간", fmt(today)) +
          metric(
            "tree",
            "오늘 완성한 나무",
            Math.floor(total / 36000) -
              Math.floor((total - today) / 36000) +
              "그루",
          ) +
          metric("chart", "전체 누적 시간", fmt(total)),
        "four",
      ) +
      grid(
        '<div class="stack">' +
          scene(total) +
          B(
            "jump",
            I("clock") +
              (data.active ? "진행 중인 집중 보기" : "집중 타이머로 이동"),
            "jump",
          ) +
          card(
            I("flag") + "공동 챌린지",
            data.challenges.slice(0, 1).map(challenge).join(""),
            go("flag", "전체 보기"),
          ) +
          "</div>" +
          timer(),
        "split",
      ) +
      grid(rooms(true) + summary()) +
      activity()
    );
  if (k === "clock")
    return grid(
      timer() + '<div class="stack">' + rooms() + summary() + "</div>",
      "focus",
    );
  if (k === "tree")
    return (
      scene(total) +
      row(
        "배경의 산림과 오두막은 기본 풍경이에요. 빛나는 원에서 다음 나무가 자라요.",
        B("demo", "DEMO · 숲 체험"),
      ) +
      grid(
        metric("clock", "전체 공부", fmt(total)) +
          metric("sun", "오늘 성장", fmt(today)) +
          metric("leaf", "내 기여", fmt(personal)) +
          metric("chart", "내 비율", pct(personal, total) + "%"),
        "four",
      ) +
      grid(
        card(
          "숲의 성장 단계",
          levels
            .map((x, i) =>
              row(
                I(total >= x * 3600 ? "check" : "tree") + labels[i],
                B("demo:" + x, x + "시간 · 보기", "link"),
              ),
            )
            .join(""),
        ) + card("공동 목표", data.challenges.map(challenge).join("")),
      ) +
      activity()
    );
  if (k === "leaf")
    return (
      scene(personal, true) +
      grid(
        metric("tree", "완성된 나무", Math.floor(personal / 3000) + "그루") +
          metric("clock", "누적", fmt(personal)) +
          metric("check", "완료 세션", history.length + "회") +
          metric("sun", "연속", streak + "일"),
        "four",
      ) +
      grid(summary() + badges())
    );
  if (k === "chart") return analytics();
  if (k === "cup")
    return card(
      "공개 랭킹",
      '<div class="chips">' +
        ["오늘", "이번 주", "전체"]
          .map((x, i) => B("period:" + i, x, period === i ? "selected" : ""))
          .join("") +
        "</div>" +
        (data.ranks[period]
          .map((x, i) =>
            row(
              '<b style="color:' +
                (["#c59a37", "#97a6b3", "#bb7952"][i] || "inherit") +
                '">' +
                (i + 1) +
                "위</b>　" +
                E(x.name),
              fmt(x.t),
            ),
          )
          .join("") ||
          empty("공개를 선택하고 공부를 마친 참여자가 아직 없어요.")),
      go("user", user.opt ? "공개 중" : "공개 설정"),
    );
  if (k === "flag")
    return (
      card(
        "함께 달성할 목표",
        "<p>목표를 달성하면 해당 기간에 기여한 사람에게 기념 업적이 남아요.</p>" +
          data.challenges.map(challenge).join(""),
      ) + badges()
    );
  return (
    grid(
      card(
        I(user.avatar) + E(user.nickname),
        row("일일 목표", user.dailyGoal + "분") +
          row("랭킹 공개", user.opt ? "공개" : "비공개") +
          B("edit", "프로필 수정", "primary") +
          B("theme", "테마 전환") +
          B("motion", "모션 감소 " + (reduce ? "켜짐" : "꺼짐")) +
          B("diagnose", "연결 점검") +
          B("install", "앱 설치") +
          B("help", "사용 안내"),
      ) + badges(),
    ) +
    card(
      "공부 기록",
      history
        .map((x) =>
          row(
            E(x.subject) + " · " + E(x.goal),
            fmt(x.t) + " / " + stamp(x.time),
          ),
        )
        .join("") || empty("아직 저장된 기록이 없어요."),
    )
  );
}
function paint(root) {
  root.querySelectorAll("canvas").forEach((c) => {
    let h = new Date(now() + 32400000).getUTCHours();
    landscape(
      c,
      +c.dataset.t,
      +c.dataset.unit,
      root === dlg ? demoNight : h < 6 || h >= 19,
      motion(),
    );
  });
}
function render() {
  const k = page(),
    nav = (i) =>
      B(
        "go:" + i,
        I(i) + pages[i],
        i === k ? "selected" : "",
        i === k ? 'aria-current="page"' : "",
      ),
    brand =
      '<div class="brand"><img src="./icon-192.png" alt=""><div>FOCUS INHA<small>Together We Grow</small></div></div>';
  document.body.dataset.theme = theme;
  document.querySelector('meta[name="theme-color"]').content =
    theme === "dark" ? "#0D1916" : "#f3f6ef";
  document.body.classList.toggle("still", reduce);
  const side =
    brand +
    "<small>WORKSPACE</small>" +
    Object.keys(pages).slice(0, 5).map(nav).join("") +
    "<small>COMMUNITY</small>" +
    ["cup", "flag", "user"].map(nav).join("") +
    '<div class="bottom">' +
    B("help", I("book") + "사용 안내") +
    B("diagnose", I("check") + "연결 점검") +
    B("install", I("download") + "앱 설치") +
    (API_URL ? B("entries", I("book") + "방명록") : "") +
    "<small>제작 신성현</small></div>";
  const set = (s, v) => {
    if ($(s)._html !== v) {
      $(s).innerHTML = v;
      $(s)._html = v;
    }
  };
  set("aside", side);
  set(
    "nav",
    ["home", "clock", "tree", "leaf"].map(nav).join("") +
      B("more", I("more") + "더보기"),
  );
  set(
    "header",
    '<div><small class="eyebrow">' +
      (k === "home" ? "FOCUS INHA  /  DASHBOARD" : "FOCUS INHA") +
      "</small><h1>" +
      (k === "home" ? "학습 대시보드" : pages[k]) +
      '</h1></div><div class="actions"><small class="status ' +
      (connected ? "on" : "") +
      '">' +
      (connected ? "연결됨" : error ? "연결 확인" : "연결 전") +
      "</small>" +
      B(
        "theme",
        I(theme === "dark" ? "sun" : "moon"),
        "icon",
        'aria-label="테마 변경"',
      ) +
      B(
        data ? "go:user" : "welcome",
        I(data?.user.avatar || "user") +
          "<span>" +
          E(data?.user.nickname || "시작하기") +
          "</span>",
        "avatar",
        'aria-label="프로필"',
      ) +
      "</div>",
  );
  set(
    "#notice",
    (!API_URL
      ? "API 미설정 · docs/config.js에 배포한 /exec 주소를 입력하세요. 아래 풍경은 초기 모습입니다. "
      : error
        ? E(error) + " " + B("retry", "재시도")
        : "") +
      (pending
        ? " 서버 확인 대기 중 · 응답 후 기록이 표시됩니다. " +
          B("retry", "다시 확인")
        : "") +
      (error ? B("diagnose", "연결 점검") : "") +
      (data && !connected
        ? " 마지막 확인 " + stamp(data.now) + " 기준입니다."
        : "") +
      (update ? B("update", "새 버전 적용") : "") +
      (data?.active && !["home", "clock"].includes(k)
        ? B("go:clock", "집중 타이머 보기")
        : ""),
  );
  const html = content(k),
    key = html + motion() + Math.floor(now() / 3600000);
  if (key !== lastDraw) {
    $("#view").innerHTML = html;
    lastDraw = key;
    paint($("#view"));
  }
  tick();
}
function tick() {
  const a = data?.active,
    t = now(),
    end = a?.end || rest,
    left = Math.max(0, Math.ceil((end - t) / 1000)),
    sec = end ? left : minutes * 60;
  if ($("#time")) {
    $("#time").textContent =
      String(Math.floor(sec / 60)).padStart(2, "0") +
      ":" +
      String(sec % 60).padStart(2, "0");
    $(".dial").style.setProperty(
      "--arc",
      (a
        ? Math.max(0, Math.min(1, (t - a.start) / (a.end - a.start))) * 360
        : 360) + "deg",
    );
    if (a && $("#preview")) {
      let v =
        data.personal +
        Math.max(0, Math.floor((Math.min(t, a.end) - a.start) / 1000));
      $(".mini svg").style.transform =
        "scale(" + (0.38 + (0.62 * (v % 3000)) / 3000) + ")";
      $("#preview").textContent =
        "저장 전 예상 · " +
        Math.floor(v / 3000) +
        "그루 + " +
        stage((v % 3000) / 3000) +
        " " +
        pct(v % 3000, 3000) +
        "%";
    }
  }
  if (rest && rest <= t) {
    rest = 0;
    save("rest", 0);
    toast("휴식이 끝났어요.");
    render();
    sync();
  }
  const cancelButton = document.querySelector('[data-a="cancel"]');
  if (cancelButton && a) {
    cancelButton.disabled = t >= a.end || !!pending;
    cancelButton.textContent =
      t >= a.end ? "종료 · 서버 확인 중" : pending ? "처리 중…" : "집중 취소";
  }
  if (a && t >= a.end && !pending && !busy && Date.now() - lastPoll > 800)
    send("finish", { sessionId: a.id });
}
async function diagnose() {
  const standalone =
    matchMedia("(display-mode: standalone)").matches || navigator.standalone;
  modal(
    "연결 점검",
    "<p>이 기기에서 직접 확인한 결과예요. 검사 중에는 기록을 쓰지 않아요.</p><div id=checks></div>" +
      B("diagnose", "다시 검사") +
      B("install", "설치 안내"),
  );
  const box = $("#checks");
  const line = (name, value) =>
    box.insertAdjacentHTML("beforeend", row(E(name), E(value)));
  line("안전한 연결", isSecureContext ? "정상" : "HTTPS 필요");
  line(
    "오프라인 화면",
    navigator.serviceWorker?.controller
      ? "서비스 워커 연결됨"
      : "새로고침 후 확인",
  );
  line("실행 방식", standalone ? "독립 실행 중" : "브라우저에서 열림");
  if (!API_URL) {
    line("서버", "config.js 설정 필요");
    return;
  }
  for (const method of ["GET", "POST"]) {
    const el = document.createElement("p");
    box.append(el);
    el.textContent = method + " 확인 중…";
    const ctrl = new AbortController(),
      tid = setTimeout(() => ctrl.abort(), 20000);
    try {
      const res = await fetch(
        API_URL + (method === "GET" ? "?action=health" : ""),
        {
          method,
          cache: "no-store",
          credentials: "omit",
          signal: ctrl.signal,
          ...(method === "POST"
            ? {
                headers: { "Content-Type": "text/plain;charset=UTF-8" },
                body: JSON.stringify({ action: "health" }),
              }
            : {}),
        },
      );
      if (!res.ok) throw Error("HTTP " + res.status);
      const r = await res.json().catch(() => {
        throw Error(
          "로그인 또는 HTML 응답입니다. 배포 권한과 v3 버전을 확인하세요.",
        );
      });
      if (!r.ok || !r.data?.ready || r.data.version !== 3)
        throw Error(r.error || "v3 서버를 재배포하세요.");
      el.textContent = method + " 정상 · JSON 응답, 시트 8개 구조 확인";
    } catch (e) {
      el.textContent =
        method +
        " 실패 · " +
        e.message +
        " · /exec 주소, 익명 접근, 네트워크 및 CORS를 확인하세요.";
    } finally {
      clearTimeout(tid);
    }
  }
}
function demoView() {
  modal(
    "DEMO · 숲 미리보기",
    scene(demo * 3600, false, true) +
      B(
        "sky",
        I(demoNight ? "sun" : "moon") + (demoNight ? "낮으로" : "밤으로"),
      ) +
      '<p>선택한 시간의 가상 풍경이에요. 실제 기록과 랭킹에는 반영되지 않아요.</p><div class="chips">' +
      [0, 5, ...levels]
        .map((n) => B("demo:" + n, n + "시간", n === demo ? "selected" : ""))
        .join("") +
      "</div>",
  );
  paint(dlg);
}
function requireUser() {
  if (data) return true;
  welcome();
  return false;
}
document.addEventListener("click", async (e) => {
  const btn = e.target.closest("[data-a]");
  if (!btn) return;
  const [a, v] = btn.dataset.a.split(":");
  if (a === "diagnose") return diagnose();
  if (a === "sky") {
    demoNight = !demoNight;
    demoView();
    return;
  }
  if (a === "jump") {
    $(".timerCard")?.scrollIntoView({
      block: "center",
      behavior: motion() ? "instant" : "smooth",
    });
    return;
  }
  if (a === "close") dlg.close();
  if (a === "entries") {
    modal(
      "숲의 방명록",
      '<p id="entries">불러오는 중…</p><a target="_blank" rel="noopener" href="' +
        E(API_URL) +
        '">글 남기기 ↗</a>',
    );
    try {
      const r = await fetch(API_URL + "?action=entries", {
        cache: "no-store",
        credentials: "omit",
      }).then((x) => x.json());
      if (!r.ok) throw Error();
      if ($("#entries"))
        $("#entries").innerHTML =
          r.data
            .slice(0, 20)
            .map(
              (x) =>
                row(E(x.nickname), stamp(x.createdAt)) +
                "<span>" +
                E(x.message) +
                "</span>",
            )
            .join("") || "아직 글이 없어요.";
    } catch {
      if ($("#entries"))
        $("#entries").textContent =
          "목록을 불러오지 못했어요. 방명록을 직접 열어 보세요.";
    }
  }
  if (a === "go") {
    dlg.close();
    if (v !== "home" && !requireUser()) return;
    location.hash = v;
  }
  if (a === "welcome") welcome();
  if (a === "retry") {
    if (!data && !pending) welcome();
    else sync();
  }
  if (a === "theme") {
    theme = theme === "dark" ? "light" : "dark";
    save("theme", theme);
    render();
  }
  if (a === "motion") {
    reduce = !reduce;
    save("reduce", reduce);
    render();
  }
  if (a === "more")
    modal(
      "더보기",
      Object.keys(pages)
        .map((k) => B("go:" + k, I(k) + pages[k], "wide"))
        .join("") +
        B("help", "사용 안내") +
        B("diagnose", "연결 점검") +
        B("install", "앱 설치") +
        (API_URL ? B("entries", "방명록") : ""),
    );
  if (a === "help")
    modal(
      "1분으로 확인하기",
      "<ol><li>닉네임을 등록하고 집중실에서 방을 만드세요.</li><li>다른 브라우저에서도 닉네임을 등록하고 같은 방에 들어가세요.</li><li>1분 시연을 선택하고 집중 시작을 누르세요. 과목과 목표를 입력한 뒤 타이머를 시작하세요.</li><li>완료 후 저장 대기 표시가 사라지면 내 정원과 공동 숲을 확인하세요. 다른 화면에도 약 10초 뒤 반영돼요.</li><li>프로필에서 랭킹 공개와 앱 설치를 선택할 수 있어요.</li></ol><p>취소한 시간과 휴식은 집계하지 않아요. 닉네임과 기여 시간은 활동에 공개돼요. 브라우저 데이터를 지우면 개인 기록에 다시 연결할 수 없어요.</p>",
    );
  if (a === "demo") {
    demo = +(v ?? 50);
    demoView();
  }
  if (a === "period") {
    period = +v;
    render();
  }
  if (a === "heat") toast(date(+v) + " · " + fmt(data.days[v] || 0));
  if (a === "min") {
    minutes = +v;
    render();
    if (minutes === 1) toast("1분 선택 완료 · 집중 시작을 눌러 주세요.");
  }
  if (["custom", "break"].includes(a))
    modal(
      a === "break" ? "휴식 시간" : "집중 시간",
      '<form id="' +
        a +
        '">' +
        field(
          "minutes",
          "시간(분)",
          a === "break" ? 5 : minutes,
          240,
          "number",
          "required",
        ) +
        submit(a === "break" ? "휴식 시작" : "적용") +
        "</form>",
    );
  if (a === "setup" && pending)
    return toast("먼저 이전 요청의 저장을 확인해 주세요.");
  if (a === "setup")
    modal(
      minutes + "분 집중",
      '<form id="start">' +
        field("subject", "과목 (선택)", subject, 32) +
        field("goal", "공부 목표 (선택)", goal, 100) +
        "<small>개인정보를 입력하지 마세요. 서버에서 시작한 뒤 예정 시간이 지나면 다음 동기화 때 자동 적립돼요. 중단하려면 종료 전에 온라인에서 취소하세요.</small>" +
        submit("타이머 시작") +
        "</form>",
    );
  if (a === "cancel")
    modal(
      "집중을 취소할까요?",
      "<p>종료 전에 서버가 취소를 확인해야 적립이 중단돼요.</p>" +
        B("confirmCancel", "집중 취소 확정"),
    );
  if (a === "confirmCancel") {
    dlg.close();
    if (data.active) send("cancel", { sessionId: data.active.id });
  }
  if (a === "stopRest") {
    rest = 0;
    save("rest", 0);
    render();
    sync();
  }
  if (a === "create" && data.active)
    return toast("집중을 마친 뒤 방을 만들 수 있어요.");
  if (a === "create")
    modal(
      "스터디룸 만들기",
      '<form id="create">' +
        field("name", "방 이름", "", 32, "text", "required") +
        field("description", "소개 (전체 공개)", "", 100) +
        field("target", "공동 목표(분)", 600, 60000, "number", "required") +
        submit("만들고 입장") +
        "</form>",
    );
  if (a === "join" || a === "leave") {
    if (data.active) return toast("집중을 마친 뒤 방을 바꿀 수 있어요.");
    send(a, { roomId: v || "" });
  }
  if (a === "edit") {
    const u = data.user;
    modal(
      "내 프로필",
      '<form id="profile">' +
        field("nickname", "닉네임", u.nickname, 16, "text", "required") +
        field(
          "dailyGoal",
          "하루 목표(분)",
          u.dailyGoal,
          1440,
          "number",
          "required",
        ) +
        '<label>아바타<select name="avatar">' +
        ["leaf", "tree", "moon", "sun"]
          .map(
            (k, i) =>
              '<option value="' +
              k +
              '" ' +
              (u.avatar === k ? "selected" : "") +
              ">" +
              ["잎", "나무", "달", "해"][i] +
              "</option>",
          )
          .join("") +
        '</select></label><label><input type="checkbox" name="opt" ' +
        (u.opt ? "checked" : "") +
        "> 랭킹에 닉네임과 공부 시간 공개</label>" +
        submit("저장") +
        "</form>",
    );
  }
  if (a === "install") {
    if (
      matchMedia("(display-mode: standalone)").matches ||
      navigator.standalone
    ) {
      modal("설치 완료", "현재 독립 앱으로 실행 중이에요.");
      return;
    }
    if (install) {
      await install.prompt();
      install = null;
    } else
      modal(
        "홈 화면에 설치",
        "<p>iPhone과 iPad는 Safari 공유 메뉴에서 ‘홈 화면에 추가’를 선택하고 웹 앱으로 열기를 켜세요.</p><p>Android Chrome은 메뉴에서 ‘앱 설치’ 또는 ‘홈 화면에 추가’를, PC Chrome과 Edge는 주소창의 설치 아이콘을 선택하세요.</p><p>이미 설치했거나 HTTPS가 아닌 경우 설치 버튼이 보이지 않을 수 있어요. 설치 후 아이콘으로 다시 여세요.</p>",
      );
  }
  if (a === "update") update?.postMessage("activate");
});
document.addEventListener("submit", (e) => {
  e.preventDefault();
  let a = e.target.id,
    p = Object.fromEntries(new FormData(e.target));
  for (let k of ["minutes", "target", "dailyGoal"]) if (k in p) p[k] = +p[k];
  if (a === "custom" || a === "break") {
    if (a === "custom") minutes = p.minutes;
    else {
      rest = now() + p.minutes * 60000;
      save("rest", rest);
      sync();
    }
    dlg.close();
    render();
    return;
  }
  if (!API_URL) {
    dlg.close();
    return toast("먼저 config.js에 Apps Script 주소를 입력하세요.");
  }
  if (a === "profile") p.opt = !!p.opt;
  if (a === "start") Object.assign(p, { minutes });
  send(a, p);
  dlg.close();
});
window.onhashchange = () => {
  render();
  scrollTo(0, 0);
};
window.ononline = sync;
window.onoffline = () => {
  connected = false;
  error = "오프라인입니다.";
  render();
};
document.onvisibilitychange = () => {
  if (!document.hidden) {
    tick();
    sync();
  }
};
window.onstorage = (e) => {
  if (e.key === "fi:" + API_URL + "pending") {
    pending = read("pending", null);
    if (!pending) sync();
    render();
  }
  if (e.key === "fi:" + API_URL + "rest") {
    rest = read("rest", 0);
    render();
  }
};
window.addEventListener("beforeinstallprompt", (e) => {
  e.preventDefault();
  install = e;
});
if ("serviceWorker" in navigator) {
  let controlled = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.oncontrollerchange = () => {
    if (controlled) location.reload();
    controlled = true;
  };
  navigator.serviceWorker
    .register("./sw.js")
    .then((r) => {
      function waiting() {
        if (r.waiting && navigator.serviceWorker.controller) {
          update = r.waiting;
          render();
        }
      }
      waiting();
      const observe = () => {
        const worker = r.installing;
        if (worker)
          worker.addEventListener("statechange", () => {
            waiting();
            if (
              worker.state === "installed" &&
              navigator.serviceWorker.controller
            ) {
              update = worker;
              render();
            }
          });
      };
      observe();
      r.onupdatefound = observe;
    })
    .catch(() =>
      toast("오프라인 파일을 준비하지 못했어요. HTTPS 연결을 확인하세요."),
    );
}
render();
if (!data && !pending && API_URL) welcome();
sync();
setInterval(() => {
  tick();
  if (Date.now() - lastPoll >= (document.hidden ? 45000 : 10000)) sync();
}, 500);
