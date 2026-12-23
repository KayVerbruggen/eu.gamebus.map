// The project map. Everything it shows comes from window.D, which build.py writes from the YAML files.
// Tabs are questions, not people: new work is a new story, diagram, part or speed topic.
{
  const D = window.D, P = D.parts, T = D.totals;
  const $ = (q) => document.querySelector(q);
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const sum = (c) => c.pass + c.fail + c.skip + c.none;
  const find = (list, id) => list.find((x) => x.id === id);
  const date = (iso) => iso.split('-').reverse().join('/');
  const C = D.choices, choice = (id) => `<a class="plink" href="#decisions/${id}">${esc(C.items[id].ask)}</a>`;
  const toDecide = (test) => Object.keys(C.items).filter((id) => test(C.items[id])).map(choice);
  const keptBy = (x) => `Kept by ${x.owners.map((o) => `@${esc(o.handle)}, ${esc(o.role)}`).join(' and ')}`;

  // ---------------------------------------------------------------- tests

  const KIND = { pass: 'passes', fail: 'fails', skip: 'skipped', none: 'no test yet' };
  const bar = (c) => `<span class="bar" role="img" aria-label="${c.pass} of ${sum(c)} pass">${Object.keys(KIND).filter((k) => c[k]).map((k) => `<i class="${k}" style="flex:${c[k]}"></i>`).join('')}</span>`;
  const tested = (s) => `${s.steps.filter((x) => x.test?.kind === 'pass').length} of ${s.steps.length} steps tested`;
  const proof = (s) => `<span class="dots" aria-hidden="true">${s.steps.map((x) => `<i class="${x.test?.kind || ''}"></i>`).join('')}</span><span>${tested(s)}</span>`;
  const TESTED = { pass: 'Test passes', fail: 'Test fails', skip: 'Skipped in the last run', none: 'No test yet' };
  const mark = (k) => `<i class="ic ${{ pass: '', fail: 'bad' }[k] ?? 'no'}">${{ pass: '✓', fail: '!' }[k] || ''}</i>`;
  const test = (x) => {
    const k = x.test?.kind || 'none', word = TESTED[k], icon = mark(k);
    return x.test ? `<details class="tst"><summary>${icon}<span>${word}</span></summary><p>${esc(x.test.name)} (${x.test.id})</p></details>` : `<div class="tst none">${icon}${word}</div>`;
  };

  // ---------------------------------------------------------------- screens

  const shot = (f) => `shots/${f}.webp`;
  const img = (f, alt) => `<button type="button" class="shot" data-zoom="${f}" data-cap="${esc(alt)}"><img src="${shot(f)}" alt="${esc(alt)}" width="585" height="1266" loading="lazy"></button>`;
  // A 585 by 640 window on a screen. In a story it has a ring around what the step is about, and a click opens the whole screen.
  const thumb = (s) => `<span class="crop"><img src="${shot(s.shot)}" alt="" width="585" height="1266" style="top:${-s.top / 6.4}%"></span>`;
  const crop = (s) => `<button type="button" class="crop" data-zoom="${s.shot}" data-box="${s.box}" data-cap="${esc(s.text)}"><img src="${shot(s.shot)}" alt="${esc(s.text)}" width="585" height="1266" style="top:${-s.top / 6.4}%"><i style="left:${s.box[0] / 5.85}%;width:${s.box[2] / 5.85}%;top:${(s.box[1] - s.top) / 6.4}%;height:${s.box[3] / 6.4}%"></i></button>`;
  const groupOf = (name) => Object.values(P).find((p) => p.name === name)?.group || 'ext';
  const talk = ([from, says, to]) => `<div class="talk"><span class="g-${groupOf(from)}">${esc(from)}</span><em>${esc(says)}</em><span class="g-${groupOf(to)}">${esc(to)}</span></div>`;
  const see = (x) => x.shot ? crop(x) : talk(x.talk);

  // ---------------------------------------------------------------- user stories

  const LANES = ['in', 'use', 'code', 'tgg', 'vault'];
  const process = (s) => {
    const n = s.steps.length, top = 4, g = (id) => `g-${P[id].group}`;
    const lanes = Object.keys(P).filter((id) => s.steps.some((x) => x.does[id])).sort((a, b) => LANES.indexOf(P[a].group) - LANES.indexOf(P[b].group));
    const cells = lanes.map((id, r) => {
      let h = `<button type="button" class="lane ${g(id)}" data-part="${id}" style="grid-row:${top + r}"><span>${esc(P[id].name)}</span></button>`;
      for (let i = 0, j; i < n; i = j) {
        const does = s.steps[i].does[id];
        for (j = i + 1; does && j < n && s.steps[j].does[id] === does;) j++;
        if (does) h += `<div class="cell ${g(id)} ${j - i > 1 ? 'wide' : ''}" style="grid-row:${top + r};grid-column:${i + 2}/${j + 2}">${esc(does)}</div>`;
      }
      return h;
    }).join('');
    const wires = s.steps.map((x, i) => {
      const on = lanes.flatMap((id, r) => x.does[id] ? [r] : []);
      return on.length > 1 ? `<i class="wire" style="grid-column:${i + 2};grid-row:${top + on[0]}/${top + on.at(-1) + 1}"></i>` : '';
    }).join('');
    const end = top + lanes.length;
    return `<div class="bp" style="grid-template-columns:150px repeat(${n},minmax(0,1fr))"><span class="lab" style="grid-row:1/3">${s.steps.some((x) => x.shot) ? 'What people see' : 'Who talks to whom'}</span>
${s.steps.map((x, i) => `<p class="say" style="grid-row:1;grid-column:${i + 2}"><b>${i + 1}</b>${esc(x.text)}</p><div style="grid-row:2;grid-column:${i + 2}">${see(x)}</div>`).join('')}
<div class="rule" style="grid-row:3">What happens behind it</div>${wires}${cells}<i class="end" style="grid-row:${end}"></i>
<span class="lab" style="grid-row:${end + 1}">Is it tested?</span>${s.steps.map((x, i) => `<div style="grid-row:${end + 1};grid-column:${i + 2}">${test(x)}</div>`).join('')}</div>
<ol class="vs">${s.steps.map((x, i) => `<li><p class="say"><b>${i + 1}</b>${esc(x.text)}</p>${see(x)}${lanes.filter((id) => x.does[id]).map((id) => `<button type="button" class="cell ${g(id)}" data-part="${id}"><b>${esc(P[id].name)}</b><span>${esc(x.does[id])}</span></button>`).join('')}${test(x)}</li>`).join('')}</ol>`;
  };

  // ---------------------------------------------------------------- diagrams

  const usedBy = (id) => Object.values(P).filter((p) => p.uses.some((u) => u.part === id)).map((p) => p.id);
  let later = false; // the switch on the Architecture tab: today, or the design in `later`
  // The diagram on screen. A `later` design has its own links, and only the nodes that are new or say something else.
  const shown = () => { const d = find(D.diagrams, at.arch); return later && d.later ? { ...d, ...d.later, nodes: { ...d.nodes, ...d.later.nodes } } : d; };
  const linksOf = (d) => d.auto === 'imports' ? Object.values(P).filter((p) => !d.without?.includes(p.group)).flatMap((p) => p.uses.filter((u) => u.kind === 'imports').map((u) => [p.id, u.part])) : d.links || [];
  const groupIn = (d, id) => d.nodes?.[id]?.group || P[id]?.group || 'ext';
  // What the colours and the dashed line mean, only for those this diagram has.
  const legend = (d) => {
    const links = linksOf(d), has = new Set(links.flatMap(([a, b]) => [groupIn(d, a), groupIn(d, b)]));
    const items = [...D.groups, { id: 'ext', name: 'Outside the project' }].filter((g) => has.has(g.id)).map((g) => `<li><i class="g-${g.id}"></i>${esc(g.name)}</li>`);
    if (links.some((l) => l[3]?.startsWith('planned'))) items.push('<li><i class="dash"></i>Planned, not connected yet</li>');
    return `<ul class="legend" aria-label="What the colours mean">${items.join('')}</ul>`;
  };
  const mermaidText = (d) => {
    const nodes = d.nodes || {}, links = linksOf(d);
    const seen = new Set();
    // Mermaid lays nodes out in the order it meets them, so each is described where a link first names it.
    const node = (id) => {
      if (seen.has(id)) return id;
      seen.add(id);
      const n = typeof nodes[id] === 'object' && nodes[id] || { line: nodes[id] }, part = P[id], group = groupIn(d, id);
      const label = `"<b>${esc(n.name || part.name)}</b>${n.line ? `<br/>${esc(n.line)}` : ''}"`;
      return `${id}${group === 'ext' ? `([${label}])` : n.shape === 'store' ? `[(${label})]` : `[${label}]`}:::${group}`;
    };
    // A frame drawn around some of the nodes, such as what runs inside the vault.
    const frame = d.frame ? `\n  subgraph frame ["<b>${esc(d.frame.name)}</b>"]\n${d.frame.nodes.map((id) => `    ${id}\n`).join('')}  end` : '';
    return `flowchart LR\n${links.map(([a, b, label, style]) => `  ${node(a)} ${{ both: '<-->', planned: '-.->', 'planned both': '<-.->' }[style] || '-->'}${label ? `|"${esc(label)}"|` : ''} ${node(b)}`).join('\n')}${frame}`;
  };
  let mermaidLoads;
  const getMermaid = () => mermaidLoads ||= new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'mermaid.min.js'; s.onload = () => ok(window.mermaid); s.onerror = () => { mermaidLoads = null; no(new Error('mermaid.min.js did not load')); }; document.head.append(s); });
  let drawing = 0;
  const draw = async (d) => {
    const box = $('.dia'), me = ++drawing, tint = document.createElement('i');
    document.body.append(tint);
    const color = (v) => { tint.style.color = `var(--${v})`; return getComputedStyle(tint).color.replace(/^rgb\((\d+), (\d+), (\d+)\)$/, (_, ...c) => `#${c.slice(0, 3).map((x) => (+x).toString(16).padStart(2, '0')).join('')}`); };
    const ink = color('ink'), bg = color('bg'), line = color('b-code');
    const classes = D.groups.map(({ id: k }) => `  classDef ${k} fill:${color(`c-${k}`)},stroke:${color(`b-${k}`)},stroke-width:1.5px,color:${ink},rx:10,ry:10`).join('\n');
    const all = `${mermaidText(d)}\n${classes}\n  classDef ext fill:${bg},stroke:${line},color:${ink}`;
    const theme = { fontFamily: '"Instrument Sans",system-ui,sans-serif', fontSize: '16px', primaryTextColor: ink, lineColor: line, edgeLabelBackground: bg, primaryColor: color('c-code'), tertiaryColor: bg, clusterBkg: bg, clusterBorder: color('b-vault') };
    tint.remove();
    try {
      const mermaid = await getMermaid();
      await document.fonts.load('600 16px "Instrument Sans"').catch(() => {});
      mermaid.initialize({ startOnLoad: false, securityLevel: 'loose', theme: 'base', themeVariables: theme, flowchart: { curve: 'basis', nodeSpacing: 34, rankSpacing: 64, padding: 14, htmlLabels: true, useMaxWidth: true } });
      const { svg } = await mermaid.render(`mm${me}`, all);
      if (me !== drawing || !box.isConnected) return;
      box.innerHTML = svg;
      box.querySelectorAll('.node').forEach((n) => {
        const id = n.id.match(/flowchart-(.+)-\d+$/)?.[1];
        if (d.nodes?.[id]?.opens) n.dataset.opens = d.nodes[id].opens; else if (P[id]) n.dataset.part = id; else { n.classList.add('no'); return; }
        n.setAttribute('tabindex', '0');
        n.setAttribute('role', 'button');
      });
    } catch (e) { console.error(e); box.innerHTML = '<p class="hint">The diagram could not be drawn. Reload the page to try again.</p>'; }
  };

  // ---------------------------------------------------------------- speed

  // A value in a speed file is a number, a number with a star ("173000*"), or words ("not measured").
  const val = (v) => typeof v === 'number' ? v : /^[\d.]+\*$/.test(v ?? '') ? parseFloat(v) : null;
  const ms = (v) => v < 1000 ? `${v < 10 ? v : Math.round(v)} ms` : `${(v / 1000).toFixed(v < 19950 ? 1 : 0).replace(/\.0$/, '')} s`;
  const show = (v, unit) => val(v) === null ? esc(v ?? '–') : (unit === 'ms' ? ms(val(v)) : `${val(v).toLocaleString('en')}${unit === '%' ? '%' : ` ${esc(unit || '')}`}`) + (String(v).endsWith('*') ? '*' : '');
  // One axis per block: logarithmic for times, because they run from milliseconds to minutes, and from zero for anything else.
  const scale = (b, values) => {
    const max = Math.max(...values.map(val).filter((v) => v !== null), b.limit || 0);
    let at, ticks;
    if (b.unit === 'ms') {
      const hi = Math.log10(max * 1.2) - 1;
      at = (v) => (Math.log10(Math.max(v, 10)) - 1) / hi * 100;
      ticks = [[10, '10 ms'], [100, '0.1 s'], [1e3, '1 s'], [1e4, '10 s'], [1e5, '100 s'], [1e6, '1,000 s']].filter(([v]) => v <= max * 1.2);
    } else {
      const raw = max / 4, p = 10 ** Math.floor(Math.log10(raw)), step = [1, 2, 2.5, 5, 10].find((k) => k * p >= raw) * p;
      at = (v) => v / (max * 1.06) * 100;
      ticks = [0, 1, 2, 3, 4].map((i) => +(i * step).toPrecision(6)).filter((v) => v <= max * 1.06).map((v) => [v, show(v, b.unit)]);
    }
    const plot = (a, z) => { const [x, y] = [val(a), val(z)]; return `<div class="plot${x === null && y === null ? ' nil' : ''}" aria-hidden="true">${x !== null && y !== null ? `<u style="left:${Math.min(at(x), at(y))}%;width:${Math.abs(at(x) - at(y))}%"></u>` : ''}${x !== null ? `<i class="mk" style="left:${at(x)}%"></i>` : ''}${y !== null ? `<i class="mk b" style="left:${at(y)}%"></i>` : ''}</div>`; };
    return { plot, style: b.limit ? `--one:${at(b.limit)}%` : '--one:100%;--mark:none', axis: `<div class="ax">${ticks.map(([v, n]) => `<span style="left:${at(v)}%">${v === b.limit ? `<b>${n}</b>` : n}</span>`).join('')}</div>` };
  };
  const pick = {}; // which view of a compare block and which case of a steps block is on, per block
  const switcher = (cls, key, names, on) => names.length < 2 ? '' : `<div class="${cls}">${names.map((n, i) => `<button type="button" data-pick="${key}" data-i="${i}" aria-current="${i === on}">${esc(n)}</button>`).join('')}</div>`;
  const head = (b, line) => `${b.title ? `<h2>${esc(b.title)}</h2>` : ''}${line ? `<p class="lead">${esc(line)}</p>` : ''}`;
  const foot = (x) => x.foot ? `<p class="hint">${esc(x.foot)}</p>` : '';
  const BLOCK = {
    compare: (b, key) => {
      const i = pick[key] || 0, v = b.views[i], s = scale(b, b.views.flatMap((w) => w.groups.flatMap((g) => g.rows.flatMap((r) => [r.a, r.b]))));
      return `${head(b)}${switcher('seg', key, b.views.map((w) => w.name), i)}${v.line ? `<p class="lead">${esc(v.line)}</p>` : ''}
<div class="spd" style="${s.style}"><div class="h"><span></span>${s.axis}<span>${v.a ? `<i class="mk"></i>${esc(v.a)}` : ''}</span><span><i class="mk b"></i>${esc(v.b)}</span></div>
${v.groups.map((g) => `${g.name ? `<div class="g"><span>${esc(g.name)}</span></div>` : ''}${g.rows.map((r) => `<div class="r"><span class="n">${esc(r.name)}${r.note ? `<small>${esc(r.note)}</small>` : ''}</span>${s.plot(r.a, r.b)}<span class="v">${v.a ? show(r.a, b.unit) : ''}</span><span class="v now">${show(r.b, b.unit)}</span></div>`).join('')}`).join('')}</div>${foot(v)}`;
    },
    steps: (b, key) => {
      const c = pick[key] || 0, s = scale(b, b.rows.flatMap((r) => r.values));
      return `${head(b, b.line)}${switcher('pills in', key, b.cases, c)}
<div class="lad" style="${s.style}"><div class="h"><span>Step</span><span>Change</span>${s.axis}<span></span><span>Downside</span><span>${esc(b.option_head || '')}</span></div>
${b.rows.map((r) => `<details class="${r.line_above ? 'brk' : ''}"><summary class="row"><span class="id">${esc(r.id)}</span><span>${esc(r.change)}</span>${s.plot(null, r.values[c])}<span class="v ${val(r.values[c]) === null ? 'no' : ''}">${show(r.values[c], b.unit)}</span><span class="d">${r.downside ? `<span class="k">Downside: </span>${esc(r.downside)}` : ''}</span><span class="d">${r.option ? `<span class="k">Left out: </span>${esc(r.option)}<small>${r.against ? ` Against ${esc(r.against)}` : ''}</small>` : ''}</span></summary><p>${esc(r.why)}</p></details>`).join('')}</div>${foot(b)}`;
    },
    table: (b) => {
      const t = `<div class="scroll"><table class="tbl"><thead><tr>${b.head.map((h) => `<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${b.rows.map((r) => `<tr>${r.map((c) => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
      return b.fold ? `<details class="fold"><summary>${esc(b.title)}</summary>${b.line ? `<p class="lead">${esc(b.line)}</p>` : ''}${t}${foot(b)}</details>` : `${head(b, b.line)}${t}${foot(b)}`;
    },
    numbers: (b) => `${head(b, b.line)}<div class="three">${b.items.map(([n, what]) => `<div><b>${esc(n)}</b><p>${esc(what)}</p></div>`).join('')}</div>${foot(b)}`,
    figure: (b) => `${head(b, b.line)}<figure><img src="figures/${esc(b.file)}" alt="${esc(b.alt)}" loading="lazy">${b.caption ? `<figcaption class="hint">${esc(b.caption)}</figcaption>` : ''}</figure>`,
  };

  // ---------------------------------------------------------------- progress

  const STATE = { done: 'Done', doing: 'In progress', planned: 'Planned' };
  const tally = (rows) => { const all = rows.flatMap((r) => r.goals); return Object.fromEntries(Object.keys(STATE).map((k) => [k, all.filter((o) => o.state === k).length])); };
  const goal = (o) => {
    const n = o.tests.length, reqs = o.requirements;
    const more = [`<p><b>Done when</b>${esc(o.done_when)}</p>`, o.reopened && `<p><b>Open again because</b>${esc(o.reopened)}</p>`, o.left && `<p><b>Left to do</b>${esc(o.left)}</p>`,
      reqs.length ? `<p><b>Requirements</b></p><dl class="rq">${reqs.map((r) => `<dt>${esc(r.id)}</dt><dd><b>${esc(r.name)}</b>${esc(r.text)} <small>${r.met ? 'Met' : r.agreed ? 'Not met yet' : 'Waits for an agreed value'}</small></dd>`).join('')}</dl>` : o.state === 'done' && '<p><b>Requirements</b>None written yet</p>', n && `<p><b>Tests</b></p><ul class="ts">${o.tests.map((x) => `<li>${mark(x.kind)}<span>${esc(x.name)} <small>${TESTED[x.kind]}</small></span></li>`).join('')}</ul>`, o.note && `<p>${esc(o.note)}</p>`,
      ...toDecide((d) => d.goals.includes(o.id)).map((x) => `<p><b>Still to decide</b>${x}</p>`),
      o.links.length && `<p class="ls">${o.links.map(([to, name]) => `<a class="plink" href="${esc(to)}"${to[0] === '#' ? '' : ' target="_blank" rel="noopener"'}>${esc(name)}</a>`).join('')}</p>`].filter(Boolean).join('');
    const proof = { tests: `${n} test${n > 1 ? 's' : ''} pass${n > 1 ? '' : 'es'}`, measured: 'Measured', document: 'In a document', own: 'Tests of its own' }[o.proof];
    const tags = [o.reopened && '<em class="bad">Was done, and is open again</em>', proof && `<em>${proof}${reqs.length ? `, ${reqs.length} requirement${reqs.length > 1 ? 's' : ''}` : ''}</em>`, o.by && `<em>Aim: ${esc(o.by)}</em>`, o.needs && `<em class="wait">Needs ${esc(o.needs)}</em>`].filter(Boolean).join('');
    const face = `<i class="st ${o.state}"></i><span><b>${esc(o.name)}</b>${esc(o.text).replace(/ (\S+)$/, ' <u>$1</u>')}${tags}</span>`;
    return `<details class="oc"><summary>${face}</summary><div>${more}</div></details>`;
  };
  // What each state means, next to its number, and how the done goals are proven.
  const MEANS = { done: 'What it says under "Done when" is true on the main version. Every test behind it passes, and its requirements are met. If that changes, the page opens the goal again.', doing: 'Somebody works on it now. The goal says what is left.', planned: 'Not started. The goal already says when it counts as done.' };
  const proven = (list) => {
    const done = list.flatMap((g) => g.goals).filter((o) => o.state === 'done'), by = (k) => done.filter((o) => o.proof === k).length;
    const ways = [['tests', 'are proven by tests on the whole system'], ['document', 'by a document'], ['measured', 'by a measurement'], ['own', 'by tests of its own']].filter(([k]) => by(k)).map(([k, how]) => `${by(k)} ${how}`);
    return `Of the ${done.length} done goals, ${ways.join(', ').replace(/, ([^,]*)$/, ' and $1')}. ${done.filter((o) => o.requirements.length).length} also have a written requirement.`;
  };
  const board = (list) => `<div class="pg"><div class="h"><span></span>${Object.entries(STATE).map(([k, n]) => `<span><i class="st ${k}"></i>${n}</span>`).join('')}</div>
${list.map((g) => `<section id="progress-${g.id}"><header><h3>${esc(g.title)}</h3><p>${esc(g.line)}</p><small>${g.section ? `Section ${esc(g.section)}. ` : ''}${g.lead ? `Led by ${esc(g.lead)}` : `Led by ${g.owners.map((o) => `@${esc(o.handle)}`).join(' and ')}`}</small></header>
${Object.entries(STATE).map(([k, n]) => { const has = g.goals.filter((o) => o.state === k); return `<div class="col${has.length ? '' : ' nil'}"><h4>${n}</h4>${has.map(goal).join('')}</div>`; }).join('')}</section>`).join('')}</div>`;

  // What changed between a saved version and now. Goals are the same when their id is, whatever the words or the row.
  const since = (before) => {
    const flat = (rows) => new Map(rows.flatMap((r) => r.goals.map((o) => [o.id, o]))), was = flat(before), is = flat(D.progress), now = [...is.values()], had = (o) => was.get(o.id)?.state;
    const names = (list) => list.map((x) => x.name || x.title);
    const groups = [
      ['Finished', names(now.filter((o) => had(o) && had(o) !== 'done' && o.state === 'done'))], ['Started', names(now.filter((o) => had(o) === 'planned' && o.state === 'doing'))],
      ['No longer done', names(now.filter((o) => had(o) === 'done' && o.state !== 'done'))], ['Put on hold', names(now.filter((o) => had(o) === 'doing' && o.state === 'planned'))],
      ['Taken into the plan', names(D.progress.filter((r) => r.section && before.some((b) => b.id === r.id && !b.section)))],
      ['New', now.filter((o) => !had(o)).map((o) => `${o.name} (${STATE[o.state].toLowerCase()})`)], ['Dropped', names([...was.values()].filter((o) => !is.has(o.id)))],
    ].filter(([, list]) => list.length);
    return `<section class="sec since"><h2>What changed since</h2>${groups.length ? `<dl class="defs">${groups.map(([name, list]) => `<dt>${name}</dt><dd><ul>${list.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></dd>`).join('')}</dl>` : '<p class="lead">Nothing yet.</p>'}</section>`;
  };

  // ---------------------------------------------------------------- tabs

  const TABS = [['overview', 'Overview'], ['agenda', 'Agenda'], ['decisions', 'Decisions'], ['progress', 'Progress'], ['stories', 'User stories'], ['arch', 'Architecture'], ['tests', 'Tests'], ['speed', 'Speed'], ['about', 'Glossary and risks']];
  const LISTS = { progress: D.saved, stories: D.stories, arch: D.diagrams, speed: D.speed };
  let tab = 'overview';
  const at = { stories: D.stories[0].id, arch: D.diagrams[0].id, speed: D.speed[0].id };
  const when = (kind) => kind === 'arch' && later ? '/later' : '';
  const here = () => `#${tab}${at[tab] ? `/${at[tab]}` : ''}${when(tab)}`;
  const choose = (cls, kind) => `<div class="${cls}">${LISTS[kind].map((x) => `<a href="#${kind}/${x.id}${when(kind)}" aria-current="${x.id === at[kind]}">${esc(x.title)}</a>`).join('')}</div>`;
  // Calendar days in the project timezone. A link can cover any number of missed meetings.
  const isoDay = (ms) => new Date(ms).toISOString().slice(0, 10);
  const validDay = (s) => /^\d{4}-\d{2}-\d{2}$/.test(s) && s <= D.built && Number.isFinite(Date.parse(s)) && isoDay(Date.parse(s)) === s;
  const daysSinceWednesday = (new Date(D.built).getUTCDay() + 4) % 7 || 7;
  const previousWednesday = isoDay(Date.parse(D.built) - daysSinceWednesday * 86400000);
  const agendaDetails = (item, fields, since) => {
    const changed = (key) => fields[key] >= since;
    const labels = { uses: 'Connections', shots: 'Screenshots', steps: 'Story steps', later: 'Planned design', blocks: 'Measurements' };
    const lines = Object.entries(labels).filter(([key]) => changed(key)).map(([, label]) => label);
    const goals = (item.goals || []).filter((g) => changed('goal/' + g.id));
    const details = [['what', 'What it does'], ['runs', 'Runs on'], ['tests', 'Tests'], ['next', 'Next']]
      .filter(([key]) => changed(key) && item[key])
      .map(([key, label]) => `<p><b>${label}</b> ${esc(item[key])}</p>`);
    if (lines.length) details.push(`<p><b>Updated</b> ${lines.join(', ')}</p>`);
    for (const g of goals.sort((a, b) => fields['goal/' + b.id].localeCompare(fields['goal/' + a.id]))) {
      details.push(`<p><small>${date(fields['goal/' + g.id])}</small> <b>${STATE[g.state]}</b> ${esc(g.name)}</p>`);
    }
    return details.join('') || `<p>${esc(item.what || item.headline || item.line)}</p>`;
  };
  const agendaPictures = (item, fields, since, shown) => {
    const pictures = item.shots?.map((shot) => ({ shot, text: item.name })) || item.steps?.filter((s) => s.shot) || [];
    const recent = pictures.filter((s) => fields['shot/' + s.shot] >= since);
    const candidates = recent.length ? recent : [pictures[item.cover] || pictures[0]].filter(Boolean);
    const preview = candidates.filter((s) => !shown.has(s.shot)).slice(0, 3);
    for (const s of preview) shown.add(s.shot);
    return preview.length ? `<div class="previews">${preview.map((s) => img(s.shot, s.text)).join('')}</div>` : '';
  };
  const agendaChart = (items) => {
    const rows = items.map(({ item, updated }) => {
      const [id, name, label] = D.comparisons[item.id];
      const view = find(item.blocks.flatMap((b) => b.views || []), id);
      const row = view.groups.flatMap((g) => g.rows).find((r) => r.name === name);
      const max = Math.max(row.a, row.b, 1);
      const bars = ['a', 'b'].map((k) =>
        `<div class="timing"><span>${esc(view[k])}</span><i style="width:${100 * row[k] / max}%"></i><b>${ms(row[k])}</b></div>`).join('');
      return `<li><div><a class="plink" href="#speed/${esc(item.id)}">${esc(label)}</a><small>${date(updated)}</small></div><div>${bars}</div></li>`;
    }).join('');
    return `<figure class="timings"><figcaption><h3>Performance</h3><small>Shorter is faster. Each pair has its own scale.</small></figcaption><ul>${rows}</ul></figure>`;
  };
  const agendaRows = (since) => {
    const groups = new Map();
    const kinds = { parts: 'Part', stories: 'User story', diagrams: 'Diagram', speed: 'Speed', progress: 'Progress' };
    for (const { kind, id, updated, added, fields } of D.agenda) {
      if (updated < since) continue;
      const item = kind === 'parts' ? P[id] : find(D[kind], id);
      const owners = item.owners.map((o) => '@' + o.handle).sort().join(' and ');
      if (!groups.has(owners)) groups.set(owners, { rows: [], timings: [], shown: new Set() });
      const group = groups.get(owners);
      if (kind === 'speed' && D.comparisons[id]) {
        group.timings.push({ item, updated });
        continue;
      }
      const tab = { parts: 'part', diagrams: 'arch' }[kind] || kind;
      const href = kind === 'progress' ? '#progress/row/' + id : '#' + tab + '/' + id;
      const pictures = agendaPictures(item, fields, since, group.shown);
      const row = `<li class="update"><div><a class="plink" href="${esc(href)}">${esc(item.name || item.title)}</a><small>${kinds[kind]}</small></div>
        <small>${added === updated ? 'Added ' : 'Updated '}${date(updated)}</small>
        <div class="summary"><div>${agendaDetails(item, added >= since && added === updated ? {} : fields, since)}</div>${pictures}</div></li>`;
      group.rows.push({ updated, row });
    }
    const newest = (a, b) => b.updated.localeCompare(a.updated);
    return [...groups].sort(([a], [b]) => a.localeCompare(b)).map(([owners, { rows, timings }]) =>
      `<section><h2>${esc(owners)}</h2>${timings.length ? agendaChart(timings.sort(newest)) : ''}
        <ul>${rows.sort(newest).map((r) => r.row).join('')}</ul></section>`
    ).join('') || `<p class="lead">No map updates since ${date(since)}.</p>`;
  };
  const agenda = () => {
    if (!D.agenda) return '<h1>Meeting agenda</h1><p class="lead">This build has no map history.</p>';
    return `<div class="agenda"><h1>Meeting agenda</h1>
      <p class="lead">Work by owner since the day you pick, including that day. Dates come from the original commits or recorded work dates. Each link opens the latest version.</p>
      <div class="meeting"><label for="meeting-day">Last meeting</label>
        <div class="date-field"><input id="meeting-day" type="text" required maxlength="10" placeholder="DD/MM/YYYY" value="${date(at.agenda)}">
          <button type="button" aria-label="Choose meeting date"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 2v6m10-6v6M3 11h18"/></svg></button>
          <input type="date" aria-label="Meeting calendar" tabindex="-1" max="${D.built}" value="${at.agenda}">
        </div></div>
      <p class="hint">Through ${date(D.built)}</p>
      <div id="updates" aria-live="polite">${agendaRows(at.agenda)}</div></div>`;
  };
  // The open choices that name this diagram. A choice about one part shows in the panel of that part.
  const openHere = (d) => {
    const found = toDecide((c) => c.about.includes(`arch/${d.id}`));
    return found.length ? `<section class="sec"><h2>Still to decide here</h2><ul class="todo">${found.map((x) => `<li>${x}</li>`).join('')}</ul></section>` : '';
  };
  const decisions = () => {
    const L = C.lists, n = Object.keys(C.items).length;
    const block = (ids, title, text, numbered = '') => ids.length ? `<section class="sec"><h2>${title}</h2>${text ? `<p class="lead">${text}</p>` : ''}<div data-cards="${ids.join(' ')}"${numbered}></div></section>` : '';
    const rows = (list, text) => `<dl class="defs">${list.map((x) => `<dt>${text(x)[0]}</dt><dd>${text(x)[1]}</dd>`).join('')}</dl>`;
    return `<div class="triage"><aside id="bar"></aside><div><h1>${n} decision${n === 1 ? '' : 's'} still to make</h1>
<p class="lead">What the team has to choose, the options, and what waits for each choice. In the weekly session one person clicks the choices and copies the result. A click here changes nothing for others.</p><div data-here></div>
${block(L.now, 'For the next session', 'The choice that holds up most comes first.', ' data-numbered')}${block(L.later, 'After that')}${block(L.unready, 'Not ready to decide', 'First somebody has to fill the gap in red.')}${block(L.few, 'Settled without the session', 'The people it touches decide.')}${block(L.outside, 'Needs somebody outside the team')}
${C.parked.length ? `<section class="sec"><h2>Parked</h2>${rows(C.parked, (x) => [date(x.until), esc(x.ask)])}</section>` : ''}${C.made.length ? `<section class="sec"><h2>Decided</h2>${rows(C.made, (x) => [date(x.date), `<b>${esc(x.ask)}</b> ${esc(x.answer)}`])}</section>` : ''}
<section class="sec" id="result"><h2>Result</h2><div data-result></div></section>${C.kept ? `<p class="hint end">${C.kept} more choice${C.kept === 1 ? ' is' : 's are'} about how the team works, and ${C.kept === 1 ? 'is' : 'are'} not on this page.</p>` : ''}</div></div>`;
  };
  const VIEW = {
    agenda,
    decisions,
    overview: () => `<h1>${T.pass} of ${T.tests} scenarios pass, and ${T.fail || 'none'} fail</h1><p class="lead">Each person keeps their data in their own vault. Apps, studies and hospitals ask before they read it.</p>
<div class="big">${bar(T)}<div class="key">${[['pass', 'pass'], ['skip', 'skipped in the last run'], ['none', 'have no test yet'], ['fail', 'fail']].map(([k, n]) => `<div><i class="k-${k}"></i><b>${T[k]}</b><span>${n}</span></div>`).join('')}</div></div>
<section class="sec"><h2>What people can do with it</h2><div class="row7">${D.stories.map((s) => { const x = s.steps[s.cover]; return `<a href="#stories/${s.id}">${x.shot ? thumb(x) : '<span class="crop nopic">Two systems talk, no screen</span>'}<b>${esc(s.title)}</b><small>${tested(s)}</small></a>`; }).join('')}</div></section>
<section class="sec"><h2>Beyond the plan</h2><dl class="defs">${D.progress.filter((g) => !g.section).map((g) => `<dt><a class="plink" href="#progress/row/${esc(g.id)}">${esc(g.title)}</a></dt><dd>${esc(g.line)}</dd>`).join('')}</dl></section>
<p class="hint end">Test results of ${date(D.run)}. Page built on ${date(D.built)}.</p>`,
    progress: () => {
      const old = find(D.saved, at.progress), list = (old || D).progress;
      const plan = list.filter((g) => g.section), extra = list.filter((g) => !g.section), n = tally(plan), all = n.done + n.doing + n.planned, more = tally(extra);
      const versions = D.saved.length ? `<div class="pills"><a href="#progress" aria-current="${!old}">Now</a>${D.saved.map((v) => `<a href="#progress/${v.id}" aria-current="${v === old}">${date(v.id)}</a>`).join('')}</div>` : '';
      return `${versions}<h1>${n.done} of ${all} goals in the programme plan ${old ? 'were' : 'are'} done${old ? ` on ${date(old.id)}` : ''}</h1><p class="lead">${old ? `${esc(old.why)}. ` : ''}Each row is one part of the ${esc((old || D).plan)}. Click a goal to see when it counts as done, and the proof.</p>
<div class="big"><span class="bar" role="img" aria-label="${n.done} done, ${n.doing} in progress, ${n.planned} planned">${Object.keys(STATE).filter((k) => n[k]).map((k) => `<i class="${k}" style="flex:${n[k]}"></i>`).join('')}</span><div class="key means">${Object.entries(STATE).map(([k, name]) => `<div><i class="k-${k}"></i><b>${n[k]}</b><span>${name.toLowerCase()}</span><p>${MEANS[k]}</p></div>`).join('')}</div><p class="by">${proven(plan)}</p></div>
${old ? since(old.progress) : ''}${board(plan)}${extra.length ? `<section class="sec"><h2>Beyond the plan</h2><p class="lead">Work the plan ${old ? 'did' : 'does'} not ask for, or not yet. ${more.done} of ${more.done + more.doing + more.planned} goals ${old ? 'were' : 'are'} done. They do not count in the number above.</p>${board(extra)}</section>` : ''}
<p class="hint end">Page built on ${date(D.built)}.</p>`;
    },
    stories: () => {
      const s = find(D.stories, at.stories), next = D.stories[(D.stories.indexOf(s) + 1) % D.stories.length];
      return `${choose('pills', 'stories')}<div class="hd"><div><h1>${esc(s.title)}</h1><p class="lead">${esc(s.line)}</p></div><div class="proof">${proof(s)}</div></div>${process(s)}<p class="next"><span class="hint">${keptBy(s)}</span><a class="plink" href="#stories/${next.id}">Next: ${esc(next.title)}</a></p>`;
    },
    arch: () => { const d = shown(), sides = d.later ? `<div class="seg when" role="group" aria-label="Which design"><a href="#arch/${d.id}" aria-current="${!later}">Today</a><a href="#arch/${d.id}/later" aria-current="${later}">${esc(D.later)}</a></div>` : ''; return `<h1>${esc(d.title)}</h1><p class="lead">${esc(d.line)}</p><div class="how">${choose('seg', 'arch')}${sides}</div>${legend(d)}<div class="dia"></div><p class="hint">Click a part to see what it does, its screens and its tests. ${keptBy(d)}.</p>${openHere(d)}`; },
    tests: () => {
      const all = Object.values(P), ps = all.filter((p) => sum(p.counts)).sort((a, b) => sum(b.counts) - sum(a.counts)), own = all.filter((p) => !sum(p.counts) && p.tests), max = sum(ps[0].counts);
      return `<h1>Tests per part</h1><p class="lead">A scenario is one sentence about what a person can do. Its test runs it against the demo.</p>
<table><thead><tr><th>Part</th><th></th><th>Pass</th></tr></thead><tbody>${ps.map((p) => `<tr data-part="${p.id}"><td><button type="button" class="plink" data-part="${p.id}">${esc(p.name)}</button></td><td><div style="width:${sum(p.counts) / max * 100}%">${bar(p.counts)}</div></td><td>${p.counts.pass} of ${sum(p.counts)}</td></tr>`).join('')}</tbody></table>
${own.length ? `<section class="sec"><h2>Parts with tests of their own</h2><p class="lead">These have no scenarios yet, so they are not in the numbers above.</p><dl class="defs">${own.map((p) => `<dt><button type="button" class="plink" data-part="${p.id}">${esc(p.name)}</button></dt><dd>${esc(p.tests)}</dd>`).join('')}</dl></section>` : ''}`;
    },
    speed: () => {
      const r = find(D.speed, at.speed);
      return `${D.speed.length > 1 ? choose('pills', 'speed') : ''}<h1>${esc(r.headline)}</h1><p class="lead">${esc(r.line)}</p>
${r.blocks.map((b, i) => `<section class="${b.fold ? 'cost' : 'sec'}">${BLOCK[b.type](b, `${r.id}/${i}`)}</section>`).join('')}
<p class="hint end">${r.note ? `${esc(r.note)} ` : ''}Measured ${esc(r.measured)}. Source: ${esc(r.source)}. ${keptBy(r)}.</p>`;
    },
    about: () => `<h1>Risks</h1><dl class="defs">${D.risks.map((r) => `<dt>${esc(r.title)}</dt><dd>${esc(r.text)}</dd>`).join('')}</dl><section class="sec"><h2>Glossary</h2><dl class="defs">${Object.entries(D.words).map(([a, b]) => `<dt>${esc(a)}</dt><dd>${esc(b)}</dd>`).join('')}</dl></section>`,
  };

  // ---------------------------------------------------------------- the panel of one part

  // What the cards need, with the places on the map each choice is about.
  const onMap = (a) => { const [tab, id] = a.split('/'); return [`#${a}`, tab === 'part' ? P[id].name : find(D.diagrams, id).title]; };
  const triageData = { ...C, items: Object.fromEntries(Object.entries(C.items).map(([id, c]) => [id, { ...c, facts: [...c.facts, ['On the map', c.about.map(onMap)]] }])) };
  const main = $('main'), panel = $('.panel'), lb = $('#lb');
  const link = (id) => `<button type="button" class="plink" data-part="${id}">${esc(P[id].name)}</button>`;
  const list = (title, items) => items.length ? `<h3>${title}</h3><div class="ls">${items.join('')}</div>` : '';
  const scenarios = (p) => p.stories.map((s) => `<details class="sc"><summary><span>${esc(s.title)}</span><b>${s.counts.pass}/${sum(s.counts)}</b></summary><ul>${s.tests.map(([n, k]) => `<li class="${k}"><span>${esc(n)}</span><em>${KIND[k]}</em></li>`).join('')}</ul></details>`).join('');
  const dev = (p) => `<dl class="dev">${[
    ['Code', `<a href="${esc(p.url)}" target="_blank" rel="noopener">${esc(p.repo)}</a>${p.folders.length ? ` in ${p.folders.map((f) => `<code>${esc(f)}</code>`).join(', ')}` : ''}`],
    ['Packages', p.packages?.map((x) => `<code>${esc(x)}</code>`).join(', ')], ['Runs as', esc(p.runs)], ['Start it', esc(p.start)], ['Test it', esc(p.tests)],
    ['Depends on', p.uses.map((u) => `${esc(P[u.part].name)}: ${esc(u.how)}`).join('<br>')], ['Next', esc(p.next)],
  ].filter(([, v]) => v).map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('')}</dl>`;
  const close = () => { if (panel.hidden) return; panel.hidden = true; history.replaceState(null, '', here()); };
  const open = (id) => {
    const p = P[id], n = sum(p.counts);
    panel.innerHTML = `<button type="button" class="x" aria-label="Close">×</button><h2>${esc(p.name)}</h2><p class="what">${esc(p.what)}</p><p class="hint">${keptBy(p)}</p>
<div class="t">${n ? `${bar(p.counts)}${p.counts.pass} of ${n} scenarios pass` : 'Own tests only, no scenarios'}</div>${p.shots.length ? `<div class="pics">${p.shots.map((f) => img(f, p.name)).join('')}</div>` : ''}
${list('Still to decide', toDecide((c) => c.about.includes(`part/${id}`)))}${list('Seen in these user stories', D.stories.filter((s) => s.steps.some((x) => x.does[id])).map((s) => `<a class="plink" href="#stories/${s.id}">${esc(s.title)}</a>`))}${list('Uses', p.uses.map((u) => link(u.part)))}${list('Used by', usedBy(id).map(link))}
${n ? `<details class="fold"><summary>All ${n} scenarios</summary>${scenarios(p)}</details>` : ''}<details class="fold"><summary>For developers</summary>${dev(p)}</details>`;
    panel.hidden = false;
    panel.scrollTop = 0;
    panel.querySelector('.x').focus({ preventScroll: true });
    history.replaceState(null, '', `#part/${id}`);
  };

  // ---------------------------------------------------------------- moving around

  const render = () => {
    main.innerHTML = VIEW[tab]();
    document.querySelectorAll('nav a').forEach((a) => a.setAttribute('aria-current', a.hash === `#${tab}` ? 'page' : 'false'));
    if (tab === 'arch') draw(shown());
    if (tab === 'decisions') triage($('.triage'), triageData);
    // On a phone these rows scroll sideways, so bring what is on into view.
    for (const on of [$('nav a[aria-current=page]'), main.querySelector(':is(.pills,.seg) a[aria-current=true]')]) if (on) on.parentElement.scrollLeft = on.offsetLeft - on.parentElement.offsetLeft - 16;
  };
  // #stories/ask, #arch/vault, #arch/vault/later, #speed/vault-speed, #decisions/licences and #part/gamebus all work as links.
  const route = () => {
    let [a, b, c] = location.hash.slice(1).split('/');
    const y = tab === 'arch' && a === 'arch' && b === at.arch ? scrollY : 0; // the switch leaves the page where it is
    if (a === 'results') a = 'speed'; // links from when the tab had that name
    const part = a === 'part' && P[b] ? b : null;
    if (part) a = 'arch'; else if (a === 'arch') later = c === 'later';
    if (TABS.some(([k]) => k === a)) tab = a;
    if (a === 'agenda') at.agenda = validDay(b) ? b : at.agenda || previousWednesday;
    if (a === 'progress') at.progress = null; // without a day it shows now
    if (!part && LISTS[a] && find(LISTS[a], b)) at[a] = b;
    panel.hidden = lb.hidden = true;
    render();
    scrollTo(0, y);
    if (a === 'decisions' && C.items[b]) document.getElementById(b).scrollIntoView();
    if (a === 'progress' && b === 'row') document.getElementById('progress-' + c)?.scrollIntoView();
    if (part) open(part);
  };
  const act = (e) => {
    const t = e.target.closest('[data-zoom],[data-opens],[data-part],[data-pick],.x');
    if (!t) { if (!e.target.closest('.panel')) close(); return; }
    const d = t.dataset;
    if (d.zoom) {
      const box = d.box?.split(',').map(Number), ring = lb.querySelector('i'), im = lb.querySelector('img');
      im.src = shot(d.zoom);
      im.alt = lb.querySelector('p').textContent = d.cap;
      ring.hidden = !box;
      if (box) ring.style.cssText = `left:${box[0] / 5.85}%;width:${box[2] / 5.85}%;top:${box[1] / 12.66}%;height:${box[3] / 12.66}%`;
      lb.hidden = false;
    } else if (d.opens) location.hash = `#arch/${d.opens}${when('arch')}`;
    else if (d.part) open(d.part);
    else if (d.pick) {
      const y = scrollY, x = t.parentElement.scrollLeft;
      pick[d.pick] = +d.i;
      render();
      const again = main.querySelector(`[data-pick="${d.pick}"][data-i="${d.i}"]`);
      again.parentElement.scrollLeft = x;
      again.focus({ preventScroll: true });
      scrollTo(0, y);
    } else close();
  };
  $('nav').innerHTML = TABS.map(([k, n]) => `<a href="#${k}">${n}</a>`).join('');
  main.addEventListener('click', (e) => {
    if (!e.target.closest('.date-field button')) return;
    const picker = $('.date-field [type=date]');
    if (picker.showPicker) picker.showPicker();
    else picker.click();
  });
  main.addEventListener('input', (e) => {
    if (e.target.id === 'meeting-day') e.target.setCustomValidity('');
  });
  main.addEventListener('change', (e) => {
    if (!e.target.matches('.date-field input')) return;
    const typed = $('#meeting-day'), picker = $('.date-field [type=date]');
    const day = e.target === picker ? picker.value : typed.value.split('/').reverse().join('-');
    if (!validDay(day) || day.startsWith('0000') || (e.target === typed && typed.value !== date(day))) {
      typed.setCustomValidity(`Use DD/MM/YYYY up to ${date(D.built)}.`);
      typed.reportValidity();
      return;
    }
    typed.setCustomValidity('');
    typed.value = date(day);
    at.agenda = picker.value = day;
    history.replaceState(null, '', here());
    $('#updates').innerHTML = agendaRows(day);
  });
  main.addEventListener('keydown', (e) => {
    if (e.target.id === 'meeting-day' && e.key === 'Enter') e.target.blur();
  });

  document.addEventListener('click', act);
  lb.addEventListener('click', (e) => { lb.hidden = true; e.stopPropagation(); });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { if (lb.hidden) close(); else lb.hidden = true; }
    if ((e.key === 'Enter' || e.key === ' ') && e.target.closest?.('.node')) { e.preventDefault(); act(e); }
  });
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => { if (tab === 'arch') draw(shown()); });
  addEventListener('hashchange', route);
  route();
}
