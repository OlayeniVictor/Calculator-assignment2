/* ---------- Shared expression engine ---------- */
function safeEval(expr){
  // Allow only digits, operators, parentheses, decimal points and known function tokens
  if(!/^[0-9+\-*/().%\s]*$/.test(expr)) throw new Error('bad expr');
  // eslint-disable-next-line no-new-func
  return Function('"use strict"; return (' + expr + ')')();
}

function buildExpressionCalculator(prefix){
  let expr = '';
  const exprEl = document.getElementById(prefix + '-expr');
  const resultEl = document.getElementById(prefix + '-result');

  function render(){
    exprEl.textContent = expr || '\u00A0';
  }

  function press(val){
    if(val === 'AC'){
      expr = '';
      resultEl.textContent = '0';
      render();
      return;
    }
    if(val === 'DEL'){
      expr = expr.slice(0, -1);
      render();
      return;
    }
    if(val === '='){
      try{
        const out = safeEval(expr.replace(/×/g,'*').replace(/÷/g,'/'));
        resultEl.textContent = formatNumber(out);
        expr = String(formatNumber(out));
      }catch(e){
        resultEl.textContent = 'Error';
      }
      render();
      return;
    }
    expr += val;
    render();
  }
  return { press };
}

function formatNumber(n){
  if(typeof n !== 'number' || isNaN(n)) return 'Error';
  if(!isFinite(n)) return 'Error';
  // round to 10 significant digits to avoid float noise
  const rounded = parseFloat(n.toPrecision(10));
  return rounded.toString();
}

/* ---------- Tabs ---------- */
document.querySelectorAll('.tab').forEach(tab=>{
  tab.addEventListener('click', ()=>{
    document.querySelectorAll('.tab').forEach(t=>t.classList.remove('active'));
    document.querySelectorAll('.panel').forEach(p=>p.classList.remove('active'));
    tab.classList.add('active');
    document.getElementById('panel-' + tab.dataset.tab).classList.add('active');
  });
});

/* ---------- Basic calculator ---------- */
const basicCalc = buildExpressionCalculator('basic');
const basicLayout = [
  'AC','DEL','%','÷',
  '7','8','9','×',
  '4','5','6','-',
  '1','2','3','+',
  '0','.','=','='
];
(function renderBasic(){
  const wrap = document.getElementById('basic-keys');
  const seen = new Set();
  basicLayout.forEach((k, idx)=>{
    if(k==='=' && seen.has('=')) {
      // merge second '=' into wide equals button already added; skip
      return;
    }
    const btn = document.createElement('button');
    btn.className = 'key';
    btn.textContent = k;
    if(['÷','×','-','+','%'].includes(k)) btn.classList.add('op');
    if(k==='AC' || k==='DEL') btn.classList.add('clear');
    if(k==='='){
      btn.classList.add('equals','wide');
      seen.add('=');
    }
    btn.addEventListener('click', ()=>{
      if(k==='÷') basicCalc.press('/');
      else if(k==='×') basicCalc.press('*');
      else basicCalc.press(k);
    });
    wrap.appendChild(btn);
  });
})();

/* ---------- Scientific calculator ---------- */
let angleMode = 'deg';
document.getElementById('deg-btn').addEventListener('click', ()=>{
  angleMode = 'deg';
  document.getElementById('deg-btn').classList.add('active');
  document.getElementById('rad-btn').classList.remove('active');
});
document.getElementById('rad-btn').addEventListener('click', ()=>{
  angleMode = 'rad';
  document.getElementById('rad-btn').classList.add('active');
  document.getElementById('deg-btn').classList.remove('active');
});

let sciExpr = '';
const sciExprEl = document.getElementById('sci-expr');
const sciResultEl = document.getElementById('sci-result');

function renderSci(){ sciExprEl.textContent = sciExpr || '\u00A0'; }

function toRad(x){ return angleMode === 'deg' ? x * Math.PI / 180 : x; }

function sciPress(val){
  if(val === 'AC'){ sciExpr=''; sciResultEl.textContent='0'; renderSci(); return; }
  if(val === 'DEL'){ sciExpr = sciExpr.slice(0,-1); renderSci(); return; }
  if(val === '='){
    try{
      const out = evaluateScientific(sciExpr);
      sciResultEl.textContent = formatNumber(out);
      sciExpr = String(formatNumber(out));
    }catch(e){
      sciResultEl.textContent = 'Error';
    }
    renderSci();
    return;
  }
  sciExpr += val;
  renderSci();
}

function evaluateScientific(raw){
  let expr = raw
    .replace(/×/g,'*').replace(/÷/g,'/').replace(/\^/g,'**')
    .replace(/π/g,'Math.PI').replace(/e(?![0-9.])/g,'Math.E')
    .replace(/√\(/g,'Math.sqrt(');

  // function tokens -> JS calls, respecting degree/radian mode for trig
  expr = expr.replace(/sin\(/g,'__sin(')
             .replace(/cos\(/g,'__cos(')
             .replace(/tan\(/g,'__tan(')
             .replace(/sinh\(/g,'Math.sinh(')
             .replace(/cosh\(/g,'Math.cosh(')
             .replace(/tanh\(/g,'Math.tanh(')
             .replace(/log\(/g,'Math.log10(')
             .replace(/ln\(/g,'Math.log(')
             .replace(/abs\(/g,'Math.abs(');

  if(!/^[0-9+\-*/().%\s_a-zA-Z*.,]*$/.test(expr)) throw new Error('bad expr');

  const __sin = (x)=>Math.sin(toRad(x));
  const __cos = (x)=>Math.cos(toRad(x));
  const __tan = (x)=>Math.tan(toRad(x));

  // eslint-disable-next-line no-new-func
  const fn = new Function('Math','__sin','__cos','__tan', '"use strict"; return (' + expr + ')');
  return fn(Math, __sin, __cos, __tan);
}

const sciLayout = [
  ['AC','clear'],['DEL','clear'],['(','fn'],[')','fn'],['÷','op'],
  ['sin(','fn'],['cos(','fn'],['tan(','fn'],['π','fn'],['×','op'],
  ['sinh(','fn'],['cosh(','fn'],['tanh(','fn'],['√(','fn'],['-','op'],
  ['log(','fn'],['ln(','fn'],['^','fn'],['e','fn'],['+','op'],
  ['7',''],['8',''],['9',''],['%','op'],['=','equals'],
  ['4',''],['5',''],['6',''],['0',''],['.',''],
  ['1',''],['2',''],['3',''],['abs(','fn'],['=','equals']
];

(function renderSciKeys(){
  const wrap = document.getElementById('sci-keys');
  sciLayout.forEach(([label, cls])=>{
    const btn = document.createElement('button');
    btn.className = 'key' + (cls ? ' ' + cls : '');
    btn.textContent = label;
    btn.addEventListener('click', ()=>{
      if(label==='÷') sciPress('/');
      else if(label==='×') sciPress('*');
      else sciPress(label);
    });
    wrap.appendChild(btn);
  });
})();

/* ---------- Matrix engine ---------- */
const matrixSizeSel = document.getElementById('matrix-size');
const matrixAEl = document.getElementById('matrix-a');
const matrixBEl = document.getElementById('matrix-b');
const matrixOutput = document.getElementById('matrix-output');

function buildMatrixInputs(container, size){
  container.innerHTML = '';
  container.style.gridTemplateColumns = `repeat(${size}, 56px)`;
  for(let i=0;i<size*size;i++){
    const input = document.createElement('input');
    input.type = 'number';
    input.value = '0';
    input.dataset.idx = i;
    container.appendChild(input);
  }
}

function readMatrix(container, size){
  const inputs = container.querySelectorAll('input');
  const m = [];
  for(let r=0;r<size;r++){
    const row = [];
    for(let c=0;c<size;c++){
      const v = parseFloat(inputs[r*size+c].value);
      row.push(isNaN(v) ? 0 : v);
    }
    m.push(row);
  }
  return m;
}

function matAdd(a,b){ return a.map((row,r)=>row.map((v,c)=>v+b[r][c])); }
function matSub(a,b){ return a.map((row,r)=>row.map((v,c)=>v-b[r][c])); }
function matMul(a,b){
  const n = a.length;
  const result = [];
  for(let r=0;r<n;r++){
    const row = [];
    for(let c=0;c<n;c++){
      let sum = 0;
      for(let k=0;k<n;k++) sum += a[r][k]*b[k][c];
      row.push(sum);
    }
    result.push(row);
  }
  return result;
}
function matTranspose(a){
  const n = a.length;
  const result = [];
  for(let r=0;r<n;r++){
    const row = [];
    for(let c=0;c<n;c++) row.push(a[c][r]);
    result.push(row);
  }
  return result;
}
function matDet(a){
  const n = a.length;
  if(n===1) return a[0][0];
  if(n===2) return a[0][0]*a[1][1]-a[0][1]*a[1][0];
  let det = 0;
  for(let c=0;c<n;c++){
    det += ((c%2===0)?1:-1) * a[0][c] * matDet(minor(a,0,c));
  }
  return det;
}
function minor(a,row,col){
  return a.filter((_,r)=>r!==row).map(r=>r.filter((_,c)=>c!==col));
}
function matInverse(a){
  const n = a.length;
  const det = matDet(a);
  if(Math.abs(det) < 1e-12) throw new Error('singular');
  const cof = [];
  for(let r=0;r<n;r++){
    const row = [];
    for(let c=0;c<n;c++){
      const sign = ((r+c)%2===0)?1:-1;
      row.push(sign * matDet(minor(a,r,c)));
    }
    cof.push(row);
  }
  const adj = matTranspose(cof);
  return adj.map(row=>row.map(v=>v/det));
}
function formatMatrix(m){
  return m.map(row=>row.map(v=>formatNumber(parseFloat(v.toFixed(6)))).join('\t')).join('\n');
}

matrixSizeSel.addEventListener('change', ()=>{
  const size = parseInt(matrixSizeSel.value, 10);
  buildMatrixInputs(matrixAEl, size);
  buildMatrixInputs(matrixBEl, size);
  matrixOutput.textContent = 'Result will appear here.';
});
buildMatrixInputs(matrixAEl, 2);
buildMatrixInputs(matrixBEl, 2);

document.querySelectorAll('.matrix-ops button').forEach(btn=>{
  btn.addEventListener('click', ()=>{
    const size = parseInt(matrixSizeSel.value, 10);
    const A = readMatrix(matrixAEl, size);
    const B = readMatrix(matrixBEl, size);
    try{
      let out;
      switch(btn.dataset.op){
        case 'add': out = formatMatrix(matAdd(A,B)); break;
        case 'sub': out = formatMatrix(matSub(A,B)); break;
        case 'mul': out = formatMatrix(matMul(A,B)); break;
        case 'detA': out = 'det(A) = ' + formatNumber(matDet(A)); break;
        case 'detB': out = 'det(B) = ' + formatNumber(matDet(B)); break;
        case 'invA': out = formatMatrix(matInverse(A)); break;
        case 'invB': out = formatMatrix(matInverse(B)); break;
        case 'transA': out = formatMatrix(matTranspose(A)); break;
        case 'transB': out = formatMatrix(matTranspose(B)); break;
      }
      matrixOutput.textContent = out;
    }catch(e){
      matrixOutput.textContent = 'Matrix is singular — inverse does not exist.';
    }
  });
});

/* ---------- Permutations & Combinations ---------- */
function factorial(n){
  if(n < 0) return NaN;
  let result = 1;
  for(let i=2;i<=n;i++) result *= i;
  return result;
}
document.getElementById('combo-calc').addEventListener('click', ()=>{
  const n = parseInt(document.getElementById('combo-n').value, 10);
  const r = parseInt(document.getElementById('combo-r').value, 10);
  const out = document.getElementById('combo-output');
  if(isNaN(n) || isNaN(r) || n < 0 || r < 0 || r > n){
    out.innerHTML = '<div class="row"><span>Error</span><span>Enter valid n ≥ r ≥ 0</span></div>';
    return;
  }
  const nFact = factorial(n);
  const perm = nFact / factorial(n-r);
  const comb = perm / factorial(r);
  out.innerHTML = `
    <div class="row"><span>n!</span><span>${formatNumber(nFact)}</span></div>
    <div class="row"><span>Permutations P(n, r)</span><span>${formatNumber(perm)}</span></div>
    <div class="row"><span>Combinations C(n, r)</span><span>${formatNumber(comb)}</span></div>
  `;
});

/* ---------- Statistics ---------- */
document.getElementById('stats-calc').addEventListener('click', ()=>{
  const raw = document.getElementById('stats-data').value;
  const out = document.getElementById('stats-output');
  const nums = raw.split(/[\s,]+/).filter(s=>s.length).map(Number);
  if(nums.length === 0 || nums.some(isNaN)){
    out.innerHTML = '<div class="row"><span>Error</span><span>Enter a valid list of numbers</span></div>';
    return;
  }
  const n = nums.length;
  const sum = nums.reduce((a,b)=>a+b,0);
  const mean = sum/n;
  const sorted = [...nums].sort((a,b)=>a-b);
  const median = n % 2 === 0
    ? (sorted[n/2 - 1] + sorted[n/2]) / 2
    : sorted[(n-1)/2];
  const variance = nums.reduce((a,b)=>a + Math.pow(b-mean,2), 0) / n;
  const sampleVariance = n > 1 ? nums.reduce((a,b)=>a + Math.pow(b-mean,2), 0) / (n-1) : 0;
  const stdDev = Math.sqrt(variance);
  const sampleStdDev = Math.sqrt(sampleVariance);
  const min = sorted[0];
  const max = sorted[n-1];
  const range = max - min;

  // mode
  const freq = {};
  nums.forEach(v=>{ freq[v] = (freq[v]||0)+1; });
  let maxFreq = 0;
  Object.values(freq).forEach(f=>{ if(f > maxFreq) maxFreq = f; });
  const modes = Object.keys(freq).filter(k=>freq[k]===maxFreq);
  const modeStr = (maxFreq === 1) ? 'None' : modes.join(', ');

  out.innerHTML = `
    <div class="row"><span>Count (n)</span><span>${n}</span></div>
    <div class="row"><span>Sum</span><span>${formatNumber(sum)}</span></div>
    <div class="row"><span>Mean</span><span>${formatNumber(mean)}</span></div>
    <div class="row"><span>Median</span><span>${formatNumber(median)}</span></div>
    <div class="row"><span>Mode</span><span>${modeStr}</span></div>
    <div class="row"><span>Min / Max</span><span>${formatNumber(min)} / ${formatNumber(max)}</span></div>
    <div class="row"><span>Range</span><span>${formatNumber(range)}</span></div>
    <div class="row"><span>Population Variance</span><span>${formatNumber(variance)}</span></div>
    <div class="row"><span>Population Std Dev</span><span>${formatNumber(stdDev)}</span></div>
    <div class="row"><span>Sample Variance</span><span>${formatNumber(sampleVariance)}</span></div>
    <div class="row"><span>Sample Std Dev</span><span>${formatNumber(sampleStdDev)}</span></div>
  `;
});

/* ---------- Keyboard support for basic/scientific ---------- */
window.addEventListener('keydown', (e)=>{
  const activePanel = document.querySelector('.panel.active').id;
  if(activePanel === 'panel-basic'){
    if(/[0-9.+\-*/%()]/.test(e.key)) basicCalc.press(e.key);
    else if(e.key === 'Enter') basicCalc.press('=');
    else if(e.key === 'Backspace') basicCalc.press('DEL');
    else if(e.key === 'Escape') basicCalc.press('AC');
  } else if(activePanel === 'panel-scientific'){
    if(/[0-9.+\-*/%()]/.test(e.key)) sciPress(e.key);
    else if(e.key === 'Enter') sciPress('=');
    else if(e.key === 'Backspace') sciPress('DEL');
    else if(e.key === 'Escape') sciPress('AC');
  }
});
