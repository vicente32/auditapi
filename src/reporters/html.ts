/**
 * HTML Reporter - Self-contained HTML report generator
 * Generates a professional, offline-capable HTML report from audit results
 */

import { AuditResult, Violation } from '../types/config';

const GRADE_COLORS: Record<string, string> = {
  A: '#22c55e',
  B: '#3b82f6',
  C: '#eab308',
  D: '#a855f7',
  F: '#ef4444'
};

const SEVERITY_COLORS: Record<string, string> = {
  error: '#ef4444',
  warn: '#eab308',
  info: '#3b82f6',
  hint: '#6b7280'
};

const SEVERITY_LABELS: Record<string, string> = {
  error: 'Error',
  warn: 'Warning',
  info: 'Info',
  hint: 'Hint'
};

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

function generateCss(gradeColor: string): string {
  return `
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, sans-serif;
      background: #f1f5f9; color: #1e293b; line-height: 1.6;
    }
    .container { max-width: 960px; margin: 0 auto; padding: 24px 16px; }

    /* Header */
    .header {
      background: linear-gradient(135deg, #0f172a, #1e293b);
      color: #fff; padding: 32px; border-radius: 12px; margin-bottom: 24px;
      display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 24px;
    }
    .header-left h1 { font-size: 24px; font-weight: 700; letter-spacing: -0.5px; }
    .header-left p { color: #94a3b8; font-size: 14px; margin-top: 4px; }
    .grade-badge {
      width: 96px; height: 96px; border-radius: 50%;
      background: ${gradeColor}; color: #fff;
      display: flex; align-items: center; justify-content: center;
      font-size: 48px; font-weight: 800; flex-shrink: 0;
      box-shadow: 0 0 0 6px ${gradeColor}33;
    }

    /* Score bar */
    .score-section { margin-bottom: 24px; }
    .score-label { display: flex; justify-content: space-between; font-size: 14px; font-weight: 600; margin-bottom: 6px; }
    .score-track { background: #e2e8f0; border-radius: 8px; height: 16px; overflow: hidden; }
    .score-fill { height: 100%; border-radius: 8px; background: ${gradeColor}; transition: width 0.3s; }

    /* Cards */
    .card { background: #fff; border-radius: 10px; padding: 20px; margin-bottom: 16px; box-shadow: 0 1px 3px rgba(0,0,0,0.06); }
    .card h2 { font-size: 16px; font-weight: 700; margin-bottom: 14px; color: #0f172a; }

    /* File info */
    .file-info { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 12px; }
    .file-info-item label { font-size: 11px; text-transform: uppercase; letter-spacing: 0.5px; color: #64748b; display: block; }
    .file-info-item span { font-size: 14px; font-weight: 500; word-break: break-all; }

    /* Stats */
    .stats { display: grid; grid-template-columns: repeat(auto-fit, minmax(120px, 1fr)); gap: 12px; margin-bottom: 16px; }
    .stat-card { background: #fff; border-radius: 10px; padding: 16px; text-align: center; box-shadow: 0 1px 3px rgba(0,0,0,0.06); }
    .stat-card .value { font-size: 28px; font-weight: 800; }
    .stat-card .label { font-size: 12px; color: #64748b; margin-top: 2px; }

    /* Category bars */
    .category-row { display: flex; align-items: center; margin-bottom: 10px; gap: 12px; }
    .category-name { width: 120px; font-size: 13px; font-weight: 600; text-transform: capitalize; flex-shrink: 0; }
    .category-weight { width: 40px; font-size: 12px; color: #64748b; text-align: right; flex-shrink: 0; }
    .category-track { flex: 1; background: #e2e8f0; border-radius: 6px; height: 12px; overflow: hidden; position: relative; }
    .category-fill { height: 100%; border-radius: 6px; }
    .category-penalty { font-size: 12px; width: 60px; text-align: right; font-weight: 600; flex-shrink: 0; }

    /* Status badges */
    .badge-pass { display: inline-block; background: #22c55e; color: #fff; padding: 4px 14px; border-radius: 20px; font-size: 13px; font-weight: 600; }
    .badge-fail { display: inline-block; background: #ef4444; color: #fff; padding: 4px 14px; border-radius: 20px; font-size: 13px; font-weight: 600; }
    .fatal-banner { background: #fef2f2; border: 1px solid #fecaca; border-radius: 8px; padding: 12px 16px; color: #991b1b; font-weight: 600; margin-bottom: 16px; }

    /* Notes */
    .note { background: #fffbeb; border: 1px solid #fde68a; border-radius: 8px; padding: 12px 16px; color: #92400e; font-size: 13px; margin-bottom: 8px; }

    /* Filters */
    .filters { display: flex; gap: 8px; margin-bottom: 14px; flex-wrap: wrap; }
    .filter-btn {
      border: 1px solid #e2e8f0; background: #fff; padding: 6px 14px; border-radius: 6px;
      font-size: 13px; cursor: pointer; font-weight: 500; transition: all 0.15s;
    }
    .filter-btn:hover { background: #f8fafc; }
    .filter-btn.active { background: #0f172a; color: #fff; border-color: #0f172a; }

    /* Violations table */
    .violations-wrap { max-height: 600px; overflow-y: auto; border-radius: 8px; border: 1px solid #e2e8f0; }
    .violations-table { width: 100%; border-collapse: collapse; font-size: 13px; }
    .violations-table th {
      background: #f8fafc; padding: 10px 12px; text-align: left; font-weight: 600;
      position: sticky; top: 0; border-bottom: 1px solid #e2e8f0; font-size: 12px;
      text-transform: uppercase; letter-spacing: 0.3px; color: #64748b;
    }
    .violations-table td { padding: 10px 12px; border-bottom: 1px solid #f1f5f9; vertical-align: top; }
    .violations-table tr:hover td { background: #f8fafc; }
    .severity-badge {
      display: inline-block; padding: 2px 8px; border-radius: 4px; font-size: 11px;
      font-weight: 600; text-transform: uppercase; color: #fff;
    }
    .msg-text { color: #334155; }
    .path-text { color: #64748b; font-family: monospace; font-size: 12px; }
    .line-text { color: #64748b; font-family: monospace; font-size: 12px; white-space: nowrap; }
    .category-header td { background: #f1f5f9; font-weight: 700; text-transform: capitalize; color: #0f172a; font-size: 13px; }

    /* Empty state */
    .empty-state { text-align: center; padding: 32px; color: #64748b; font-size: 14px; }

    /* Footer */
    .footer { text-align: center; padding: 24px 0; font-size: 12px; color: #94a3b8; }

    @media print {
      body { background: #fff; }
      .container { max-width: 100%; }
      .header { background: #0f172a !important; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
      .grade-badge { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
      .violations-wrap { max-height: none; overflow: visible; }
      .filters { display: none; }
    }
    @media (max-width: 640px) {
      .header { flex-direction: column; text-align: center; }
      .category-name { width: 80px; }
    }
  `;
}

function generateFilterScript(): string {
  return `
    document.addEventListener('DOMContentLoaded', function() {
      var buttons = document.querySelectorAll('.filter-btn');
      var rows = document.querySelectorAll('tr[data-severity]');
      buttons.forEach(function(btn) {
        btn.addEventListener('click', function() {
          var severity = btn.getAttribute('data-filter');
          buttons.forEach(function(b) { b.classList.remove('active'); });
          btn.classList.add('active');
          rows.forEach(function(row) {
            if (severity === 'all' || row.getAttribute('data-severity') === severity) {
              row.style.display = '';
            } else {
              row.style.display = 'none';
            }
          });
          // Also show/hide category headers
          document.querySelectorAll('.category-header').forEach(function(header) {
            var next = header.nextElementSibling;
            var hasVisible = false;
            while (next && !next.classList.contains('category-header')) {
              if (next.style.display !== 'none') hasVisible = true;
              next = next.nextElementSibling;
            }
            header.style.display = hasVisible ? '' : 'none';
          });
        });
      });
    });
  `;
}

function getCategoryColor(category: string): string {
  const colors: Record<string, string> = {
    security: '#ef4444',
    architecture: '#8b5cf6',
    completeness: '#3b82f6',
    structure: '#f59e0b',
    consistency: '#10b981'
  };
  return colors[category] ?? '#64748b';
}

function renderViolationsTable(result: AuditResult): string {
  const allViolations = result.categoryBreakdown.filter(c => c.violations.length > 0);

  if (allViolations.length === 0) {
    return '<div class="empty-state">No violations found. Great job!</div>';
  }

  let rows = '';
  for (const cat of allViolations) {
    rows += `<tr class="category-header"><td colspan="5">${escapeHtml(cat.category)} (${cat.violations.length})</td></tr>\n`;
    for (const v of cat.violations) {
      const color = SEVERITY_COLORS[v.severity] ?? '#64748b';
      const label = SEVERITY_LABELS[v.severity] ?? v.severity;
      const location = v.line !== undefined ? `${v.line}${v.column !== undefined ? ':' + v.column : ''}` : '-';
      rows += `<tr data-severity="${escapeHtml(v.severity)}">
        <td><span class="severity-badge" style="background:${color}">${escapeHtml(label)}</span></td>
        <td><code>${escapeHtml(v.ruleId)}</code></td>
        <td class="msg-text">${escapeHtml(v.message)}</td>
        <td class="path-text">${escapeHtml(v.path)}</td>
        <td class="line-text">${escapeHtml(location)}</td>
      </tr>\n`;
    }
  }

  return `
    <div class="violations-wrap">
      <table class="violations-table">
        <thead><tr>
          <th style="width:80px">Severity</th>
          <th style="width:140px">Rule</th>
          <th>Message</th>
          <th style="width:180px">Path</th>
          <th style="width:60px">Line</th>
        </tr></thead>
        <tbody>${rows}</tbody>
      </table>
    </div>
  `;
}

function buildSeverityFilters(violations: Violation[]): string {
  const counts: Record<string, number> = { error: 0, warn: 0, info: 0, hint: 0 };
  for (const v of violations) {
    counts[v.severity] = (counts[v.severity] ?? 0) + 1;
  }

  let buttons = '<button class="filter-btn active" data-filter="all">All (' + violations.length + ')</button>';
  for (const [sev, label] of Object.entries(SEVERITY_LABELS)) {
    if (counts[sev] > 0) {
      buttons += `<button class="filter-btn" data-filter="${sev}">${label} (${counts[sev]})</button>`;
    }
  }
  return `<div class="filters">${buttons}</div>`;
}

export function generateHtmlReport(result: AuditResult): string {
  const gradeColor = GRADE_COLORS[result.grade] ?? '#64748b';
  const filename = result.filePath.split(/[/\\]/).pop() ?? result.filePath;
  const passLabel = result.passed ? 'PASSED' : 'FAILED';
  const passClass = result.passed ? 'badge-pass' : 'badge-fail';

  const categoryBars = result.categoryBreakdown.map(cat => {
    const pct = Math.round(cat.weight * 100);
    const color = getCategoryColor(cat.category);
    const penalty = cat.pointsDeducted;
    return `
      <div class="category-row">
        <span class="category-name">${escapeHtml(cat.category)}</span>
        <span class="category-weight">${pct}%</span>
        <div class="category-track">
          <div class="category-fill" style="width:${pct}%;background:${penalty > 0 ? color + 'cc' : color}"></div>
        </div>
        <span class="category-penalty" style="color:${penalty > 0 ? '#ef4444' : '#22c55e'}">${penalty > 0 ? '-' + penalty : '0'}</span>
      </div>
    `;
  }).join('');

  const fatalBanner = result.hasFatalErrors
    ? '<div class="fatal-banner">FATAL ERRORS DETECTED — Grade automatically set to F</div>'
    : '';

  let notesHtml = '';
  if (result.notes !== undefined && result.notes.length > 0) {
    notesHtml = result.notes.map(n => `<div class="note">${escapeHtml(n)}</div>`).join('');
  }

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>AuditAPI Report — ${escapeHtml(result.grade)} — ${escapeHtml(filename)}</title>
  <style>${generateCss(gradeColor)}</style>
</head>
<body>
  <div class="container">

    <div class="header">
      <div class="header-left">
        <h1>AuditAPI Report</h1>
        <p>${escapeHtml(filename)}</p>
      </div>
      <div class="grade-badge">${escapeHtml(result.grade)}</div>
    </div>

    ${fatalBanner}

    <div class="card">
      <div class="score-section">
        <div class="score-label">
          <span>Score</span>
          <span>${result.finalScore}/100 &nbsp;<span class="${passClass}">${passLabel}</span></span>
        </div>
        <div class="score-track">
          <div class="score-fill" style="width:${result.finalScore}%"></div>
        </div>
      </div>
    </div>

    <div class="card">
      <div class="file-info">
        <div class="file-info-item"><label>File</label><span>${escapeHtml(result.filePath)}</span></div>
        <div class="file-info-item"><label>Timestamp</label><span>${escapeHtml(result.timestamp)}</span></div>
        <div class="file-info-item"><label>Duration</label><span>${result.duration}ms</span></div>
      </div>
    </div>

    <div class="stats">
      <div class="stat-card"><div class="value" style="color:#ef4444">${result.summary.errorCount}</div><div class="label">Errors</div></div>
      <div class="stat-card"><div class="value" style="color:#eab308">${result.summary.warningCount}</div><div class="label">Warnings</div></div>
      <div class="stat-card"><div class="value" style="color:#3b82f6">${result.summary.infoCount}</div><div class="label">Info</div></div>
      ${result.summary.fatalCount > 0 ? `<div class="stat-card"><div class="value" style="color:#991b1b">${result.summary.fatalCount}</div><div class="label">Fatal</div></div>` : ''}
    </div>

    <div class="card">
      <h2>Category Breakdown</h2>
      ${categoryBars}
    </div>

    ${notesHtml}

    <div class="card">
      <h2>Violations (${result.summary.totalViolations})</h2>
      ${buildSeverityFilters(result.violations)}
      ${renderViolationsTable(result)}
    </div>

    <div class="footer">Generated by AuditAPI v1.1.0 — ${escapeHtml(result.timestamp)}</div>

  </div>
  <script>${generateFilterScript()}</script>
</body>
</html>`;
}
