function ballColor(n) {
  if (n <= 10) return "ball-yellow";
  if (n <= 20) return "ball-blue";
  if (n <= 30) return "ball-red";
  if (n <= 40) return "ball-gray";
  return "ball-green";
}

function makeBall(n, extraClass) {
  const span = document.createElement("span");
  span.className = `ball ${ballColor(n)} ${extraClass || ""}`;
  span.textContent = n;
  return span;
}

function makeMiniItem(n, countLabel) {
  const wrap = document.createElement("div");
  wrap.className = "mini-item";
  wrap.appendChild(makeBall(n));
  const c = document.createElement("span");
  c.className = "mini-count";
  c.textContent = countLabel;
  wrap.appendChild(c);
  return wrap;
}

const SET_LABELS = ["A", "B", "C", "D", "E"];

/* ---------- 클립보드 복사 ---------- */
async function copyToClipboard(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch (e) {
    try {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
      return true;
    } catch (e2) {
      return false;
    }
  }
}

function flashCopied(btn, tempLabel) {
  if (btn.dataset.flashing) return;
  btn.dataset.flashing = "1";
  const original = btn.textContent;
  btn.textContent = tempLabel;
  btn.classList.add("copied");
  setTimeout(() => {
    btn.textContent = original;
    btn.classList.remove("copied");
    delete btn.dataset.flashing;
  }, 1200);
}

/* ---------- 탭 전환 (로또 패널 내부로 범위 한정 — 연금복권 탭과 분리) ---------- */
function initTabs() {
  const root = document.getElementById("game-lotto");
  if (!root) return;
  const buttons = root.querySelectorAll(".tab-btn");
  const panels = root.querySelectorAll(".tab-panel");

  buttons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const target = btn.dataset.tab;
      buttons.forEach((b) => b.classList.toggle("active", b === btn));
      panels.forEach((p) => {
        p.hidden = p.dataset.tabPanel !== target;
      });
      // 탭이 많아 옆으로 밀어서 보는 화면에서도 선택한 탭이 보이게 한다
      btn.scrollIntoView({ inline: "center", block: "nearest" });
    });
  });
}

/* ---------- 게임 전환 (로또 / 연금복권) ---------- */
function initGameSwitcher() {
  const switcher = document.getElementById("game-tabs");
  if (!switcher) return;
  const buttons = switcher.querySelectorAll(".game-tab-btn");
  const panels = document.querySelectorAll(".game-panel");

  buttons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const target = btn.dataset.game;
      buttons.forEach((b) => b.classList.toggle("active", b === btn));
      panels.forEach((p) => {
        p.hidden = p.id !== `game-${target}`;
      });
    });
  });
}

/* ---------- 설명 아이콘 툴팁 (PC 호버 + 모바일 탭) ---------- */
function initInfoTooltips() {
  document.addEventListener("click", (e) => {
    const btn = e.target.closest(".info-btn");
    document.querySelectorAll(".info-btn.open").forEach((el) => {
      if (el !== btn) el.classList.remove("open");
    });
    if (btn) {
      btn.classList.toggle("open");
      e.stopPropagation();
    }
  });
}

/* ---------- 번호 생성 (탭1, 탭2 공용) ---------- */
function renderSetsInto(containerId, sets) {
  const container = document.getElementById(containerId);
  container.innerHTML = "";

  // 복권 용지처럼 맨 위에 회차 안내를 붙인다 (다음 추첨 회차 = 마지막 반영 회차 + 1)
  if (sets.length > 0) {
    const nextNo = typeof LOTTO_DATA !== "undefined" && LOTTO_DATA.length ? LOTTO_DATA[LOTTO_DATA.length - 1].no + 1 : null;
    const head = document.createElement("div");
    head.className = "ticket-head";
    head.innerHTML = `<b>로또 6/45${nextNo ? ` · ${nextNo}회` : ""}</b><span>자동 · ${sets.length}게임</span>`;
    container.appendChild(head);
  }

  sets.forEach((set, i) => {
    const row = document.createElement("div");
    row.className = "set-row";

    const label = document.createElement("div");
    label.className = "set-label";
    label.textContent = SET_LABELS[i] || i + 1;
    row.appendChild(label);

    const balls = document.createElement("div");
    balls.className = "set-balls";
    set.nums.forEach((n) => balls.appendChild(makeBall(n)));
    row.appendChild(balls);

    const actions = document.createElement("div");
    actions.className = "set-actions";

    const meta = document.createElement("span");
    meta.className = "set-meta";
    meta.textContent = `홀${set.odd} 짝${6 - set.odd} · 합계 ${set.sum}`;
    actions.appendChild(meta);

    const copyBtn = document.createElement("button");
    copyBtn.type = "button";
    copyBtn.className = "copy-btn";
    copyBtn.textContent = "복사";
    copyBtn.addEventListener("click", () => {
      copyToClipboard(set.nums.join(", "));
      flashCopied(copyBtn, "복사됨");
    });
    actions.appendChild(copyBtn);

    row.appendChild(actions);
    container.appendChild(row);
  });
}

const SETS_PER_GENERATE = 5;

// 생성 버튼 + 결과 영역 + 전체복사 버튼 한 세트를 연결한다. 탭1과 탭2에서 각각 독립적으로 쓴다.
function setupGeneratePanel({ btnId, containerId, copyAllBtnId, warningId, stats, config }) {
  const state = { sets: [] };
  const btn = document.getElementById(btnId);
  const copyAllBtn = document.getElementById(copyAllBtnId);
  const warningEl = warningId ? document.getElementById(warningId) : null;

  const doGenerate = () => {
    state.sets = generateSets(stats, config, SETS_PER_GENERATE);
    renderSetsInto(containerId, state.sets);

    if (warningEl) {
      if (state.sets.length < SETS_PER_GENERATE) {
        warningEl.textContent = `설정한 조건이 너무 까다로워서 ${SETS_PER_GENERATE}개 중 ${state.sets.length}개만 생성됐어요. 필터 조건을 조금 완화해보세요.`;
        warningEl.hidden = false;
      } else {
        warningEl.hidden = true;
      }
    }
  };

  btn.addEventListener("click", doGenerate);
  copyAllBtn.addEventListener("click", () => {
    if (!state.sets.length) return;
    const text = state.sets
      .map((set, i) => `${SET_LABELS[i] || i + 1}: ${set.nums.join(", ")}`)
      .join("\n");
    copyToClipboard(text);
    flashCopied(copyAllBtn, "전체 복사 완료");
  });

  return doGenerate;
}

/* ---------- 탭 2: 심화 설정 펼치기/접기 ---------- */
function initAdvancedToggle() {
  const toggleBtn = document.getElementById("advanced-toggle");
  const section = document.getElementById("advanced-section");

  toggleBtn.addEventListener("click", () => {
    const willShow = section.hidden;
    section.hidden = !willShow;
    toggleBtn.textContent = willShow
      ? "심화 설정 접기"
      : "심화 설정 펼쳐보기 (7개)";
  });
}

function renderActiveConfigSummary(config) {
  const active = [];
  if (config.includeNumbers.enabled) {
    if (config.includeNumbers.mode === "perRow") {
      const rowsWithNums = config.includeNumbers.perRow.filter((nums) => nums.length > 0).length;
      if (rowsWithNums > 0) active.push(`번호 포함(줄마다 다르게, ${rowsWithNums}줄)`);
    } else if (config.includeNumbers.numbers.length > 0) {
      const rowNote = config.includeNumbers.rowCount < 5 ? ` (${config.includeNumbers.rowCount}줄만)` : "";
      active.push(`${config.includeNumbers.numbers.join(",")}번 포함${rowNote}`);
    }
  }
  if (config.poolNumbers.enabled && config.poolNumbers.numbers.length >= MIN_POOL_NUMBERS) {
    active.push(`선택 ${config.poolNumbers.numbers.length}개 번호 안에서 조합`);
  }
  if (config.oddEven.enabled) {
    const { manualMin, manualMax } = config.oddEven;
    active.push(
      manualMin === manualMax ? `홀${manualMin}짝${6 - manualMin}` : `홀${manualMin}~${manualMax}개`
    );
  }
  if (config.sumRange.enabled) {
    active.push(`합계 ${config.sumRange.manualMin}~${config.sumRange.manualMax}`);
  }
  if (config.zoneSpread.enabled) {
    const set = config.zoneSpread.zoneTargets.filter((v) => v !== null).length;
    active.push(set > 0 ? `구간분포(${set}개 구간 지정)` : "구간분포(자동)");
  }
  if (config.freq.enabled) {
    active.push(`${config.freq.direction === "hot" ? "HOT" : "COLD"} 상위${config.freq.topN}개`);
  }
  if (config.gap.enabled) active.push(`${config.gap.threshold}회+ 미출현 우대`);
  if (config.lastDigit.enabled) active.push(`끝자리 최대${config.lastDigit.maxSameDigit}개`);
  if (config.coOccurrence.enabled) active.push(`궁합번호 상위${config.coOccurrence.topN}개`);
  if (config.consecutive.enabled) {
    const labels = { auto: "연속번호(자동)", require: "연속번호 포함", exclude: "연속번호 제외" };
    active.push(labels[config.consecutive.mode]);
  }
  if (config.acRange.enabled) {
    active.push(`AC ${config.acRange.manualMin}~${config.acRange.manualMax}`);
  }
  if (config.prevRepeat.enabled) {
    active.push(
      config.prevRepeat.mode === "manual"
        ? `직전회차 재출현 ${config.prevRepeat.manualMin}~${config.prevRepeat.manualMax}개`
        : "직전회차 재출현(자동)"
    );
  }

  const el = document.getElementById("active-config-summary");
  el.textContent = active.length ? active.join(" · ") : "완전 무작위 (모든 조건 미반영)";
}

// 두 개의 <input type="range">를 겹쳐서 최소~최대 범위를 고르는 슬라이더로 동작시킨다.
function bindDualSlider({ minEl, maxEl, fillEl, labelEl, format, getRange, setRange, onChange }) {
  const bounds = { min: Number(minEl.min), max: Number(minEl.max) };

  const render = () => {
    const { min, max } = getRange();
    minEl.value = min;
    maxEl.value = max;
    const span = bounds.max - bounds.min || 1;
    const pctA = ((min - bounds.min) / span) * 100;
    const pctB = ((max - bounds.min) / span) * 100;
    fillEl.style.left = `${pctA}%`;
    fillEl.style.width = `${pctB - pctA}%`;
    labelEl.textContent = format(min, max);
  };

  minEl.addEventListener("input", () => {
    let a = Number(minEl.value);
    const { max } = getRange();
    if (a > max) a = max;
    setRange(a, max);
    render();
    onChange();
  });
  maxEl.addEventListener("input", () => {
    let b = Number(maxEl.value);
    const { min } = getRange();
    if (b < min) b = min;
    setRange(min, b);
    render();
    onChange();
  });

  render();
  return render;
}

/* ---------- 탭 2: 맞춤 설정 ---------- */
function initConfigPanel(stats, config, onChange) {
  const resyncFns = [];

  // 원하는 번호 포함
  const includeEnabled = document.getElementById("opt-include-enabled");
  const includeGrid = document.getElementById("opt-include-grid");
  const includeHint = document.getElementById("opt-include-hint");
  const includeRowCount = document.getElementById("opt-include-rowcount");
  const includeRowCountRow = document.getElementById("opt-include-rowcount-row");
  const includeRowCountHint = document.getElementById("opt-include-rowcount-hint");
  const includeModeRadios = document.querySelectorAll('input[name="opt-include-mode"]');
  const includeRowSelect = document.getElementById("opt-include-row-select");
  const includeRowButtons = includeRowSelect.querySelectorAll("button");
  document.getElementById("opt-include-max-label").textContent = MAX_INCLUDE_NUMBERS;

  // perRow 모드에서 현재 편집 중인 줄(0~4). UI 상태일 뿐, config엔 저장하지 않는다.
  let activeIncludeRow = 0;

  const currentIncludeTarget = () =>
    config.includeNumbers.mode === "perRow"
      ? config.includeNumbers.perRow[activeIncludeRow]
      : config.includeNumbers.numbers;

  const pickButtons = [];
  for (let n = 1; n <= 45; n++) {
    const pickBtn = document.createElement("button");
    pickBtn.type = "button";
    pickBtn.className = `pick-ball ${ballColor(n)}`;
    pickBtn.textContent = n;
    pickBtn.dataset.num = String(n);
    pickBtn.addEventListener("click", () => {
      const arr = currentIncludeTarget();
      const idx = arr.indexOf(n);
      if (idx >= 0) {
        arr.splice(idx, 1);
      } else {
        if (arr.length >= MAX_INCLUDE_NUMBERS) return;
        arr.push(n);
        arr.sort((a, b) => a - b);
      }
      syncInclude();
      onChange();
    });
    includeGrid.appendChild(pickBtn);
    pickButtons.push(pickBtn);
  }

  const syncInclude = () => {
    const isPerRow = config.includeNumbers.mode === "perRow";
    const arr = currentIncludeTarget();
    const selected = new Set(arr);
    const atMax = arr.length >= MAX_INCLUDE_NUMBERS;
    pickButtons.forEach((pickBtn) => {
      const n = Number(pickBtn.dataset.num);
      const isSelected = selected.has(n);
      pickBtn.classList.toggle("selected", isSelected);
      pickBtn.disabled = !config.includeNumbers.enabled || (!isSelected && atMax);
    });

    includeRowSelect.hidden = !isPerRow;
    includeRowCountRow.hidden = isPerRow;
    includeRowCountHint.hidden = isPerRow;
    includeRowCount.disabled = !config.includeNumbers.enabled || isPerRow;

    includeRowButtons.forEach((rowBtn) => {
      const ri = Number(rowBtn.dataset.row);
      rowBtn.classList.toggle("active", isPerRow && ri === activeIncludeRow);
      rowBtn.disabled = !config.includeNumbers.enabled;
      const rowCount = config.includeNumbers.perRow[ri].length;
      rowBtn.textContent = `${SET_LABELS[ri]}줄${rowCount ? `(${rowCount})` : ""}`;
    });

    if (!config.includeNumbers.enabled) {
      includeHint.textContent = "";
    } else if (isPerRow) {
      const summary = config.includeNumbers.perRow
        .map((nums, ri) => `${SET_LABELS[ri]}:${nums.length ? nums.join(",") : "자동"}`)
        .join(" · ");
      includeHint.textContent = `${SET_LABELS[activeIncludeRow]}줄 ${arr.length}/${MAX_INCLUDE_NUMBERS}개 선택됨 · ${summary}`;
    } else if (arr.length === 0) {
      includeHint.textContent = `0/${MAX_INCLUDE_NUMBERS}개 선택됨`;
    } else {
      includeHint.textContent = `${arr.length}/${MAX_INCLUDE_NUMBERS}개 선택됨 · ${arr.join(", ")}번 포함`;
    }
  };

  const resyncInclude = () => {
    includeEnabled.checked = config.includeNumbers.enabled;
    includeRowCount.value = String(config.includeNumbers.rowCount);
    includeModeRadios.forEach((radio) => {
      radio.checked = radio.value === config.includeNumbers.mode;
    });
    activeIncludeRow = 0;
    syncInclude();
  };
  resyncInclude();
  resyncFns.push(resyncInclude);

  includeEnabled.addEventListener("change", () => {
    config.includeNumbers.enabled = includeEnabled.checked;
    syncInclude();
    onChange();
  });
  includeRowCount.addEventListener("change", () => {
    config.includeNumbers.rowCount = Number(includeRowCount.value);
    onChange();
  });
  includeModeRadios.forEach((radio) => {
    radio.addEventListener("change", () => {
      if (!radio.checked) return;
      config.includeNumbers.mode = radio.value;
      activeIncludeRow = 0;
      syncInclude();
      onChange();
    });
  });
  includeRowButtons.forEach((rowBtn) => {
    rowBtn.addEventListener("click", () => {
      activeIncludeRow = Number(rowBtn.dataset.row);
      syncInclude();
    });
  });

  // 선택한 번호 안에서만 조합
  const poolEnabled = document.getElementById("opt-pool-enabled");
  const poolGrid = document.getElementById("opt-pool-grid");
  const poolHint = document.getElementById("opt-pool-hint");
  const poolClear = document.getElementById("opt-pool-clear");
  document.getElementById("opt-pool-max-label").textContent = MAX_POOL_NUMBERS;

  const poolButtons = [];
  for (let n = 1; n <= 45; n++) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = `pick-ball ${ballColor(n)}`;
    btn.textContent = n;
    btn.dataset.num = String(n);
    btn.addEventListener("click", () => {
      const arr = config.poolNumbers.numbers;
      const idx = arr.indexOf(n);
      if (idx >= 0) {
        arr.splice(idx, 1);
      } else {
        if (arr.length >= MAX_POOL_NUMBERS) return;
        arr.push(n);
        arr.sort((a, b) => a - b);
      }
      syncPool();
      onChange();
    });
    poolGrid.appendChild(btn);
    poolButtons.push(btn);
  }

  // 조합 가능 개수 C(n, 6)
  const combinationsOf6 = (n) => {
    let r = 1;
    for (let i = 0; i < 6; i++) r = (r * (n - i)) / (i + 1);
    return Math.round(r);
  };

  const syncPool = () => {
    const arr = config.poolNumbers.numbers;
    const selected = new Set(arr);
    const atMax = arr.length >= MAX_POOL_NUMBERS;
    poolButtons.forEach((btn) => {
      const n = Number(btn.dataset.num);
      const isSelected = selected.has(n);
      btn.classList.toggle("selected", isSelected);
      btn.disabled = !config.poolNumbers.enabled || (!isSelected && atMax);
    });
    poolClear.disabled = !config.poolNumbers.enabled || arr.length === 0;

    if (!config.poolNumbers.enabled) {
      poolHint.textContent = "";
    } else if (arr.length < MIN_POOL_NUMBERS) {
      poolHint.textContent = `${arr.length}/${MAX_POOL_NUMBERS}개 선택됨 · ${MIN_POOL_NUMBERS}개 이상 고르면 적용됩니다`;
    } else {
      poolHint.textContent = `${arr.length}/${MAX_POOL_NUMBERS}개 선택됨 · 만들 수 있는 조합 ${combinationsOf6(arr.length).toLocaleString()}개`;
    }
  };

  const resyncPool = () => {
    poolEnabled.checked = config.poolNumbers.enabled;
    syncPool();
  };
  resyncPool();
  resyncFns.push(resyncPool);

  poolEnabled.addEventListener("change", () => {
    config.poolNumbers.enabled = poolEnabled.checked;
    syncPool();
    onChange();
  });
  poolClear.addEventListener("click", () => {
    config.poolNumbers.numbers.length = 0;
    syncPool();
    onChange();
  });

  // 홀짝 비율 (항상 직접 범위 지정)
  const oddEnabled = document.getElementById("opt-oddeven-enabled");
  const oddManualWrap = document.getElementById("opt-oddeven-manual-wrap");

  const renderOddSlider = bindDualSlider({
    minEl: document.getElementById("opt-oddeven-min"),
    maxEl: document.getElementById("opt-oddeven-max"),
    fillEl: document.getElementById("opt-oddeven-fill"),
    labelEl: document.getElementById("opt-oddeven-labels"),
    format: (a, b) => (a === b ? `홀${a} 짝${6 - a}` : `홀${a}~${b}개 (짝${6 - b}~${6 - a}개)`),
    getRange: () => ({ min: config.oddEven.manualMin, max: config.oddEven.manualMax }),
    setRange: (a, b) => {
      config.oddEven.manualMin = a;
      config.oddEven.manualMax = b;
    },
    onChange,
  });

  const syncOddEven = () => {
    oddManualWrap.classList.toggle("disabled-field", !config.oddEven.enabled);
  };

  const resyncOddEven = () => {
    oddEnabled.checked = config.oddEven.enabled;
    renderOddSlider();
    syncOddEven();
  };
  resyncOddEven();
  resyncFns.push(resyncOddEven);

  oddEnabled.addEventListener("change", () => {
    config.oddEven.enabled = oddEnabled.checked;
    syncOddEven();
    onChange();
  });

  // 번호 합계 구간 (항상 직접 범위 지정)
  const sumEnabled = document.getElementById("opt-sumrange-enabled");
  const sumManualWrap = document.getElementById("opt-sumrange-manual-wrap");

  const renderSumSlider = bindDualSlider({
    minEl: document.getElementById("opt-sumrange-min"),
    maxEl: document.getElementById("opt-sumrange-max"),
    fillEl: document.getElementById("opt-sumrange-fill"),
    labelEl: document.getElementById("opt-sumrange-labels"),
    format: (a, b) => `합계 ${a} ~ ${b}`,
    getRange: () => ({ min: config.sumRange.manualMin, max: config.sumRange.manualMax }),
    setRange: (a, b) => {
      config.sumRange.manualMin = a;
      config.sumRange.manualMax = b;
    },
    onChange,
  });

  const syncSumRange = () => {
    sumManualWrap.classList.toggle("disabled-field", !config.sumRange.enabled);
  };

  const resyncSumRange = () => {
    sumEnabled.checked = config.sumRange.enabled;
    renderSumSlider();
    syncSumRange();
  };
  resyncSumRange();
  resyncFns.push(resyncSumRange);

  sumEnabled.addEventListener("change", () => {
    config.sumRange.enabled = sumEnabled.checked;
    syncSumRange();
    onChange();
  });

  // 구간별 분포 (구간마다 "자동" 또는 정확한 개수를 지정)
  const zoneEnabled = document.getElementById("opt-zone-enabled");
  const zoneRowsWrap = document.getElementById("opt-zone-rows");
  const zoneHint = document.getElementById("opt-zone-hint");
  const zoneLabels = stats.zoneRanges.map((r) => `${r[0]}~${r[1]}`);
  const zoneSelects = [];

  zoneLabels.forEach((label, zi) => {
    const row = document.createElement("div");
    row.className = "field-row zone-select-row";

    const labelEl = document.createElement("span");
    labelEl.className = "field-label zone-select-label";
    labelEl.textContent = label;

    const select = document.createElement("select");
    select.dataset.zoneIndex = String(zi);
    const autoOpt = document.createElement("option");
    autoOpt.value = "auto";
    autoOpt.textContent = "자동";
    select.appendChild(autoOpt);
    for (let c = 0; c <= 6; c++) {
      const opt = document.createElement("option");
      opt.value = String(c);
      opt.textContent = `${c}개`;
      select.appendChild(opt);
    }

    row.appendChild(labelEl);
    row.appendChild(select);
    zoneRowsWrap.appendChild(row);
    zoneSelects.push(select);
  });

  const syncZone = () => {
    zoneSelects.forEach((s) => (s.disabled = !config.zoneSpread.enabled));
    const total = config.zoneSpread.zoneTargets.reduce((a, v) => a + (v || 0), 0);
    if (config.zoneSpread.zoneTargets.some((v) => v !== null)) {
      zoneHint.textContent =
        total > 6
          ? `지정한 개수의 합(${total}개)이 6개를 초과했습니다. 조합을 찾기 어려울 수 있어요.`
          : `지정한 개수의 합: ${total} / 6개`;
    } else {
      zoneHint.textContent = "";
    }
  };

  const resyncZone = () => {
    zoneEnabled.checked = config.zoneSpread.enabled;
    zoneSelects.forEach((select, zi) => {
      const v = config.zoneSpread.zoneTargets[zi];
      select.value = v === null ? "auto" : String(v);
    });
    syncZone();
  };
  resyncZone();
  resyncFns.push(resyncZone);

  zoneEnabled.addEventListener("change", () => {
    config.zoneSpread.enabled = zoneEnabled.checked;
    syncZone();
    onChange();
  });
  zoneSelects.forEach((select) => {
    select.addEventListener("change", () => {
      const zi = Number(select.dataset.zoneIndex);
      config.zoneSpread.zoneTargets[zi] = select.value === "auto" ? null : Number(select.value);
      syncZone();
      onChange();
    });
  });

  // 출현 빈도 가중치
  const freqEnabled = document.getElementById("opt-freq-enabled");
  const freqTopN = document.getElementById("opt-freq-topn");
  const freqRadios = document.querySelectorAll('input[name="opt-freq-direction"]');

  const syncFreq = () => {
    freqTopN.disabled = !config.freq.enabled;
    freqRadios.forEach((r) => (r.disabled = !config.freq.enabled));
  };

  const resyncFreq = () => {
    freqEnabled.checked = config.freq.enabled;
    freqTopN.value = config.freq.topN;
    freqRadios.forEach((radio) => {
      radio.checked = radio.value === config.freq.direction;
    });
    syncFreq();
  };
  resyncFreq();
  resyncFns.push(resyncFreq);

  freqEnabled.addEventListener("change", () => {
    config.freq.enabled = freqEnabled.checked;
    syncFreq();
    onChange();
  });
  freqTopN.addEventListener("input", () => {
    config.freq.topN = Math.min(45, Math.max(1, Number(freqTopN.value) || 1));
    onChange();
  });
  freqRadios.forEach((radio) => {
    radio.addEventListener("change", () => {
      if (radio.checked) {
        config.freq.direction = radio.value;
        onChange();
      }
    });
  });

  // 미출현 기간 가중치
  const gapEnabled = document.getElementById("opt-gap-enabled");
  const gapThreshold = document.getElementById("opt-gap-threshold");
  const gapHint = document.getElementById("opt-gap-hint");

  const syncGap = () => {
    gapThreshold.disabled = !config.gap.enabled;
    const qualifying = stats.gapNow.slice(1).filter((g) => g >= config.gap.threshold).length;
    gapHint.textContent = `현재 이 조건에 해당하는 번호: ${qualifying}개`;
  };

  const resyncGap = () => {
    gapEnabled.checked = config.gap.enabled;
    gapThreshold.value = config.gap.threshold;
    syncGap();
  };
  resyncGap();
  resyncFns.push(resyncGap);

  gapEnabled.addEventListener("change", () => {
    config.gap.enabled = gapEnabled.checked;
    syncGap();
    onChange();
  });
  gapThreshold.addEventListener("input", () => {
    config.gap.threshold = Math.max(1, Number(gapThreshold.value) || 1);
    syncGap();
    onChange();
  });

  // 끝자리 중복 제한
  const lastDigitEnabled = document.getElementById("opt-lastdigit-enabled");
  const lastDigitMax = document.getElementById("opt-lastdigit-max");

  const syncLastDigit = () => {
    lastDigitMax.disabled = !config.lastDigit.enabled;
  };
  const resyncLastDigit = () => {
    lastDigitEnabled.checked = config.lastDigit.enabled;
    lastDigitMax.value = String(config.lastDigit.maxSameDigit);
    syncLastDigit();
  };
  resyncLastDigit();
  resyncFns.push(resyncLastDigit);

  lastDigitEnabled.addEventListener("change", () => {
    config.lastDigit.enabled = lastDigitEnabled.checked;
    syncLastDigit();
    onChange();
  });
  lastDigitMax.addEventListener("change", () => {
    config.lastDigit.maxSameDigit = Number(lastDigitMax.value);
    onChange();
  });

  // 궁합 번호 가중치
  const coOccurEnabled = document.getElementById("opt-cooccur-enabled");
  const coOccurTopN = document.getElementById("opt-cooccur-topn");

  const syncCoOccur = () => {
    coOccurTopN.disabled = !config.coOccurrence.enabled;
  };
  const resyncCoOccur = () => {
    coOccurEnabled.checked = config.coOccurrence.enabled;
    coOccurTopN.value = config.coOccurrence.topN;
    syncCoOccur();
  };
  resyncCoOccur();
  resyncFns.push(resyncCoOccur);

  coOccurEnabled.addEventListener("change", () => {
    config.coOccurrence.enabled = coOccurEnabled.checked;
    syncCoOccur();
    onChange();
  });
  coOccurTopN.addEventListener("input", () => {
    config.coOccurrence.topN = Math.min(45, Math.max(1, Number(coOccurTopN.value) || 1));
    onChange();
  });

  // 연속번호 포함 방식
  const consecutiveEnabled = document.getElementById("opt-consecutive-enabled");
  const consecutiveMode = document.getElementById("opt-consecutive-mode");

  const syncConsecutive = () => {
    consecutiveMode.disabled = !config.consecutive.enabled;
  };
  const resyncConsecutive = () => {
    consecutiveEnabled.checked = config.consecutive.enabled;
    consecutiveMode.value = config.consecutive.mode;
    syncConsecutive();
  };
  resyncConsecutive();
  resyncFns.push(resyncConsecutive);

  consecutiveEnabled.addEventListener("change", () => {
    config.consecutive.enabled = consecutiveEnabled.checked;
    syncConsecutive();
    onChange();
  });
  consecutiveMode.addEventListener("change", () => {
    config.consecutive.mode = consecutiveMode.value;
    onChange();
  });

  // 조합 복잡도(AC값) 범위 (항상 직접 범위 지정)
  const acEnabled = document.getElementById("opt-ac-enabled");
  const acManualWrap = document.getElementById("opt-ac-manual-wrap");

  const renderAcSlider = bindDualSlider({
    minEl: document.getElementById("opt-ac-min"),
    maxEl: document.getElementById("opt-ac-max"),
    fillEl: document.getElementById("opt-ac-fill"),
    labelEl: document.getElementById("opt-ac-labels"),
    format: (a, b) => (a === b ? `AC ${a}` : `AC ${a} ~ ${b}`),
    getRange: () => ({ min: config.acRange.manualMin, max: config.acRange.manualMax }),
    setRange: (a, b) => {
      config.acRange.manualMin = a;
      config.acRange.manualMax = b;
    },
    onChange,
  });

  const syncAc = () => {
    acManualWrap.classList.toggle("disabled-field", !config.acRange.enabled);
  };
  const resyncAc = () => {
    acEnabled.checked = config.acRange.enabled;
    renderAcSlider();
    syncAc();
  };
  resyncAc();
  resyncFns.push(resyncAc);

  acEnabled.addEventListener("change", () => {
    config.acRange.enabled = acEnabled.checked;
    syncAc();
    onChange();
  });

  // 직전 회차 재출현 개수
  const prevRepeatEnabled = document.getElementById("opt-prevrepeat-enabled");
  const prevRepeatMode = document.getElementById("opt-prevrepeat-mode");
  const prevRepeatManualWrap = document.getElementById("opt-prevrepeat-manual-wrap");
  document.getElementById("opt-prevrepeat-drawno").textContent = stats.lastDraw.no;

  const renderPrevRepeatSlider = bindDualSlider({
    minEl: document.getElementById("opt-prevrepeat-min"),
    maxEl: document.getElementById("opt-prevrepeat-max"),
    fillEl: document.getElementById("opt-prevrepeat-fill"),
    labelEl: document.getElementById("opt-prevrepeat-labels"),
    format: (a, b) => (a === b ? `${a}개` : `${a} ~ ${b}개`),
    getRange: () => ({ min: config.prevRepeat.manualMin, max: config.prevRepeat.manualMax }),
    setRange: (a, b) => {
      config.prevRepeat.manualMin = a;
      config.prevRepeat.manualMax = b;
    },
    onChange,
  });

  const syncPrevRepeat = () => {
    prevRepeatMode.disabled = !config.prevRepeat.enabled;
    prevRepeatManualWrap.classList.toggle("disabled-field", !config.prevRepeat.enabled);
    prevRepeatManualWrap.style.display = config.prevRepeat.mode === "manual" ? "block" : "none";
  };
  const resyncPrevRepeat = () => {
    prevRepeatEnabled.checked = config.prevRepeat.enabled;
    prevRepeatMode.value = config.prevRepeat.mode;
    renderPrevRepeatSlider();
    syncPrevRepeat();
  };
  resyncPrevRepeat();
  resyncFns.push(resyncPrevRepeat);

  prevRepeatEnabled.addEventListener("change", () => {
    config.prevRepeat.enabled = prevRepeatEnabled.checked;
    syncPrevRepeat();
    onChange();
  });
  prevRepeatMode.addEventListener("change", () => {
    config.prevRepeat.mode = prevRepeatMode.value;
    syncPrevRepeat();
    onChange();
  });

  document.getElementById("reset-config-btn").addEventListener("click", () => {
    const fresh = defaultConfig();
    Object.keys(fresh).forEach((key) => Object.assign(config[key], fresh[key]));
    resyncFns.forEach((fn) => fn());
    onChange();
  });
}

/* ---------- 탭 3: 당첨번호·당첨금 조회 ----------
   "N회 로또 당첨번호" 검색 유입이 많은 항목이라 최신 회차부터 전 회차를 목록으로 보여주고,
   회차마다 번호 아래에 등수별 당첨자 수·당첨금을 붙인다(data/lotto-prizes.js, 공식 사이트 값). */
const LOTTO_PRIZE_RULES = [
  { rank: "1등", cond: "6개 번호 일치" },
  { rank: "2등", cond: "5개 + 보너스 번호 일치" },
  { rank: "3등", cond: "5개 번호 일치" },
  { rank: "4등", cond: "4개 번호 일치" },
  { rank: "5등", cond: "3개 번호 일치" },
];

function lottoPrizeRows(no) {
  const p = LOTTO_PRIZES[no];
  if (!p) return null;
  return LOTTO_PRIZE_RULES.map((rule, i) => {
    const count = p[i * 2];
    const amt = p[i * 2 + 1];
    let amount;
    let amountSub = "";
    if (count === 0) {
      amount = i === 0 ? "해당자 없음" : "-";
      amountSub = i === 0 ? "당첨금은 다음 회차로 이월" : "";
    } else {
      amount = formatWon(amt);
      if (amt >= 1e6) amountSub = `약 ${formatWonShort(amt)}`;
    }
    return { rank: rule.rank, cond: rule.cond, count, amount, amountSub, highlight: i === 0 };
  });
}

function initLottoRoundResults(stats) {
  const drawByNo = new Map(LOTTO_DATA.map((d) => [d.no, d]));
  initRoundResults({
    game: "lotto",
    lastNo: stats.lastDraw.no,
    getDraw: (no) => drawByNo.get(no),
    renderNumbers(draw, el) {
      const balls = document.createElement("div");
      balls.className = "round-lookup-balls";
      draw.nums.forEach((n) => balls.appendChild(makeBall(n)));
      const plus = document.createElement("span");
      plus.className = "round-lookup-plus";
      plus.textContent = "+";
      balls.appendChild(plus);
      balls.appendChild(makeBall(draw.bonus, "ball-bonus"));
      el.appendChild(balls);
    },
    prizeRows: lottoPrizeRows,
    footerText(no) {
      const p = LOTTO_PRIZES[no];
      return p && p[10] ? `총 판매금액 ${formatWonBig(p[10])}` : "";
    },
    firstStoreRound: 262,
    listId: "round-list",
    inputId: "round-lookup-input",
    btnId: "round-lookup-btn",
    moreId: "round-list-more",
    resetId: "round-list-reset",
  });
}

function renderTrustLine(stats) {
  document.getElementById("stats-trust-line").textContent =
    `1회 ~ ${stats.lastDraw.no}회 (${stats.lastDraw.date}) · 총 ${stats.totalDraws.toLocaleString()}개 회차 전수 분석`;
}

function renderFreqChart(stats) {
  const container = document.getElementById("freq-chart");
  container.innerHTML = "";
  const values = stats.freq.slice(1);
  const max = Math.max(...values);
  const min = Math.min(...values);
  // 번호별 횟수가 서로 비슷해서(예: 130~190회) 0부터 그리면 막대가 다 비슷한 높이로 보인다.
  // 가장 적은 값보다 조금 아래를 바닥으로 삼아 차이가 눈에 띄게 그린다.
  const base = Math.max(0, min - (max - min) * 0.5);
  const hotSet = new Set(stats.hotNumbers.map((x) => x.n));
  const coldSet = new Set(stats.coldNumbers.map((x) => x.n));

  for (let n = 1; n <= 45; n++) {
    const col = document.createElement("div");
    col.className = "freq-col";

    const bar = document.createElement("div");
    bar.className = `freq-bar ${ballColor(n)}`;
    if (hotSet.has(n)) bar.classList.add("freq-hot");
    if (coldSet.has(n)) bar.classList.add("freq-cold");
    const pct = max > base ? ((stats.freq[n] - base) / (max - base)) * 100 : 100;
    bar.style.height = `${Math.max(pct, 4)}%`;
    bar.title = `${n}번: ${stats.freq[n]}회 출현`;

    const countLabel = document.createElement("div");
    countLabel.className = "freq-count";
    countLabel.textContent = stats.freq[n];

    const numLabel = document.createElement("div");
    numLabel.className = "freq-num";
    numLabel.textContent = n;

    col.appendChild(countLabel);
    col.appendChild(bar);
    col.appendChild(numLabel);
    container.appendChild(col);
  }

  const hotList = document.getElementById("hot-list");
  const coldList = document.getElementById("cold-list");
  const gapList = document.getElementById("gap-list");
  hotList.innerHTML = "";
  coldList.innerHTML = "";
  gapList.innerHTML = "";

  stats.hotNumbers.forEach((x) => hotList.appendChild(makeMiniItem(x.n, `${x.count}회`)));
  stats.coldNumbers.forEach((x) => coldList.appendChild(makeMiniItem(x.n, `${x.count}회`)));
  stats.longGapNumbers.forEach((x) => gapList.appendChild(makeMiniItem(x.n, `${x.gap}회째`)));
}

// 개수 배열(counts[i] = i에 해당하는 값의 발생 횟수)을 가로 막대 목록으로 그린다.
function renderHBarDist(containerId, counts, labelFn) {
  const container = document.getElementById(containerId);
  container.innerHTML = "";
  const max = Math.max(...counts);
  const total = counts.reduce((a, b) => a + b, 0);

  counts.forEach((count, i) => {
    const row = document.createElement("div");
    row.className = "hbar-row";

    const label = document.createElement("div");
    label.className = "hbar-label";
    label.textContent = labelFn(i);

    const track = document.createElement("div");
    track.className = "hbar-track";
    const bar = document.createElement("div");
    bar.className = "hbar-fill";
    const pct = (count / max) * 100;
    bar.style.width = `${Math.max(pct, 2)}%`;
    track.appendChild(bar);

    const value = document.createElement("div");
    value.className = "hbar-value";
    const pctOfTotal = ((count / total) * 100).toFixed(1);
    value.textContent = `${count}회 (${pctOfTotal}%)`;

    row.appendChild(label);
    row.appendChild(track);
    row.appendChild(value);
    container.appendChild(row);
  });
}

// {min, max, count} 구간 목록을 세로 막대 히스토그램으로 그린다.
function renderBinBarChart(containerId, bins) {
  const container = document.getElementById(containerId);
  container.innerHTML = "";
  const max = Math.max(...bins.map((b) => b.count));
  const total = bins.reduce((a, b) => a + b.count, 0);

  bins.forEach((bin) => {
    const col = document.createElement("div");
    col.className = "sum-col";

    const count = document.createElement("div");
    count.className = "sum-count";
    count.textContent = bin.count;

    const pctLabel = document.createElement("div");
    pctLabel.className = "sum-pct";
    pctLabel.textContent = `${((bin.count / total) * 100).toFixed(1)}%`;

    const bar = document.createElement("div");
    bar.className = "sum-bar";
    if (bin.count === max) bar.classList.add("sum-peak");
    const pct = (bin.count / max) * 100;
    bar.style.height = `${Math.max(pct, 2)}%`;
    bar.title = `${bin.min}~${bin.max}: ${bin.count}회 (${((bin.count / total) * 100).toFixed(1)}%)`;

    const label = document.createElement("div");
    label.className = "sum-label";
    label.textContent = `${bin.min}`;

    col.appendChild(count);
    col.appendChild(pctLabel);
    col.appendChild(bar);
    col.appendChild(label);
    container.appendChild(col);
  });
}

function renderOddEvenChart(stats) {
  renderHBarDist("odd-even-chart", stats.oddCountDist, (i) => `홀${i} 짝${6 - i}`);
}

function renderSumChart(stats) {
  renderBinBarChart("sum-chart", stats.sumBins);
}

function renderLastDigitChart(stats) {
  renderHBarDist("lastdigit-chart", stats.lastDigitDist, (i) => `끝자리 ${i}`);
}

function renderBonusLists(stats) {
  const hotList = document.getElementById("bonus-hot-list");
  const coldList = document.getElementById("bonus-cold-list");
  hotList.innerHTML = "";
  coldList.innerHTML = "";
  stats.bonusHotNumbers.forEach((x) => hotList.appendChild(makeMiniItem(x.n, `${x.count}회`)));
  stats.bonusColdNumbers.forEach((x) => coldList.appendChild(makeMiniItem(x.n, `${x.count}회`)));
}

function renderPairList(stats) {
  const container = document.getElementById("pair-list");
  container.innerHTML = "";

  stats.topPairs.forEach((p, idx) => {
    const row = document.createElement("div");
    row.className = "pair-row";

    const rank = document.createElement("span");
    rank.className = "pair-rank";
    rank.textContent = String(idx + 1);

    const balls = document.createElement("div");
    balls.className = "pair-balls";
    balls.appendChild(makeBall(p.a));
    balls.appendChild(makeBall(p.b));

    const count = document.createElement("span");
    count.className = "pair-count";
    count.textContent = `${p.count}회 동시 출현`;

    row.appendChild(rank);
    row.appendChild(balls);
    row.appendChild(count);
    container.appendChild(row);
  });
}

function renderCombinationTraits(stats) {
  const withPct = ((stats.consecutivePairCount.withConsecutive / stats.totalDraws) * 100).toFixed(1);
  document.getElementById("consecutive-stat").textContent =
    `연속번호가 1쌍 이상 포함된 회차: 전체의 ${withPct}% (${stats.consecutivePairCount.withConsecutive.toLocaleString()} / ${stats.totalDraws.toLocaleString()}회)`;
  renderHBarDist("ac-chart", stats.acDist, (i) => (i === 10 ? "AC 10+" : `AC ${i}`));

  const streakCounts = [stats.streakDist.none, stats.streakDist.two, stats.streakDist.threePlus];
  renderHBarDist("streak-chart", streakCounts, (i) => ["연속 없음", "2연속", "3연속 이상"][i]);
}

function renderPrimeMultipleCharts(stats) {
  renderHBarDist("prime-chart", stats.primeCountDist, (i) => `소수 ${i}개`);
  renderHBarDist("multiple3-chart", stats.multiple3Dist, (i) => `${i}개`);
  renderHBarDist("multiple5-chart", stats.multiple5Dist, (i) => `${i}개`);
}

function renderSumStdDev(stats) {
  document.getElementById("sum-stddev-stat").textContent =
    `평균 합계 ${stats.avgSum.toFixed(1)} · 표준편차 ${stats.sumStdDev.toFixed(1)} (숫자가 작을수록 합계가 평균 근처에 몰려있다는 뜻)`;
}

function renderTripleList(stats) {
  const container = document.getElementById("triple-list");
  container.innerHTML = "";

  stats.topTriples.forEach((t, idx) => {
    const row = document.createElement("div");
    row.className = "pair-row";

    const rank = document.createElement("span");
    rank.className = "pair-rank";
    rank.textContent = String(idx + 1);

    const balls = document.createElement("div");
    balls.className = "pair-balls";
    balls.appendChild(makeBall(t.a));
    balls.appendChild(makeBall(t.b));
    balls.appendChild(makeBall(t.c));

    const count = document.createElement("span");
    count.className = "pair-count";
    count.textContent = `${t.count}회 동시 출현`;

    row.appendChild(rank);
    row.appendChild(balls);
    row.appendChild(count);
    container.appendChild(row);
  });
}

function renderSeasonalLists(stats) {
  const container = document.getElementById("seasonal-lists");
  container.innerHTML = "";

  stats.seasonalHotNumbers.forEach((s) => {
    const wrap = document.createElement("div");
    const heading = document.createElement("h3");
    heading.textContent = `${s.season} TOP 5`;
    const list = document.createElement("div");
    list.className = "top-list";
    s.top.forEach((x) => list.appendChild(makeMiniItem(x.n, `${x.count}회`)));
    wrap.appendChild(heading);
    wrap.appendChild(list);
    container.appendChild(wrap);
  });
}

function renderReappearChart(stats) {
  renderBinBarChart("reappear-chart", stats.gapHistogram);
}

function renderPrevRepeatChart(stats) {
  renderHBarDist("prevrepeat-chart", stats.prevDrawRepeatDist, (i) => `${i}개 재출현`);
}

function renderTrendComparison(stats) {
  document.getElementById("trend-desc").textContent =
    `최근 ${stats.recentWindow}회와 전체 ${stats.totalDraws.toLocaleString()}회 기준 HOT 번호를 비교합니다.`;
  document.getElementById("trend-recent-title").textContent = `최근 ${stats.recentWindow}회 HOT TOP 10`;

  const allList = document.getElementById("trend-all-list");
  const recentList = document.getElementById("trend-recent-list");
  allList.innerHTML = "";
  recentList.innerHTML = "";
  stats.hotNumbers.forEach((x) => allList.appendChild(makeMiniItem(x.n, `${x.count}회`)));
  stats.recentHotNumbers.forEach((x) => recentList.appendChild(makeMiniItem(x.n, `${x.count}회`)));
}

function renderZoneChart(stats) {
  const container = document.getElementById("zone-chart");
  container.innerHTML = "";
  const zoneLabels = stats.zoneRanges.map((r) => `${r[0]}-${r[1]}`);

  stats.zoneRanges.forEach((range, zi) => {
    const dist = stats.zoneCountDist[zi];
    const total = dist.reduce((a, b) => a + b, 0);
    const avg =
      dist.reduce((sum, cnt, numPerDraw) => sum + cnt * numPerDraw, 0) / total;

    const row = document.createElement("div");
    row.className = "zone-row";

    const label = document.createElement("div");
    label.className = "zone-label";
    label.textContent = zoneLabels[zi];

    const track = document.createElement("div");
    track.className = "zone-track";
    const bar = document.createElement("div");
    bar.className = "zone-fill";
    bar.style.width = `${(avg / 6) * 100}%`;
    track.appendChild(bar);

    const value = document.createElement("div");
    value.className = "zone-value";
    value.textContent = `평균 ${avg.toFixed(2)}개`;

    row.appendChild(label);
    row.appendChild(track);
    row.appendChild(value);
    container.appendChild(row);
  });
}

/* ---------- 검색결과 클릭률(SERP CTR) 개선용 최신 회차 반영 title/meta ---------- */
function renderSeoMeta(stats) {
  const no = stats.lastDraw.no;
  const date = stats.lastDraw.date;

  const title = `로또·연금복권 번호 생성기 - 로또 ${no}회 당첨번호 반영`;
  const description =
    `로또 6/45 ${no}회(${date}) 당첨번호까지 반영한 전 회차 통계로 로또와 연금복권720+ 번호를 추천합니다. ` +
    `홀짝, 합계, 출현 빈도 조건을 직접 정할 수 있는 무료 번호 생성기입니다.`;

  document.title = title;
  document.querySelector('meta[name="description"]')?.setAttribute("content", description);
  document.querySelector('meta[property="og:title"]')?.setAttribute("content", title);
  document.querySelector('meta[property="og:description"]')?.setAttribute("content", description);
  document.querySelector('meta[name="twitter:title"]')?.setAttribute("content", title);
  document.querySelector('meta[name="twitter:description"]')?.setAttribute("content", description);
}

/* ---------- 초기화 ---------- */
function init() {
  const stats = computeStats(LOTTO_DATA);
  const config = loadConfig();

  renderSeoMeta(stats);
  initGameSwitcher();
  initTabs();
  initAdvancedToggle();
  initInfoTooltips();

  renderTrustLine(stats);
  initLottoRoundResults(stats);
  setupLuckyStoreMapLazyInit("game-lotto", {
    mapId: "lucky-store-map",
    listId: "lucky-store-list",
    sidoSelectId: "lucky-store-sido-select",
    citySelectId: "lucky-store-city-select",
    moreBtnId: "lucky-store-more-btn",
    hintId: "lucky-store-hint",
    game: "lotto",
    gameName: "로또",
    gameFlag: "l",
    sortSelectId: "lucky-store-sort",
    searchId: "lucky-store-search",
    openOnlyId: "lucky-store-open-only",
    detailId: "lucky-store-detail",
    summaryId: "lucky-store-summary",
    expandBtnId: "lucky-store-expand",
    lastNo: stats.lastDraw.no,
    drawDate: (no) => (LOTTO_DATA[no - 1] && LOTTO_DATA[no - 1].no === no ? LOTTO_DATA[no - 1].date : ""),
  });
  renderFreqChart(stats);
  renderOddEvenChart(stats);
  renderSumChart(stats);
  renderZoneChart(stats);
  renderLastDigitChart(stats);
  renderSumStdDev(stats);
  renderPrimeMultipleCharts(stats);
  renderBonusLists(stats);
  renderPairList(stats);
  renderCombinationTraits(stats);
  renderTripleList(stats);
  renderSeasonalLists(stats);
  renderReappearChart(stats);
  renderPrevRepeatChart(stats);
  renderTrendComparison(stats);

  const onConfigChange = () => {
    saveConfig(config);
    renderActiveConfigSummary(config);
  };

  initConfigPanel(stats, config, onConfigChange);
  renderActiveConfigSummary(config);

  const doGenerate1 = setupGeneratePanel({
    btnId: "generate-btn",
    containerId: "generated-sets",
    copyAllBtnId: "copy-all-btn",
    warningId: "generate-warning",
    stats,
    config,
  });
  setupGeneratePanel({
    btnId: "generate-btn-2",
    containerId: "generated-sets-2",
    copyAllBtnId: "copy-all-btn-2",
    warningId: "generate-warning-2",
    stats,
    config,
  });

  doGenerate1();
}

document.addEventListener("DOMContentLoaded", init);
