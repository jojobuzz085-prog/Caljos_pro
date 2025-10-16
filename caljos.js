// Currency Converter, Function Plotter, and Scientific Calculator logic

// -----------------------------
// Utilities
// -----------------------------
function formatCurrency(value, currencyCode) {
    try {
        return new Intl.NumberFormat('fr-FR', { style: 'currency', currency: currencyCode }).format(value);
    } catch (_) {
        return value.toFixed(2) + ' ' + currencyCode;
    }
}

// -----------------------------
// Currency Converter
// -----------------------------
// Base rates relative to EUR. These can be adjusted or fetched from an API if needed.
const CURRENCY_RATES_EUR = {
    EUR: 1,
    USD: 1.08,
    GBP: 0.85,
    JPY: 162.0,
    CHF: 0.96,
    CAD: 1.47,
    AUD: 1.62,
    CNY: 7.86,
    XOF: 655.957
};

function convertCurrency(amount, fromCode, toCode) {
    if (!Number.isFinite(amount)) return NaN;
    const fromRate = CURRENCY_RATES_EUR[fromCode];
    const toRate = CURRENCY_RATES_EUR[toCode];
    if (!fromRate || !toRate) return NaN;
    // Convert from source to EUR, then to target
    const inEur = amount / fromRate;
    return inEur * toRate;
}

function updateConversion() {
    const amountEl = document.getElementById('amount');
    const fromEl = document.getElementById('fromCurrency');
    const toEl = document.getElementById('toCurrency');
    const resultEl = document.getElementById('conversionResult');
    if (!amountEl || !fromEl || !toEl || !resultEl) return;

    const amount = parseFloat(amountEl.value);
    const from = fromEl.value;
    const to = toEl.value;

    if (!Number.isFinite(amount)) {
        resultEl.classList.add('error');
        resultEl.textContent = "Veuillez entrer un montant valide";
        return;
    }

    const converted = convertCurrency(amount, from, to);
    if (!Number.isFinite(converted)) {
        resultEl.classList.add('error');
        resultEl.textContent = "Conversion impossible";
        return;
    }

    resultEl.classList.remove('error');
    resultEl.textContent = `${formatCurrency(amount, from)} = ${formatCurrency(converted, to)}`;
}

// -----------------------------
// Function Plotter (Chart.js + math.js)
// -----------------------------
let functionChartInstance = null;

function generateColor(index) {
    const palette = ['#00d4ff', '#ff6b6b', '#4ecdc4', '#feca57', '#a29bfe', '#ff9ff3', '#1dd1a1'];
    return palette[index % palette.length];
}

function parseExpressions(inputValue) {
    return inputValue
        .split(/\r?\n/)
        .map(s => s.trim())
        .filter(s => s.length > 0);
}

function evaluateExpressionFactory(expr) {
    // Support pi alias
    const normalized = expr.replace(/π/g, 'pi');
    const compiled = math.compile(normalized);
    return (x) => {
        const scope = { x };
        // math.js can throw for invalid ops or domains
        const y = compiled.evaluate(scope);
        return typeof y === 'number' ? y : Number(y);
    };
}

function plotFunction() {
    const input = document.getElementById('functionInput');
    const canvas = document.getElementById('chartCanvas');
    const xMinEl = document.getElementById('xMin');
    const xMaxEl = document.getElementById('xMax');
    const samplesEl = document.getElementById('samples');
    if (!input || !canvas) return;

    const exprs = parseExpressions(input.value);
    if (exprs.length === 0) return;

    let xMin = Number(xMinEl && xMinEl.value ? xMinEl.value : -10);
    let xMax = Number(xMaxEl && xMaxEl.value ? xMaxEl.value : 10);
    let samples = Math.max(50, Number(samplesEl && samplesEl.value ? samplesEl.value : 800));
    if (!Number.isFinite(xMin)) xMin = -10;
    if (!Number.isFinite(xMax)) xMax = 10;
    if (xMax <= xMin) xMax = xMin + 1;
    if (!Number.isFinite(samples)) samples = 800;

    const xs = [];
    const step = (xMax - xMin) / samples;
    for (let i = 0; i <= samples; i++) {
        xs.push(xMin + i * step);
    }

    const datasets = [];
    exprs.forEach((expr, idx) => {
        let evaluator;
        try {
            evaluator = evaluateExpressionFactory(expr);
            // quick test
            void evaluator((xMin + xMax) / 2);
        } catch (e) {
            alert(`Expression invalide: "${expr}"`);
            return;
        }

        const ys = [];
        let prevY = null;
        for (const x of xs) {
            let y = NaN;
            try {
                y = evaluator(x);
            } catch (_) {
                y = NaN;
            }
            if (!Number.isFinite(y) || Math.abs(y) > 1e6) {
                ys.push(null);
                prevY = null;
                continue;
            }
            // basic discontinuity break when huge jumps
            if (prevY !== null && Math.abs(y - prevY) > 1e4) {
                ys.push(null);
                prevY = y;
                continue;
            }
            ys.push(y);
            prevY = y;
        }

        datasets.push({
            label: `y = ${expr}`,
            data: ys,
            borderColor: generateColor(idx),
            borderWidth: 2,
            pointRadius: 0,
            tension: 0.1
        });
    });

    if (functionChartInstance) {
        functionChartInstance.destroy();
        functionChartInstance = null;
    }

    functionChartInstance = new Chart(canvas.getContext('2d'), {
        type: 'line',
        data: { labels: xs, datasets },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
                x: { title: { display: true, text: 'x', color: '#b0b0b0' }, ticks: { color: '#b0b0b0', maxTicksLimit: 10 } },
                y: { title: { display: true, text: 'y', color: '#b0b0b0' }, ticks: { color: '#b0b0b0' } }
            },
            plugins: { legend: { labels: { color: '#e0e0e0' } } }
        }
    });
}

function clearPlot() {
    const canvas = document.getElementById('chartCanvas');
    if (functionChartInstance) {
        functionChartInstance.destroy();
        functionChartInstance = null;
    }
    if (canvas) {
        const ctx = canvas.getContext('2d');
        ctx && ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
}

// Expose for onclick handlers in HTML
window.plotFunction = plotFunction;
window.clearPlot = clearPlot;

// -----------------------------
// Scientific Calculator
// -----------------------------
function getDisplay() {
    return document.getElementById('calcDisplay');
}

function addToDisplay(text) {
    const display = getDisplay();
    if (!display) return;
    display.value += text;
}

function addSquare() {
    addToDisplay('**2');
}

function clearDisplay() {
    const display = getDisplay();
    if (!display) return;
    display.value = '';
}

function backspace() {
    const display = getDisplay();
    if (!display) return;
    display.value = display.value.slice(0, -1);
}

function safeEvalExpression(expr) {
    const allowed = ['sin','cos','tan','log','sqrt','abs','pow','min','max','round','floor','ceil','exp'];
    let sanitized = expr
        .replace(/\^/g, '**')
        .replace(/π/g, 'Math.PI');
    for (const name of allowed) {
        const re = new RegExp(`(?<![\w.])${name}\\s*\\(`, 'g');
        sanitized = sanitized.replace(re, `Math.${name}(`);
    }
    // Allow constants
    sanitized = sanitized.replace(/(?<![\w.])e(?![\w.])/g, 'Math.E');
    // eslint-disable-next-line no-new-func
    const fn = new Function('Math', `return (${sanitized});`);
    return fn(Math);
}

function calculate() {
    const display = getDisplay();
    if (!display) return;
    const expr = display.value;
    try {
        const result = safeEvalExpression(expr);
        if (typeof result === 'number' && Number.isFinite(result)) {
            display.value = String(result);
        } else {
            display.value = 'Erreur';
        }
    } catch (_) {
        display.value = 'Erreur';
    }
}

// Expose for onclick handlers in HTML
window.addToDisplay = addToDisplay;
window.addSquare = addSquare;
window.clearDisplay = clearDisplay;
window.backspace = backspace;
window.calculate = calculate;

// -----------------------------
// Wiring & Initialization
// -----------------------------
document.addEventListener('DOMContentLoaded', () => {
    // Currency converter listeners
    const amountEl = document.getElementById('amount');
    const fromEl = document.getElementById('fromCurrency');
    const toEl = document.getElementById('toCurrency');
    if (amountEl) amountEl.addEventListener('input', updateConversion);
    if (fromEl) fromEl.addEventListener('change', updateConversion);
    if (toEl) toEl.addEventListener('change', updateConversion);
    updateConversion();

    // Calculator keyboard support
    const display = getDisplay();
    if (display) {
        // Scope keyboard handling ONLY to the calculator display to avoid
        // interfering with other inputs (converter amount, function input).
        display.addEventListener('keydown', (e) => {
            const key = e.key;
            if (/^[0-9.+\-*/()^]$/.test(key)) {
                e.preventDefault();
                addToDisplay(key === '^' ? '**' : key);
            } else if (key === 'Enter') {
                e.preventDefault();
                calculate();
            } else if (key === 'Backspace') {
                e.preventDefault();
                backspace();
            } else if (key === 'Escape') {
                e.preventDefault();
                clearDisplay();
            }
        });
    }

    // Enable Enter to plot in the function input without affecting calculator
    const functionInput = document.getElementById('functionInput');
    if (functionInput) {
        functionInput.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
                e.preventDefault();
                plotFunction();
            }
        });
    }
});


