// Studio Night markup, shared by every round-3 direction. Each page only supplies CSS (and optional extra set pieces).
function snMount(slug, fonts, { set = '' } = {}) {
  const stage = `<div class="sn-stage" aria-hidden="true"><i class="truss"></i><i class="wall"></i><i class="beam b1"></i><i class="beam b2"></i><i class="beam b3"></i><i class="beam b4"></i><i class="floor"></i><i class="stairs"></i>${set}</div>`;
  const fx = '<i class="sn-fx" aria-hidden="true"></i>';
  const question = `<h2 class="sn-q sn-glass"><span class="cnt">${QUIZ.index}<small>/${QUIZ.total}</small></span><span class="qt">${QUIZ.text}</span></h2>`;
  const options = (reveal) => `<ol class="sn-opts">${QUIZ.options.map((o, i) => `
    <li class="sn-opt" style="${optVars(i)};--d:${i}" data-score="${score(o.points)}"><i class="flood"></i>
      <span class="sn-num">${i + 1}</span><span class="sn-txt">${o.text}</span>
      ${reveal ? `<span class="sn-picks">${pickers(i).length}<small>${pickers(i).length === 1 ? 'pick' : 'picks'}</small></span><span class="sn-pts">${pts(o.points)}</span>` : ''}
    </li>`).join('')}</ol>`;
  // The contestant plates and the scoreboard are the same rows.
  const column = `<section class="board sn-col" aria-label="Contestants and scores"><ol class="rows">${PLAYERS.map((p) => `
    <li class="row sn-glass ${p.answered ? 'in' : ''}" style="${rowVars(p)};--pc:var(--c${p.pick + 1});--pi:var(--i${p.pick + 1}, #fff)">
      <span class="rk">${rank(p)}</span><span class="fr">${avatar(p)}<i class="lamp"></i></span><span class="nm">${p.name}</span>
      <span class="pk"><i>${p.pick + 1}</i></span><span class="gain ${score(p.gain)}">${pts(p.gain)}</span>${total()}${moveIcon(p)}
    </li>`).join('')}</ol></section>`;

  const tvq = `${stage}${question}${options(false)}${column}
    <div class="sn-bar">
      <span class="ttl">${QUIZ.title}</span>
      <span class="meter">${PLAYERS.map((p) => `<i class="${p.answered ? 'on' : ''}"></i>`).join('')}<b>${answeredCount} of ${PLAYERS.length} answered</b></span>
      <span class="sp"></span>
      <button class="sn-btn" type="button">End room</button>
      <button class="sn-btn go" type="button">Close question <kbd>Space</kbd></button>
    </div>${fx}`;
  const tvr = `${stage}${question}${options(true)}${column}${fx}`;

  const meBar = `<header class="top sn-glass"><span class="pa">${avatar(ME)}</span><span class="who"><b>${ME.name}</b><span>${ME.before} pts</span></span><span class="chip">${QUIZ.index}<small>/${QUIZ.total}</small></span></header>`;
  const phone = `<div class="sn-p">${meBar}
    <h2 class="q sn-glass">${QUIZ.text}</h2>
    <ol class="opts">${QUIZ.options.map((o, i) => `
      <li><button class="opt js-pick" type="button" style="${optVars(i)}" aria-pressed="${i === ME.pick}"><span class="sn-num">${i + 1}</span><span class="ot">${o.text}</span><span class="tick">${ICON.check}</span></button></li>`).join('')}
    </ol>
    <p class="hint">You can change your pick until the host closes the question.</p>
  </div>${fx}`;
  const phoneR = `<div class="sn-p">${meBar}
    <div class="res" style="${optVars(ME.pick)}"><span class="sn-num">${ME.pick + 1}</span><b>${QUIZ.options[ME.pick].text}</b><span class="big">${pts(ME.gain)}</span>
      <span class="line"><span>Total <strong>${ME.total}</strong></span><span>Rank <strong>${ME.ra}</strong></span>${moveIcon(ME)}</span></div>
    <section class="board stand sn-glass" aria-label="Scoreboard"><ol class="rows">${PLAYERS.map((p) => `
      <li class="row ${p === ME ? 'me' : ''}" style="${rowVars(p)}"><span class="rk">${rank(p)}</span><span class="ra">${avatar(p)}</span><span class="nm">${p.name}</span>${moveIcon(p)}${total()}</li>`).join('')}
    </ol></section>
  </div>${fx}`;

  mount('#app', galleryHead(slug, fonts, DESIGNS_R3) + frames2({ tvq, tvr, phone, phoneR }));
  wire();
}
