// Pixel landscape. Independent seeded streams keep terrain and tree positions stable.
function landscape(canvas, seconds, unit, night, still) {
  const W = 600,
    H = 220,
    ctx = canvas.getContext("2d");
  canvas.width = W;
  canvas.height = H;
  const bg = document.createElement("canvas");
  bg.width = W;
  bg.height = H;
  let c = bg.getContext("2d"),
    seed = 183;
  const rand = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const rect = (x, y, w, h, col) => {
    c.fillStyle = col;
    c.fillRect(Math.round(x), Math.round(y), Math.ceil(w), Math.ceil(h));
  };
  const disk = (x, y, r, col) => {
    for (let i = -r; i <= r; i++) {
      let a = Math.round(Math.sqrt(r * r - i * i));
      rect(x - a, y + i, 2 * a + 1, 1, col);
    }
  };
  const grad = c.createLinearGradient(0, 0, 0, 155);
  (night
    ? ["#152446", "#465582", "#cd9381"]
    : ["#6da5a7", "#ffda91", "#ffac67"]
  ).forEach((x, i) => grad.addColorStop(i / 2, x));
  rect(0, 0, W, H, grad);
  for (let i = 0; i < 120; i++) {
    let x = rand() * W,
      y = rand() * 78;
    if (night) rect(x, y, 1, 1, "#fff5bb");
  }
  for (let i = 0; i < 24; i++) {
    let x = rand() * W,
      y = rand() * 87;
    for (let j = 0; j < 13; j++)
      rect(
        x + rand() * 49,
        y + rand() * 5,
        rand() * 32,
        1 + rand() * 2,
        night ? "#edb3af19" : "#fff1bf40",
      );
  }
  const glow = c.createRadialGradient(395, 56, 15, 395, 56, 75);
  glow.addColorStop(0, "#fff4a85c");
  glow.addColorStop(1, "#ffcd7000");
  rect(315, 0, 160, 140, glow);
  for (let j = -19; j <= 19; j++)
    for (let i = -19; i <= 19; i++)
      if (i * i + j * j <= 361 && (!night || (i + 7) ** 2 + (j + 5) ** 2 > 324))
        rect(395 + i, 56 + j, 1, 1, "#fff6c3");
  function pine(x, y, h, dark, light) {
    rect(x - 1, y - h, 2, h, dark);
    for (let i = 2; i < h * 0.88; i++) {
      const b =
        (0.1 + i / h) *
        h *
        0.23 *
        (0.65 + rand() * 0.48) *
        (1 - (i % Math.max(4, Math.floor(h / 6))) / h);
      rect(x - b, y - h + i, b * 2, 2, dark);
      rect(x - b, y - h + i, b * rand() * 0.68, 1, light);
    }
  }
  const ranges = night
    ? ["#75677b", "#424963", "#203b50", "#122d38"]
    : ["#bc9474", "#778579", "#39655d", "#1b4946"];
  for (let l = 0; l < 4; l++) {
    let wobble = 0;
    for (let x = 0; x < W; x++) {
      wobble = wobble * 0.93 + rand() * 3 - 1.5;
      const y =
        91 +
        l * 17 +
        Math.sin(x * 0.031 + l) * 10 +
        Math.sin(x * 0.074 + l) * 4 -
        (48 * Math.abs(x - 391)) / 390 +
        wobble;
      rect(x, y, 1, H, ranges[l]);
      if (l === 0 && y < 85) rect(x, y, 1, rand() * 4, "#ffe2bd88");
      if (l > 0 && x % 2 === 0)
        pine(x, y + 4, 4 + rand() * l * 6, ranges[l], ranges[l]);
    }
  }
  rect(0, 143, W, 77, night ? "#476575" : "#80a694");
  for (let i = 0; i < 1300; i++) {
    let x = rand() * W,
      y = 143 + rand() * 76;
    rect(
      x,
      y,
      1 + rand() * 17,
      1,
      Math.abs(x - 395) < rand() * 35
        ? "#ffde91"
        : rand() < 0.5
          ? "#ffefa536"
          : "#173e4848",
    );
  }
  const ground = (x) =>
    180 + 12 * Math.sin(x * 0.014 + 2) - Math.max(0, x - 401) * 0.23;
  for (let x = 0; x < W; x++) {
    let y = ground(x);
    rect(x, y, 1, H, "#184537");
    rect(x, y, 1, 2 + rand() * 4, "#75934c");
  }
  for (let i = 0; i < 66; i++) {
    let x = i < 35 ? rand() * 265 : 488 + rand() * 119;
    pine(x, ground(x) + 3, 25 + rand() * 95, "#102f30", "#365748");
  }
  // A warmly lit reading cabin on the far bank.
  const X = 476,
    Y = Math.round(ground(476));
  rect(X - 22, Y - 20, 44, 22, "#693e2b");
  rect(X + 12, Y - 42, 5, 19, "#432e29");
  for (let i = 0; i < 25; i++) {
    rect(X - i - 3, Y - 43 + i, 2 * i + 7, 2, "#342e2b");
    rect(X - i - 3, Y - 43 + i, 4, 1, "#e5934a");
    if (i > 7) rect(X - i + 6, Y - 42 + i, 2 * i - 12, 1, "#98552e");
  }
  for (let i of [-16, 9]) {
    rect(X + i, Y - 15, 8, 10, "#ffce62");
    rect(X + i + 3, Y - 15, 1, 10, "#72432b");
    rect(X + i, Y - 11, 8, 1, "#72432b");
  }
  rect(X - 3, Y - 16, 7, 18, "#ffad45");
  rect(X - 3, Y - 28, 6, 6, "#ffe986");
  for (let i = 0; i < 54; i++)
    rect(
      X - 3 - i * 0.8 + Math.sin(i * 0.13) * 6,
      Y + i,
      6 + i * 0.24,
      1,
      "#b99255",
    );
  for (let i = 0; i < 2200; i++) {
    let x = rand() * W,
      y = ground(x) + rand() * 72;
    rect(
      x,
      y,
      rand() * 5,
      1 + rand() * 2,
      ["#337052", "#092f29", "#64833e", "#a6b455"][i % 4],
    );
  }
  for (let x of [12, 55, 132, 201, 581, 557])
    pine(x, 224, 75 + rand() * 124, "#0a2425", "#174234");
  const n = Math.floor(seconds / unit),
    f = seconds / unit - n,
    community = unit === 36000,
    h = community ? seconds / 3600 : 0;
  if (h >= 200) {
    for (let i = -6; i <= 6; i++)
      rect(
        509 - Math.sqrt(36 - i * i) * 4,
        195 + i,
        8 * Math.sqrt(36 - i * i),
        1,
        i % 3 ? "#669d9b" : "#a5c4a2",
      );
  }
  if (h >= 50)
    for (let i = 0; i < 105; i++) {
      let x = rand() * W;
      rect(
        x,
        ground(x) + 5 + rand() * 38,
        2,
        2,
        ["#fca495", "#ffd879", "#fde6bd"][i % 3],
      );
    }
  if (h >= 500)
    for (let i = 0; i < 60; i++)
      pine(rand() * 245, 199, 20 + rand() * 63, "#164334", "#608748");
  function tree(x, y, size, gold, round, phase) {
    const colors = gold
      ? ["#865020", "#d88c26", "#ffd353", "#fff4a0"]
      : round
        ? ["#245335", "#4c903e", "#92ba47", "#d7dd68"]
        : ["#114639", "#247157", "#61a455", "#b9d762"];
    rect(x - size * 0.26, y, size * 0.54, 2, "#0a3028");
    rect(
      x - size * 0.05,
      y - size * 0.68,
      Math.max(2, size * 0.1),
      size * 0.68,
      "#754729",
    );
    const dx = phase * size * 0.024;
    if (round) {
      // Clusters of small, irregular leaves, with a lit upper edge.
      for (let j = 0; j < 19; j++) {
        const angle = j * 2.39996,
          spread = Math.sqrt(j / 19),
          a = x + dx + Math.cos(angle) * spread * size * 0.3,
          b = y - size * 0.66 + Math.sin(angle) * spread * size * 0.25;
        const r = Math.max(3, Math.round(size * (0.11 + 0.045 * rand())));
        disk(a, b, r, colors[0]);
        for (let k = 0; k < 46; k++) {
          const theta = rand() * 6.283,
            dist = Math.sqrt(rand()) * r,
            px = Math.cos(theta) * dist,
            py = Math.sin(theta) * dist;
          const light = -(py + 0.35 * px) / r + rand() * 0.7;
          disk(
            a + px,
            b + py,
            Math.max(1, Math.round(r * (0.1 + 0.16 * rand()))),
            colors[light > 0.98 ? 3 : light > 0.42 ? 2 : light > -0.3 ? 1 : 0],
          );
        }
      }
    } else {
      pine(x + dx, y - size * 0.11, size * 0.89, colors[0], colors[2]);
      for (let j = 0; j < 45; j++) {
        let t = rand() * 0.72;
        rect(
          x + dx + (rand() - 0.6) * size * t * 0.37,
          y - size + size * t + 2,
          2,
          2,
          colors[1 + (j % 3)],
        );
      }
    }
  }
  // Foreground light and a fixed planting map. Each tree has its own seed.
  if (night) {
    rect(0, 0, W, H, "#10163e40");
    for (let j = 0; j < 22; j++)
      rect(468 + rand() * 15, 78 - j * 1.4, 3, 1, "#ffe5c838");
  }
  const slots = Array.from({ length: Math.min(n, 100) }, (_, i) => {
    let x = 268 + ((i * 73) % 266);
    if (Math.abs(x - 402) < 37) x -= 82;
    if (i < 3) x = [443, 350, 510][i];
    if (i === 99) return { i, x: 449, y: 207 };
    return { i, x, y: Math.round(ground(x) + 7 + ((i * 19) % 35)) };
  }).sort((a, b) => a.y - b.y);
  const begin = performance.now();
  const grove = document.createElement("canvas");
  grove.width = W;
  grove.height = H;
  let built = false;
  function draw(t) {
    if (!canvas.isConnected || canvas.closest("dialog:not([open])")) return;
    if (!still && document.hidden) {
      setTimeout(() => requestAnimationFrame(draw), 1000);
      return;
    }
    c = ctx;
    c.drawImage(bg, 0, 0);
    seed = 921;
    let z = still ? 0 : (t - begin) / 1000;
    if (!built) {
      c = grove.getContext("2d");
      for (const s of slots) {
        seed = 1403 + s.i * 7919;
        if (s.i === 99) continue;
        tree(
          s.x,
          s.y,
          s.i < 3 ? 48 : 24 + (s.i % 23),
          s.i === 99,
          community ? s.i >= 9 && s.i % 3 === 0 : s.i % 3 === 0,
          Math.sin(z + s.i),
        );
      }
      seed = 2971;
      if (h >= 200) {
        for (let i = -10; i <= 10; i++) {
          let w = Math.round(Math.sqrt(100 - i * i) * 3.1);
          rect(
            504 - w,
            202 + i,
            2 * w + 1,
            1,
            i === 10 ? "#aec26d" : night ? "#375c78" : "#46979a",
          );
        }
        for (let i = 0; i < 25; i++)
          rect(
            484 + rand() * 35 + Math.sin(z),
            197 + rand() * 11,
            rand() * 8 + 1,
            1,
            "#b9ebe4",
          );
        for (let i = 0; i < 5; i++) {
          disk(487 + i * 5, 205 + (i % 3), 2, "#83b850");
          rect(487 + i * 5, 202 + (i % 3), 2, 2, "#ffbbb5");
        }
      }
      if (h >= 1000) {
        seed = 99;
        tree(451, 199, 91, true, true, Math.sin(z));
        for (let i = 0; i < 30; i++)
          rect(
            420 + rand() * 62,
            109 + rand() * 60 + Math.sin(z + i),
            2,
            2,
            "#fff9ba",
          );
      }
      built = true;
    }
    c = ctx;
    c.drawImage(grove, 0, 0);
    seed = 921;
    const y = 183,
      x = 402;
    for (let i = -42; i <= 42; i++) {
      const dy = Math.round((i * i) / 100);
      rect(x + i, y - 3 + dy, 1, 40 - dy, "#234b32");
      rect(x + i, y - 3 + dy, 1, 3 + rand() * 4, "#799349");
    }
    const halo = c.createRadialGradient(x, y - 12, 2, x, y - 12, 32);
    halo.addColorStop(0, "#ffec8190");
    halo.addColorStop(1, "#ffec8100");
    rect(x - 32, y - 44, 64, 64, halo);
    const grow = still ? 1 : Math.min(1, 0.35 + (t - begin) / 700);
    c.save();
    c.translate(x, y);
    c.scale(grow, grow);
    c.translate(-x, -y);
    for (let i = 0; i < 22; i++) {
      let a = (i * 6.28) / 22;
      rect(x + 23 * Math.cos(a), y + 4 * Math.sin(a), 3, 1, "#ffde79");
    }
    if (!f) {
      disk(x, y - 5, 5, "#bf7734");
      disk(x - 1, y - 7, 3, "#ffe499");
    } else if (f < 0.25) {
      rect(x, y - 13, 2, 13, "#a8d955");
      disk(x - 5, y - 14, 5, "#7fbd42");
      rect(x - 8, y - 16, 4, 1, "#e2ff89");
      disk(x + 5, y - 17, 6, "#c4ed66");
      rect(x + 5, y - 20, 4, 1, "#ffffbf");
    } else tree(x, y, (f < 0.6 ? 34 : 56) + f * 14, false, true, Math.sin(z));
    c.restore();
    // Wind moves the tips of the leaves without changing planted positions.
    for (const s of slots.slice(0, 28)) {
      const y = s.y - (s.i < 3 ? 48 : 24 + (s.i % 23)) * 0.65;
      if (s.i !== 99)
        rect(s.x + Math.sin(z * 1.6 + s.i) * 2, y, 2, 1, "#c6e780");
    }
    for (let i = 0; i < 34; i++)
      rect(
        260 + rand() * 290 + 4 * Math.sin(z + i),
        115 + rand() * 96 + 3 * Math.cos(z + i),
        1,
        2,
        "#ffe384",
      );
    if (h >= 50)
      for (let i = 0; i < 6; i++) {
        let x = 300 + i * 42 + 8 * Math.sin(z + i),
          y = 134 + 12 * Math.cos(z + i);
        rect(x, y, 2, 3, "#ffd166");
        rect(x + 3, y, 2, 3, "#ff9970");
      }
    if (h >= 200)
      for (let i = 0; i < 5; i++) {
        let x = 295 + 13 * i + 9 * Math.sin(z * 0.4),
          y = 50 + 5 * Math.sin(i);
        rect(x, y, 3, 1, "#1b3031");
        rect(x + 3, y + 1, 2, 1, "#1b3031");
        rect(x + 5, y, 3, 1, "#1b3031");
      }
    if (!still) setTimeout(() => requestAnimationFrame(draw), 125);
  }
  draw(begin);
}
