// ═══ MOTOR · menu · 04/06 ═══ contiene: ticketHTML, n, st, ch, doneN, storyHTML, chaptersHTML, html ═══ (fragmento: build.py une todo; ver INDICE_FUNCIONES.txt)
  // v139 · el menú ya NO pide capítulo: se elige partida e historia y JUGAR entra al capítulo que toca. Se muestra el % de la historia.
  const readyChapters = (st) => st.chapters.filter((c) => c.ready);
  function nextChapter(sv, st) {
    const rc = readyChapters(st); if (!rc.length) return 1;
    const left = rc.find((c) => !(sv && sv.done && sv.done[c.n]));
    return left ? left.n : rc[0].n;                                // historia completa: vuelve a empezar por el 1
  }
  function chapFrac(sv, n) {
    if (sv.done && sv.done[n]) return 1;
    const f = sv.frac && sv.frac[n]; return typeof f === 'number' ? Math.max(0, Math.min(0.99, f)) : 0;
  }
  function storyPct(sv, st) {
    const rc = readyChapters(st); if (!sv || !rc.length) return 0;
    return Math.min(100, Math.round(rc.reduce((s, c) => s + chapFrac(sv, c.n), 0) / rc.length * 100));
  }
  const pctBar = (p) => '<span class="pctBar" style="display:block;height:8px;border-radius:5px;background:#0003;overflow:hidden;margin-top:4px"><i style="display:block;height:100%;width:' + p + '%;background:#27e585"></i></span>';
  function ticketHTML(sv, i) {
    const n = String(i + 1).padStart(2, '0');
    if (!sv) return '<div class="ticketWrap"><article class="ticket empty"><header><span>TICKET Nº ' + n + '</span><span>PARTIDA ' + (i + 1) + '</span></header><div class="tBody"><p class="tBig">— VACÍA —</p><p class="tSmall">Sin cobrar todavía.</p></div><footer><button class="btn green" data-act="new" data-i="' + i + '">NUEVA PARTIDA</button></footer></article></div>';
    const st = storyOf(sv.story) || { title: sv.story, chapters: [] }, p = storyPct(sv, st);
    return '<div class="ticketWrap"><article class="ticket"><header><span>TICKET Nº ' + n + '</span><span>' + esc(fmtDate(sv.updated)) + '</span></header>' +
      '<div class="tBody"><p class="tBig">' + esc(st.title) + '</p><p class="tLine"><span>Historia completada</span><b>' + p + ' %</b></p>' + pctBar(p) +
      '<p class="tLine"><span>Último punto</span><b>' + esc(sv.label || 'Inicio') + '</b></p><p class="tLine"><span>Tiempo jugado</span><b>' + fmtTime(sv.playSec) + '</b></p></div>' +
      '<footer><button class="btn green" data-act="cont" data-i="' + i + '">' + (p >= 100 ? 'JUGAR DE NUEVO' : 'CONTINUAR') + '</button><div class="btnRow"><button class="btn dark" data-act="del" data-i="' + i + '" aria-label="Borrar partida">🗑</button></div></footer></article></div>';
  }
  function storyHTML(st) {
    const sv = saves[flow.slot], mine = sv && sv.story === st.id, p = mine ? storyPct(sv, st) : 0;
    if (st.locked) return '<button class="storyCard locked" disabled><span class="sTag">' + esc(st.tag) + '</span><b class="sTitle">' + esc(st.title) + '</b><span class="sBlurb">' + esc(st.blurb) + '</span><i class="lock">🔒</i></button>';
    return '<button class="storyCard" data-act="story" data-id="' + st.id + '"><span class="sTag">' + esc(st.tag) + '</span><b class="sTitle">' + esc(st.title) + '</b><span class="sBlurb">' + esc(st.blurb) + '</span>' +
      '<span class="sGo">' + (mine ? 'Completada ' + p + ' % · ' + (p >= 100 ? 'JUGAR DE NUEVO' : 'JUGAR') : 'JUGAR') + ' ▸</span>' + (mine ? pctBar(p) : '') + '</button>';
  }
  function chaptersHTML() {
    const st = storyOf(flow.story), sv = saves[flow.slot];
    let html = '<p class="hintLine"><b>' + esc(st.title) + '</b> · partida ' + (flow.slot + 1) + '</p><div class="chapters">';
    st.chapters.forEach((c) => {
      const done = sv && sv.done && sv.done[c.n], unlocked = c.n === st.chapters[0].n || (sv && sv.done && sv.done[c.n - 1]) || (sv && sv.chapter >= c.n);
      const can = c.ready && unlocked;
      let chip = '<span class="chip new">NUEVO</span>';
      if (!c.ready) chip = '<span class="chip soon">PRÓXIMAMENTE</span>';
      else if (done) chip = '<span class="chip ok">✓ COMPLETADO</span>';
      else if (sv && sv.chapter === c.n && sv.playSec > 0) chip = '<span class="chip go">EN CURSO</span>';
      html += '<article class="chapter' + (can ? '' : ' locked') + '"><div class="cNum">' + c.n + '</div><div class="cInfo"><b>' + esc(c.title) + '</b><span>' + esc(c.sub) + '</span>' +
        (done && c.endings && c.endings[done.ending] ? '<em>Final: ' + esc(c.endings[done.ending]) + '</em>' : '') + '</div>' + chip +
        (can ? '<button class="btn green" data-act="chapter" data-n="' + c.n + '">' + (done ? 'REJUGAR' : (sv && sv.playSec > 0 && sv.chapter === c.n ? 'CONTINUAR' : 'EMPEZAR')) + '</button>' : '<button class="btn dark" disabled>' + (c.ready ? '🔒' : '—') + '</button>') + '</article>';
    });
    return html + '</div>';
  }
  body.addEventListener('click', (e) => {
    const b = e.target.closest('[data-act]'); if (!b) return;
    Snd.blip(700);
    const act = b.dataset.act, i = +b.dataset.i;
    if (act === 'new') { flow = { step: 'story', slot: i, story: null }; renderPlay(); }
    else if (act === 'cont') { const s0 = saves[i], st0 = storyOf(s0.story); launch(i, s0.story, st0 ? nextChapter(s0, st0) : s0.chapter); }
    else if (act === 'chapters') { flow = { step: 'chapter', slot: i, story: saves[i].story }; renderPlay(); }
    else if (act === 'del') {
      b.dataset.act = 'delok'; b.textContent = '¿BORRAR?'; b.classList.remove('dark'); b.classList.add('red');
      setTimeout(() => { if (b.isConnected && b.dataset.act === 'delok') { b.dataset.act = 'del'; b.textContent = '🗑'; b.classList.remove('red'); b.classList.add('dark'); } }, 3000);
      return;
    } else if (act === 'delok') { saves[i] = null; persist(); renderPlay(); refreshHome(); toast('Partida ' + (i + 1) + ' borrada.'); }
    else if (act === 'story') { const sv0 = saves[flow.slot], st0 = storyOf(b.dataset.id); launch(flow.slot, b.dataset.id, (sv0 && sv0.story === b.dataset.id && st0) ? nextChapter(sv0, st0) : 1); }
    else if (act === 'chapter') launch(flow.slot, flow.story, +b.dataset.n);
    if (current === 'play') setTimeout(focusPlayBody, 30);
  });
  function playBack() {
    Snd.blip(420);
    if (flow.step === 'chapter') { flow.step = saves[flow.slot] ? 'slot' : 'story'; if (!saves[flow.slot]) flow.story = null; renderPlay(); focusPlayBody(); }
    else if (flow.step === 'story') { flow = { step: 'slot', slot: null, story: null }; renderPlay(); focusPlayBody(); }
    else { const prev = stack.pop(); show(prev || 'home', false); }
  }
  $('#playBack').addEventListener('click', playBack);

