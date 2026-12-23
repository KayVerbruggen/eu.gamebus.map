// The cards of the open choices, the clicks on them, and the Markdown they become. The Decisions tab uses this
// and so does the team's own board (decisions/board.py). decisions/process.py reads that Markdown: change both together.
// Clicks stay in this browser. Nothing here sends anything.
{
  const KEY = 'pds-triage', NOTES = { other: 'What did you choose instead?', park: 'Why does it wait?', first: 'What has to be found out?' };
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const line = (s) => s.trim().replace(/\s+/g, ' ');
  let kept = null; // the clicks, when a tab is drawn again and the browser stores nothing

  // Fills the placeholders in `root` ([data-cards], [data-here], [data-result], #bar) and listens to them.
  self.triage = (root, D) => {
    const $ = (id) => document.getElementById(id);
    const people = Object.entries(D.people), ids = Object.keys(D.items), names = Object.entries(D.names || {});
    const say = (s) => names.reduce((t, [h, n]) => t.replaceAll(h, n), String(s));
    const show = (s) => esc(say(s));
    const chosen = (k) => root.querySelector(`input[name="${k}"]:checked`)?.value;

    // ---------------------------------------------------------------- drawing

    const select = (k, field, options, now) => `<select id="${k}-${field}" data-was="${esc(now)}">${options.map(([v, t]) => `<option value="${esc(v)}"${v === now ? ' selected' : ''}>${esc(t)}</option>`).join('')}</select>`;
    const fact = (v) => Array.isArray(v) ? v.map(([to, text]) => to ? `<a href="${esc(to)}">${show(text)}</a>` : show(text)).join(', ') : show(v);
    const card = (k, n) => {
      const d = D.items[k], pick = (v, text, small, cls = '') => `<label class="opt ${cls}"><input type="radio" name="${k}" id="${k}-${v}" value="${v}"><span>${text}${small ? `<small>${show(small)}</small>` : ''}</span></label>`;
      const decides = [['nobody', 'nobody yet'], ...(d.decides === 'other' ? [['other', 'somebody else']] : []), ...people];
      return `<article id="${k}">${n ? `<b class="n">${n}</b>` : ''}<div><h3>${show(d.ask)}</h3><p>${show(d.why)}</p>${d.gaps.map((g) => `<p class="gap">${show(g)}</p>`).join('')}
<fieldset><legend>Your choice</legend>${d.options.map((o, i) => { const on = d.proposal === i + 1; return pick(i + 1, `<b>${i + 1}</b> ${show(o)}`, on && d.by, on ? 'pick' : ''); }).join('')}
<div class="else">${pick('other', 'Something else')}${pick('park', 'Park it')}${pick('first', 'Find something out first')}</div></fieldset>
<div class="more"><label class="note" for="${k}-note">Note</label><textarea id="${k}-note" rows="2"></textarea><div class="until"><label for="${k}-until">Look at it again on</label><input type="date" id="${k}-until"></div>
<div class="finder"><label for="${k}-who">Who finds it out</label>${select(k, 'who', [['', 'Choose'], ...people], '')}</div><button type="button" data-clear="${k}">Undo this choice</button></div></div>
<dl><dt><label for="${k}-decides">Decides</label></dt><dd>${select(k, 'decides', decides, d.decides)}</dd><dt><label for="${k}-level">Settled by</label></dt><dd>${select(k, 'level', Object.entries(D.levels), d.level)}</dd>${d.facts.filter(([, v]) => v.length).map(([t, v]) => `<dt>${t}</dt><dd>${fact(v)}</dd>`).join('')}</dl></article>`;
    };
    const tick = ([h, n]) => `<label><input type="checkbox" id="here-${h}" value="${h}">${esc(n)}</label>`;
    const away = people.filter(([h]) => D.away?.includes(h));
    root.querySelector('#bar').innerHTML = '<div><button type="button" id="copy">Copy the result</button><span id="count" role="status"></span></div>';
    for (const el of root.querySelectorAll('[data-cards]')) el.innerHTML = el.dataset.cards.split(' ').filter(Boolean).map((k, i) => card(k, 'numbered' in el.dataset && i + 1)).join('');
    root.querySelector('[data-here]').innerHTML = `<fieldset class="here"><legend>Who is here</legend>${people.filter((p) => !away.includes(p)).map(tick).join('')}${away.length ? `<span>Usually not here:</span>${away.map(tick).join('')}` : ''}${D.others ? '<label>Others <input type="text" id="here-others" placeholder="Names, with commas" autocomplete="off"></label>' : ''}</fieldset>`;
    root.querySelector('[data-result]').innerHTML = `<p class="lead">Every option and what you chose. Copy it and give it to Claude with <code>/pds-triage-process</code>. Your clicks stay in this browser, so let one person click.</p>
<label for="new">Choices that came up and are not here yet, one per line</label><textarea id="new" rows="3"></textarea><label for="md">Text to copy</label><textarea id="md" rows="18" readonly></textarea><button type="button" id="reset">Clear all choices</button>`;
    const prs = [...root.querySelectorAll('[data-pr]')], inputs = () => [...root.querySelectorAll('input,textarea,select')];

    // ---------------------------------------------------------------- the result

    // What a card says now, or null when nobody touched it.
    const read = (k) => {
      const c = chosen(k), out = {};
      for (const f of ['level', 'decides']) if ($(`${k}-${f}`).value !== $(`${k}-${f}`).dataset.was) out[f] = $(`${k}-${f}`).value;
      if (c) Object.assign(out, { c, text: say(D.items[k].options[c - 1] ?? ''), note: $(`${k}-note`).value, until: $(`${k}-until`).value, who: $(`${k}-who`).value });
      return Object.keys(out).length ? out : null;
    };
    const markdown = (state) => {
      const here = [...people.filter(([h]) => state.here.includes(h)).map(([, n]) => n), ...(state.others || '').split(',').map(line).filter(Boolean)];
      // Without a session of its own, the page uses the day of today.
      const out = ['# PDS triage result', '', `- session: ${D.session || new Date().toLocaleDateString('en-CA')}`, `- board: ${D.board}`, `- present: ${here.join(', ') || 'nobody ticked'}`, ''];
      for (const [k, s] of Object.entries(state.items)) {
        const { ask, options, goes_to } = D.items[k], c = s.c;
        out.push(`## ${k}: ${say(ask)}`, '', `- result: ${!c ? 'open' : c === 'park' ? 'parked' : c === 'first' ? 'find out first' : 'decided'}`);
        if (s.decides) out.push(`- decides: ${D.people[s.decides] ?? 'nobody'}`);
        if (s.level) out.push(`- settled by: ${D.levels[s.level]}`);
        if (c === 'park') out.push(`- until: ${s.until || 'no date'}`);
        if (c === 'first') out.push(`- who: ${D.people[s.who] ?? 'nobody'}`);
        options.forEach((o, i) => out.push(`- [${c === String(i + 1) ? 'x' : ' '}] ${i + 1}. ${say(o)}`));
        if (c === 'other') out.push(`- [x] other. ${line(s.note) || 'not written down'}`);
        else if (c && line(s.note)) out.push(`- note: ${line(s.note)}`);
        if (goes_to) out.push(`- goes to: ${goes_to.map(say).join('; ')}`);
        out.push('');
      }
      const pulls = Object.entries(state.prs);
      if (pulls.length) out.push('## Pull requests', '', ...pulls.map(([id, v]) => `- ${v}: ${id} ${D.prs[id]}`), '');
      const fresh = state.fresh.split('\n').map(line).filter(Boolean);
      if (fresh.length) out.push('## New choices', '', ...fresh.map((t) => `- ${t}`), '');
      const rest = ids.filter((k) => !state.items[k]);
      if (rest.length) out.push('## Not discussed', '', ...rest.map((k) => `- ${k}: ${say(D.items[k].ask)}`), '');
      return out.join('\n');
    };
    const collect = () => ({
      here: people.map(([h]) => h).filter((h) => $(`here-${h}`).checked), others: $('here-others')?.value, fresh: $('new').value,
      items: Object.fromEntries(ids.map((k) => [k, read(k)]).filter(([, s]) => s)),
      prs: Object.fromEntries(prs.filter((e) => e.value).map((e) => [e.dataset.pr, e.value])),
    });
    const draw = (save = true) => {
      const state = collect(), done = ids.filter(chosen), now = ids.filter((k) => D.items[k].agenda), extra = done.filter((k) => !now.includes(k)).length;
      for (const k of ids) {
        root.querySelector(`label[for="${k}-note"]`).textContent = NOTES[chosen(k)] ?? 'Note, if you want one';
        for (const f of ['level', 'decides']) $(`${k}-${f}`).classList.toggle('changed', $(`${k}-${f}`).value !== $(`${k}-${f}`).dataset.was);
      }
      for (const e of prs) e.classList.toggle('changed', !!e.value);
      $('md').value = markdown(state);
      $('count').textContent = `${done.length - extra} of ${now.length} done for this session${extra ? `, ${extra} more` : ''}${state.here.length || state.others?.trim() ? '' : '. Tick who is here'}`;
      if (!save) return;
      kept = state;
      try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* the text to copy still works */ }
    };

    // Saved clicks survive a new version of the page. An option is found by its text, because it can get another number.
    const restore = (s) => {
      for (const h of s.here ?? []) if ($(`here-${h}`)) $(`here-${h}`).checked = true;
      if ($('here-others')) $('here-others').value = s.others ?? '';
      $('new').value = s.fresh ?? '';
      for (const [k, v] of Object.entries(s.items ?? {})) {
        if (!D.items[k]) continue;
        for (const f of ['level', 'decides']) if ([...$(`${k}-${f}`).options].some((o) => o.value === v[f])) $(`${k}-${f}`).value = v[f];
        const at = NOTES[v.c] ? v.c : D.items[k].options.findIndex((o) => say(o) === v.text) + 1;
        if (!v.c || !at) continue;
        $(`${k}-${at}`).checked = true;
        for (const f of ['note', 'until', 'who']) $(`${k}-${f}`).value = v[f] ?? '';
      }
      for (const e of prs) e.value = s.prs?.[e.dataset.pr] ?? '';
    };
    const start = (hot) => {
      let saved = kept || (hot?.here ? hot : null);
      if (!saved) try { saved = JSON.parse(localStorage.getItem(KEY)); } catch { /* start empty */ }
      if (saved) restore(saved);
      draw(false);
    };

    // ---------------------------------------------------------------- listening

    root.addEventListener('input', (e) => {
      if (e.target.dataset.pr) for (const o of prs) if (o.dataset.pr === e.target.dataset.pr) o.value = e.target.value;
      if (e.target.id !== 'md') draw();
    });
    root.addEventListener('click', (e) => {
      const k = e.target.dataset.clear;
      if (!k) return;
      for (const r of root.querySelectorAll(`input[name="${k}"]`)) r.checked = false;
      for (const f of ['note', 'until', 'who']) $(`${k}-${f}`).value = '';
      draw();
    });
    $('copy').addEventListener('click', async () => {
      const b = $('copy');
      try { await navigator.clipboard.writeText($('md').value); b.textContent = 'Copied'; }
      catch { $('md').focus(); $('md').select(); b.textContent = 'Selected, copy it'; }
      setTimeout(() => { b.textContent = 'Copy the result'; }, 2500);
    });
    $('reset').addEventListener('click', () => {
      const b = $('reset');
      if (b.dataset.sure) {
        for (const el of inputs()) if (/radio|checkbox/.test(el.type)) el.checked = false; else el.value = el.dataset.was ?? '';
        draw();
      }
      b.dataset.sure = b.dataset.sure ? '' : '1';
      b.textContent = b.dataset.sure ? 'Click again to clear everything' : 'Clear all choices';
    });
    const h = self.claude?.hot;
    h?.snapshot?.(collect);
    if (h?.ready) h.ready(start); else start(h?.data);
  };
}
