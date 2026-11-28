function renderSitesTable() {
  const tbody = document.getElementById('sites_tbody');
  document.getElementById('site_count').textContent = `${CIVIC_STATE.sites.length} Verified Sites`;
  if (!CIVIC_STATE.sites.length) {
    tbody.innerHTML = `<tr><td colspan="7">No canon rows loaded yet. Trigger <code>Hoshi Civic &amp; Brownfield Sweep</code> in GitHub Actions for FIPS ${CIVIC_STATE.fips}.</td></tr>`;
    return;
  }
  tbody.innerHTML = CIVIC_STATE.sites.map((s, idx) => `
    <tr class="${CIVIC_STATE.selectedSite === s ? 'selected' : ''}" onclick="selectSite(${idx})">
      <td>${s.rank}</td><td><code>${s.registryId}</code></td><td><strong>${s.name}</strong></td>
      <td>${s.address}</td><td><span class="badge">${s.program}</span></td><td><strong>${s.cuc}</strong></td><td>${s.coords}</td>
    </tr>
  `).join('');
}

window.selectSite = function(idx) {
  CIVIC_STATE.selectedSite = CIVIC_STATE.sites.at(idx);
  renderSitesTable();
  renderInfographics();
};

function renderInfographics() {
  const site = CIVIC_STATE.selectedSite;
  const siteName = (site?.name || document.getElementById('corridor_input').value || 'Target Parcel').slice(0, 34);
  const receptor = (CIVIC_STATE.jurisdiction?.receptors_of_concern?.at(0) || 'Rock River / Municipal Aquifer').slice(0, 34);
  const cocBadge = CIVIC_STATE.parsedDoc ? CIVIC_STATE.parsedDoc.contaminants.slice(0, 3).join(', ') : (site?.program || 'ACRES / RCRA');

  document.getElementById('pathway_svg').innerHTML = `
    <text x="14" y="22" fill="#c084fc" font-family="monospace" font-size="11" font-weight="bold">CONCEPTUAL SITE MODEL // CONTAMINANT &amp; RECEPTOR PATHWAY</text>
    <rect x="14" y="42" width="165" height="68" rx="8" fill="#1e1b2e" stroke="#c084fc"/>
    <text x="24" y="65" fill="#e6f2ec" font-family="monospace" font-size="10" font-weight="bold">SOURCE PARCEL</text>
    <text x="24" y="82" fill="#fbbf24" font-family="monospace" font-size="9">${siteName}</text>
    <text x="24" y="98" fill="#94a3b8" font-family="monospace" font-size="8">COC/Pgm: ${cocBadge.slice(0, 26)}</text>
    <line x1="179" y1="76" x2="225" y2="76" stroke="#fbbf24" stroke-width="2" stroke-dasharray="4"/>
    <rect x="225" y="42" width="155" height="68" rx="8" fill="#16261f" stroke="#34d399"/>
    <text x="235" y="65" fill="#34d399" font-family="monospace" font-size="10" font-weight="bold">MIGRATION VECTOR</text>
    <text x="235" y="82" fill="#e6f2ec" font-family="monospace" font-size="9">Vadose Soil / Plume</text>
    <text x="235" y="98" fill="#94a3b8" font-family="monospace" font-size="8">Phase I/II Gate Active</text>
    <line x1="380" y1="76" x2="422" y2="76" stroke="#34d399" stroke-width="2"/>
    <rect x="422" y="42" width="164" height="68" rx="8" fill="#10222b" stroke="#38bdf8"/>
    <text x="432" y="65" fill="#38bdf8" font-family="monospace" font-size="10" font-weight="bold">PRIMARY RECEPTOR</text>
    <text x="432" y="82" fill="#e6f2ec" font-family="monospace" font-size="9">${receptor}</text>
    <text x="432" y="98" fill="#94a3b8" font-family="monospace" font-size="8">CUC Score: ${site?.cuc || '0.820'}</text>
  `;

  const total = Math.max(50000, Number(document.getElementById('budget_input')?.value || 650000));
  const epa = Math.round(total * 0.45);
  const stateGrant = Math.round(total * 0.30);
  const tif = total - epa - stateGrant;

  document.getElementById('capital_svg').innerHTML = `
    <text x="14" y="22" fill="#34d399" font-family="monospace" font-size="11" font-weight="bold">NON-EXTRACTIVE REMEDIATION CAPITAL STACK ($${total.toLocaleString()})</text>
    <rect x="14" y="42" width="255" height="44" rx="6" fill="rgba(56,189,248,0.25)" stroke="#38bdf8"/>
    <text x="22" y="62" fill="#38bdf8" font-family="monospace" font-size="10" font-weight="bold">EPA MARC Grant (45%)</text>
    <text x="22" y="77" fill="#e6f2ec" font-family="monospace" font-size="10">$${epa.toLocaleString()}</text>
    <rect x="275" y="42" width="170" height="44" rx="6" fill="rgba(52,211,153,0.25)" stroke="#34d399"/>
    <text x="283" y="62" fill="#34d399" font-family="monospace" font-size="10" font-weight="bold">State DCEO/SRP (30%)</text>
    <text x="283" y="77" fill="#e6f2ec" font-family="monospace" font-size="10">$${stateGrant.toLocaleString()}</text>
    <rect x="451" y="42" width="135" height="44" rx="6" fill="rgba(192,132,252,0.25)" stroke="#c084fc"/>
    <text x="459" y="62" fill="#c084fc" font-family="monospace" font-size="10" font-weight="bold">Local TIF (25%)</text>
    <text x="459" y="77" fill="#e6f2ec" font-family="monospace" font-size="10">$${tif.toLocaleString()}</text>
    <text x="14" y="112" fill="#94a3b8" font-family="monospace" font-size="9">Illustrative capital layering: Federal MARC Assessment/Cleanup + State Brownfield Grant + Municipal TIF Increment.</text>
  `;
}

window.openStateDocExplorer = function() {
  const st = (CIVIC_STATE.jurisdiction?.state || 'IL').toUpperCase();
  const portal = st === 'IL'
    ? 'https://illinois.gov'
    : (CIVIC_STATE.jurisdiction?.official_portals?.find(u => !u.includes('enviro.epa.gov')) || 'https://epa.gov');
  window.open(portal, '_blank', 'noopener');
};

window.autoParseStateRecord = function() {
  const raw = (document.getElementById('docuware_paste')?.value || '').trim();
  const siteId = (document.getElementById('state_site_id')?.value || 'UNSPECIFIED').trim();
  if (!raw) return;

  const contaminants = [...new Set((raw.match(/\b(TCE|PCE|Benzene|Toluene|Ethylbenzene|Xylene|BTEX|Lead|Arsenic|Chromium|Cadmium|Mercury|PCBs?|PAHs?|Vinyl Chloride|Chlorinated Solvents?|VOCs?|SVOCs?|PNAs?)\b/gi) || []).map(x => x.toUpperCase()))];
  const nfrMatch = raw.match(/\b(No Further Remediation|NFR|Focused NFR|Comprehensive NFR|35\s*IAC\s*742|TACO|SRP|LUST)\b/gi) || [];
  const controls = [...new Set(nfrMatch.map(x => x.toUpperCase()))];

  CIVIC_STATE.parsedDoc = {
    stateSiteId: siteId,
    contaminants: contaminants.length ? contaminants : ['[NONE DETECTED — VERIFY PDF]'],
    regulatoryFlags: controls.length ? controls : ['[NO NFR/SRP KEYWORD DETECTED]'],
    charCount: raw.length
  };

  const badge = document.getElementById('parsed_badge');
  if (badge) badge.textContent = `PARSED ID ${siteId} (${contaminants.length} COCs)`;

  const corridorEl = document.getElementById('corridor_input');
  if (corridorEl && contaminants.length) {
    corridorEl.value += ` | ID:${siteId} [${contaminants.slice(0, 4).join(', ')}]`;
  }
  renderInfographics();
};

async function copyCivicLumenPayload() {
  const btn = document.getElementById('payload_btn');
  const j = CIVIC_STATE.jurisdiction || {};
  const s = CIVIC_STATE.selectedSite;
  const corridor = document.getElementById('corridor_input')?.value || '';
  const budget = Number(document.getElementById('budget_input')?.value || 650000);

  const raw = [
    `# CIVIC-LEDGER BROWNFIELD RECONNAISSANCE PAYLOAD`,
    `- **Jurisdiction:** ${j.county || 'County'} (${j.state || 'US'}) | **FIPS:** \`${CIVIC_STATE.fips}\``,
    `- **Corridor:** ${corridor}`,
    `- **Selected Site:** ${s ? `${s.name} (Registry ID: ${s.registryId} | Program: ${s.program} | CUC: ${s.cuc} | Coords: ${s.coords})` : 'County-Wide Corridor Sweep'}`,
    `- **Tier 1 Federal:** ${(j.tier_1_federal_baseline?.standards || []).join(', ')}`,
    `- **Tier 2 State:** ${j.tier_2_state_delegation?.cleanup_program || 'N/A'} | ${j.tier_2_state_delegation?.tax_increment_statute || 'N/A'}`,
    `- **Tier 3 Local:** ${(j.tier_3_local_overlay?.municipal_ordinances || []).join('; ')}`,
    `- **Target Remediation Capital Stack:** $${budget.toLocaleString()} (45% EPA MARC / 30% State / 25% Municipal TIF)`,
    `- **Total Ranked Sites Loaded:** ${CIVIC_STATE.sites.length}`,
    CIVIC_STATE.parsedDoc ? `- **Parsed State Record (ID ${CIVIC_STATE.parsedDoc.stateSiteId}):** COCs: ${CIVIC_STATE.parsedDoc.contaminants.join(', ')} | Regulatory Flags: ${CIVIC_STATE.parsedDoc.regulatoryFlags.join(', ')}` : ''
  ].filter(Boolean).join('\n');

  let sha = 'local';
  try {
    const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(raw));
    sha = Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('');
  } catch (_) {}

  const payload = `${raw}\n\n---\n**SHA-256 Provenance Digest:** \`${sha}\`\n*Ready for Lumen 0. Garden Curator -> Stack: County Brownfield.*`;
  await navigator.clipboard.writeText(payload);
  btn.textContent = 'Copied SHA-256 Payload!';
  setTimeout(() => { btn.textContent = 'Copy Lumen Audit Payload'; }, 2200);
}

window.addEventListener('DOMContentLoaded', loadJurisdictionData);
