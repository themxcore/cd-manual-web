// TRIOTRONIK Styleguide – Marketing-Pakete 2026 dynamic loader
// Loads CSV files and renders the packages + options tables

(function(){
  const PACKAGES_CSV = 'assets/data/marketing_pakete_2026.csv';
  const OPTIONS_CSV  = 'assets/data/marketing_pakete_2026_optionen.csv';
  const COMBINED_CSV = 'assets/data/Marketing_Pakete_Preise.csv';

  // Build logical lines (preserve newlines inside quoted fields)
  function getLogicalLines(text) {
    const t = text.replace(/\r\n?/g, '\n');
    const lines = [];
    let cur = '';
    let inQuotes = false;
    for (let i = 0; i < t.length; i++) {
      const ch = t[i];
      if (ch === '"') {
        if (inQuotes && t[i+1] === '"') { cur += '"'; i++; }
        else { inQuotes = !inQuotes; cur += '"'; }
      } else if (ch === '\n' && !inQuotes) {
        lines.push(cur);
        cur = '';
      } else {
        cur += ch;
      }
    }
    if (cur.length) lines.push(cur);
    return lines;
  }

  // Robust CSV parser: handles multi-line quoted fields and ; delimiter
  function parseCSV(text, delimiter = ';') {
    const lines = getLogicalLines(text).filter(l => l.trim().length);
    let rows = [];
    let headers = [];
    for (let i = 0; i < lines.length; i++) {
      const raw = lines[i];
      const line = raw.replace(/^\uFEFF/, ''); // strip BOM if present
      const cells = [];
      let cur = '';
      let inQuotes = false;
      for (let j = 0; j < line.length; j++) {
        const ch = line[j];
        if (ch === '"') {
          if (inQuotes && line[j+1] === '"') { cur += '"'; j++; }
          else { inQuotes = !inQuotes; }
        } else if (ch === delimiter && !inQuotes) {
          cells.push(cur); cur = '';
        } else {
          cur += ch;
        }
      }
      cells.push(cur);
      if (i === 0) headers = cells.map(h => h.trim().replace(/^\uFEFF/, ''));
      else rows.push(Object.fromEntries(cells.map((c,k)=>[headers[k]||`col${k}`, c.trim()])));
    }
    // Trim trailing empty rows where all cells are empty
    rows = rows.filter(obj => Object.values(obj).some(v => String(v||'').trim().length));
    return { headers, rows };
  }

  // Split a combined CSV (packages header first, later an Options header)
  function splitCombinedCSV(text) {
    const lines = getLogicalLines(text);
    const idx = lines.findIndex(l => l.replace(/^\uFEFF/, '').trim().toLowerCase().startsWith('option;beschreibung;preis'));
    if (idx === -1) return { packagesText: text, optionsText: '' };
    const packagesText = lines.slice(0, idx).join('\n');
    const optionsText  = lines.slice(idx).join('\n');
    return { packagesText, optionsText };
  }

  async function fetchCSV(url) {
    const res = await fetch(url, { cache: 'no-cache' });
    if (!res.ok) throw new Error(`Failed to load ${url}: ${res.status}`);
    return await res.text();
  }

  function createListFromPiped(text) {
    // Items separated by | or newlines, optional leading bullets
    const items = (text || '')
      .split(/\||\n/g)
      .map(s => s.replace(/^\s*[\-•]\s*/, '').trim())
      .filter(Boolean);
    const ul = document.createElement('ul');
    ul.className = 'mb-0';
    for (const it of items) {
      const li = document.createElement('li');
      li.textContent = it;
      ul.appendChild(li);
    }
    return ul;
  }

  function formatEuro(value, hasDecimals=false) {
    try {
      const fmt = new Intl.NumberFormat('de-AT', {
        minimumFractionDigits: hasDecimals ? 2 : 0,
        maximumFractionDigits: hasDecimals ? 2 : 0,
      });
      return `${fmt.format(value)} \u20AC`;
    } catch { return `${value} \u20AC`; }
  }

  function formatEuroRange(raw) {
    if (!raw) return '';
    const s = String(raw).replace(/€|EUR/gi,'').trim();
    // Match optional prefix (e.g., "ab ", "+"), first number, optional range second number, and suffix (e.g., "aufwärts")
    const m = s.match(/^\s*(?<prefix>[^0-9+\-–—]*)?(?<plus>\+)?\s*(?<first>[0-9.\s]+(?:,[0-9]+)?)(?:\s*[\-–—]\s*(?<second>[0-9.\s]+(?:,[0-9]+)?))?\s*(?<suffix>.*)$/);
    if (!m) return s; // e.g., "auf Anfrage"
    const g = m.groups || {};
    const toNumber = (t)=>{
      const norm = String(t||'').replace(/\s+/g,'').replace(/\./g,'').replace(/,(\d+)/,'.$1');
      const n = parseFloat(norm);
      return isFinite(n) ? n : null;
    };
    const firstStr = g.first || '';
    const secondStr = g.second || '';
    const hasDecimals = /,\d+/.test(firstStr) || /,\d+/.test(secondStr);
    const first = toNumber(firstStr);
    const second = g.second ? toNumber(secondStr) : null;
    if (first == null) return s;
    const fmt = new Intl.NumberFormat('de-AT', {
      minimumFractionDigits: hasDecimals ? 2 : 0,
      maximumFractionDigits: hasDecimals ? 2 : 0,
    });
    const parts = [];
    if (g.prefix) parts.push(g.prefix.trim()+ (g.prefix.endsWith(' ')?'': ' '));
    if (g.plus) parts.push('+');
    parts.push(fmt.format(first));
    if (second != null) parts.push('–'+fmt.format(second));
    parts.push(' \u20AC');
    if (g.suffix) parts.push(' '+g.suffix.trim());
    return parts.join('').replace(/\s+/g,' ').trim();
  }

  function renderPackages(rows) {
    const tbody = document.querySelector('#marketing-packages-tbody');
    if (!tbody) return;
    tbody.innerHTML = '';
    const anchorIds = {
      'Basic': 'marketing-basic-2026',
      'Advanced': 'marketing-advanced-2026',
      'Premium': 'marketing-premium-2026'
    };
    for (const row of rows) {
      const tr = document.createElement('tr');
      const pkg = (row['Paket']||'').trim();
      const idKey = pkg.startsWith('Basic') ? 'Basic' : pkg.startsWith('Advanced') ? 'Advanced' : 'Premium';
      tr.id = anchorIds[idKey] || '';

      const thP = document.createElement('th'); thP.setAttribute('scope','row'); thP.className = 'fw-semibold'; thP.textContent = pkg;

      const tdL = document.createElement('td');
      const vhL = document.createElement('span'); vhL.className = 'visually-hidden'; vhL.textContent = 'Leistungen: ';
      tdL.appendChild(vhL);
      tdL.appendChild(createListFromPiped(row['Leistungen']||''));

      const tdD = document.createElement('td'); tdD.className = 'text-nowrap';
      const vhD = document.createElement('span'); vhD.className = 'visually-hidden'; vhD.textContent = 'Dauer: ';
      tdD.appendChild(vhD);
      tdD.appendChild(document.createTextNode(row['Dauer']||''));

      const tdPr= document.createElement('td'); tdPr.className = 'text-end text-nowrap';
      const vhP = document.createElement('span'); vhP.className = 'visually-hidden'; vhP.textContent = 'Preis: ';
      tdPr.appendChild(vhP);
      tdPr.appendChild(document.createTextNode(formatEuroRange(row['Preis (€ netto)']||row['Preis']||'')));

      tr.append(thP, tdL, tdD, tdPr);
      tbody.appendChild(tr);
    }
  }

  function renderOptions(rows) {
    const tbody = document.querySelector('#marketing-options-tbody');
    if (!tbody) return;
    tbody.innerHTML = '';
    for (const row of rows) {
      const tr = document.createElement('tr');
      const thO = document.createElement('th'); thO.setAttribute('scope','row'); thO.textContent = row['Option']||'';
      const tdB = document.createElement('td');
      const vhB = document.createElement('span'); vhB.className = 'visually-hidden'; vhB.textContent = 'Beschreibung: ';
      tdB.appendChild(vhB);
      // Split optional multi-line description (piped)
      const desc = (row['Beschreibung']||'').split('|').map(s=>s.trim()).filter(Boolean);
      if (desc.length > 1) {
        const div = document.createElement('div');
        div.textContent = desc[0];
        const small = document.createElement('div');
        small.className = 'text-muted small';
        small.textContent = desc.slice(1).join(' • ');
        tdB.append(div, small);
      } else {
        tdB.appendChild(document.createTextNode(desc[0] || (row['Beschreibung']||'')));
      }
      const tdP = document.createElement('td'); tdP.className = 'text-end text-nowrap';
      const vhP = document.createElement('span'); vhP.className = 'visually-hidden'; vhP.textContent = 'Preis: ';
      tdP.appendChild(vhP);
      tdP.appendChild(document.createTextNode(formatEuroRange(row['Preis (€ netto)']||row['Preis']||'')));
      tr.append(thO, tdB, tdP);
      tbody.appendChild(tr);
    }
  }

  async function init() {
    try {
      // Try combined CSV first; fall back to separate files
      let combinedText = '';
      try {
        combinedText = await fetchCSV(COMBINED_CSV);
      } catch (_) {
        combinedText = '';
      }

      if (combinedText) {
        const { packagesText, optionsText } = splitCombinedCSV(combinedText);
        const pkgData = parseCSV(packagesText, ';');
        const optData = optionsText.trim().length ? parseCSV(optionsText, ';') : { rows: [] };
        renderPackages(pkgData.rows);
        renderOptions(optData.rows);
      } else {
        const [pkgCSV, optCSV] = await Promise.all([fetchCSV(PACKAGES_CSV), fetchCSV(OPTIONS_CSV)]);
        const pkgData = parseCSV(pkgCSV, ';');
        const optData = parseCSV(optCSV, ';');
        renderPackages(pkgData.rows);
        renderOptions(optData.rows);
      }
    } catch (e) {
      console.error('Marketing-Pakete Loader:', e);
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();

