/* =====================================================
   StatLab Pro — script.js
   Real-Time Statistical Testing Engine
   ===================================================== */

'use strict';

// ─── State ────────────────────────────────────────────
let currentTest = 'one-sample-t';
let currentGroups = 1;
let currentChart = null;
let currentChartType = 'distribution';

// ─── Sample Datasets ──────────────────────────────────
const SAMPLES = {
  'exam-scores': {
    test: 'one-sample-t', groups: 1,
    h0: 'The mean exam score equals 75 (the national average)',
    h1: 'The mean exam score is different from 75',
    mu0: 75,
    data: [[82, 88, 74, 91, 69, 84, 78, 93, 65, 87, 80, 76, 90, 72, 85]]
  },
  'drug-vs-placebo': {
    test: 'two-sample-t', groups: 2,
    h0: 'Drug has no effect on blood pressure compared to placebo',
    h1: 'Drug significantly reduces blood pressure compared to placebo',
    data: [
      [120, 118, 130, 125, 122, 119, 128, 135, 121, 117, 126, 132],
      [130, 132, 145, 138, 140, 129, 135, 142, 137, 131, 144, 139]
    ]
  },
  'before-after': {
    test: 'paired-t', groups: 2,
    h0: 'Treatment has no effect (before = after)',
    h1: 'Treatment significantly changes the outcome',
    data: [
      [68, 72, 75, 70, 80, 65, 74, 78, 71, 69],
      [73, 78, 80, 74, 85, 70, 79, 83, 75, 74]
    ]
  },
  'three-groups': {
    test: 'anova', groups: 3,
    h0: 'All lab group means are equal (μ₁ = μ₂ = μ₃)',
    h1: 'At least one group mean is different',
    data: [
      [85, 82, 90, 88, 84, 87, 91, 83],
      [76, 80, 74, 78, 72, 75, 79, 71],
      [92, 88, 95, 90, 93, 87, 96, 89]
    ]
  },
  'chi-sq-data': {
    test: 'chi-square', groups: 2,
    h0: 'Gender and product preference are independent',
    h1: 'Gender and product preference are associated',
    data: [[45, 30], [25, 50]]
  },
  'skewed': {
    test: 'mann-whitney', groups: 2,
    h0: 'Distributions of Group A and Group B are equal',
    h1: 'Distributions of Group A and Group B differ',
    data: [
      [12, 1, 5, 3, 8, 120, 2, 9, 4, 7, 200, 15],
      [22, 30, 18, 25, 35, 20, 28, 33, 21, 27, 31, 24]
    ]
  }
};

// ─── DOM Elements ─────────────────────────────────────
const $ = id => document.getElementById(id);

// ─── Init ─────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  initTestGrid();
  initAlphaBtns();
  initDataTabs();
  initSampleBtns();
  initChartTabs();
  initCSVUpload();
  initVisualEffects();
  $('run-test-btn').addEventListener('click', runTest);
  $('data-group-1').addEventListener('input', () => updateDataStats(0));
  $('alpha-val').addEventListener('change', syncAlpha);
  $('tail-select').addEventListener('change', () => {});
});

// ─── Test Grid ────────────────────────────────────────
function initTestGrid() {
  document.querySelectorAll('.test-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.test-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      currentTest = btn.dataset.test;
      currentGroups = parseInt(btn.dataset.groups);
      updateDataInputs();
      updateExtraParams();
    });
  });
}

function updateDataInputs() {
  const container = $('data-inputs-container');
  container.innerHTML = '';
  const special = currentTest === 'chi-square';
  for (let i = 0; i < currentGroups; i++) {
    const label = currentGroups === 1 ? 'Sample Data' :
      special ? `Observed Row ${i + 1}` : `Group ${i + 1} Data`;
    const ph = special
      ? (i === 0 ? 'e.g. 45, 30 (observed counts in row 1)' : 'e.g. 25, 50 (observed counts in row 2)')
      : 'e.g. 23, 45, 67, 34, 56, 78';
    const div = document.createElement('div');
    div.className = 'data-group';
    div.innerHTML = `
      <label>${label} <span class="hint">(comma-separated)</span></label>
      <textarea id="data-group-${i + 1}" placeholder="${ph}"></textarea>
      <div class="data-stats" id="stats-group-${i + 1}"></div>
    `;
    container.appendChild(div);
    div.querySelector('textarea').addEventListener('input', () => updateDataStats(i));
  }
  if (typeof renderColumnSelectors === 'function' && window.parsedCSV) {
    renderColumnSelectors();
    analyzeAndSuggest();
  }
}

function updateExtraParams() {
  const zParams = $('extra-params');
  const mu0Param = $('mu0-param');
  if (currentTest === 'z-test') {
    zParams.classList.remove('hidden');
    mu0Param.classList.add('hidden');
  } else if (currentTest === 'one-sample-t' || currentTest === 'wilcoxon' || currentTest === 'shapiro') {
    zParams.classList.add('hidden');
    mu0Param.classList.remove('hidden');
  } else {
    zParams.classList.add('hidden');
    mu0Param.classList.add('hidden');
  }
}

// ─── Alpha Buttons ────────────────────────────────────
function initAlphaBtns() {
  document.querySelectorAll('.alpha-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.alpha-btn').forEach(b => b.classList.remove('selected'));
      btn.classList.add('selected');
      $('alpha-val').value = btn.dataset.alpha;
    });
  });
  // Select 0.05 by default
  const btn05 = document.querySelector('[data-alpha="0.05"]');
  if (btn05) {
    document.querySelectorAll('.alpha-btn').forEach(b => b.classList.remove('selected'));
    btn05.classList.add('selected');
  }
}

function syncAlpha() {
  document.querySelectorAll('.alpha-btn').forEach(b => b.classList.remove('selected'));
}

// ─── Data Tabs ────────────────────────────────────────
function initDataTabs() {
  $('tab-manual').addEventListener('click', () => switchDataTab('manual'));
  $('tab-csv').addEventListener('click', () => switchDataTab('csv'));
  $('tab-sample').addEventListener('click', () => switchDataTab('sample'));
}

function switchDataTab(tab) {
  $('tab-manual').classList.toggle('active', tab === 'manual');
  $('tab-csv').classList.toggle('active', tab === 'csv');
  $('tab-sample').classList.toggle('active', tab === 'sample');
  
  $('data-manual-panel').classList.toggle('hidden', tab !== 'manual');
  $('data-csv-panel').classList.toggle('hidden', tab !== 'csv');
  $('data-sample-panel').classList.toggle('hidden', tab !== 'sample');
}

// ─── Sample Buttons ───────────────────────────────────
function initSampleBtns() {
  document.querySelectorAll('.sample-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const key = btn.dataset.sample;
      const s = SAMPLES[key];
      if (!s) return;

      // Switch test
      document.querySelectorAll('.test-btn').forEach(b => {
        b.classList.toggle('active', b.dataset.test === s.test);
      });
      currentTest = s.test;
      currentGroups = s.groups;

      // Fill hypotheses
      if (s.h0) $('null-hypothesis').value = s.h0;
      if (s.h1) $('alt-hypothesis').value = s.h1;

      // Switch to manual and fill data
      switchDataTab('manual');
      updateDataInputs();
      updateExtraParams();

      s.data.forEach((grp, i) => {
        const el = $(`data-group-${i + 1}`);
        if (el) {
          el.value = grp.join(', ');
          updateDataStats(i);
        }
      });

      if (s.mu0 !== undefined) $('mu0').value = s.mu0;

      showToast(`✅ Sample data loaded: ${btn.textContent.trim()}`);
    });
  });
}

// ─── Chart Tabs ───────────────────────────────────────
function initChartTabs() {
  document.querySelectorAll('.chart-tab').forEach(tab => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('.chart-tab').forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      currentChartType = tab.dataset.chart;
      // Re-render chart with last result if available
      if (window._lastResult) {
        renderChart(window._lastResult, currentChartType);
      }
    });
  });
}

// ─── Live Stats Preview ───────────────────────────────
function updateDataStats(groupIdx) {
  const el = $(`data-group-${groupIdx + 1}`);
  const statsEl = $(`stats-group-${groupIdx + 1}`);
  if (!el || !statsEl) return;
  const data = parseData(el.value);
  if (data.length < 2) {
    statsEl.textContent = '';
    return;
  }
  const n = data.length;
  const mean = sMean(data);
  const sd = sStd(data);
  statsEl.textContent = `n=${n}  μ̄=${mean.toFixed(3)}  σ=${sd.toFixed(3)}  min=${Math.min(...data)}  max=${Math.max(...data)}`;
}

// ─── Parse Data ───────────────────────────────────────
function parseData(str) {
  return str.split(/[\s,;]+/).map(Number).filter(v => !isNaN(v) && v !== undefined);
}

// ─── Stats Helpers ────────────────────────────────────
function sMean(arr) { return arr.reduce((a, b) => a + b, 0) / arr.length; }
function sVariance(arr) {
  const m = sMean(arr);
  return arr.reduce((a, b) => a + (b - m) ** 2, 0) / (arr.length - 1);
}
function sStd(arr) { return Math.sqrt(sVariance(arr)); }
function sMedian(arr) {
  const s = [...arr].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
}
function sSkewness(arr) {
  const m = sMean(arr), s = sStd(arr), n = arr.length;
  return arr.reduce((a, b) => a + ((b - m) / s) ** 3, 0) * n / ((n - 1) * (n - 2));
}
function sKurtosis(arr) {
  const m = sMean(arr), s = sStd(arr), n = arr.length;
  const k4 = arr.reduce((a, b) => a + ((b - m) / s) ** 4, 0);
  return (n * (n + 1) / ((n - 1) * (n - 2) * (n - 3))) * k4 -
    3 * (n - 1) ** 2 / ((n - 2) * (n - 3));
}
function sQuantile(arr, p) {
  const s = [...arr].sort((a, b) => a - b);
  const i = p * (s.length - 1);
  const lo = Math.floor(i), hi = Math.ceil(i);
  return s[lo] + (s[hi] - s[lo]) * (i - lo);
}
function sCohenD(arr1, arr2) {
  const pooledSD = Math.sqrt((sVariance(arr1) + sVariance(arr2)) / 2);
  return Math.abs(sMean(arr1) - sMean(arr2)) / pooledSD;
}
function sPearsonsR(d, mu0) {
  return Math.abs(sMean(d) - mu0) / sStd(d);
}

// ─── jStat wrappers ───────────────────────────────────
function tDistPDF(x, df) { return jStat.studentt.pdf(x, df); }
function tDistCDF(x, df) { return jStat.studentt.cdf(x, df); }
function normalPDF(x, mu, sigma) { return jStat.normal.pdf(x, mu, sigma); }
function normalCDF(x, mu, sigma) { return jStat.normal.cdf(x, mu, sigma); }
function chiPDF(x, df) { return jStat.chisquare.pdf(x, df); }
function fPDF(x, d1, d2) { return jStat.centralF.pdf(x, d1, d2); }

// ─── Run Test ─────────────────────────────────────────
function runTest() {
  const btn = $('run-test-btn');
  btn.classList.add('loading');
  btn.querySelector('span:nth-child(2)').textContent = 'Running...';

  setTimeout(() => {
    try {
      const result = executeTest();
      window._lastResult = result;
      renderResults(result);
      showToast('✅ Analysis complete!');
    } catch (e) {
      showToast('❌ ' + (e.message || 'Error running test. Check your data.'));
      console.error(e);
    }
    btn.classList.remove('loading');
    btn.querySelector('span:nth-child(2)').textContent = 'Run Statistical Test';
  }, 300);
}

function executeTest() {
  const alpha = parseFloat($('alpha-val').value) || 0.05;
  const tail = $('tail-select').value;
  const h0 = $('null-hypothesis').value || 'Mean = hypothesized value';
  const h1 = $('alt-hypothesis').value || 'Mean ≠ hypothesized value';

  // Parse groups
  const groups = [];
  for (let i = 0; i < currentGroups; i++) {
    const el = $(`data-group-${i + 1}`);
    if (!el) continue;
    groups.push(parseData(el.value));
  }

  // Validate
  if (groups.length === 0 || groups[0].length === 0) {
    throw new Error('Please enter data for Group 1.');
  }
  if (currentGroups > 1 && (groups.length < 2 || groups[1].length === 0)) {
    throw new Error('Please enter data for Group 2.');
  }
  if (currentGroups > 2 && (groups.length < 3 || groups[2].length === 0)) {
    throw new Error('Please enter data for Group 3.');
  }

  switch (currentTest) {
    case 'one-sample-t': return oneSampleT(groups[0], alpha, tail, h0, h1);
    case 'two-sample-t': return twoSampleT(groups[0], groups[1], alpha, tail, h0, h1);
    case 'paired-t': return pairedT(groups[0], groups[1], alpha, tail, h0, h1);
    case 'z-test': return zTest(groups[0], alpha, tail, h0, h1);
    case 'chi-square': return chiSquareTest(groups, alpha, h0, h1);
    case 'anova': return anovaTest(groups, alpha, h0, h1);
    case 'mann-whitney': return mannWhitneyTest(groups[0], groups[1], alpha, tail, h0, h1);
    case 'wilcoxon': return wilcoxonTest(groups[0], alpha, tail, h0, h1);
    case 'f-test': return fVarianceTest(groups[0], groups[1], alpha, tail, h0, h1);
    case 'shapiro': return normalityTest(groups[0], alpha, h0, h1);
    default: throw new Error('Unknown test');
  }
}

// ─── Statistical Test Implementations ────────────────

function oneSampleT(data, alpha, tail, h0Text, h1Text) {
  const mu0 = parseFloat($('mu0').value) || 0;
  const n = data.length;
  if (n < 2) throw new Error('Need at least 2 observations');
  const mean = sMean(data);
  const sd = sStd(data);
  const se = sd / Math.sqrt(n);
  const t = (mean - mu0) / se;
  const df = n - 1;
  let pval;
  if (tail === 'two') pval = 2 * (1 - tDistCDF(Math.abs(t), df));
  else if (tail === 'left') pval = tDistCDF(t, df);
  else pval = 1 - tDistCDF(t, df);

  const critT = tail === 'two'
    ? jStat.studentt.inv(1 - alpha / 2, df)
    : jStat.studentt.inv(1 - alpha, df);

  const ciLow = mean - critT * se;
  const ciHigh = mean + critT * se;
  const cohensD = Math.abs(mean - mu0) / sd;

  return {
    testName: 'One-Sample t-Test',
    testStat: t, pval, alpha, df, tail,
    reject: pval < alpha,
    h0: h0Text, h1: h1Text,
    groups: [{ name: 'Sample', data }],
    groupNames: ['Sample'],
    critVal: critT,
    ci: [ciLow, ciHigh],
    mu0,
    effectSize: cohensD,
    effectLabel: "Cohen's d",
    desc: [{ name: 'Sample', n, mean, sd, se, median: sMedian(data), min: Math.min(...data), max: Math.max(...data), q1: sQuantile(data, 0.25), q3: sQuantile(data, 0.75) }],
    assumptions: getTAssumptions(data),
    interpretation: buildInterpretation('one-sample-t', { t, df, pval, alpha, mean, mu0, n, tail, cohensD })
  };
}

function twoSampleT(d1, d2, alpha, tail, h0Text, h1Text) {
  const n1 = d1.length, n2 = d2.length;
  if (n1 < 2 || n2 < 2) throw new Error('Each group needs at least 2 observations');
  const m1 = sMean(d1), m2 = sMean(d2);
  const v1 = sVariance(d1), v2 = sVariance(d2);
  // Welch's t-test
  const se = Math.sqrt(v1 / n1 + v2 / n2);
  const t = (m1 - m2) / se;
  const dfNum = (v1 / n1 + v2 / n2) ** 2;
  const dfDen = (v1 / n1) ** 2 / (n1 - 1) + (v2 / n2) ** 2 / (n2 - 1);
  const df = dfNum / dfDen;
  let pval;
  if (tail === 'two') pval = 2 * (1 - tDistCDF(Math.abs(t), df));
  else if (tail === 'left') pval = tDistCDF(t, df);
  else pval = 1 - tDistCDF(t, df);

  const critT = tail === 'two'
    ? jStat.studentt.inv(1 - alpha / 2, df)
    : jStat.studentt.inv(1 - alpha, df);

  const diff = m1 - m2;
  const ciLow = diff - critT * se;
  const ciHigh = diff + critT * se;
  const cohensD = sCohenD(d1, d2);

  return {
    testName: "Two-Sample t-Test (Welch's)",
    testStat: t, pval, alpha, df, tail,
    reject: pval < alpha,
    h0: h0Text, h1: h1Text,
    groups: [{ name: 'Group 1', data: d1 }, { name: 'Group 2', data: d2 }],
    groupNames: ['Group 1', 'Group 2'],
    critVal: critT,
    ci: [ciLow, ciHigh],
    effectSize: cohensD,
    effectLabel: "Cohen's d",
    desc: [
      { name: 'Group 1', n: n1, mean: m1, sd: sStd(d1), se: Math.sqrt(v1 / n1), median: sMedian(d1), min: Math.min(...d1), max: Math.max(...d1), q1: sQuantile(d1, 0.25), q3: sQuantile(d1, 0.75) },
      { name: 'Group 2', n: n2, mean: m2, sd: sStd(d2), se: Math.sqrt(v2 / n2), median: sMedian(d2), min: Math.min(...d2), max: Math.max(...d2), q1: sQuantile(d2, 0.25), q3: sQuantile(d2, 0.75) }
    ],
    assumptions: getTwoSampleAssumptions(d1, d2),
    interpretation: buildInterpretation('two-sample-t', { t, df, pval, alpha, m1, m2, n1, n2, tail, cohensD })
  };
}

function pairedT(d1, d2, alpha, tail, h0Text, h1Text) {
  if (d1.length !== d2.length) throw new Error('Paired test requires equal group sizes');
  const n = d1.length;
  if (n < 2) throw new Error('Need at least 2 paired observations');
  const diffs = d1.map((v, i) => v - d2[i]);
  const meanDiff = sMean(diffs);
  const sdDiff = sStd(diffs);
  const se = sdDiff / Math.sqrt(n);
  const t = meanDiff / se;
  const df = n - 1;
  let pval;
  if (tail === 'two') pval = 2 * (1 - tDistCDF(Math.abs(t), df));
  else if (tail === 'left') pval = tDistCDF(t, df);
  else pval = 1 - tDistCDF(t, df);

  const critT = jStat.studentt.inv(1 - alpha / 2, df);
  const ciLow = meanDiff - critT * se;
  const ciHigh = meanDiff + critT * se;
  const cohensD = Math.abs(meanDiff) / sdDiff;

  return {
    testName: 'Paired t-Test',
    testStat: t, pval, alpha, df, tail,
    reject: pval < alpha,
    h0: h0Text, h1: h1Text,
    groups: [{ name: 'Before', data: d1 }, { name: 'After', data: d2 }, { name: 'Differences', data: diffs }],
    groupNames: ['Before', 'After', 'Differences'],
    critVal: critT,
    ci: [ciLow, ciHigh],
    effectSize: cohensD,
    effectLabel: "Cohen's d (diff)",
    desc: [
      { name: 'Before', n, mean: sMean(d1), sd: sStd(d1), median: sMedian(d1), min: Math.min(...d1), max: Math.max(...d1), q1: sQuantile(d1, 0.25), q3: sQuantile(d1, 0.75) },
      { name: 'After', n, mean: sMean(d2), sd: sStd(d2), median: sMedian(d2), min: Math.min(...d2), max: Math.max(...d2), q1: sQuantile(d2, 0.25), q3: sQuantile(d2, 0.75) },
      { name: 'Differences', n, mean: meanDiff, sd: sdDiff, median: sMedian(diffs), min: Math.min(...diffs), max: Math.max(...diffs), q1: sQuantile(diffs, 0.25), q3: sQuantile(diffs, 0.75) }
    ],
    assumptions: getTAssumptions(diffs),
    interpretation: buildInterpretation('paired-t', { t, df, pval, alpha, meanDiff, n, tail, cohensD })
  };
}

function zTest(data, alpha, tail, h0Text, h1Text) {
  const mu0 = parseFloat($('pop-mean').value) || 0;
  const sigma = parseFloat($('pop-std').value) || 1;
  const n = data.length;
  if (n < 1) throw new Error('Need at least 1 observation');
  const mean = sMean(data);
  const se = sigma / Math.sqrt(n);
  const z = (mean - mu0) / se;
  let pval;
  if (tail === 'two') pval = 2 * (1 - normalCDF(Math.abs(z), 0, 1));
  else if (tail === 'left') pval = normalCDF(z, 0, 1);
  else pval = 1 - normalCDF(z, 0, 1);

  const critZ = tail === 'two' ? jStat.normal.inv(1 - alpha / 2, 0, 1) : jStat.normal.inv(1 - alpha, 0, 1);
  const ciLow = mean - critZ * se;
  const ciHigh = mean + critZ * se;
  const cohensD = Math.abs(mean - mu0) / sigma;

  return {
    testName: 'Z-Test',
    testStat: z, pval, alpha, df: '∞', tail,
    reject: pval < alpha,
    h0: h0Text, h1: h1Text,
    groups: [{ name: 'Sample', data }],
    groupNames: ['Sample'],
    critVal: critZ,
    ci: [ciLow, ciHigh],
    mu0, sigma,
    effectSize: cohensD,
    effectLabel: "Cohen's d",
    desc: [{ name: 'Sample', n, mean, sd: sStd(data), se, median: sMedian(data), min: Math.min(...data), max: Math.max(...data), q1: sQuantile(data, 0.25), q3: sQuantile(data, 0.75) }],
    assumptions: [
      { name: 'Sample Size', detail: `n = ${n}. Z-test is appropriate when n ≥ 30 or population distribution is known normal.`, status: n >= 30 ? 'pass' : 'warn' },
      { name: 'Known Population σ', detail: `Population σ = ${sigma} (user-specified). Ensure this is the true population standard deviation.`, status: 'info' },
      { name: 'Random Sampling', detail: 'Data should be collected via random sampling from the population.', status: 'info' },
      { name: 'Independence', detail: 'Observations should be independent of each other.', status: 'info' }
    ],
    interpretation: buildInterpretation('z-test', { z, pval, alpha, mean, mu0, n, tail, cohensD, sigma })
  };
}

function chiSquareTest(groups, alpha, h0Text, h1Text) {
  // Expects 2 rows (2 arrays)
  const observed = groups.map(g => g);
  if (observed.length < 2) throw new Error('Chi-square needs at least 2 rows of data');
  const cols = observed[0].length;
  for (const row of observed) {
    if (row.length !== cols) throw new Error('All rows must have the same number of columns');
    if (row.some(v => v < 0)) throw new Error('Chi-square requires non-negative counts');
  }
  const rows = observed.length;
  const rowTotals = observed.map(r => r.reduce((a, b) => a + b, 0));
  const grandTotal = rowTotals.reduce((a, b) => a + b, 0);
  if (grandTotal === 0) throw new Error('Total count cannot be zero');
  const colTotals = Array.from({ length: cols }, (_, j) => observed.reduce((a, r) => a + r[j], 0));
  const expected = observed.map((r, i) => r.map((_, j) => rowTotals[i] * colTotals[j] / grandTotal));
  let chi2 = 0;
  for (let i = 0; i < rows; i++) {
    for (let j = 0; j < cols; j++) {
      if (expected[i][j] > 0) {
        chi2 += (observed[i][j] - expected[i][j]) ** 2 / expected[i][j];
      }
    }
  }
  const df = (rows - 1) * (cols - 1);
  const pval = 1 - jStat.chisquare.cdf(chi2, df);
  const critVal = jStat.chisquare.inv(1 - alpha, df);
  const cramersV = Math.sqrt(chi2 / (grandTotal * Math.min(rows - 1, cols - 1)));

  // Flatten for display
  const flatObs = observed.flat();
  const flatExp = expected.flat();

  return {
    testName: 'Chi-Square Test of Independence',
    testStat: chi2, pval, alpha, df, tail: 'right',
    reject: pval < alpha,
    h0: h0Text, h1: h1Text,
    groups: [{ name: 'Observed', data: flatObs }, { name: 'Expected', data: flatExp }],
    groupNames: ['Observed', 'Expected'],
    observed, expected, rows, cols,
    critVal,
    effectSize: cramersV,
    effectLabel: "Cramér's V",
    desc: [
      { name: 'Observed Total', n: grandTotal, mean: grandTotal / (rows * cols), sd: sStd(flatObs), median: sMedian(flatObs), min: Math.min(...flatObs), max: Math.max(...flatObs), q1: sQuantile(flatObs, 0.25), q3: sQuantile(flatObs, 0.75) }
    ],
    assumptions: getChiAssumptions(expected.flat()),
    interpretation: buildInterpretation('chi-square', { chi2, df, pval, alpha, cramersV, rows, cols })
  };
}

function anovaTest(groups, alpha, h0Text, h1Text) {
  const k = groups.length;
  if (k < 2) throw new Error('ANOVA requires at least 2 groups');
  groups.forEach((g, i) => { if (g.length < 2) throw new Error(`Group ${i + 1} needs at least 2 observations`); });
  const allData = groups.flat();
  const grandMean = sMean(allData);
  const N = allData.length;
  const dfBetween = k - 1;
  const dfWithin = N - k;

  // SS Between
  let ssBetween = 0;
  groups.forEach(g => { ssBetween += g.length * (sMean(g) - grandMean) ** 2; });
  // SS Within
  let ssWithin = 0;
  groups.forEach(g => { const m = sMean(g); g.forEach(v => { ssWithin += (v - m) ** 2; }); });

  const msBetween = ssBetween / dfBetween;
  const msWithin = ssWithin / dfWithin;
  const fStat = msBetween / msWithin;
  const pval = 1 - jStat.centralF.cdf(fStat, dfBetween, dfWithin);
  const critVal = jStat.centralF.inv(1 - alpha, dfBetween, dfWithin);
  const etaSq = ssBetween / (ssBetween + ssWithin);

  return {
    testName: 'One-Way ANOVA',
    testStat: fStat, pval, alpha,
    df: `${dfBetween}, ${dfWithin}`,
    dfBetween, dfWithin, tail: 'right',
    reject: pval < alpha,
    h0: h0Text, h1: h1Text,
    groups: groups.map((d, i) => ({ name: `Group ${i + 1}`, data: d })),
    groupNames: groups.map((_, i) => `Group ${i + 1}`),
    critVal,
    ssBetween, ssWithin, msBetween, msWithin,
    effectSize: etaSq,
    effectLabel: 'η² (Eta Squared)',
    desc: groups.map((d, i) => ({
      name: `Group ${i + 1}`, n: d.length, mean: sMean(d), sd: sStd(d),
      median: sMedian(d), min: Math.min(...d), max: Math.max(...d),
      q1: sQuantile(d, 0.25), q3: sQuantile(d, 0.75)
    })),
    assumptions: getAnovaAssumptions(groups),
    interpretation: buildInterpretation('anova', { fStat, dfBetween, dfWithin, pval, alpha, k, etaSq })
  };
}

function mannWhitneyTest(d1, d2, alpha, tail, h0Text, h1Text) {
  const n1 = d1.length, n2 = d2.length;
  if (n1 < 2 || n2 < 2) throw new Error('Each group needs at least 2 observations');
  // Compute U statistic
  let u1 = 0;
  for (const a of d1) for (const b of d2) { if (a > b) u1++; else if (a === b) u1 += 0.5; }
  const u2 = n1 * n2 - u1;
  const U = Math.min(u1, u2);
  const muU = n1 * n2 / 2;
  const sigU = Math.sqrt(n1 * n2 * (n1 + n2 + 1) / 12);
  const z = (U - muU) / sigU;
  let pval;
  if (tail === 'two') pval = 2 * normalCDF(-Math.abs(z), 0, 1);
  else if (tail === 'left') pval = normalCDF(z, 0, 1);
  else pval = 1 - normalCDF(z, 0, 1);

  const rb = Math.abs(z) / Math.sqrt(n1 + n2); // rank-biserial correlation

  return {
    testName: 'Mann-Whitney U Test',
    testStat: U, pval, alpha, df: '—', tail,
    reject: pval < alpha,
    h0: h0Text, h1: h1Text,
    groups: [{ name: 'Group 1', data: d1 }, { name: 'Group 2', data: d2 }],
    groupNames: ['Group 1', 'Group 2'],
    uStat: { u1, u2 }, zApprox: z,
    critVal: '—',
    effectSize: rb,
    effectLabel: 'Rank-Biserial r',
    desc: [
      { name: 'Group 1', n: n1, mean: sMean(d1), sd: sStd(d1), median: sMedian(d1), min: Math.min(...d1), max: Math.max(...d1), q1: sQuantile(d1, 0.25), q3: sQuantile(d1, 0.75) },
      { name: 'Group 2', n: n2, mean: sMean(d2), sd: sStd(d2), median: sMedian(d2), min: Math.min(...d2), max: Math.max(...d2), q1: sQuantile(d2, 0.25), q3: sQuantile(d2, 0.75) }
    ],
    assumptions: [
      { name: 'Non-parametric Test', detail: 'Mann-Whitney does not assume normality. Suitable for ordinal data or non-normal distributions.', status: 'pass' },
      { name: 'Independence', detail: 'Observations within and between groups should be independent.', status: 'info' },
      { name: 'Sample Size', detail: `Group 1: n=${n1}, Group 2: n=${n2}. Z-approximation used (valid for n>10).`, status: (n1 > 10 && n2 > 10) ? 'pass' : 'warn' },
      { name: 'Continuous / Ordinal Scale', detail: 'The outcome variable should be measured on at least an ordinal scale.', status: 'info' }
    ],
    interpretation: buildInterpretation('mann-whitney', { U, z, pval, alpha, n1, n2, tail, rb })
  };
}

function wilcoxonTest(data, alpha, tail, h0Text, h1Text) {
  const mu0 = parseFloat($('mu0').value) || 0;
  const diffs = data.map(v => v - mu0).filter(d => d !== 0);
  const n = diffs.length;
  if (n < 5) throw new Error('Need at least 5 non-zero differences for Wilcoxon test');
  const ranks = diffs.map((d, i) => ({ val: d, abs: Math.abs(d), rank: 0, sign: Math.sign(d) }))
    .sort((a, b) => a.abs - b.abs)
    .map((d, i, arr) => { d.rank = i + 1; return d; });
  const Wplus = ranks.filter(r => r.sign > 0).reduce((a, b) => a + b.rank, 0);
  const Wminus = ranks.filter(r => r.sign < 0).reduce((a, b) => a + b.rank, 0);
  const W = Math.min(Wplus, Wminus);
  const muW = n * (n + 1) / 4;
  const sigW = Math.sqrt(n * (n + 1) * (2 * n + 1) / 24);
  const z = (W - muW) / sigW;
  let pval;
  if (tail === 'two') pval = 2 * normalCDF(-Math.abs(z), 0, 1);
  else if (tail === 'left') pval = normalCDF(z, 0, 1);
  else pval = 1 - normalCDF(z, 0, 1);
  const rb = Math.abs(z) / Math.sqrt(n);

  return {
    testName: 'Wilcoxon Signed-Rank Test',
    testStat: W, pval, alpha, df: '—', tail,
    reject: pval < alpha,
    h0: h0Text, h1: h1Text,
    groups: [{ name: 'Sample', data }],
    groupNames: ['Sample'],
    wPlus: Wplus, wMinus: Wminus, zApprox: z, mu0,
    critVal: '—',
    effectSize: rb,
    effectLabel: 'Rank-Biserial r',
    desc: [{ name: 'Sample', n: data.length, mean: sMean(data), sd: sStd(data), median: sMedian(data), min: Math.min(...data), max: Math.max(...data), q1: sQuantile(data, 0.25), q3: sQuantile(data, 0.75) }],
    assumptions: [
      { name: 'Non-parametric Test', detail: 'Wilcoxon signed-rank does not assume normality. Good for non-normal or small samples.', status: 'pass' },
      { name: 'Symmetric Distribution', detail: 'The distribution of differences should be approximately symmetric around the median.', status: 'info' },
      { name: 'Paired/One-Sample', detail: 'Suitable for one-sample test or paired differences from before/after measurements.', status: 'info' },
      { name: 'Sample Size', detail: `n = ${n} non-zero differences. Z-approximation valid for n ≥ 10.`, status: n >= 10 ? 'pass' : 'warn' }
    ],
    interpretation: buildInterpretation('wilcoxon', { W, z, pval, alpha, n, tail, rb, mu0 })
  };
}

function fVarianceTest(d1, d2, alpha, tail, h0Text, h1Text) {
  const n1 = d1.length, n2 = d2.length;
  if (n1 < 2 || n2 < 2) throw new Error('Each group needs at least 2 observations');
  const v1 = sVariance(d1), v2 = sVariance(d2);
  const F = v1 / v2;
  const df1 = n1 - 1, df2 = n2 - 1;
  let pval;
  if (tail === 'two') {
    pval = 2 * Math.min(jStat.centralF.cdf(F, df1, df2), 1 - jStat.centralF.cdf(F, df1, df2));
  } else if (tail === 'left') {
    pval = jStat.centralF.cdf(F, df1, df2);
  } else {
    pval = 1 - jStat.centralF.cdf(F, df1, df2);
  }
  const critVal = jStat.centralF.inv(1 - alpha / 2, df1, df2);

  return {
    testName: 'F-Test (Equality of Variances)',
    testStat: F, pval, alpha, df: `${df1}, ${df2}`, df1, df2, tail,
    reject: pval < alpha,
    h0: h0Text, h1: h1Text,
    groups: [{ name: 'Group 1', data: d1 }, { name: 'Group 2', data: d2 }],
    groupNames: ['Group 1', 'Group 2'],
    var1: v1, var2: v2,
    critVal,
    effectSize: Math.abs(Math.log(F)),
    effectLabel: '|ln(F)| (Log Ratio)',
    desc: [
      { name: 'Group 1', n: n1, mean: sMean(d1), sd: sStd(d1), median: sMedian(d1), min: Math.min(...d1), max: Math.max(...d1), q1: sQuantile(d1, 0.25), q3: sQuantile(d1, 0.75) },
      { name: 'Group 2', n: n2, mean: sMean(d2), sd: sStd(d2), median: sMedian(d2), min: Math.min(...d2), max: Math.max(...d2), q1: sQuantile(d2, 0.25), q3: sQuantile(d2, 0.75) }
    ],
    assumptions: [
      { name: 'Normality', detail: 'F-test is sensitive to non-normality. Use Levene\'s or Bartlett\'s test for robust alternatives.', status: 'warn' },
      { name: 'Independence', detail: 'Observations should be independent within and across groups.', status: 'info' },
      { name: 'Continuous Data', detail: 'The variable should be measured on a continuous or interval scale.', status: 'info' }
    ],
    interpretation: buildInterpretation('f-test', { F, df1, df2, pval, alpha, v1, v2, tail })
  };
}

function normalityTest(data, alpha, h0Text, h1Text) {
  const n = data.length;
  if (n < 4) throw new Error('Normality test needs at least 4 observations');
  if (n > 50) {
    // Use a simpler statistic for large samples - Jarque-Bera approximation
    const skew = sSkewness(data);
    const kurt = sKurtosis(data);
    const jb = n / 6 * (skew ** 2 + kurt ** 2 / 4);
    const pval = 1 - jStat.chisquare.cdf(jb, 2);
    return {
      testName: 'Jarque-Bera Normality Test',
      testStat: jb, pval, alpha, df: 2, tail: 'right',
      reject: pval < alpha,
      h0: h0Text || 'Data follows a normal distribution',
      h1: h1Text || 'Data does not follow a normal distribution',
      groups: [{ name: 'Sample', data }],
      groupNames: ['Sample'],
      skew, kurt,
      critVal: jStat.chisquare.inv(1 - alpha, 2),
      effectSize: Math.abs(skew),
      effectLabel: '|Skewness|',
      desc: [{ name: 'Sample', n, mean: sMean(data), sd: sStd(data), median: sMedian(data), min: Math.min(...data), max: Math.max(...data), q1: sQuantile(data, 0.25), q3: sQuantile(data, 0.75) }],
      assumptions: [
        { name: 'Continuous Data', detail: 'Data should be measured on at least an interval scale.', status: 'info' },
        { name: 'Sample Size', detail: `n = ${n}. Jarque-Bera is used for larger samples (n > 50).`, status: 'pass' }
      ],
      interpretation: buildInterpretation('normality', { stat: jb, pval, alpha, name: 'Jarque-Bera', skew, kurt, n })
    };
  }
  // Shapiro-Wilk approximation using normal scores correlation
  const sorted = [...data].sort((a, b) => a - b);
  const m = sorted.length;
  const u = sorted.map((_, i) => jStat.normal.inv((i + 1 - 0.375) / (m + 0.25), 0, 1));
  const mu_u = sMean(u);
  const mu_x = sMean(sorted);
  let num = 0, denU = 0, denX = 0;
  for (let i = 0; i < m; i++) {
    num += (u[i] - mu_u) * (sorted[i] - mu_x);
    denU += (u[i] - mu_u) ** 2;
    denX += (sorted[i] - mu_x) ** 2;
  }
  const W = num ** 2 / (denU * denX);
  // Approximate p-value via log(1-W) ~ normal
  const z = (Math.log(1 - W) - (-1.2725 + 1.052 * Math.log(m))) / (1.2374 - 0.7895 * Math.log(m));
  const pval = 1 - normalCDF(z, 0, 1);

  return {
    testName: 'Shapiro-Wilk Normality Test',
    testStat: W, pval, alpha, df: '—', tail: 'left',
    reject: pval < alpha,
    h0: h0Text || 'Data follows a normal distribution',
    h1: h1Text || 'Data does not follow a normal distribution',
    groups: [{ name: 'Sample', data }],
    groupNames: ['Sample'],
    skew: sSkewness(data), kurt: sKurtosis(data),
    critVal: '≈',
    effectSize: 1 - W,
    effectLabel: 'Deviation (1-W)',
    desc: [{ name: 'Sample', n, mean: sMean(data), sd: sStd(data), median: sMedian(data), min: Math.min(...data), max: Math.max(...data), q1: sQuantile(data, 0.25), q3: sQuantile(data, 0.75) }],
    assumptions: [
      { name: 'Continuous Data', detail: 'Data should be measured on at least an interval scale.', status: 'info' },
      { name: 'Sample Size', detail: `n = ${n}. Shapiro-Wilk is most powerful for n ≤ 50.`, status: n <= 50 ? 'pass' : 'warn' }
    ],
    interpretation: buildInterpretation('normality', { stat: W, pval, alpha, name: 'Shapiro-Wilk W', skew: sSkewness(data), kurt: sKurtosis(data), n })
  };
}

// ─── Assumption Helpers ──────────────────────────────
function getTAssumptions(data) {
  const n = data.length;
  const skew = sSkewness(data);
  const isNormal = Math.abs(skew) < 1;
  return [
    { name: 'Normality', detail: `Skewness = ${skew.toFixed(3)}. ${isNormal ? 'Data appears approximately normal.' : 'Strong skew detected — consider non-parametric alternatives.'}`, status: isNormal ? 'pass' : 'warn' },
    { name: 'Independence', detail: 'Observations are assumed independent. Verify data was randomly sampled.', status: 'info' },
    { name: 'Scale of Measurement', detail: 'Variable should be continuous (interval or ratio scale).', status: 'info' },
    { name: 'Sample Size', detail: `n = ${n}. t-test is robust for n ≥ 30 or normally distributed populations.`, status: n >= 30 ? 'pass' : n >= 10 ? 'warn' : 'fail' }
  ];
}

function getTwoSampleAssumptions(d1, d2) {
  const n1 = d1.length, n2 = d2.length;
  const levene = Math.abs(sVariance(d1) / sVariance(d2) - 1);
  const equalVar = levene < 0.5;
  return [
    { name: 'Normality (Group 1)', detail: `Skewness = ${sSkewness(d1).toFixed(3)}. ${Math.abs(sSkewness(d1)) < 1 ? 'Approximately normal.' : 'Consider non-parametric test.'}`, status: Math.abs(sSkewness(d1)) < 1 ? 'pass' : 'warn' },
    { name: 'Normality (Group 2)', detail: `Skewness = ${sSkewness(d2).toFixed(3)}. ${Math.abs(sSkewness(d2)) < 1 ? 'Approximately normal.' : 'Consider non-parametric test.'}`, status: Math.abs(sSkewness(d2)) < 1 ? 'pass' : 'warn' },
    { name: 'Equality of Variances', detail: `Var1/Var2 ratio ≈ ${(sVariance(d1) / sVariance(d2)).toFixed(3)}. ${equalVar ? 'Variance are similar.' : "Welch's t-test used (doesn't assume equal variance)."}`, status: equalVar ? 'pass' : 'warn' },
    { name: 'Independence', detail: `n₁=${n1}, n₂=${n2}. Groups should be independent of each other.`, status: 'info' }
  ];
}

function getChiAssumptions(expected) {
  const lowCells = expected.filter(e => e < 5).length;
  return [
    { name: 'Expected Cell Frequencies', detail: `${lowCells} cell(s) have expected count < 5. ${lowCells === 0 ? 'All cells meet the minimum expected frequency requirement.' : 'Consider combining categories or using Fisher\'s exact test.'}`, status: lowCells === 0 ? 'pass' : lowCells <= 1 ? 'warn' : 'fail' },
    { name: 'Independence of Observations', detail: 'Each observation should belong to exactly one cell.', status: 'info' },
    { name: 'Random Sampling', detail: 'Data should come from a random sample.', status: 'info' },
    { name: 'Categorical Data', detail: 'Variables should be categorical/nominal in nature.', status: 'info' }
  ];
}

function getAnovaAssumptions(groups) {
  const vars = groups.map(sVariance);
  const maxVarRatio = Math.max(...vars) / Math.min(...vars);
  const allNormal = groups.every(g => Math.abs(sSkewness(g)) < 1);
  return [
    { name: 'Normality (All Groups)', detail: `${allNormal ? 'Skewness within acceptable range for all groups.' : 'Some groups show skewness > 1. Check individual distributions.'}`, status: allNormal ? 'pass' : 'warn' },
    { name: 'Homogeneity of Variance', detail: `Max/Min variance ratio = ${maxVarRatio.toFixed(2)}. ${maxVarRatio < 3 ? 'Acceptable.' : 'Variances differ substantially. Consider Welch ANOVA or Kruskal-Wallis.'}`, status: maxVarRatio < 3 ? 'pass' : 'fail' },
    { name: 'Independence', detail: 'Observations must be independent within and between groups.', status: 'info' },
    { name: 'Group Sample Sizes', detail: `Groups: ${groups.map(g => g.length).join(', ')}. Balanced designs are more robust.`, status: 'info' }
  ];
}

// ─── Interpretation Builder ───────────────────────────
function buildInterpretation(test, r) {
  const sig = r.pval < r.alpha;
  const pStr = r.pval < 0.0001 ? '< 0.0001' : r.pval.toFixed(4);
  const aStr = r.alpha.toFixed(2);
  const tailStr = r.tail === 'two' ? 'two-tailed' : r.tail === 'left' ? 'left-tailed' : 'right-tailed';
  let interp = '';

  switch (test) {
    case 'one-sample-t':
      interp = `A <strong>one-sample t-test</strong> was conducted to determine if the sample mean significantly differs from μ₀ = ${r.mu0}. 
      The test statistic was <span class="highlight">t(${r.df}) = ${r.t.toFixed(4)}</span> with a <span class="highlight">p-value = ${pStr}</span> (${tailStr}).
      With α = ${aStr}, we <strong>${sig ? 'reject' : 'fail to reject'}</strong> the null hypothesis.
      ${sig ? `There is statistically significant evidence that the true mean (M = ${r.mean.toFixed(3)}) differs from ${r.mu0}.` : `There is insufficient evidence to conclude the mean differs from ${r.mu0}.`}
      Cohen's d = ${r.cohensD.toFixed(3)} indicates a <strong>${effectMagnitude(r.cohensD, 'cohens_d')}</strong> effect size.`;
      break;
    case 'two-sample-t':
      interp = `An independent samples <strong>two-sample t-test (Welch's)</strong> compared the means of two groups.
      The test statistic was <span class="highlight">t(${r.df.toFixed(2)}) = ${r.t.toFixed(4)}</span> with <span class="highlight">p = ${pStr}</span> (${tailStr}).
      Group 1: M = ${r.m1.toFixed(3)}, Group 2: M = ${r.m2.toFixed(3)}, Difference = ${(r.m1 - r.m2).toFixed(3)}.
      With α = ${aStr}, we <strong>${sig ? 'reject' : 'fail to reject'}</strong> the null hypothesis.
      ${sig ? 'There is a statistically significant difference between group means.' : 'No statistically significant difference was found.'}
      Cohen's d = ${r.cohensD.toFixed(3)} represents a <strong>${effectMagnitude(r.cohensD, 'cohens_d')}</strong> effect.`;
      break;
    case 'paired-t':
      interp = `A <strong>paired samples t-test</strong> tested whether the mean difference differed from zero.
      Mean difference = ${r.meanDiff.toFixed(3)}, <span class="highlight">t(${r.df}) = ${r.t.toFixed(4)}</span>, <span class="highlight">p = ${pStr}</span>.
      With n = ${r.n} pairs and α = ${aStr}, we <strong>${sig ? 'reject' : 'fail to reject'}</strong> the null hypothesis.
      ${sig ? 'The treatment/intervention produced a statistically significant change.' : 'No significant change was detected.'}
      Cohen's d = ${r.cohensD.toFixed(3)} — <strong>${effectMagnitude(r.cohensD, 'cohens_d')}</strong> effect.`;
      break;
    case 'z-test':
      interp = `A <strong>Z-test</strong> was used with known population σ = ${r.sigma}.
      <span class="highlight">Z = ${r.z.toFixed(4)}</span>, <span class="highlight">p = ${pStr}</span> (${tailStr}).
      Sample mean = ${r.mean.toFixed(3)}, Hypothesized μ₀ = ${r.mu0}, n = ${r.n}.
      With α = ${aStr}, we <strong>${sig ? 'reject' : 'fail to reject'}</strong> H₀.
      ${sig ? 'The sample mean is significantly different from the population mean.' : 'Insufficient evidence to reject the null hypothesis.'}`;
      break;
    case 'chi-square':
      interp = `A <strong>Chi-Square test of independence</strong> examined the association between two categorical variables.
      <span class="highlight">χ²(${r.df}) = ${r.chi2.toFixed(4)}</span>, <span class="highlight">p = ${pStr}</span>.
      Contingency table: ${r.rows} rows × ${r.cols} columns.
      With α = ${aStr}, we <strong>${sig ? 'reject' : 'fail to reject'}</strong> H₀.
      ${sig ? 'There is a statistically significant association between the variables.' : 'No significant association was found; variables appear independent.'}
      Cramér's V = ${r.cramersV.toFixed(3)} — <strong>${effectMagnitude(r.cramersV, 'cramers_v')}</strong> effect.`;
      break;
    case 'anova':
      interp = `A <strong>one-way ANOVA</strong> tested the equality of means across ${r.k} groups.
      <span class="highlight">F(${r.dfBetween}, ${r.dfWithin}) = ${r.fStat.toFixed(4)}</span>, <span class="highlight">p = ${pStr}</span>.
      SS(Between) = ${r.fStat.toFixed(3)}, MS(Between) = ${r.fStat.toFixed(3)}.
      With α = ${aStr}, we <strong>${sig ? 'reject' : 'fail to reject'}</strong> H₀.
      ${sig ? 'At least one group mean is significantly different. Consider post-hoc tests (Tukey, Bonferroni).' : 'No significant differences found among group means.'}
      η² = ${r.etaSq.toFixed(3)} — <strong>${effectMagnitude(r.etaSq, 'eta_sq')}</strong> effect.`;
      break;
    case 'mann-whitney':
      interp = `The <strong>Mann-Whitney U test</strong> (non-parametric) compared two independent groups.
      <span class="highlight">U = ${r.U}</span> (Z ≈ ${r.z.toFixed(4)}), <span class="highlight">p = ${pStr}</span> (${tailStr}).
      n₁ = ${r.n1}, n₂ = ${r.n2}. U₁ = ${r.u1.toFixed(1)}, U₂ = ${r.u2.toFixed(1)}.
      With α = ${aStr}, we <strong>${sig ? 'reject' : 'fail to reject'}</strong> H₀.
      ${sig ? 'The distributions of the two groups differ significantly.' : 'No significant difference between distributions.'}
      Rank-biserial r = ${r.rb.toFixed(3)} — <strong>${effectMagnitude(r.rb, 'cohens_d')}</strong> effect.`;
      break;
    case 'wilcoxon':
      interp = `The <strong>Wilcoxon signed-rank test</strong> (non-parametric) tested the median against μ₀ = ${r.mu0}.
      <span class="highlight">W = ${r.W}</span> (Z ≈ ${r.z.toFixed(4)}), <span class="highlight">p = ${pStr}</span> (${tailStr}).
      W+ = ${r.wPlus}, W− = ${r.wMinus}, n = ${r.n} non-zero differences.
      With α = ${aStr}, we <strong>${sig ? 'reject' : 'fail to reject'}</strong> H₀.
      ${sig ? 'The median significantly departs from the hypothesized value.' : 'No significant departure from the hypothesized median.'}`;
      break;
    case 'f-test':
      interp = `An <strong>F-test for equality of variances</strong> compared dispersion between groups.
      <span class="highlight">F(${r.df1}, ${r.df2}) = ${r.F.toFixed(4)}</span>, <span class="highlight">p = ${pStr}</span> (${tailStr}).
      Var₁ = ${r.v1.toFixed(4)}, Var₂ = ${r.v2.toFixed(4)}, Ratio = ${(r.v1 / r.v2).toFixed(3)}.
      With α = ${aStr}, we <strong>${sig ? 'reject' : 'fail to reject'}</strong> H₀.
      ${sig ? 'Variances are significantly different. Assumption of homoscedasticity is violated.' : 'No significant difference in variances. Equal variance assumption holds.'}`;
      break;
    case 'normality':
      interp = `The <strong>${r.name}</strong> test assessed whether the data follows a normal distribution.
      <span class="highlight">Test statistic = ${r.stat.toFixed(4)}</span>, <span class="highlight">p = ${pStr}</span>.
      Skewness = ${r.skew.toFixed(3)}, Excess Kurtosis = ${r.kurt ? r.kurt.toFixed(3) : '—'}.
      With α = ${aStr}, we <strong>${sig ? 'reject' : 'fail to reject'}</strong> H₀.
      ${sig ? '⚠️ Data significantly departs from normality. Consider non-parametric tests.' : '✅ No significant departure from normality. Parametric tests are appropriate.'}`;
      break;
    default: interp = 'No interpretation available.';
  }
  return interp;
}

function effectMagnitude(val, type) {
  if (type === 'cohens_d') {
    if (val < 0.2) return 'negligible';
    if (val < 0.5) return 'small';
    if (val < 0.8) return 'medium';
    return 'large';
  }
  if (type === 'cramers_v') {
    if (val < 0.1) return 'negligible';
    if (val < 0.3) return 'small';
    if (val < 0.5) return 'medium';
    return 'large';
  }
  if (type === 'eta_sq') {
    if (val < 0.01) return 'negligible';
    if (val < 0.06) return 'small';
    if (val < 0.14) return 'medium';
    return 'large';
  }
  return '';
}

// ─── Render Results ───────────────────────────────────
function renderResults(result) {
  $('empty-state').classList.add('hidden');
  $('results-content').classList.remove('hidden');

  const sig = result.reject;

  // Verdict banner
  const banner = $('verdict-banner');
  banner.className = 'verdict-banner ' + (sig ? 'reject' : 'accept');
  $('verdict-icon').textContent = sig ? '🚨' : '✅';
  $('verdict-title').textContent = sig
    ? `Reject H₀ — Statistically Significant (p < α)`
    : `Fail to Reject H₀ — Not Significant (p ≥ α)`;
  $('verdict-sub').textContent = `${result.testName} | p = ${result.pval < 0.0001 ? '< 0.0001' : result.pval.toFixed(4)} | α = ${result.alpha}`;

  const badge = $('verdict-badge');
  badge.className = 'verdict-badge ' + (sig ? 'reject' : 'accept');
  badge.textContent = sig ? '🔴 H₀ Rejected' : '🟢 H₀ Supported';

  // Stats cards
  $('val-stat').textContent = typeof result.testStat === 'number' ? result.testStat.toFixed(4) : result.testStat;
  $('val-pval').textContent = result.pval < 0.0001 ? '< 0.0001' : result.pval.toFixed(4);
  $('val-alpha').textContent = result.alpha;
  $('val-df').textContent = typeof result.df === 'number' ? result.df.toFixed(2) : result.df;

  // Highlight p-value card
  $('card-pval').style.borderColor = sig ? 'rgba(239,68,68,0.4)' : 'rgba(16,185,129,0.4)';
  $('val-pval').style.background = sig ? 'linear-gradient(135deg, #ef4444, #dc2626)' : 'linear-gradient(135deg, #10b981, #059669)';
  $('val-pval').style.webkitBackgroundClip = 'text';
  $('val-pval').style.webkitTextFillColor = 'transparent';

  // Hypothesis box
  $('result-h0').textContent = result.h0 || 'No statement provided';
  $('result-h1').textContent = result.h1 || 'No statement provided';

  const h0v = $('h0-verdict');
  h0v.textContent = sig ? 'REJECTED' : 'NOT REJECTED';
  h0v.className = 'hyp-verdict ' + (sig ? 'rejected' : 'not-rejected');
  const h1v = $('h1-verdict');
  h1v.textContent = sig ? 'SUPPORTED' : 'NOT SUPPORTED';
  h1v.className = 'hyp-verdict ' + (sig ? 'supported' : 'rejected');

  // Chart
  renderChart(result, currentChartType);

  // Descriptive stats
  renderDescStats(result);

  // Assumptions
  renderAssumptions(result.assumptions || []);

  // Interpretation
  $('interpretation-text').innerHTML = result.interpretation || '—';

  // Effect size
  renderEffectSize(result);
  
  // Re-trigger visual animations on results
  if (typeof window.retriggerVisuals === 'function') window.retriggerVisuals();
}

// ─── Chart Rendering ──────────────────────────────────
const colors = ['#5b8af0', '#7c3aed', '#06b6d4', '#10b981', '#f59e0b', '#ef4444'];
const colorsAlpha = (hex, a) => hex + Math.round(a * 255).toString(16).padStart(2, '0');

function renderChart(result, type) {
  if (currentChart) { currentChart.destroy(); currentChart = null; }
  const ctx = $('main-chart').getContext('2d');
  const isDark = true;
  Chart.defaults.color = '#7a8899';
  Chart.defaults.borderColor = 'rgba(255,255,255,0.07)';

  switch (type) {
    case 'distribution': currentChart = renderDistributionChart(ctx, result); break;
    case 'boxplot': currentChart = renderBoxplotChart(ctx, result); break;
    case 'qq': currentChart = renderQQChart(ctx, result); break;
    case 'confidence': currentChart = renderCIChart(ctx, result); break;
  }
}

function renderDistributionChart(ctx, result) {
  // Show distribution with critical region
  const data0 = result.groups[0].data;
  const allData = result.groups.flat ? result.groups.flatMap ? result.groups.flatMap(g => g.data) : data0 : data0;
  const xMin = Math.min(...allData) - Math.abs(sMean(allData)) * 0.3 - sStd(allData) * 2;
  const xMax = Math.max(...allData) + Math.abs(sMean(allData)) * 0.3 + sStd(allData) * 2;
  const steps = 80;
  const xs = Array.from({ length: steps }, (_, i) => xMin + (xMax - xMin) * i / (steps - 1));

  const datasets = [];
  result.groups.forEach((g, i) => {
    const m = sMean(g.data), s = sStd(g.data);
    const ys = xs.map(x => normalPDF(x, m, s));
    datasets.push({
      label: g.name,
      data: xs.map((x, j) => ({ x, y: ys[j] })),
      borderColor: colors[i],
      backgroundColor: colors[i] + '22',
      fill: true,
      tension: 0.4,
      borderWidth: 2.5,
      pointRadius: 0
    });
  });

  // Add mean lines as vertical lines using scatter
  result.groups.forEach((g, i) => {
    const m = sMean(g.data);
    const maxY = Math.max(...xs.map(x => normalPDF(x, sMean(g.data), sStd(g.data))));
    datasets.push({
      label: `Mean (${g.name})`,
      data: [{ x: m, y: 0 }, { x: m, y: maxY }],
      borderColor: colors[i],
      borderWidth: 2,
      borderDash: [5, 5],
      segment: { borderDash: () => [5, 5] },
      showLine: true,
      pointRadius: 0,
      fill: false
    });
  });

  return new Chart(ctx, {
    type: 'scatter',
    data: { datasets },
    options: {
      responsive: true, maintainAspectRatio: false,
      plugins: {
        legend: { position: 'top', labels: { color: '#7a8899', usePointStyle: true } },
        title: { display: true, text: 'Distribution Plot', color: '#e8edf5', font: { size: 13, family: 'Inter' } }
      },
      scales: {
        x: { type: 'linear', title: { display: true, text: 'Value', color: '#7a8899' }, grid: { color: 'rgba(255,255,255,0.05)' } },
        y: { title: { display: true, text: 'Density', color: '#7a8899' }, grid: { color: 'rgba(255,255,255,0.05)' } }
      }
    }
  });
}

function renderBoxplotChart(ctx, result) {
  const labels = result.groups.map(g => g.name);
  const q1s   = result.groups.map(g => sQuantile(g.data, 0.25));
  const q3s   = result.groups.map(g => sQuantile(g.data, 0.75));
  const meds  = result.groups.map(g => sMedian(g.data));
  const means = result.groups.map(g => sMean(g.data));
  const mins  = result.groups.map(g => Math.min(...g.data));
  const maxs  = result.groups.map(g => Math.max(...g.data));

  // Whisker plugin — draws min/max lines on top of bars
  const whiskerPlugin = {
    id: 'whiskerPlugin',
    afterDatasetsDraw(chart) {
      const { ctx: c, scales } = chart;
      const barMeta = chart.getDatasetMeta(0);
      result.groups.forEach((g, i) => {
        const bar = barMeta.data[i];
        if (!bar) return;
        const x = bar.x, bw = bar.width / 2;
        const yMin  = scales.y.getPixelForValue(mins[i]);
        const yMax  = scales.y.getPixelForValue(maxs[i]);
        const yQ1   = scales.y.getPixelForValue(q1s[i]);
        const yQ3   = scales.y.getPixelForValue(q3s[i]);
        const yMed  = scales.y.getPixelForValue(meds[i]);
        const yMean = scales.y.getPixelForValue(means[i]);
        const col   = colors[i];

        c.save();
        c.strokeStyle = col;
        c.lineWidth = 2;

        // Lower whisker (Q1 → min)
        c.beginPath(); c.moveTo(x, yQ1); c.lineTo(x, yMin); c.stroke();
        c.beginPath(); c.moveTo(x - bw * 0.5, yMin); c.lineTo(x + bw * 0.5, yMin); c.stroke();

        // Upper whisker (Q3 → max)
        c.beginPath(); c.moveTo(x, yQ3); c.lineTo(x, yMax); c.stroke();
        c.beginPath(); c.moveTo(x - bw * 0.5, yMax); c.lineTo(x + bw * 0.5, yMax); c.stroke();

        // Median line (bold amber)
        c.strokeStyle = '#f59e0b';
        c.lineWidth = 3;
        c.beginPath(); c.moveTo(x - bw * 0.9, yMed); c.lineTo(x + bw * 0.9, yMed); c.stroke();

        // Mean cross (red)
        c.strokeStyle = '#ef4444';
        c.lineWidth = 2;
        c.beginPath(); c.moveTo(x - 6, yMean - 6); c.lineTo(x + 6, yMean + 6); c.stroke();
        c.beginPath(); c.moveTo(x + 6, yMean - 6); c.lineTo(x - 6, yMean + 6); c.stroke();

        c.restore();
      });
    }
  };

  return new Chart(ctx, {
    type: 'bar',
    plugins: [whiskerPlugin],
    data: {
      labels,
      datasets: [{
        label: 'IQR (Q1–Q3)',
        // Floating bar: [Q1, Q3]
        data: result.groups.map((_, i) => [q1s[i], q3s[i]]),
        backgroundColor: result.groups.map((_, i) => colors[i] + '55'),
        borderColor: result.groups.map((_, i) => colors[i]),
        borderWidth: 2,
        borderRadius: 3,
        borderSkipped: false
      }]
    },
    options: {
      responsive: true, maintainAspectRatio: false,
      plugins: {
        legend: {
          display: true,
          labels: {
            color: '#7a8899',
            generateLabels: () => [
              { text: 'IQR Box (Q1–Q3)', fillStyle: colors[0] + '55', strokeStyle: colors[0], lineWidth: 2 },
              { text: 'Median', fillStyle: '#f59e0b', strokeStyle: '#f59e0b', lineWidth: 3 },
              { text: 'Mean ×', fillStyle: '#ef4444', strokeStyle: '#ef4444', lineWidth: 2 },
              { text: 'Whiskers (min/max)', fillStyle: 'transparent', strokeStyle: '#7a8899', lineWidth: 2 }
            ]
          }
        },
        title: { display: true, text: 'Box Plot (Whiskers = Min/Max)', color: '#e8edf5', font: { size: 13, family: 'Inter' } }
      },
      scales: {
        x: { grid: { color: 'rgba(255,255,255,0.05)' } },
        y: { grid: { color: 'rgba(255,255,255,0.05)' }, title: { display: true, text: 'Value', color: '#7a8899' } }
      }
    }
  });
}

function renderQQChart(ctx, result) {
  const data = result.groups[0].data;
  const sorted = [...data].sort((a, b) => a - b);
  const n = sorted.length;
  const qqPoints = sorted.map((val, i) => {
    const p = (i + 0.5) / n;
    const theoretical = jStat.normal.inv(p, 0, 1);
    return { x: theoretical, y: val };
  });

  const xVals = qqPoints.map(p => p.x);
  const m = sMean(data), s = sStd(data);
  const lineData = [Math.min(...xVals), Math.max(...xVals)].map(x => ({ x, y: m + s * x }));

  return new Chart(ctx, {
    type: 'scatter',
    data: {
      datasets: [
        {
          label: 'Sample Quantiles',
          data: qqPoints,
          backgroundColor: '#5b8af0',
          borderColor: '#5b8af0',
          pointRadius: 5,
          pointHoverRadius: 7
        },
        {
          label: 'Normal Line',
          data: lineData,
          borderColor: '#f59e0b',
          borderWidth: 2,
          segment: { borderDash: () => [6, 3] },
          showLine: true,
          pointRadius: 0,
          fill: false
        }
      ]
    },
    options: {
      responsive: true, maintainAspectRatio: false,
      plugins: {
        title: { display: true, text: 'Q-Q Plot (Normality Check)', color: '#e8edf5', font: { size: 13, family: 'Inter' } },
        legend: { labels: { color: '#7a8899' } }
      },
      scales: {
        x: { title: { display: true, text: 'Theoretical Quantiles', color: '#7a8899' }, grid: { color: 'rgba(255,255,255,0.05)' } },
        y: { title: { display: true, text: 'Sample Quantiles', color: '#7a8899' }, grid: { color: 'rgba(255,255,255,0.05)' } }
      }
    }
  });
}

function renderCIChart(ctx, result) {
  const datasets = [];
  const labels = [];

  result.groups.forEach((g, i) => {
    const n = g.data.length;
    const mean = sMean(g.data);
    const se = sStd(g.data) / Math.sqrt(n);
    const critT = jStat.studentt.inv(1 - (result.alpha || 0.05) / 2, n - 1);
    const low = mean - critT * se;
    const high = mean + critT * se;
    labels.push(g.name);
    datasets.push({ mean, low, high });
  });

  // Add reference line if mu0 exists
  const hasRef = result.mu0 !== undefined;

  return new Chart(ctx, {
    type: 'bar',
    data: {
      labels,
      datasets: [
        {
          label: 'Mean',
          data: datasets.map(d => d.mean),
          backgroundColor: datasets.map((_, i) => colors[i] + '55'),
          borderColor: datasets.map((_, i) => colors[i]),
          borderWidth: 2,
          borderRadius: 6
        }
      ]
    },
    plugins: [{
      afterDatasetsDraw(chart) {
        const { ctx, scales } = chart;
        datasets.forEach((d, i) => {
          const x = chart.getDatasetMeta(0).data[i].x;
          const yLow = scales.y.getPixelForValue(d.low);
          const yHigh = scales.y.getPixelForValue(d.high);
          const yMean = scales.y.getPixelForValue(d.mean);
          ctx.save();
          ctx.strokeStyle = colors[i];
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.moveTo(x, yLow);
          ctx.lineTo(x, yHigh);
          ctx.stroke();
          [yLow, yHigh].forEach(y => {
            ctx.beginPath();
            ctx.moveTo(x - 10, y);
            ctx.lineTo(x + 10, y);
            ctx.stroke();
          });
          // Mean dot
          ctx.fillStyle = colors[i];
          ctx.beginPath();
          ctx.arc(x, yMean, 5, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        });
        // Draw mu0 line
        if (hasRef) {
          const yRef = scales.y.getPixelForValue(result.mu0);
          ctx.save();
          ctx.strokeStyle = '#ef4444';
          ctx.setLineDash([8, 4]);
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(chart.chartArea.left, yRef);
          ctx.lineTo(chart.chartArea.right, yRef);
          ctx.stroke();
          ctx.fillStyle = '#ef4444';
          ctx.font = '11px Inter';
          ctx.fillText(`μ₀ = ${result.mu0}`, chart.chartArea.right - 80, yRef - 5);
          ctx.restore();
        }
      }
    }],
    options: {
      responsive: true, maintainAspectRatio: false,
      plugins: {
        title: { display: true, text: `${Math.round((1 - (result.alpha || 0.05)) * 100)}% Confidence Intervals`, color: '#e8edf5', font: { size: 13, family: 'Inter' } },
        legend: { display: false }
      },
      scales: {
        x: { grid: { color: 'rgba(255,255,255,0.05)' } },
        y: { grid: { color: 'rgba(255,255,255,0.05)' }, title: { display: true, text: 'Value', color: '#7a8899' } }
      }
    }
  });
}

// ─── Descriptive Stats Table ──────────────────────────
function renderDescStats(result) {
  const el = $('desc-stats-table');
  const rows = result.desc || [];
  if (rows.length === 0) { el.innerHTML = '—'; return; }

  let html = `<table class="desc-table"><thead><tr>
    <th>Group</th><th>n</th><th>Mean</th><th>Std Dev</th><th>Median</th><th>Q1</th><th>Q3</th><th>Min</th><th>Max</th>
  </tr></thead><tbody>`;

  rows.forEach(r => {
    html += `<tr>
      <td class="label-cell">${r.name}</td>
      <td>${r.n}</td>
      <td>${r.mean.toFixed(4)}</td>
      <td>${r.sd.toFixed(4)}</td>
      <td>${r.median.toFixed(4)}</td>
      <td>${r.q1 !== undefined ? r.q1.toFixed(4) : '—'}</td>
      <td>${r.q3 !== undefined ? r.q3.toFixed(4) : '—'}</td>
      <td>${r.min}</td>
      <td>${r.max}</td>
    </tr>`;
  });

  html += '</tbody></table>';
  el.innerHTML = html;
}

// ─── Assumptions ──────────────────────────────────────
function renderAssumptions(assumptions) {
  const el = $('assumptions-list');
  const iconMap = { pass: '✓', fail: '✗', warn: '⚠', info: 'ℹ' };
  el.innerHTML = assumptions.map(a => `
    <div class="assumption-item">
      <div class="assumption-icon ${a.status}">${iconMap[a.status] || '?'}</div>
      <div class="assumption-body">
        <div class="assumption-name">${a.name}</div>
        <div class="assumption-detail">${a.detail}</div>
      </div>
    </div>
  `).join('');
}

// ─── Effect Size ──────────────────────────────────────
function renderEffectSize(result) {
  const es = result.effectSize;
  if (es === undefined || es === null) { $('effect-section').style.display = 'none'; return; }
  $('effect-section').style.display = '';
  const label = result.effectLabel || 'Effect Size';
  const maxVal = label.includes('d') || label.includes('r') ? 1.5 : label.includes('η²') ? 0.2 : 1;
  const pct = Math.min(Math.abs(es) / maxVal * 100, 100);
  const mag = getEffectColor(es, label);
  $('effect-content').innerHTML = `
    <div class="effect-gauge">
      <div class="effect-bar-wrap">
        <div class="effect-bar" style="width:${pct}%;background:${mag.color}"></div>
      </div>
      <div class="effect-val">${Math.abs(es).toFixed(4)}</div>
    </div>
    <div class="effect-label"><strong>${label}</strong> — ${mag.label} effect ${mag.ref ? `(${mag.ref})` : ''}</div>
  `;
}

function getEffectColor(val, label) {
  const v = Math.abs(val);
  let thresholds;
  if (label.includes('d') || label.includes('r')) {
    thresholds = [{ t: 0.2, label: 'Negligible', color: '#4a5568' }, { t: 0.5, label: 'Small', color: '#10b981', ref: 'd = 0.2' }, { t: 0.8, label: 'Medium', color: '#f59e0b', ref: 'd = 0.5' }, { t: Infinity, label: 'Large', color: '#ef4444', ref: 'd = 0.8' }];
  } else if (label.includes('η²')) {
    thresholds = [{ t: 0.01, label: 'Negligible', color: '#4a5568' }, { t: 0.06, label: 'Small', color: '#10b981' }, { t: 0.14, label: 'Medium', color: '#f59e0b' }, { t: Infinity, label: 'Large', color: '#ef4444' }];
  } else {
    thresholds = [{ t: 0.1, label: 'Negligible', color: '#4a5568' }, { t: 0.3, label: 'Small', color: '#10b981' }, { t: 0.5, label: 'Medium', color: '#f59e0b' }, { t: Infinity, label: 'Large', color: '#ef4444' }];
  }
  return thresholds.find(t => v < t.t) || thresholds[thresholds.length - 1];
}

// ─── Toast ────────────────────────────────────────────
let toastTimer;
function showToast(msg) {
  const el = $('toast');
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 3000);
}

// ─── CSV Upload Logic ─────────────────────────────────
window.parsedCSV = null;

function initCSVUpload() {
  const dropZone = $('csv-drop-zone');
  const fileInput = $('csv-file-input');
  const browseLink = $('csv-browse-link');
  if (!dropZone || !fileInput) return;

  browseLink.addEventListener('click', () => fileInput.click());
  fileInput.addEventListener('change', (e) => {
    if (e.target.files.length > 0) handleCSVFile(e.target.files[0]);
  });

  dropZone.addEventListener('dragover', (e) => {
    e.preventDefault();
    dropZone.classList.add('drag-over');
  });
  dropZone.addEventListener('dragleave', () => dropZone.classList.remove('drag-over'));
  dropZone.addEventListener('drop', (e) => {
    e.preventDefault();
    dropZone.classList.remove('drag-over');
    if (e.dataTransfer.files.length > 0) handleCSVFile(e.dataTransfer.files[0]);
  });
  
  $('csv-load-btn').addEventListener('click', loadCsvIntoGroups);
  $('suggest-apply-btn').addEventListener('click', applySuggestion);
}

function handleCSVFile(file) {
  if (!file.name.endsWith('.csv') && !file.name.endsWith('.txt')) {
    showToast('❌ Please upload a .csv or .txt file');
    return;
  }
  
  const reader = new FileReader();
  reader.onload = (e) => { parseCSVText(e.target.result, file.name); };
  reader.readAsText(file);
}

function parseCSVText(text, fileName) {
  const lines = text.split(/\r?\n/).filter(line => line.trim() !== '');
  if (lines.length < 2) {
    showToast('❌ File contains no data rows');
    return;
  }
  
  const splitLine = (l) => {
    const vals = [];
    let cur = '', inQuotes = false;
    for (let i = 0; i < l.length; i++) {
        if (l[i] === '"') inQuotes = !inQuotes;
        else if (l[i] === ',' && !inQuotes) { vals.push(cur); cur = ''; }
        else cur += l[i];
    }
    vals.push(cur);
    return vals.map(v => v.trim());
  };

  const headers = splitLine(lines[0]);
  const columns = Array.from({ length: headers.length }, () => []);
  
  for (let i = 1; i < lines.length; i++) {
    const row = splitLine(lines[i]);
    row.forEach((val, colIdx) => {
      if (colIdx < headers.length) columns[colIdx].push(val);
    });
  }
  
  const colTypes = columns.map(col => {
    const numericCount = col.filter(v => v !== '' && !isNaN(Number(v))).length;
    return numericCount > col.length * 0.8 ? 'numeric' : 'categorical';
  });

  parsedCSV = { headers, columns, colTypes, fileName };
  
  $('csv-drop-zone').style.display = 'none';
  $('csv-column-panel').classList.remove('hidden');
  $('csv-file-info').innerHTML = `File: <strong>${fileName}</strong> (${lines.length - 1} rows, ${headers.length} columns)`;
  
  renderColumnSelectors();
  analyzeAndSuggest();
}

function renderColumnSelectors() {
  if (!parsedCSV) return;
  const container = $('csv-col-selectors');
  container.innerHTML = '';
  
  const options = parsedCSV.headers.map((h, i) => 
    `<option value="${i}">${h} (${parsedCSV.colTypes[i]})</option>`
  ).join('');

  const special = currentTest === 'chi-square';
  for (let i = 0; i < currentGroups; i++) {
    const label = currentGroups === 1 ? 'Select Column' :
                  special ? `Row ${i + 1} Data` : `Group ${i + 1} Column`;
    
    const div = document.createElement('div');
    div.className = 'form-group';
    div.innerHTML = `
      <label>${label}</label>
      <select id="csv-select-${i}">
         <option value="-1">-- Make a selection --</option>
         ${options}
      </select>
    `;
    container.appendChild(div);
  }
}

function analyzeAndSuggest() {
  if (!parsedCSV) return;
  const banner = $('csv-suggest-banner');
  const bTitle = $('suggest-title');
  const bDetail = $('suggest-detail');
  window._currentSuggestion = null;

  const numericIndices = parsedCSV.headers.map((_, i) => i).filter(i => parsedCSV.colTypes[i] === 'numeric');
  
  if (currentGroups <= numericIndices.length) {
    const suggestedIndices = numericIndices.slice(0, currentGroups);
    bTitle.textContent = 'Smart Suggestion';
    bDetail.textContent = `Found numeric columns for your ${currentTest}: ` + suggestedIndices.map(i => parsedCSV.headers[i]).join(', ');
    window._currentSuggestion = suggestedIndices;
    banner.style.display = 'flex';
  } else {
    banner.style.display = 'none';
  }
}

function applySuggestion() {
  if (!window._currentSuggestion) return;
  for (let i = 0; i < currentGroups; i++) {
    if (window._currentSuggestion[i] !== undefined) {
      const dd = $(`csv-select-${i}`);
      if (dd) dd.value = window._currentSuggestion[i];
    }
  }
  $('csv-suggest-banner').style.display = 'none';
}

function loadCsvIntoGroups() {
  if (!parsedCSV) return;
  
  for (let i = 0; i < currentGroups; i++) {
    const dd = $(`csv-select-${i}`);
    if (!dd || dd.value === "-1") {
      showToast('❌ Please map all required groups');
      return;
    }
    const colIdx = parseInt(dd.value);
    const colData = parsedCSV.columns[colIdx];
    
    // For chi-square or categorical, we might process strings differently.
    // For now, extract numerics since most stats need numbers:
    const validData = parsedCSV.colTypes[colIdx] === 'numeric' 
      ? colData.map(v => Number(v)).filter(v => !isNaN(v))
      // If user forces categorical, we try to map to counts or just pass values if chi-square could use them. Wait, chi-square in this tool expects *counts* (comma separated). So we filter non-empty numerics.
      : colData.filter(v => v.trim() !== '').map((v, idx) => Number(v) || idx); // fallback so it's not totally empty

    const dtGroup = $(`data-group-${i + 1}`);
    if (dtGroup) {
      dtGroup.value = validData.join(', ');
      updateDataStats(i);
    }
  }
  
  showToast('✅ Data loaded successfully!');
  switchDataTab('manual');
  
  $('csv-drop-zone').style.display = '';
  $('csv-column-panel').classList.add('hidden');
  parsedCSV = null;
}

// ─── Visual Effects & Animations ──────────────────────
function initVisualEffects() {
  const observerOptions = { root: null, rootMargin: '0px', threshold: 0.1 };
  window.revealObserver = new IntersectionObserver((entries, obs) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('reveal-visible');
        obs.unobserve(entry.target);
      }
    });
  }, observerOptions);

  const elementsToAnimate = document.querySelectorAll('.card, .chart-container, .desc-stats-section, .assumptions-section, .interpretation-section, .effect-section, .verdict-banner, .stat-card');
  elementsToAnimate.forEach((el, index) => {
    el.classList.add('reveal-hidden');
    el.style.transitionDelay = `${(index % 5) * 0.05}s`;
    window.revealObserver.observe(el);
  });

  const bg = document.getElementById('bg-parallax');
  if (bg) {
    document.addEventListener('mousemove', (e) => {
      const x = (e.clientX / window.innerWidth - 0.5) * 15;
      const y = (e.clientY / window.innerHeight - 0.5) * 15;
      bg.style.transform = `translate(${x}px, ${y}px)`;
    });
  }

  document.addEventListener('mousemove', (e) => {
    const cards = document.querySelectorAll('.card, .chart-container, .desc-stats-section, .assumptions-section, .interpretation-section, .effect-section');
    cards.forEach(card => {
      const rect = card.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      card.style.setProperty('--mouse-x', `${x}px`);
      card.style.setProperty('--mouse-y', `${y}px`);
    });
  });
}

window.retriggerVisuals = function() {
  const resultCards = document.querySelectorAll('#results-content .chart-container, #results-content .desc-stats-section, #results-content .assumptions-section, #results-content .interpretation-section, #results-content .effect-section, #results-content .stat-card, #results-content .verdict-banner');
  resultCards.forEach((c, i) => {
    c.style.transitionDelay = `${(i % 5) * 0.05}s`;
    c.classList.remove('reveal-visible');
    c.classList.add('reveal-hidden');
    if(window.revealObserver) window.revealObserver.unobserve(c);
  });
  
  setTimeout(() => {
    resultCards.forEach(c => {
      if(window.revealObserver) window.revealObserver.observe(c);
    });
  }, 20);
};

