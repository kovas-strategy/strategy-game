/* ============================================
   전략상황실: 차가운 머리, 뜨거운 마음
   UI Renderer & App Controller
   ============================================ */

'use strict';

// ======= GLOBAL STATE =======
const state = {
  engine: null,
  currentScreen: 'setup', // setup | round | reveal | final
  revealResults: null,
  controllerOpen: false,
  selectedTeamForEdit: null,
};

// ======= HELPERS =======
const $ = (sel, ctx = document) => ctx.querySelector(sel);
const $$ = (sel, ctx = document) => [...ctx.querySelectorAll(sel)];
const el = (tag, cls, html) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (html !== undefined) e.innerHTML = html;
  return e;
};

function metricLabel(key) {
  const map = { cash: '현금', growth: '성장', trust: '신뢰', risk: '리스크' };
  return map[key] || key;
}

function metricIcon(key) {
  const map = { cash: '💰', growth: '📈', trust: '🤝', risk: '⚠️' };
  return map[key] || '•';
}

function metricClass(key) {
  return key; // matches CSS .cash, .growth, .trust, .risk
}

function deltaSign(n) {
  if (n > 0) return `+${n}`;
  if (n < 0) return `${n}`;
  return '0';
}

function deltaClass(metric, delta) {
  if (metric === 'risk') return delta > 0 ? 'down' : delta < 0 ? 'up' : 'same';
  return delta > 0 ? 'up' : delta < 0 ? 'down' : 'same';
}

function effectTagClass(metric, delta) {
  if (metric === 'risk') return delta > 0 ? 'negative' : 'positive';
  return delta > 0 ? 'positive' : 'negative';
}

function showScreen(name) {
  $$('.screen').forEach(s => s.classList.add('hidden'));
  const s = $(`#screen-${name}`);
  if (s) {
    s.classList.remove('hidden');
    s.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  state.currentScreen = name;
  updateHeader();
  updateProgressBar();
}

function updateHeader() {
  const engine = state.engine;
  const headerRound = $('#header-round-info');
  if (!engine || engine.phase === 'setup') {
    if (headerRound) headerRound.classList.add('hidden');
    return;
  }
  if (headerRound) {
    headerRound.classList.remove('hidden');
    const badge = headerRound.querySelector('.round-badge');
    if (badge) {
      if (engine.currentRound >= 1 && engine.currentRound <= 5) {
        badge.textContent = `ROUND ${engine.currentRound} / 5`;
      } else {
        badge.textContent = '최종 결과';
      }
    }
  }
}

function updateProgressBar() {
  const engine = state.engine;
  const container = $('#progress-container');
  if (!container) return;
  if (!engine || engine.phase === 'setup') {
    container.classList.add('hidden');
    return;
  }
  container.classList.remove('hidden');
  const round = Math.min(engine.currentRound, 5);
  const pct = (round / 5) * 100;
  const fill = container.querySelector('.progress-fill');
  if (fill) fill.style.width = `${pct}%`;
  const label = container.querySelector('.progress-current');
  if (label) label.textContent = `Round ${round}`;
  // Step dots
  $$('.step-dot', container).forEach((dot, i) => {
    dot.classList.remove('active', 'done');
    if (i + 1 < round) dot.classList.add('done');
    else if (i + 1 === round) dot.classList.add('active');
  });
}

// ======= CONFETTI =======
function launchConfetti() {
  const container = document.createElement('div');
  container.className = 'confetti-container';
  document.body.appendChild(container);
  const colors = ['#c9952a', '#f0b429', '#3a7bd5', '#2ecc71', '#e8543a', '#ffffff'];
  for (let i = 0; i < 80; i++) {
    const piece = document.createElement('div');
    piece.className = 'confetti-piece';
    piece.style.cssText = `
      left: ${Math.random() * 100}%;
      width: ${6 + Math.random() * 6}px;
      height: ${10 + Math.random() * 8}px;
      background: ${colors[Math.floor(Math.random() * colors.length)]};
      animation-duration: ${2 + Math.random() * 2}s;
      animation-delay: ${Math.random() * 0.8}s;
    `;
    container.appendChild(piece);
  }
  setTimeout(() => container.remove(), 4000);
}

// ======= SCORE ANIMATION =======
function animateScore(el, newVal, metric) {
  const oldVal = parseInt(el.textContent) || 0;
  if (oldVal === newVal) return;
  el.textContent = newVal;
  const cls = metric === 'risk'
    ? (newVal > oldVal ? 'flash-down' : 'flash-up')
    : (newVal > oldVal ? 'flash-up' : 'flash-down');
  el.classList.remove('flash-up', 'flash-down');
  void el.offsetWidth;
  el.classList.add(cls);
  setTimeout(() => el.classList.remove('flash-up', 'flash-down'), 700);
}

// ======================================================
// SCREEN 1: SETUP
// ======================================================
function renderSetupScreen() {
  const screen = $('#screen-setup');
  if (!screen) return;

  let teamCount = 3;

  screen.innerHTML = `
    <div class="screen">
      <div class="start-hero">
        <div class="hero-badge">
          <i class="fas fa-chess-king"></i>
          전략기획 OJT 게임
        </div>
        <h1>전략상황실<br><span style="color: var(--gold-light)">차가운 머리, 뜨거운 마음</span></h1>
        <p class="subtitle">당신의 전략적 의사결정이 기업의 운명을 결정합니다</p>

        <div style="margin-bottom: 12px; font-size: 13px; color: var(--gray-400); font-weight: 600; letter-spacing: 0.5px; text-transform: uppercase;">시작 지표</div>
        <div class="initial-metrics">
          <div class="metric-card cash">
            <div class="metric-icon">💰</div>
            <div class="metric-value">8</div>
            <div class="metric-label">현금</div>
          </div>
          <div class="metric-card growth">
            <div class="metric-icon">📈</div>
            <div class="metric-value">5</div>
            <div class="metric-label">성장</div>
          </div>
          <div class="metric-card trust">
            <div class="metric-icon">🤝</div>
            <div class="metric-value">6</div>
            <div class="metric-label">신뢰</div>
          </div>
          <div class="metric-card risk">
            <div class="metric-icon">⚠️</div>
            <div class="metric-value">2</div>
            <div class="metric-label">리스크</div>
          </div>
        </div>
      </div>

      <div class="setup-section">
        <div class="card">
          <div class="card-title">팀 구성</div>

          <div class="team-count-label">참여 팀 수</div>
          <div class="team-count-selector" id="team-count-selector">
            ${[2,3,4,5].map(n => `
              <button class="team-count-btn ${n === 3 ? 'selected' : ''}" data-count="${n}">
                ${n}<br><span style="font-size: 11px; font-weight: 400; color: inherit; opacity: 0.7">팀</span>
              </button>
            `).join('')}
          </div>

          <div id="teams-grid" class="teams-grid"></div>

          <button class="btn btn-primary btn-lg btn-full" id="btn-start-game" style="margin-top: 8px;">
            <i class="fas fa-play"></i>
            게임 시작
          </button>
        </div>

        <div class="card mt-16" style="background: rgba(0,87,184,0.08); border-color: rgba(0,87,184,0.2);">
          <div class="card-title">게임 개요</div>
          <div style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; font-size: 12px; color: var(--gray-400); line-height: 1.6;">
            <div>
              <div style="font-weight: 700; color: var(--white); margin-bottom: 4px;"><i class="fas fa-calendar-alt" style="color: var(--accent-light);"></i> 5라운드</div>
              각 라운드는 실제 기업 의사결정 상황을 반영합니다
            </div>
            <div>
              <div style="font-weight: 700; color: var(--white); margin-bottom: 4px;"><i class="fas fa-flag" style="color: var(--gold-light);"></i> 플래그 시스템</div>
              선택이 누적되어 이후 라운드에 영향을 미칩니다
            </div>
            <div>
              <div style="font-weight: 700; color: var(--white); margin-bottom: 4px;"><i class="fas fa-trophy" style="color: #4ade80;"></i> 기업가치 경쟁</div>
              현금+성장+신뢰-리스크+플래그 보너스로 최종 순위 결정
            </div>
          </div>
        </div>
      </div>
    </div>
  `;

  // Team count buttons
  $$('#team-count-selector .team-count-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      $$('#team-count-selector .team-count-btn').forEach(b => b.classList.remove('selected'));
      btn.classList.add('selected');
      teamCount = parseInt(btn.dataset.count);
      renderTeamInputs(teamCount);
    });
  });

  renderTeamInputs(teamCount);

  $('#btn-start-game').addEventListener('click', () => {
    const inputs = $$('#teams-grid input');
    const names = inputs.map(inp => inp.value.trim() || inp.placeholder);
    startGame(names);
  });
}

function renderTeamInputs(count) {
  const grid = $('#teams-grid');
  if (!grid) return;
  const defaultNames = ['알파팀', '베타팀', '감마팀', '델타팀', '입실론팀'];
  grid.innerHTML = '';
  for (let i = 0; i < count; i++) {
    const grp = el('div', 'team-input-group');
    grp.innerHTML = `
      <label>
        <span class="team-color-dot" style="background: ${TEAM_COLORS[i]}"></span>
        팀 ${i + 1} 이름
      </label>
      <input type="text" placeholder="${defaultNames[i]}" maxlength="12" />
    `;
    grid.appendChild(grp);
  }
}

function startGame(teamNames) {
  state.engine = new GameEngine();
  state.engine.initTeams(teamNames);
  state.engine.startRound(1);
  renderRoundScreen();
  showScreen('round');
}

// ======================================================
// SCREEN 2: ROUND
// ======================================================
function renderRoundScreen() {
  const engine = state.engine;
  const roundData = engine.getCurrentRoundData();
  if (!roundData) return;

  const screen = $('#screen-round');
  if (!screen) return;

  // Check which choices are disabled per team (using first team's flags for display)
  // Each team has independent flag state

  screen.innerHTML = `
    <div class="screen">
      <!-- Round Header -->
      <div class="round-header">
        <div class="round-tag">
          <i class="fas fa-circle" style="font-size: 7px;"></i>
          ROUND ${roundData.round} / 5
        </div>
        <div class="round-title">${roundData.title}</div>
        <div class="round-subtitle">${roundData.subtitle}</div>
      </div>

      <!-- Situation -->
      <div class="situation-card">
        <div class="sit-label"><i class="fas fa-briefcase"></i> 상황 설명</div>
        <p>${roundData.situation.replace(/\n/g, '<br>')}</p>
      </div>

      <!-- Flag Alert (if applicable) -->
      ${renderFlagAlertHTML(roundData)}

      <!-- Choices Reference -->
      <div class="choices-section">
        <h3><i class="fas fa-list-ul"></i> 선택지 — 각 팀이 독립적으로 선택하세요</h3>
        <div class="choices-grid" id="choices-grid">
          ${roundData.choices.map(c => renderChoiceCardHTML(c, roundData.round)).join('')}
        </div>
      </div>

      <!-- Teams Selection -->
      <div class="card mb-24">
        <div class="card-title">팀별 선택 현황</div>
        <div class="teams-selection-grid" id="teams-selection-grid">
          ${engine.teams.map(t => renderTeamSelectionRowHTML(t, roundData)).join('')}
        </div>
      </div>

      <!-- Action Button -->
      <div style="display: flex; justify-content: center; gap: 16px; flex-wrap: wrap;">
        <button class="btn btn-gold btn-lg" id="btn-show-results" disabled>
          <i class="fas fa-eye"></i>
          결과 보기
        </button>
      </div>
    </div>
  `;

  // Bind team choice buttons
  bindTeamChoiceButtons(roundData);

  // Update results button
  updateResultsButton();
}

function renderFlagAlertHTML(roundData) {
  if (!roundData.flagAlert) return '';
  // Check if any team has the relevant flag
  const engine = state.engine;
  const anyTeamHasFlag = engine.teams.some(t => t.flags.includes(roundData.flagAlert.condition));
  if (!anyTeamHasFlag) return '';
  return `
    <div class="flag-alert">
      <span class="flag-icon">🚩</span>
      <div class="flag-text">${roundData.flagAlert.text}</div>
    </div>
  `;
}

function renderChoiceCardHTML(choice, roundNum) {
  const effects = choice.effects || choice.baseEffects || [];
  const effectTags = effects.map(e => `
    <span class="effect-tag ${effectTagClass(e.metric, e.delta)}">
      ${metricIcon(e.metric)} ${metricLabel(e.metric)} ${deltaSign(e.delta)}
    </span>
  `).join('');

  const flagTags = (choice.gainFlags || []).map(f => `
    <span class="effect-tag flag" title="${FLAGS[f]?.desc || ''}">🚩 ${FLAGS[f]?.name || f}</span>
  `).join('');

  return `
    <div class="choice-card" data-choice="${choice.key}">
      <div class="choice-letter">${choice.key}</div>
      <div class="choice-text">${choice.text}</div>
      ${choice.desc ? `<div class="choice-desc">${choice.desc}</div>` : ''}
      <div class="choice-effects">
        ${effectTags}
        ${flagTags}
      </div>
    </div>
  `;
}

function renderTeamSelectionRowHTML(team, roundData) {
  const engine = state.engine;
  const chosen = engine.roundChoices[team.id];
  const isDone = chosen !== undefined;

  // Build mini flags display
  const flagsMini = team.flags.length > 0
    ? `<div class="team-flags-mini">
        ${team.flags.slice(0, 4).map(f => `
          <span class="team-flag-mini-chip ${FLAGS[f]?.type || 'neutral'}" title="${FLAGS[f]?.desc || ''}">
            ${FLAGS[f]?.name || f}
          </span>
        `).join('')}
        ${team.flags.length > 4 ? `<span class="team-flag-mini-chip neutral">+${team.flags.length - 4}</span>` : ''}
      </div>`
    : '';

  // Mini scores
  const m = team.metrics;
  const scoresMini = `
    <div class="score-mini-bar" style="margin-top: 4px;">
      <span class="score-mini-item cash-mini">💰${m.cash}</span>
      <span class="score-mini-item growth-mini">📈${m.growth}</span>
      <span class="score-mini-item trust-mini">🤝${m.trust}</span>
      <span class="score-mini-item risk-mini">⚠️${m.risk}</span>
    </div>
  `;

  return `
    <div class="team-selection-row ${isDone ? 'done' : ''}" id="team-row-${team.id}">
      <div class="team-color-bar" style="background: ${team.color}"></div>
      <div class="team-name-cell" style="flex: 0 0 auto; min-width: 140px;">
        <div class="t-name">${team.name}</div>
        <div class="t-status" style="font-size: 10px;">${isDone ? `✓ ${chosen} 선택` : '선택 대기 중'}</div>
        ${scoresMini}
        ${flagsMini}
      </div>
      <div class="team-choice-display" style="flex: 1; gap: 12px;">
        <div class="choice-bubble" style="display: flex; gap: 6px; flex-wrap: wrap;">
          ${roundData.choices.map(c => {
            const isDisabled = c.disabled(team.flags);
            const isActive = chosen === c.key;
            return `<button
              class="choice-chip ${isActive ? 'active' : ''} ${isDisabled ? 'disabled-chip' : ''}"
              data-team="${team.id}"
              data-choice="${c.key}"
              ${isDisabled ? 'disabled title="플래그로 인해 선택 불가"' : `title="${c.text}"`}
            >${c.key}</button>`;
          }).join('')}
        </div>
        <div style="margin-left: auto; flex-shrink: 0;">
          ${isDone
            ? `<span class="done-badge"><i class="fas fa-check"></i> 완료</span>`
            : `<span class="waiting-badge"><span class="pulse-dot"></span> 대기 중</span>`
          }
        </div>
      </div>
    </div>
  `;
}

function bindTeamChoiceButtons(roundData) {
  // Use event delegation on the container to avoid duplicate bindings
  const grid = $('#teams-selection-grid');
  if (!grid) return;

  // Remove old listener by replacing with clone
  const newGrid = grid.cloneNode(true);
  grid.parentNode.replaceChild(newGrid, grid);

  newGrid.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-team][data-choice]');
    if (!btn || btn.disabled) return;

    const teamId = parseInt(btn.dataset.team);
    const choiceKey = btn.dataset.choice;
    const engine = state.engine;
    const team = engine.getTeamById(teamId);
    if (!team) return;

    // Check disabled
    const choiceDef = roundData.choices.find(c => c.key === choiceKey);
    if (choiceDef && choiceDef.disabled(team.flags)) return;

    engine.setTeamChoice(teamId, choiceKey);

    // Update only the changed row (find by id inside newGrid)
    const row = newGrid.querySelector(`#team-row-${teamId}`);
    if (row) {
      const tempDiv = document.createElement('div');
      tempDiv.innerHTML = renderTeamSelectionRowHTML(team, roundData);
      const newRow = tempDiv.firstElementChild;
      row.replaceWith(newRow);
    }

    updateResultsButton();
  });
}

function updateResultsButton() {
  const engine = state.engine;
  const btn = $('#btn-show-results');
  if (!btn) return;
  const allDone = engine.allTeamsChosen();
  btn.disabled = !allDone;

  // Always re-attach using clone to avoid duplicate listeners
  const newBtn = btn.cloneNode(true);
  btn.parentNode.replaceChild(newBtn, btn);
  if (allDone) {
    newBtn.addEventListener('click', showReveal, { once: true });
  }
}

// ======================================================
// SCREEN 3: REVEAL
// ======================================================
function showReveal() {
  const engine = state.engine;
  // Store pre-apply metrics for animation
  const preMetrics = {};
  engine.teams.forEach(t => { preMetrics[t.id] = { ...t.metrics }; });

  // Apply results
  const results = engine.applyRoundResults();
  state.revealResults = results;

  renderRevealScreen(results, preMetrics);
  showScreen('reveal');
}

function renderRevealScreen(results, preMetrics) {
  const engine = state.engine;
  const screen = $('#screen-reveal');
  if (!screen) return;

  const roundData = ROUNDS[engine.currentRound - 1];

  screen.innerHTML = `
    <div class="screen">
      <div class="round-header">
        <div class="round-tag"><i class="fas fa-eye"></i> ROUND ${engine.currentRound} 결과</div>
        <div class="round-title">각 팀의 선택 공개</div>
        <div class="round-subtitle">모든 팀의 의사결정이 동시에 공개됩니다</div>
      </div>

      <!-- Team Reveal Cards -->
      <div class="reveal-grid" id="reveal-grid">
        ${results.map((r, i) => renderRevealCardHTML(r, i)).join('')}
      </div>

      <!-- Scoreboard -->
      <div class="card mb-24">
        <div class="card-title"><i class="fas fa-table"></i> 현재 점수판</div>
        ${renderScoreboardHTML()}
      </div>

      <!-- Action -->
      <div style="display: flex; justify-content: center; gap: 16px; flex-wrap: wrap;">
        ${engine.currentRound < 5
          ? `<button class="btn btn-primary btn-lg" id="btn-next-round">
              <i class="fas fa-arrow-right"></i>
              Round ${engine.currentRound + 1} 시작
            </button>`
          : `<button class="btn btn-gold btn-lg" id="btn-final-result">
              <i class="fas fa-trophy"></i>
              최종 결과 보기
            </button>`
        }
      </div>
    </div>
  `;

  // Animate score reveals with delay
  setTimeout(() => {
    $$('[data-score-anim]').forEach(el => {
      const teamId = parseInt(el.dataset.teamId);
      const metric = el.dataset.metric;
      const newVal = parseInt(el.dataset.newVal);
      const pre = preMetrics[teamId];
      if (pre) animateScore(el, newVal, metric);
    });
  }, 600);

  // Bind next round button
  const nextBtn = $('#btn-next-round');
  if (nextBtn) {
    nextBtn.addEventListener('click', () => {
      engine.startRound(engine.currentRound + 1);
      renderRoundScreen();
      showScreen('round');
    });
  }

  const finalBtn = $('#btn-final-result');
  if (finalBtn) {
    finalBtn.addEventListener('click', () => {
      showFinalScreen();
    });
  }
}

function renderRevealCardHTML(result, index) {
  const { team, choice, choiceDef, effects, flagsGained } = result;
  const delay = index * 0.12;

  // Summarize net effects per metric
  const netEffects = {};
  effects.forEach(e => {
    netEffects[e.metric] = (netEffects[e.metric] || 0) + e.delta;
  });

  const effectItems = Object.entries(netEffects).map(([metric, delta]) => `
    <div class="score-change-item ${deltaClass(metric, delta)}">
      ${metricIcon(metric)} ${metricLabel(metric)} ${deltaSign(delta)}
    </div>
  `).join('');

  const flagItems = flagsGained.map(f => `
    <span class="flag-chip ${FLAGS[f]?.type || 'neutral'}">
      🚩 ${FLAGS[f]?.name || f}
    </span>
  `).join('');

  return `
    <div class="reveal-card" style="animation-delay: ${delay}s;">
      <div class="rc-team">
        <div class="team-dot" style="background: ${team.color}; width: 10px; height: 10px; border-radius: 50%;"></div>
        <div class="team-name">${team.name}</div>
      </div>
      <div class="rc-choice-big" style="color: ${team.color}">${choice}</div>
      <div class="rc-choice-text">${choiceDef?.text || ''}</div>
      <div style="margin-bottom: 10px;">
        <div style="font-size: 10px; color: var(--gray-400); font-weight: 700; letter-spacing: 0.5px; text-transform: uppercase; margin-bottom: 6px;">지표 변동</div>
        <div class="score-changes">${effectItems || '<span style="font-size:12px;color:var(--gray-600)">변동 없음</span>'}</div>
      </div>
      ${flagsGained.length > 0 ? `
        <div>
          <div style="font-size: 10px; color: var(--gray-400); font-weight: 700; letter-spacing: 0.5px; text-transform: uppercase; margin-bottom: 6px;">획득 플래그</div>
          <div class="flags-list">${flagItems}</div>
        </div>
      ` : ''}
    </div>
  `;
}

function renderScoreboardHTML() {
  const engine = state.engine;
  const rows = engine.teams.map(team => {
    const { cash, growth, trust, risk } = team.metrics;
    const total = cash + growth + trust - risk;
    return `
      <div class="scoreboard-row">
        <div class="sb-team-name">
          <span style="width:8px;height:8px;border-radius:50%;background:${team.color};display:inline-block;flex-shrink:0;"></span>
          ${team.name}
        </div>
        <div class="sb-metric cash" data-score-anim data-team-id="${team.id}" data-metric="cash" data-new-val="${cash}">${cash}</div>
        <div class="sb-metric growth" data-score-anim data-team-id="${team.id}" data-metric="growth" data-new-val="${growth}">${growth}</div>
        <div class="sb-metric trust" data-score-anim data-team-id="${team.id}" data-metric="trust" data-new-val="${trust}">${trust}</div>
        <div class="sb-metric risk" data-score-anim data-team-id="${team.id}" data-metric="risk" data-new-val="${risk}">${risk}</div>
        <div class="sb-metric total">${total}</div>
      </div>
    `;
  }).join('');

  return `
    <div class="scoreboard">
      <div class="scoreboard-header">
        <div>팀</div>
        <div style="text-align:center">💰 현금</div>
        <div style="text-align:center">📈 성장</div>
        <div style="text-align:center">🤝 신뢰</div>
        <div style="text-align:center">⚠️ 리스크</div>
        <div style="text-align:center">합계</div>
      </div>
      ${rows}
    </div>
  `;
}

// ======================================================
// SCREEN 4: FINAL
// ======================================================
function showFinalScreen() {
  const engine = state.engine;
  engine.phase = 'final';
  engine.currentRound = 6;

  const finalScores = engine.computeFinalScores();
  renderFinalScreen(finalScores);
  showScreen('final');
  setTimeout(launchConfetti, 500);
  updateHeader();
  updateProgressBar();
}

function renderFinalScreen(finalScores) {
  const screen = $('#screen-final');
  if (!screen) return;
  const winner = finalScores[0];

  screen.innerHTML = `
    <div class="screen">
      <!-- Winner Banner -->
      <div class="winner-banner">
        <div class="winner-crown">👑</div>
        <div class="winner-label">최종 우승</div>
        <div class="winner-name">${winner.team.name}</div>
        <div class="winner-value">기업가치 <span>${winner.total}점</span></div>
        <div style="margin-top: 12px; font-size: 13px; color: var(--gray-400);">
          ${winner.companyType.label} 
          <span class="rank-type ${winner.companyType.key}" style="margin-left: 8px;">${winner.companyType.label}</span>
        </div>
      </div>

      <!-- Final Rankings -->
      <div class="card mb-24">
        <div class="card-title"><i class="fas fa-medal"></i> 최종 순위</div>
        ${renderFinalRankingsHTML(finalScores)}
      </div>

      <!-- Journey Summary -->
      <div class="card mb-24">
        <div class="card-title"><i class="fas fa-route"></i> 1년의 여정 요약</div>
        <div class="journey-cards">
          ${finalScores.map(fs => renderJourneyCardHTML(fs)).join('')}
        </div>
      </div>

      <!-- Score Breakdown -->
      <div class="card mb-24">
        <div class="card-title"><i class="fas fa-calculator"></i> 점수 상세 분석</div>
        <div style="display: grid; grid-template-columns: repeat(auto-fill, minmax(300px, 1fr)); gap: 16px;">
          ${finalScores.map(fs => renderScoreBreakdownHTML(fs)).join('')}
        </div>
      </div>

      <!-- Restart -->
      <div style="text-align: center; padding: 24px 0 40px;">
        <button class="btn btn-secondary btn-lg" id="btn-restart">
          <i class="fas fa-redo"></i>
          새 게임 시작
        </button>
      </div>
    </div>
  `;

  $('#btn-restart')?.addEventListener('click', () => {
    state.engine = null;
    state.revealResults = null;
    renderSetupScreen();
    showScreen('setup');
    updateHeader();
    updateProgressBar();
  });
}

function renderFinalRankingsHTML(finalScores) {
  const medals = ['🥇', '🥈', '🥉'];
  return `
    <div class="final-rankings">
      ${finalScores.map((fs, i) => {
        const { team, base, flagBonus, total, companyType } = fs;
        const { cash, growth, trust, risk } = team.metrics;
        const rankClass = i < 3 ? `rank-${i+1}` : '';
        return `
          <div class="rank-card ${rankClass}">
            <div class="rank-num">${medals[i] || i + 1}</div>
            <div class="rank-team-name">
              <span style="width:10px;height:10px;border-radius:50%;background:${team.color};display:inline-block;"></span>
              ${team.name}
            </div>
            <div class="rank-metric cash">
              <div class="rm-label">현금</div>
              <div class="rm-val">${cash}</div>
            </div>
            <div class="rank-metric growth">
              <div class="rm-label">성장</div>
              <div class="rm-val">${growth}</div>
            </div>
            <div class="rank-metric trust">
              <div class="rm-label">신뢰</div>
              <div class="rm-val">${trust}</div>
            </div>
            <div class="rank-metric risk">
              <div class="rm-label">리스크</div>
              <div class="rm-val">${risk}</div>
            </div>
            <div class="rank-metric rank-total">
              <div class="rm-label">기업가치</div>
              <div class="rm-val">${total}</div>
            </div>
            <div>
              <span class="rank-type ${companyType.key}">${companyType.label}</span>
              ${flagBonus !== 0 ? `<div style="font-size: 11px; color: ${flagBonus > 0 ? '#4ade80' : '#f87171'}; margin-top: 4px; font-weight: 700;">${flagBonus > 0 ? '+' : ''}${flagBonus} 플래그</div>` : ''}
            </div>
          </div>
        `;
      }).join('')}
    </div>
  `;
}

function renderJourneyCardHTML(fs) {
  const { team, companyType } = fs;
  const steps = team.history.map((h, i) => {
    const rdData = ROUNDS[i];
    return `
      <div class="journey-step">
        <span class="step-round">R${h.round}</span>
        <span class="step-content">
          <strong>${rdData?.title || ''}</strong> — 
          <span style="color: ${team.color}; font-weight: 700;">${h.choice}</span>
          ${h.choice ? `: ${rdData?.choices.find(c => c.key === h.choice)?.text?.substring(0, 40) || ''}...` : ''}
          ${h.flagsGained.length > 0 ? `<br><span style="color: var(--gold-light); font-size: 10px;">🚩 ${h.flagsGained.map(f => FLAGS[f]?.name || f).join(', ')}</span>` : ''}
        </span>
      </div>
    `;
  }).join('');

  const currentFlags = team.flags.map(f => `
    <span class="flag-chip ${FLAGS[f]?.type || 'neutral'}">${FLAGS[f]?.name || f}</span>
  `).join('');

  return `
    <div class="journey-card">
      <div class="jc-header">
        <div class="jc-dot" style="background: ${team.color}"></div>
        <div class="jc-title">${team.name}</div>
        <div class="jc-type">
          <span class="rank-type ${companyType.key}">${companyType.label}</span>
        </div>
      </div>
      <div class="journey-steps">${steps}</div>
      ${team.flags.length > 0 ? `
        <div style="margin-top: 12px; padding-top: 12px; border-top: 1px solid rgba(255,255,255,0.07);">
          <div style="font-size: 10px; color: var(--gray-400); font-weight: 700; letter-spacing: 0.5px; text-transform: uppercase; margin-bottom: 6px;">최종 보유 플래그</div>
          <div class="flags-list">${currentFlags}</div>
        </div>
      ` : ''}
    </div>
  `;
}

function renderScoreBreakdownHTML(fs) {
  const { team, base, flagBonus, bonusDetails, total } = fs;
  const { cash, growth, trust, risk } = team.metrics;

  const detailRows = bonusDetails.map(d => `
    <div class="bonus-row">
      <span class="br-name">🚩 ${d.flagName}</span>
      <span class="br-val ${d.effect > 0 ? 'pos' : 'neg'}">${d.effect > 0 ? '+' : ''}${d.effect}</span>
    </div>
  `).join('');

  return `
    <div style="background: var(--navy-dark); border: 1px solid rgba(255,255,255,0.07); border-radius: var(--radius-md); padding: 16px;">
      <div style="display: flex; align-items: center; gap: 8px; margin-bottom: 14px; padding-bottom: 10px; border-bottom: 1px solid rgba(255,255,255,0.07);">
        <span style="width:10px;height:10px;border-radius:50%;background:${team.color};display:inline-block;"></span>
        <span style="font-size: 14px; font-weight: 700;">${team.name}</span>
      </div>
      <div class="bonus-row">
        <span class="br-name">💰 현금</span>
        <span class="br-val" style="color: var(--gold-light);">${cash}</span>
      </div>
      <div class="bonus-row">
        <span class="br-name">📈 성장</span>
        <span class="br-val" style="color: #4ade80;">${growth}</span>
      </div>
      <div class="bonus-row">
        <span class="br-name">🤝 신뢰</span>
        <span class="br-val" style="color: #60a5fa;">${trust}</span>
      </div>
      <div class="bonus-row">
        <span class="br-name">⚠️ 리스크 (차감)</span>
        <span class="br-val" style="color: #f87171;">-${risk}</span>
      </div>
      <div class="bonus-row" style="border-top: 1px solid rgba(255,255,255,0.1); padding-top: 8px; margin-top: 4px;">
        <span class="br-name" style="font-weight: 700; color: var(--white);">기본 점수</span>
        <span class="br-val" style="color: var(--white); font-size: 15px;">${base}</span>
      </div>
      ${detailRows}
      ${bonusDetails.length > 0 ? `
        <div class="bonus-row" style="border-top: 1px dashed rgba(255,255,255,0.1); padding-top: 8px; margin-top: 4px;">
          <span class="br-name" style="color: var(--white);">플래그 보너스/패널티</span>
          <span class="br-val ${flagBonus >= 0 ? 'pos' : 'neg'}">${flagBonus >= 0 ? '+' : ''}${flagBonus}</span>
        </div>
      ` : ''}
      <div class="bonus-row" style="border-top: 2px solid rgba(255,255,255,0.15); padding-top: 10px; margin-top: 6px;">
        <span class="br-name" style="font-weight: 800; color: var(--white); font-size: 14px;">최종 기업가치</span>
        <span class="br-val" style="color: var(--gold-light); font-size: 20px; font-weight: 900;">${total}</span>
      </div>
    </div>
  `;
}

// ======================================================
// CONTROLLER PANEL
// ======================================================
function renderControllerPanel() {
  const panel = $('#controller-panel');
  if (!panel) return;

  const engine = state.engine;
  if (!engine || engine.phase === 'setup') {
    panel.querySelector('.cp-body').innerHTML = `
      <div style="color: var(--gray-600); font-size: 13px; text-align: center; padding: 20px 0;">
        게임 시작 후 이용 가능합니다
      </div>
    `;
    return;
  }

  const roundData = engine.getCurrentRoundData();

  panel.querySelector('.cp-body').innerHTML = `
    <!-- Round Status -->
    <div class="cp-section">
      <div class="cp-section-title">현재 상태</div>
      <div style="font-size: 13px; color: var(--white); font-weight: 600; margin-bottom: 4px;">
        ${engine.currentRound <= 5 ? `Round ${engine.currentRound}` : '최종 결과'}
        <span style="font-size: 11px; color: var(--gray-400); font-weight: 400; margin-left: 6px;">${engine.phase}</span>
      </div>
      ${roundData ? `<div style="font-size: 12px; color: var(--gray-400);">${roundData.title}</div>` : ''}
    </div>

    <!-- Team Choices -->
    ${engine.phase === 'round' ? `
      <div class="cp-section">
        <div class="cp-section-title">팀별 선택 현황</div>
        ${engine.teams.map(t => {
          const c = engine.roundChoices[t.id];
          return `
            <div class="cp-team-row">
              <span class="cp-team-name" style="color: ${t.color}">● ${t.name}</span>
              <span class="cp-team-choice ${c ? '' : 'none'}">${c ? `선택: ${c}` : '미선택'}</span>
            </div>
          `;
        }).join('')}
      </div>
    ` : ''}

    <!-- Scores Overview -->
    <div class="cp-section">
      <div class="cp-section-title">현재 점수</div>
      ${engine.teams.map(t => {
        const { cash, growth, trust, risk } = t.metrics;
        return `
          <div style="margin-bottom: 10px;">
            <div style="font-size: 12px; font-weight: 700; color: ${t.color}; margin-bottom: 4px;">● ${t.name}</div>
            <div style="display: grid; grid-template-columns: repeat(4,1fr); gap: 4px; font-size: 11px; text-align: center;">
              <div style="background: rgba(255,255,255,0.05); border-radius: 4px; padding: 4px 2px;">
                <div style="color: var(--gold-light); font-weight: 700;">${cash}</div>
                <div style="color: var(--gray-600);">현금</div>
              </div>
              <div style="background: rgba(255,255,255,0.05); border-radius: 4px; padding: 4px 2px;">
                <div style="color: #4ade80; font-weight: 700;">${growth}</div>
                <div style="color: var(--gray-600);">성장</div>
              </div>
              <div style="background: rgba(255,255,255,0.05); border-radius: 4px; padding: 4px 2px;">
                <div style="color: #60a5fa; font-weight: 700;">${trust}</div>
                <div style="color: var(--gray-600);">신뢰</div>
              </div>
              <div style="background: rgba(255,255,255,0.05); border-radius: 4px; padding: 4px 2px;">
                <div style="color: #f87171; font-weight: 700;">${risk}</div>
                <div style="color: var(--gray-600);">리스크</div>
              </div>
            </div>
          </div>
        `;
      }).join('')}
    </div>

    <!-- Score Edit -->
    <div class="cp-section">
      <div class="cp-section-title">점수 수정</div>
      <select class="cp-select" id="cp-edit-team-select">
        <option value="">팀 선택...</option>
        ${engine.teams.map(t => `<option value="${t.id}">${t.name}</option>`).join('')}
      </select>
      <div id="cp-score-edit-area"></div>
    </div>

    <!-- Manual Control -->
    <div class="cp-section">
      <div class="cp-section-title">수동 진행</div>
      <div style="display: flex; flex-direction: column; gap: 8px;">
        ${engine.phase === 'round' ? `
          <button class="btn btn-secondary btn-sm" id="cp-force-reveal">
            <i class="fas fa-fast-forward"></i> 강제 결과 공개
          </button>
        ` : ''}
        ${engine.phase === 'reveal' && engine.currentRound < 5 ? `
          <button class="btn btn-secondary btn-sm" id="cp-next-round-btn">
            <i class="fas fa-arrow-right"></i> 다음 라운드
          </button>
        ` : ''}
        ${engine.phase === 'reveal' && engine.currentRound === 5 ? `
          <button class="btn btn-gold btn-sm" id="cp-final-btn">
            <i class="fas fa-trophy"></i> 최종 결과로
          </button>
        ` : ''}
      </div>
    </div>
  `;

  // Bind score edit
  $('#cp-edit-team-select')?.addEventListener('change', (e) => {
    const teamId = parseInt(e.target.value);
    const area = $('#cp-score-edit-area');
    if (isNaN(teamId) || !area) { if(area) area.innerHTML = ''; return; }
    const team = engine.getTeamById(teamId);
    if (!team) return;
    area.innerHTML = `
      <div class="score-edit-grid">
        ${['cash', 'growth', 'trust', 'risk'].map(m => `
          <div class="score-edit-item">
            <label>${metricIcon(m)} ${metricLabel(m)}</label>
            <input type="number" data-metric="${m}" value="${team.metrics[m]}" min="0" max="30"/>
          </div>
        `).join('')}
      </div>
      <button class="btn btn-secondary btn-sm btn-full" style="margin-top: 8px;" id="cp-apply-score">적용</button>
    `;
    $('#cp-apply-score')?.addEventListener('click', () => {
      $$('[data-metric]', area).forEach(inp => {
        const metric = inp.dataset.metric;
        team.metrics[metric] = Math.max(0, parseInt(inp.value) || 0);
      });
      // Re-render current screen scoreboard if in reveal
      if (engine.phase === 'reveal') {
        const sb = $('.scoreboard');
        if (sb) sb.outerHTML = renderScoreboardHTML();
      }
      renderControllerPanel();
    });
  });

  // Force reveal
  $('#cp-force-reveal')?.addEventListener('click', () => {
    // Auto-assign random choices for teams that haven't chosen
    const roundData = engine.getCurrentRoundData();
    if (!roundData) return;
    engine.teams.forEach(t => {
      if (engine.roundChoices[t.id] === undefined) {
        const available = roundData.choices.filter(c => !c.disabled(t.flags));
        const pick = available[Math.floor(Math.random() * available.length)];
        if (pick) engine.setTeamChoice(t.id, pick.key);
      }
    });
    showReveal();
    renderControllerPanel();
  });

  // Next round from controller
  $('#cp-next-round-btn')?.addEventListener('click', () => {
    engine.startRound(engine.currentRound + 1);
    renderRoundScreen();
    showScreen('round');
    renderControllerPanel();
  });

  // Final from controller
  $('#cp-final-btn')?.addEventListener('click', () => {
    showFinalScreen();
    renderControllerPanel();
  });
}

// ======================================================
// INIT
// ======================================================
document.addEventListener('DOMContentLoaded', () => {
  // Controller toggle
  const toggleBtn = $('#controller-toggle');
  const panel = $('#controller-panel');
  if (toggleBtn && panel) {
    toggleBtn.addEventListener('click', () => {
      state.controllerOpen = !state.controllerOpen;
      panel.classList.toggle('open', state.controllerOpen);
      toggleBtn.innerHTML = state.controllerOpen
        ? '<i class="fas fa-times"></i>'
        : '<i class="fas fa-sliders-h"></i>';
      if (state.controllerOpen) renderControllerPanel();
    });
    $('#cp-close-btn')?.addEventListener('click', () => {
      state.controllerOpen = false;
      panel.classList.remove('open');
      toggleBtn.innerHTML = '<i class="fas fa-sliders-h"></i>';
    });
  }

  // Init setup screen
  renderSetupScreen();
  showScreen('setup');
});
