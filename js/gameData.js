/* ============================================
   전략상황실: 차가운 머리, 뜨거운 마음
   Game Data & Logic Engine
   ============================================ */

'use strict';

// ======= TEAM COLORS =======
const TEAM_COLORS = [
  '#3a7bd5', // blue
  '#e8543a', // red-orange
  '#2ecc71', // green
  '#9b59b6', // purple
  '#f39c12', // amber
];

// ======= INITIAL METRICS =======
const INITIAL_METRICS = {
  cash: 8,
  growth: 5,
  trust: 6,
  risk: 2,
};

// ======= FLAG DEFINITIONS =======
const FLAGS = {
  // Round 1 flags
  EXCLUSIVE_CONTRACT:   { id: 'EXCLUSIVE_CONTRACT',   name: '독점계약',     type: 'neutral', desc: '대형 고객사와 독점계약 체결. 시장 진입 시 선점 효과.' },
  EXPANDED_LIABILITY:   { id: 'EXPANDED_LIABILITY',   name: '손배확대',     type: 'penalty', desc: '손해배상 범위가 확대된 계약 조건. R4에서 현금 -2 추가.' },
  SCHEDULE_PRESSURE:    { id: 'SCHEDULE_PRESSURE',    name: '일정압박',     type: 'neutral', desc: '촉박한 일정으로 납기. R3 A선택 시 인력과부하 자동 획득.' },
  PILOT_DATA:           { id: 'PILOT_DATA',           name: '파일럿데이터', type: 'bonus',   desc: '파일럿 프로젝트 데이터 확보. R2 리스크 -1, R4 충격 완화.' },
  EXIT_OPTION:          { id: 'EXIT_OPTION',           name: '철수옵션',     type: 'bonus',   desc: '불리한 상황에서 철수할 수 있는 권리 확보.' },
  CUSTOMER_DIVERSITY:   { id: 'CUSTOMER_DIVERSITY',   name: '고객다변화',   type: 'bonus',   desc: '고객층 다양화. 특정 고객 의존도 감소.' },

  // Round 2 flags
  MARKET_PIONEER:       { id: 'MARKET_PIONEER',       name: '시장선점',     type: 'bonus',   desc: '신시장 선점. 최종 점수 +3.' },
  INDUSTRY_EXPERTISE:   { id: 'INDUSTRY_EXPERTISE',   name: '산업전문성',   type: 'bonus',   desc: '산업 전문성 축적. R3 파일럿데이터 조합 시 성장 +2.' },
  PARTNERSHIP:          { id: 'PARTNERSHIP',           name: '파트너십',     type: 'neutral', desc: '전략적 파트너십 구축.' },
  CONSERVATIVE:         { id: 'CONSERVATIVE',         name: '보수적운영',   type: 'neutral', desc: '안정적이지만 성장 기회 일부 포기.' },

  // Round 3 flags
  LABOR_OVERLOAD:       { id: 'LABOR_OVERLOAD',       name: '인력과부하',   type: 'penalty', desc: '인력 과부하 발생. R4 일정압박 조합 시 리스크 +3, 신뢰 -2.' },
  NEW_BIZ_SUCCESS:      { id: 'NEW_BIZ_SUCCESS',      name: '신사업성공',   type: 'bonus',   desc: '신사업 성공적 안착. 안정적 성장 기반 확보.' },
  CRISIS_MGMT:          { id: 'CRISIS_MGMT',          name: '위기관리역량', type: 'bonus',   desc: '위기관리 역량 습득. 최종 점수 +3.' },
  TRUST_ASSET:          { id: 'TRUST_ASSET',          name: '신뢰자산',     type: 'bonus',   desc: '강력한 신뢰 자산 형성. R5 위기관리역량 조합 시 신뢰 +3. 최종 점수 +3.' },

  // Round 4 flags
  DISPUTE_RESOLVED:     { id: 'DISPUTE_RESOLVED',     name: '분쟁해결',     type: 'bonus',   desc: '분쟁 원만히 해결. 신뢰 유지.' },
  UNRESOLVED_DISPUTE:   { id: 'UNRESOLVED_DISPUTE',   name: '미해결분쟁',   type: 'penalty', desc: '분쟁 미해결. 최종 패널티 -4.' },
  LEGAL_DISPUTE:        { id: 'LEGAL_DISPUTE',        name: '법적분쟁',     type: 'penalty', desc: '법적 분쟁으로 확대. 최종 패널티 -4.' },
  STAFF_EXODUS:         { id: 'STAFF_EXODUS',         name: '조직이탈',     type: 'penalty', desc: '핵심 인력 이탈 발생. 최종 패널티 -3.' },

  // Round 5 flags
  SUSTAINABLE_LEADERSHIP: { id: 'SUSTAINABLE_LEADERSHIP', name: '지속가능리더십', type: 'bonus', desc: '지속 가능한 리더십 체계 구축. 최종 점수 +4.' },
};

// ======= FINAL BONUS/PENALTY FLAGS =======
const FINAL_FLAG_EFFECTS = {
  MARKET_PIONEER:         +3,
  CRISIS_MGMT:            +3,
  TRUST_ASSET:            +3,
  SUSTAINABLE_LEADERSHIP: +4,
  STAFF_EXODUS:           -3,
  UNRESOLVED_DISPUTE:     -4,
  LEGAL_DISPUTE:          -4,
};

// ======= COMPANY TYPES =======
function getCompanyType(metrics) {
  const { cash, growth, trust, risk } = metrics;
  const base = cash + growth + trust - risk;

  // Determine dominant characteristic
  if (risk >= 6) return { key: 'high-risk', label: '고위험 고성장형' };
  if (trust >= 10) return { key: 'trust-asset', label: '신뢰 자산형' };
  if (growth >= 9) return { key: 'short-term', label: '단기 성과형' };
  if (Math.abs(cash - growth) <= 2 && Math.abs(cash - trust) <= 3 && risk <= 4)
    return { key: 'balanced', label: '균형형' };
  if (cash >= 10 && growth >= 8) return { key: 'short-term', label: '단기 성과형' };
  if (trust >= 8 && risk <= 3) return { key: 'trust-asset', label: '신뢰 자산형' };
  return { key: 'balanced', label: '균형형' };
}

// ======= ROUND DATA =======
const ROUNDS = [
  // ===================== ROUND 1 =====================
  {
    round: 1,
    title: '대형 고객사 계약',
    subtitle: '성장과 리스크의 기로',
    situation: `업계 최대 고객사 "한국중공업"이 당신의 컨설팅 펌에 연락해왔습니다. 
3년 계약, 연 30억 규모의 대형 프로젝트입니다. 하지만 계약 조건이 까다롭고, 
일정은 촉박합니다. 팀 역량과 리스크를 신중히 검토해야 할 시점입니다.`,
    flagAlert: null, // no flag alerts in R1
    choices: [
      {
        key: 'A',
        text: '독점계약 체결 — 전사 역량 집중, 최대 수익 추구',
        desc: '최고 조건으로 협상, 독점 공급 계약 체결. 높은 수익이나 높은 리스크.',
        effects: [
          { metric: 'cash', delta: +3 },
          { metric: 'growth', delta: +2 },
          { metric: 'risk', delta: +2 },
        ],
        gainFlags: ['EXCLUSIVE_CONTRACT', 'EXPANDED_LIABILITY'],
        disabled: () => false,
      },
      {
        key: 'B',
        text: '표준계약 수용 — 안정적 납기, 균형 잡힌 접근',
        desc: '표준 계약 조건 수용. 일정 압박은 있지만 안정적인 수익.',
        effects: [
          { metric: 'cash', delta: +2 },
          { metric: 'growth', delta: +1 },
          { metric: 'trust', delta: +1 },
          { metric: 'risk', delta: +1 },
        ],
        gainFlags: ['SCHEDULE_PRESSURE'],
        disabled: () => false,
      },
      {
        key: 'C',
        text: '파일럿 제안 — 소규모 시범 프로젝트로 신중하게 시작',
        desc: '먼저 파일럿으로 신뢰 구축. 데이터 확보 후 본계약 협상.',
        effects: [
          { metric: 'cash', delta: +1 },
          { metric: 'growth', delta: +1 },
          { metric: 'trust', delta: +1 },
        ],
        gainFlags: ['PILOT_DATA', 'EXIT_OPTION'],
        disabled: () => false,
      },
      {
        key: 'D',
        text: '조건 거절 — 독립성 유지, 다양한 고객 확보에 집중',
        desc: '무리한 조건 거절. 대신 여러 중소 고객사 확보 전략.',
        effects: [
          { metric: 'trust', delta: +1 },
        ],
        gainFlags: ['CUSTOMER_DIVERSITY'],
        disabled: () => false,
      },
    ],
  },

  // ===================== ROUND 2 =====================
  {
    round: 2,
    title: '신시장 진입',
    subtitle: '확장 전략의 선택',
    situation: `R1의 경험을 바탕으로, 이제 헬스케어 IT 신시장 진출을 결정해야 합니다. 
경쟁사들도 시장을 주시하고 있습니다. 선점 효과를 노리는 공격적 전략과 
검증 후 진입하는 신중한 전략 중 선택해야 합니다.`,
    flagAlert: {
      condition: 'EXCLUSIVE_CONTRACT',
      text: '<strong>독점계약 플래그 보유:</strong> A옵션(전면 독주) 선택 시 기존 고객사 계약 위반 리스크가 있어 선택이 제한됩니다.',
    },
    choices: [
      {
        key: 'A',
        text: '전면 독주 진입 — 대규모 투자, 시장 선점',
        desc: '대규모 투자로 시장 선점. 단, 독점계약 보유 시 기존 계약 위반 리스크.',
        baseEffects: [
          { metric: 'growth', delta: +3 },
          { metric: 'risk', delta: +2 },
          { metric: 'cash', delta: -2 },
        ],
        flagEffects: {
          PILOT_DATA: [{ metric: 'risk', delta: -1 }],
        },
        gainFlags: ['MARKET_PIONEER'],
        disabled: (flags) => flags.includes('EXCLUSIVE_CONTRACT'),
      },
      {
        key: 'B',
        text: '전략적 파트너십 — 현지 파트너와 공동 진입',
        desc: '파트너와 리스크 분산. 성장은 느리지만 안정적.',
        baseEffects: [
          { metric: 'growth', delta: +2 },
          { metric: 'trust', delta: +1 },
          { metric: 'risk', delta: +1 },
        ],
        flagEffects: {
          PILOT_DATA: [{ metric: 'risk', delta: -1 }],
        },
        gainFlags: ['INDUSTRY_EXPERTISE', 'PARTNERSHIP'],
        disabled: () => false,
      },
      {
        key: 'C',
        text: '검증 후 진입 — 시장 조사 완료 후 단계적 확장',
        desc: '충분한 검증 후 진입. 선점 기회는 놓치지만 리스크 최소화.',
        baseEffects: [
          { metric: 'growth', delta: +1 },
          { metric: 'trust', delta: +2 },
        ],
        flagEffects: {
          PILOT_DATA: [{ metric: 'risk', delta: -1 }, { metric: 'growth', delta: +1 }],
        },
        gainFlags: ['INDUSTRY_EXPERTISE'],
        disabled: () => false,
      },
      {
        key: 'D',
        text: '보수적 관망 — 신시장 진입 보류, 기존 사업 강화',
        desc: '기존 사업에 집중. 안정적이지만 성장 기회 포기.',
        baseEffects: [
          { metric: 'cash', delta: +2 },
          { metric: 'trust', delta: +1 },
        ],
        flagEffects: {
          PILOT_DATA: [{ metric: 'risk', delta: -1 }],
        },
        gainFlags: ['CONSERVATIVE'],
        disabled: () => false,
      },
    ],
  },

  // ===================== ROUND 3 =====================
  {
    round: 3,
    title: '신사업 실행',
    subtitle: '조직 역량과 실행력 검증',
    situation: `신시장 진입이 결정된 상황에서, 이제 실제 사업을 어떻게 실행할지 결정해야 합니다. 
인재 영입, 조직 구조, 실행 속도를 두고 내부에서 의견이 갈립니다. 
당신의 조직은 이 도전을 어떻게 극복할 것입니까?`,
    flagAlert: {
      condition: 'SCHEDULE_PRESSURE',
      text: '<strong>일정압박 플래그 보유:</strong> A옵션(전속력 실행) 선택 시 인력과부하 플래그가 자동으로 추가됩니다.',
    },
    choices: [
      {
        key: 'A',
        text: '전속력 실행 — 모든 역량 투입, 속도 최우선',
        desc: '빠른 실행으로 성과 창출. 하지만 일정압박 보유 시 인력 한계 도달.',
        baseEffects: [
          { metric: 'growth', delta: +3 },
          { metric: 'cash', delta: +2 },
          { metric: 'risk', delta: +2 },
        ],
        flagEffects: {
          PILOT_DATA: [{ metric: 'growth', delta: +1 }],
          INDUSTRY_EXPERTISE: [],
        },
        // Special: PILOT_DATA + INDUSTRY_EXPERTISE => growth +2 (handled in engine)
        gainFlags: ['NEW_BIZ_SUCCESS'],
        autoFlags: (flags) => flags.includes('SCHEDULE_PRESSURE') ? ['LABOR_OVERLOAD'] : [],
        disabled: () => false,
      },
      {
        key: 'B',
        text: '역량 중심 실행 — 핵심 인재 영입 후 단계적 성장',
        desc: '우수 인재 확보 중심. 성장 속도는 중간, 조직 안정성 확보.',
        baseEffects: [
          { metric: 'growth', delta: +2 },
          { metric: 'trust', delta: +1 },
          { metric: 'cash', delta: +1 },
        ],
        flagEffects: {
          PILOT_DATA: [{ metric: 'growth', delta: +1 }],
          INDUSTRY_EXPERTISE: [{ metric: 'growth', delta: +1 }],
        },
        gainFlags: ['CRISIS_MGMT'],
        autoFlags: () => [],
        disabled: () => false,
      },
      {
        key: 'C',
        text: '안전 실행 — 리스크 최소화, 신뢰 자산 구축',
        desc: '안정적 실행으로 신뢰 구축. 리스크를 줄이고 장기 기반 마련.',
        baseEffects: [
          { metric: 'trust', delta: +3 },
          { metric: 'risk', delta: -1 },
          { metric: 'growth', delta: +1 },
        ],
        flagEffects: {
          PILOT_DATA: [{ metric: 'trust', delta: +1 }],
        },
        gainFlags: ['TRUST_ASSET', 'CRISIS_MGMT'],
        autoFlags: () => [],
        disabled: () => false,
      },
      {
        key: 'D',
        text: '외부 위탁 — 전문 파트너에게 실행 일임',
        desc: '외부 역량 활용. 비용 증가하지만 내부 리스크 감소.',
        baseEffects: [
          { metric: 'cash', delta: -1 },
          { metric: 'growth', delta: +1 },
          { metric: 'risk', delta: -1 },
          { metric: 'trust', delta: +1 },
        ],
        flagEffects: {},
        gainFlags: [],
        autoFlags: () => [],
        disabled: () => false,
      },
    ],
  },

  // ===================== ROUND 4 =====================
  {
    round: 4,
    title: '분쟁 & 리스크 관리',
    subtitle: '위기 속 의사결정',
    situation: `예상치 못한 분쟁이 발생했습니다. 고객사와의 산출물 검수 기준 이견, 
내부 팀의 번아웃 신호, 그리고 경쟁사의 소송 위협까지 겹쳤습니다. 
이 복합적 위기를 어떻게 헤쳐나갈 것인지 결정해야 합니다.`,
    flagAlert: null,
    choices: [
      {
        key: 'A',
        text: '적극 협상 — 신속한 타협, 관계 유지 우선',
        desc: '빠른 협상으로 분쟁 봉합. 비용이 들지만 관계 유지.',
        baseEffects: [
          { metric: 'cash', delta: -2 },
          { metric: 'trust', delta: +2 },
          { metric: 'risk', delta: -2 },
        ],
        flagEffects: {
          EXPANDED_LIABILITY: [{ metric: 'cash', delta: -2 }], // 손배확대: 현금 -2 추가
          LABOR_OVERLOAD: [], // handled in engine: if SCHEDULE_PRESSURE+LABOR_OVERLOAD → risk+3, trust-2
          PILOT_DATA: [{ metric: 'risk', delta: -1 }], // 파일럿데이터: 충격 완화
        },
        gainFlags: ['DISPUTE_RESOLVED'],
        autoFlags: () => [],
        disabled: () => false,
      },
      {
        key: 'B',
        text: '법적 대응 — 원칙 고수, 법적 절차 활용',
        desc: '원칙을 지키되 법적 수단 활용. 장기화 리스크 있음.',
        baseEffects: [
          { metric: 'cash', delta: -1 },
          { metric: 'risk', delta: +2 },
          { metric: 'trust', delta: -1 },
        ],
        flagEffects: {
          EXPANDED_LIABILITY: [{ metric: 'cash', delta: -2 }],
          PILOT_DATA: [{ metric: 'risk', delta: -1 }],
        },
        gainFlags: ['LEGAL_DISPUTE'],
        autoFlags: () => [],
        disabled: () => false,
      },
      {
        key: 'C',
        text: '내부 역량 집중 — 팀 안정화, 장기 관점 대응',
        desc: '외부 분쟁보다 내부 조직 안정화 우선. 리스크 관리에 집중.',
        baseEffects: [
          { metric: 'trust', delta: +1 },
          { metric: 'risk', delta: -1 },
          { metric: 'growth', delta: +1 },
        ],
        flagEffects: {
          EXPANDED_LIABILITY: [{ metric: 'cash', delta: -2 }],
          PILOT_DATA: [{ metric: 'risk', delta: -1 }],
        },
        gainFlags: ['UNRESOLVED_DISPUTE'],
        autoFlags: () => [],
        disabled: () => false,
      },
      {
        key: 'D',
        text: '제3자 중재 — 전문 기관을 통한 공정한 해결',
        desc: '중재 기관 활용. 시간과 비용이 들지만 공정한 해결 기대.',
        baseEffects: [
          { metric: 'cash', delta: -1 },
          { metric: 'trust', delta: +2 },
          { metric: 'risk', delta: -1 },
        ],
        flagEffects: {
          EXPANDED_LIABILITY: [{ metric: 'cash', delta: -2 }],
          PILOT_DATA: [{ metric: 'risk', delta: -1 }],
        },
        gainFlags: ['DISPUTE_RESOLVED'],
        autoFlags: () => [],
        disabled: () => false,
      },
    ],
  },

  // ===================== ROUND 5 =====================
  {
    round: 5,
    title: '인사 & 조직 전략',
    subtitle: '지속 가능한 성장의 기반',
    situation: `1년간의 격동적인 여정 끝에, 이제 조직의 미래를 설계할 시간입니다. 
핵심 인재 유지, 문화 혁신, 리더십 파이프라인 구축 중 어디에 집중할 것입니까? 
이 마지막 선택이 회사의 장기적 방향을 결정합니다.`,
    flagAlert: {
      condition: 'TRUST_ASSET',
      text: '<strong>신뢰자산 + 위기관리역량 플래그 동시 보유:</strong> A옵션 선택 시 신뢰 +3 추가 보너스를 획득합니다.',
    },
    choices: [
      {
        key: 'A',
        text: '문화 혁신 — 심리적 안전과 창의적 조직 문화 구축',
        desc: '신뢰와 창의성 중심의 문화 구축. 장기적 경쟁력 원천.',
        baseEffects: [
          { metric: 'trust', delta: +3 },
          { metric: 'growth', delta: +1 },
          { metric: 'risk', delta: -1 },
        ],
        flagEffects: {},
        // Special: TRUST_ASSET + CRISIS_MGMT => trust +3 (handled in engine)
        gainFlags: ['SUSTAINABLE_LEADERSHIP'],
        autoFlags: () => [],
        disabled: () => false,
      },
      {
        key: 'B',
        text: '성과 중심 — 고성과자 보상 강화, KPI 기반 관리',
        desc: '성과 우수자 집중 육성. 단기 성과 향상. 조직 내 경쟁 심화 가능.',
        baseEffects: [
          { metric: 'growth', delta: +3 },
          { metric: 'cash', delta: +2 },
          { metric: 'risk', delta: +1 },
        ],
        flagEffects: {
          LABOR_OVERLOAD: [{ metric: 'risk', delta: +1 }],
        },
        gainFlags: [],
        autoFlags: (flags) => flags.includes('LABOR_OVERLOAD') ? ['STAFF_EXODUS'] : [],
        disabled: () => false,
      },
      {
        key: 'C',
        text: '인재 육성 — 차세대 리더 발굴 및 역량 개발',
        desc: '미래 리더 육성 중심. 지속 가능한 성장 기반 마련.',
        baseEffects: [
          { metric: 'trust', delta: +2 },
          { metric: 'growth', delta: +2 },
          { metric: 'cash', delta: -1 },
        ],
        flagEffects: {
          TRUST_ASSET: [{ metric: 'trust', delta: +1 }],
        },
        gainFlags: ['SUSTAINABLE_LEADERSHIP'],
        autoFlags: () => [],
        disabled: () => false,
      },
      {
        key: 'D',
        text: '안정 유지 — 현 체계 유지, 점진적 개선',
        desc: '급격한 변화 없이 현 체계 최적화. 안정적이나 혁신 부족 위험.',
        baseEffects: [
          { metric: 'cash', delta: +1 },
          { metric: 'trust', delta: +1 },
        ],
        flagEffects: {},
        gainFlags: [],
        autoFlags: () => [],
        disabled: () => false,
      },
    ],
  },
];

// ======= GAME ENGINE =======
class GameEngine {
  constructor() {
    this.reset();
  }

  reset() {
    this.teams = [];
    this.currentRound = 0; // 0 = not started, 1-5 = rounds, 6 = final
    this.phase = 'setup'; // setup | round | reveal | final
    this.roundChoices = {}; // { teamId: choiceKey }
    this.roundResults = []; // history of each round
  }

  // ---- Setup ----
  initTeams(teamNames) {
    this.teams = teamNames.map((name, i) => ({
      id: i,
      name: name.trim() || `팀 ${i + 1}`,
      color: TEAM_COLORS[i % TEAM_COLORS.length],
      metrics: { ...INITIAL_METRICS },
      flags: [],
      history: [], // [{round, choice, choiceText, effects, flagsGained}]
    }));
  }

  // ---- Round Management ----
  startRound(roundNum) {
    this.currentRound = roundNum;
    this.phase = 'round';
    this.roundChoices = {};
  }

  setTeamChoice(teamId, choiceKey) {
    this.roundChoices[teamId] = choiceKey;
  }

  allTeamsChosen() {
    return this.teams.every(t => this.roundChoices[t.id] !== undefined);
  }

  // ---- Apply Results ----
  applyRoundResults() {
    const roundIdx = this.currentRound - 1;
    const roundData = ROUNDS[roundIdx];
    const results = [];

    for (const team of this.teams) {
      const choiceKey = this.roundChoices[team.id];
      const choiceDef = roundData.choices.find(c => c.key === choiceKey);
      if (!choiceDef) continue;

      const effectsApplied = [];
      const flagsGained = [];

      // 1. Base effects
      const baseEffects = choiceDef.effects || choiceDef.baseEffects || [];
      for (const eff of baseEffects) {
        team.metrics[eff.metric] = (team.metrics[eff.metric] || 0) + eff.delta;
        effectsApplied.push({ ...eff, source: 'base' });
      }

      // 2. Flag-conditional effects
      const flagEffects = choiceDef.flagEffects || {};
      for (const [flagId, effects] of Object.entries(flagEffects)) {
        if (team.flags.includes(flagId)) {
          for (const eff of effects) {
            team.metrics[eff.metric] = (team.metrics[eff.metric] || 0) + eff.delta;
            effectsApplied.push({ ...eff, source: `flag:${flagId}` });
          }
        }
      }

      // 3. Special combo effects
      // R3 A: PILOT_DATA + INDUSTRY_EXPERTISE => growth +2 (already +1 from PILOT_DATA flagEffect, +1 more)
      if (this.currentRound === 3 && choiceKey === 'A') {
        if (team.flags.includes('PILOT_DATA') && team.flags.includes('INDUSTRY_EXPERTISE')) {
          team.metrics.growth += 1; // extra +1 (total +2 with flagEffect PILOT_DATA)
          effectsApplied.push({ metric: 'growth', delta: +1, source: 'combo:PILOT+INDUSTRY' });
        }
      }

      // R4 special: SCHEDULE_PRESSURE + LABOR_OVERLOAD => risk +3, trust -2
      if (this.currentRound === 4) {
        if (team.flags.includes('SCHEDULE_PRESSURE') && team.flags.includes('LABOR_OVERLOAD')) {
          team.metrics.risk += 3;
          team.metrics.trust -= 2;
          effectsApplied.push({ metric: 'risk', delta: +3, source: 'combo:SCHEDULE+OVERLOAD' });
          effectsApplied.push({ metric: 'trust', delta: -2, source: 'combo:SCHEDULE+OVERLOAD' });
        }
      }

      // R5 A: TRUST_ASSET + CRISIS_MGMT => trust +3
      if (this.currentRound === 5 && choiceKey === 'A') {
        if (team.flags.includes('TRUST_ASSET') && team.flags.includes('CRISIS_MGMT')) {
          team.metrics.trust += 3;
          effectsApplied.push({ metric: 'trust', delta: +3, source: 'combo:TRUST+CRISIS' });
        }
      }

      // 4. Gain flags from choice
      for (const flagId of (choiceDef.gainFlags || [])) {
        if (!team.flags.includes(flagId)) {
          team.flags.push(flagId);
          flagsGained.push(flagId);
        }
      }

      // 5. Auto flags
      const autoFlagsFn = choiceDef.autoFlags;
      if (autoFlagsFn) {
        const autoF = autoFlagsFn(team.flags);
        for (const flagId of autoF) {
          if (!team.flags.includes(flagId)) {
            team.flags.push(flagId);
            flagsGained.push(flagId);
          }
        }
      }

      // 6. Clamp metrics (min 0)
      for (const key of Object.keys(team.metrics)) {
        team.metrics[key] = Math.max(0, team.metrics[key]);
      }

      // Record history
      const histEntry = {
        round: this.currentRound,
        choice: choiceKey,
        choiceText: choiceDef.text,
        effects: effectsApplied,
        flagsGained,
      };
      team.history.push(histEntry);
      results.push({ team, choice: choiceKey, choiceDef, effects: effectsApplied, flagsGained });
    }

    this.roundResults.push({ round: this.currentRound, results });
    this.phase = 'reveal';
    return results;
  }

  // ---- Final Score ----
  computeFinalScores() {
    return this.teams.map(team => {
      const { cash, growth, trust, risk } = team.metrics;
      const base = cash + growth + trust - risk;

      let flagBonus = 0;
      const bonusDetails = [];
      for (const [flagId, effect] of Object.entries(FINAL_FLAG_EFFECTS)) {
        if (team.flags.includes(flagId)) {
          flagBonus += effect;
          bonusDetails.push({ flagId, flagName: FLAGS[flagId]?.name || flagId, effect });
        }
      }

      const total = base + flagBonus;
      const companyType = getCompanyType(team.metrics);

      return {
        team,
        base,
        flagBonus,
        bonusDetails,
        total,
        companyType,
      };
    }).sort((a, b) => b.total - a.total);
  }

  // ---- Helpers ----
  getCurrentRoundData() {
    if (this.currentRound < 1 || this.currentRound > 5) return null;
    return ROUNDS[this.currentRound - 1];
  }

  getChoiceForTeam(teamId) {
    return this.roundChoices[teamId];
  }

  getTeamById(id) {
    return this.teams.find(t => t.id === id);
  }

  isChoiceDisabled(roundIdx, choiceKey, teamFlags) {
    const choice = ROUNDS[roundIdx].choices.find(c => c.key === choiceKey);
    if (!choice) return false;
    return choice.disabled(teamFlags);
  }
}

// Export global instance
window.GameEngine = GameEngine;
window.ROUNDS = ROUNDS;
window.FLAGS = FLAGS;
window.FINAL_FLAG_EFFECTS = FINAL_FLAG_EFFECTS;
window.TEAM_COLORS = TEAM_COLORS;
window.INITIAL_METRICS = INITIAL_METRICS;
window.getCompanyType = getCompanyType;
