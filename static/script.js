// All requests use the same FastAPI server. No API keys reach the browser.
const $ = id => document.getElementById(id);
let result = null;

async function checkHealth() {
    const modeEl = $('mode');
    try {
        const response = await fetch('/health');
        if (!response.ok) throw new Error('Backend unavailable');
        const data = await response.json();
        modeEl.className = `mode-pill ${data.demo ? 'demo' : 'live'}`;
        modeEl.textContent = data.demo
            ? 'Demo Mode · Sample data'
            : 'Live Mode · Treg + OpenAI';
        $('submit').disabled = false;
    } catch {
        modeEl.className = 'mode-pill offline';
        modeEl.textContent = 'Backend offline';
    }
}

function appendInlineBold(parent, text) {
    const parts = text.split(/(\*\*[^*]+\*\*)/g);
    for (const part of parts) {
        if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
            const strong = document.createElement('strong');
            strong.textContent = part.slice(2, -2);
            parent.append(strong);
        } else if (part) {
            parent.append(document.createTextNode(part));
        }
    }
}

function renderReport(container, markdownText) {
    container.replaceChildren();
    const lines = String(markdownText || '').split(/\r?\n/);
    let listEl = null;

    const flushList = () => {
        if (listEl) {
            container.append(listEl);
            listEl = null;
        }
    };

    for (const rawLine of lines) {
        const line = rawLine.trim();
        if (!line) {
            flushList();
            continue;
        }
        if (/^#{1,3}\s+/.test(line)) {
            flushList();
            const h3 = document.createElement('h3');
            h3.textContent = line.replace(/^#{1,3}\s+/, '');
            container.append(h3);
            continue;
        }
        if (/^[-*•]\s+/.test(line)) {
            if (!listEl) listEl = document.createElement('ul');
            const li = document.createElement('li');
            appendInlineBold(li, line.replace(/^[-*•]\s+/, ''));
            listEl.append(li);
            continue;
        }
        flushList();
        const p = document.createElement('p');
        appendInlineBold(p, line);
        container.append(p);
    }
    flushList();
}

function showResult(data) {
    result = data;
    $('result-title').textContent = data.company;
    $('cost').textContent = `Treg cost: $${Number(data.treg_cost_usd).toFixed(6)} · Status: ${data.status}`;
    renderReport($('report'), data.report);

    $('warnings').replaceChildren();
    for (const warning of data.warnings) {
        const p = document.createElement('p');
        p.className = 'warning';
        p.textContent = warning;
        $('warnings').append(p);
    }

    $('evidence').replaceChildren();
    const evidenceList = Array.isArray(data.evidence) ? data.evidence : [];
    $('evidence-count').textContent = `${evidenceList.length} ${evidenceList.length === 1 ? 'source' : 'sources'}`;
    for (const row of evidenceList) {
        const details = document.createElement('details');
        const summary = document.createElement('summary');
        summary.textContent = `[${row.id}] ${row.source}`;
        const pre = document.createElement('pre');
        pre.textContent = JSON.stringify(row.data, null, 2);
        details.append(summary, pre);
        $('evidence').append(details);
    }

    $('calls').textContent = JSON.stringify(data.calls, null, 2);
    document.querySelectorAll('[data-agent]').forEach(card => {
        const done = data.completed.includes(card.dataset.agent);
        card.classList.remove('running');
        card.classList.toggle('done', done);
        card.querySelector('.stage-state').textContent = done ? 'Completed' : 'Skipped';
    });

    $('results').hidden = false;
}

document.querySelectorAll('[data-sample]').forEach(chip => {
    chip.addEventListener('click', () => {
        $('company').value = chip.dataset.sample;
        $('company').focus();
    });
});

$('research-form').addEventListener('submit', async event => {
    event.preventDefault();
    const companyName = $('company').value.trim();
    if (!companyName) return;

    $('submit').disabled = true;
    $('results').hidden = true;
    result = null;
    $('status').className = '';
    $('status').textContent = `Scouting ${companyName}… gathering signals and building your brief.`;

    document.querySelectorAll('[data-agent]').forEach(card => {
        card.classList.remove('done');
        card.classList.add('running');
        card.querySelector('.stage-state').textContent = 'Running…';
    });

    try {
        const response = await fetch('/research', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ company_name: companyName })
        });
        const data = await response.json();
        if (!response.ok) {
            throw new Error(
                typeof data.detail === 'string'
                    ? data.detail
                    : 'Research request failed. Check company name and server logs.'
            );
        }
        showResult(data);
        $('status').textContent = data.status === 'partial'
            ? 'Dossier ready with partial warnings. Review sources below.'
            : 'Dossier ready.';
    } catch (error) {
        $('status').className = 'error';
        $('status').textContent = error.message;
        document.querySelectorAll('[data-agent]').forEach(card => {
            card.classList.remove('running', 'done');
            card.querySelector('.stage-state').textContent = 'Unavailable';
        });
    } finally {
        $('submit').disabled = false;
    }
});

$('copy-brief').addEventListener('click', async () => {
    if (!result) return;
    try {
        await navigator.clipboard.writeText(result.report);
        const btn = $('copy-brief');
        const original = btn.textContent;
        btn.textContent = 'Copied ✓';
        setTimeout(() => { btn.textContent = original; }, 1600);
    } catch {
        // Clipboard unavailable in non-secure context
    }
});

$('download').addEventListener('click', () => {
    if (!result) return;
    const content = result.report + '\n\n## Evidence\n' +
        result.evidence.map(row => `[${row.id}] ${row.source}\n${JSON.stringify(row.data, null, 2)}`).join('\n\n');
    const url = URL.createObjectURL(new Blob([content], { type: 'text/markdown' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = `${result.company.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-dossier.md`;
    link.click();
    URL.revokeObjectURL(url);
});

checkHealth();
