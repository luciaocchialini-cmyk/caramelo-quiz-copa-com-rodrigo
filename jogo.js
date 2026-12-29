/* Motor do Caramelo Quiz. As perguntas ficam em perguntas.js. */
{
const $ = id => document.getElementById(id);
const TOTAL = PERGUNTAS.length;

/* ---------- Idioma ----------
   T`texto` devolve a versão em inglês (ingles.js) quando o jogo está em inglês. */
const ingles = () => mem.idioma === 'en';
const T = (s, ...v) => { const k = s.join('{}'); let n = 0; return (ingles() && EN.textos[k] || k).replace(/\{\}/g, () => v[n++]); };
const TELAS = ['menu', 'modos', 'como', 'creditos', 'jogo', 'fimjogo'];
// texto comum ou, se começar com #, um desenho
const poe = (e, t) => { if (t[0] === '#') { e.innerHTML = desenho(t.slice(1)); e.classList.add('comdes'); } else e.textContent = t; };
const artes = t => t.split(' ').map(desenho).join('');
const NOMES = { get classico() { return T`Clássico`; }, get tranquilo() { return T`Tranquilo`; } };

/* ---------- Progresso salvo ---------- */
let mem = { rec: { classico: 0, tranquilo: 0 }, tent: { classico: 0, tranquilo: 0 }, som: true, run: null };
try { Object.assign(mem, JSON.parse(localStorage.getItem(EDICAO.id)) || {}); } catch {}
if (mem.v !== 1) { mem.v = 1; mem.run = null; } // aumente quando trocar as perguntas
if (!mem.idioma) mem.idioma = /^pt/i.test(navigator.language || 'pt') ? 'pt' : 'en'; // primeira visita: idioma do aparelho
const salva = () => { try { localStorage.setItem(EDICAO.id, JSON.stringify(mem)); } catch {} };

/* ---------- Som ---------- */
let ac;
function toca(notas, tipo = 'triangle') {
  if (!mem.som) return;
  try {
    ac = ac || new (window.AudioContext || window.webkitAudioContext)();
    ac.resume();
    let t = ac.currentTime;
    for (const [de, ate, d] of notas) {
      const o = ac.createOscillator(), g = ac.createGain();
      o.type = tipo; o.frequency.setValueAtTime(de, t); o.frequency.exponentialRampToValueAtTime(ate, t + d);
      g.gain.setValueAtTime(.16, t); g.gain.exponentialRampToValueAtTime(.001, t + d);
      o.connect(g).connect(ac.destination); o.start(t); o.stop(t + d); t += d;
    }
  } catch {}
}
const somCerto = () => toca([[523, 523, .08], [784, 784, .16]]);
const somErro = () => toca([[420, 130, .13], [380, 110, .2]], 'sawtooth'); // latido
const somTec = () => toca([[660, 760, .06]]);

/* ---------- Telas ---------- */
let relogios = [];
const limpa = () => { relogios.forEach(r => { clearTimeout(r); clearInterval(r); }); relogios = []; };
const depois = (f, ms) => relogios.push(setTimeout(f, ms));
const cada = (f, ms) => relogios.push(setInterval(f, ms));

function tela(id) {
  limpa();
  TELAS.forEach(t => $(t).hidden = t !== id);
  scrollTo(0, 0);
  if (id === 'menu') {
    $('continuar').hidden = !mem.run;
    if (mem.run) $('continuar').textContent = T`Continuar na pergunta ${mem.run.i + 1} (${NOMES[mem.run.modo]})`;
  }
  if (id === 'modos') for (const [m, el] of [['classico', 'rc'], ['tranquilo', 'rt']])
    $(el).textContent = mem.tent[m] ? T`Recorde: ${mem.rec[m]} de ${TOTAL}. Tentativas: ${mem.tent[m]}.` : T`Ainda sem recorde.`;
}

/* ---------- Partida ---------- */
let preso = true, passo = 0; // preso: ignora toques entre uma pergunta e outra
let regra = null;             // regra especial da pergunta: devolve true se já cuidou do toque
const COM_CACHORRO = ['carinho', 'segura', 'arrasta', 'dica', 'atras'];
const palco = html => { $('palco').innerHTML = html; return $('palco'); };

function comeca(modo) {
  mem.tent[modo]++;
  mem.run = { modo, i: 0, vidas: 3 };
  salva(); mostra();
}

const OSSO = c => `<svg viewBox="0 0 32 32" aria-hidden="true"><g transform="rotate(-40 16 16)" fill="${c ? '#d98c3b' : '#fff'}" stroke="#1d1714" stroke-width="2.4" stroke-linejoin="round"><path d="M9 13h14a4 4 0 1 1 5 3 4 4 0 1 1-5 3H9a4 4 0 1 1-5-3 4 4 0 1 1 5-3z"/></g></svg>`;

function mostraVidas() {
  const r = mem.run;
  $('vidas').innerHTML = r.modo === 'classico' ? T`Clássico` : [1, 2, 3].map(n => OSSO(n <= r.vidas)).join('');
  $('vidas').setAttribute('aria-label', r.modo === 'classico' ? T`Modo clássico` : T`${r.vidas} vidas`);
}

function mostra() {
  tela('jogo');
  const r = mem.run, p = PERGUNTAS[r.i];
  passo = 0; preso = false; regra = null;
  palco(''); $('palco').dataset.verde = '';
  $('rs').hidden = false;
  const j = $('jogo'), d = $('dogq');
  j.classList.remove('escuro', 'chuva', 'espelhado'); d.classList.remove('saiu'); j.onpointerdown = j.onpointermove = null;
  d.onpointerdown = d.onpointerup = d.onpointercancel = null; d.onclick = carinho;
  $('num').textContent = r.i + 1;
  $('prog').style.width = r.i / TOTAL * 100 + '%';
  $('fala').textContent = '';
  $('jogo').classList.toggle('virado', p.tipo === 'virado');
  $('dogq').hidden = !COM_CACHORRO.includes(p.tipo);
  mostraVidas();

  // [[palavra]] no enunciado vira a resposta escondida
  $('q').replaceChildren(...p.q.split(/\[\[|\]\]/).map((s, k) => {
    if (k % 2 === 0) return document.createTextNode(s);
    const b = document.createElement('button');
    b.textContent = s; b.id = 'palavra'; b.onclick = () => certo(b);
    return b;
  }));

  $('rs').replaceChildren(...p.a.map((txt, k) => {
    const b = document.createElement('button');
    poe(b, txt);
    b.onclick = () => responde(k, b);
    return b;
  }));
  if (p.arte) { palco('<div class="arte"></div>').firstChild.innerHTML = artes(p.arte); }
  $('cron').hidden = true;
  if (p.seg) prazo(p.seg);
  brinca(p, [...$('rs').children]);
}

/* Faixa vermelha que encolhe: acabou, errou */
function prazo(s) {
  const c = $('cron'), f = c.firstElementChild, t0 = performance.now();
  c.hidden = false; f.style.width = '100%';
  cada(() => {
    if (preso) return;
    const r = 1 - (performance.now() - t0) / 1000 / s;
    f.style.width = Math.max(0, r) * 100 + '%';
    if (r <= 0) errado(null, T`Acabou o tempo! O juiz apitou.`);
  }, 100);
}

/* As brincadeiras dos botões */
function brinca(p, bs) {
  const alvo = bs[p.c];
  if (p.tipo === 'foge') {
    const falas = [T`Ops!`, T`Quase!`, T`Lento!`, T`Tá bom, cansei.`];
    const caixa = $('rs');
    let f = 0;
    alvo.style.zIndex = 2;
    alvo.addEventListener('pointerdown', e => {
      if (f >= falas.length || preso) return;
      e.preventDefault();
      alvo.dataset.fugiu = '1';
      const { offsetWidth: w, offsetHeight: h, offsetLeft: x, offsetTop: y } = alvo;
      const lugares = [[0, caixa.clientHeight - h], [caixa.clientWidth - w, caixa.clientHeight - h], [0, 0], [x, y]];
      const [nx, ny] = lugares[f];
      alvo.style.transform = `translate(${nx - x}px,${ny - y}px)`;
      $('fala').textContent = falas[f++]; somTec();
    });
  }
  if (p.tipo === 'tamanhos') bs.forEach((b, k) => b.style.transform = `scale(${[.94, 1, .8, .9][k]})`);
  if (p.cores) bs.forEach((b, k) => { b.style.background = p.cores[k]; b.style.color = p.cores[k] === '#f5c927' ? '#000' : '#fff'; });
  if (p.tipo === 'espera') {
    let s = 5;
    $('fala').textContent = 'Faltam 5…';
    cada(() => { if (preso) return; if (--s > 0) $('fala').textContent = `Faltam ${s}…`; else certo(); }, 1000);
  }
  if (p.tipo === 'tempo') {
    let s = 8;
    $('fala').textContent = T`8 segundos!`;
    cada(() => { if (preso) return; if (--s > 0) $('fala').textContent = `${s}!`; else errado(null, T`Acabou o tempo! Até eu, que sou cachorro, respondi.`); }, 1000);
  }
  if (p.tipo === 'troca') cada(() => {
    if (preso) return;
    const c = [...$('rs').children];
    $('rs').append(c[0]); // cada botão anda uma casa
  }, 1300);
  if (p.tipo === 'encolhe') {
    let e = 1;
    cada(() => { if (preso) return; e = Math.max(.42, e - .06); alvo.style.transform = `scale(${e})`; }, 500);
  }

  /* --- tempo --- */
  if (p.tipo === 'hoje') {
    const d = n => { const x = new Date(); x.setDate(x.getDate() + n); return x.toLocaleDateString(ingles() ? 'en-US' : 'pt-BR', { weekday: 'long' }); };
    [d(-1), d(0), d(1), T`Dia de maldade`].forEach((t, k) => bs[k].textContent = t[0].toUpperCase() + t.slice(1));
  }
  if (p.tipo === 'semaforo') {
    const fases = [['#d3222f', 1800], ['#f5c927', 900], ['#d3222f', 1500], ['#2f9e4f', 1300], ['#f5c927', 700]];
    const luz = palco('<div class="semaforo"><i></i><i></i><i></i></div>').querySelectorAll('i');
    let f = -1;
    const anda = () => {
      f = (f + 1) % fases.length;
      const cor = fases[f][0], n = ['#d3222f', '#f5c927', '#2f9e4f'].indexOf(cor);
      luz.forEach((l, k) => l.style.background = k === n ? cor : '#444');
      $('palco').dataset.verde = n === 2 ? '1' : '';
      depois(() => { if (!preso) anda(); }, fases[f][1]);
    };
    anda();
    regra = (k, b) => k === p.c && !$('palco').dataset.verde && (errado(b, p.z[0]), true);
  }
  if (p.tipo === 'cronometro') {
    const v = palco('<div class="visor">' + T`0,0` + '</div>').firstChild, t0 = performance.now();
    const seg = () => (performance.now() - t0) / 1000, txt = s => s.toFixed(1).replace('.', T`,`);
    cada(() => { if (!preso) v.textContent = seg() < 2.5 ? txt(seg()) : T`?,?`; }, 100);
    regra = (k, b) => {
      if (k !== p.c) return false;
      const s = seg(); v.textContent = txt(s);
      if (Math.abs(s - (p.alvo || 5)) <= .7) certo(b);
      else errado(b, T`Parou em ${txt(s)}. ${s < (p.alvo || 5) ? T`Apressadinho!` : T`Dormiu no ponto!`}`);
      return true;
    };
  }
  if (p.tipo === 'var') {
    let analise = false;
    regra = (k, b) => {
      if (analise) { errado(b, T`Tocou durante a análise! O VAR anulou.`); return true; }
      if (k !== p.c) return false;
      analise = true; somTec();
      palco('<div class="visor var">VAR</div>');
      $('q').textContent = T`Lance em análise. NÃO toque em nada!`;
      let s = 4; $('fala').textContent = T`Olhando a câmera 4…`;
      cada(() => { if (preso) return; if (--s > 0) $('fala').textContent = T`Olhando a câmera ${s}…`; else { $('q').textContent = T`Gol confirmado!`; certo(b); } }, 1000);
      return true;
    };
  }
  if (p.tipo === 'relogio') palco(`<svg class="relogio" viewBox="0 0 200 200" role="img" aria-label="Relógio no espelho: o ponteiro pequeno aponta para a esquerda e o grande para cima"><rect x="6" y="6" width="188" height="188" rx="8" fill="#dff1fa" stroke="#7c3a10" stroke-width="10"/><circle cx="100" cy="100" r="74" fill="#fff" stroke="#000" stroke-width="6"/>${[...Array(12)].map((_, i) => `<path d="M100 32v${i % 3 ? 8 : 15}" stroke="#000" stroke-width="5" transform="rotate(${i * 30} 100 100)"/>`).join('')}<path d="M100 100V46M100 100H62" stroke="#000" stroke-width="8" stroke-linecap="round"/></svg>`);

  /* --- tela --- */
  if (p.tipo === 'lanterna') {
    const j = $('jogo');
    j.classList.add('escuro');
    const luz = (x, y) => { j.style.setProperty('--x', x + 'px'); j.style.setProperty('--y', y + 'px'); };
    luz(innerWidth / 2, innerHeight * .4);
    let ini = null, moveu = false;
    j.onpointerdown = e => { ini = [e.clientX, e.clientY]; moveu = false; luz(...ini); };
    j.onpointermove = e => { luz(e.clientX, e.clientY); if (ini && Math.hypot(e.clientX - ini[0], e.clientY - ini[1]) > 12) moveu = true; };
    regra = () => { const m = moveu; moveu = false; return m; }; // arrastar a luz não conta como resposta
  }
  if (p.tipo === 'carrega') {
    const b = palco('<button class="carrega" aria-label="Barra em 99%"><i></i><span>99%</span></button>').firstChild;
    b.onclick = () => {
      if (preso) return;
      somTec();
      if (++passo < 3) $('fala').textContent = ['', T`Mexeu um pouquinho!`, T`Mais um!`][passo];
      else { b.querySelector('span').textContent = '100%'; b.querySelector('i').style.width = '100%'; certo(); }
    };
  }

  /* --- cachorro --- */
  if (p.tipo === 'desfile') {
    $('rs').hidden = true;
    const c = palco('<div class="pista"></div>').firstChild;
    const saltos = [0, 700, 1000, 1900, 2150, 3000, 3250, 4000, 4300];
    for (let n = 0; n < p.total; n++) depois(() => {
      const i = new Image(); i.src = 'caramelo.png'; i.alt = '';
      i.style.animationDuration = 1.5 + n % 3 * .25 + 's';
      c.append(i); somTec();
    }, 500 + saltos[n]);
    depois(() => { $('rs').hidden = false; $('q').textContent = T`Quantos caramelos passaram?`; }, 2700 + saltos[p.total - 1]);
  }
  if (p.tipo === 'segura') {
    const d = $('dogq');
    let t;
    d.onpointerdown = e => {
      if (preso) return;
      e.preventDefault(); d.setPointerCapture(e.pointerId);
      $('fala').textContent = T`Hmmm… não solta…`;
      t = setTimeout(() => certo(), 3000); relogios.push(t);
    };
    d.onpointerup = d.onpointercancel = () => { clearTimeout(t); if (!preso) $('fala').textContent = T`Ei, soltou! De novo.`; };
  }
  if (p.tipo === 'arrasta') {
    alvo.classList.add('arrasta');
    let ini, foi = false;
    alvo.onpointerdown = e => { if (preso) return; ini = [e.clientX, e.clientY]; foi = false; alvo.setPointerCapture(e.pointerId); alvo.style.transition = 'none'; alvo.style.zIndex = 3; };
    alvo.onpointermove = e => { if (!ini || preso) return; const x = e.clientX - ini[0], y = e.clientY - ini[1]; if (Math.hypot(x, y) > 12) foi = true; alvo.style.transform = `translate(${x}px,${y}px) scale(.7)`; };
    alvo.onpointerup = e => {
      if (!ini || preso) return;
      ini = null;
      const r = $('dogq').getBoundingClientRect();
      if (e.clientX > r.left && e.clientX < r.right && e.clientY > r.top && e.clientY < r.bottom) { alvo.style.visibility = 'hidden'; return certo(); }
      alvo.style.transition = ''; alvo.style.transform = '';
    };
    regra = (k, b) => {
      if (k !== p.c) return false;
      if (!foi) errado(b, p.z[k]); // só tocou; se arrastou para o lugar errado, volta sem punição
      return true;
    };
  }
  if (p.tipo === 'dica') $('dogq').onclick = () => { if (!preso) { $('fala').textContent = p.dica; somTec(); } };

  /* --- desafios --- */
  if (p.tipo === 'diferente') {
    const certoN = [6, 9, 3, 12][Math.floor(Math.random() * 4)];
    palco('<div class="grade">' + '<button aria-label="Quadradinho"></button>'.repeat(16) + '</div>').querySelectorAll('button').forEach((b, k) => {
      b.style.background = k === certoN ? '#e9a75c' : '#d98c3b';
      b.onclick = () => k === certoN ? certo(b) : errado(null, T`Esse é igualzinho aos outros!`);
    });
  }
  if (p.tipo === 'sequencia') {
    let pronto = false;
    $('fala').textContent = T`Preste atenção…`;
    p.ordem.forEach((k, n) => {
      depois(() => { bs[k].classList.add('acesa'); toca([[330 + k * 110, 330 + k * 110, .3]]); }, 700 + n * 800);
      depois(() => bs[k].classList.remove('acesa'), 1200 + n * 800);
    });
    depois(() => { pronto = true; $('fala').textContent = T`Sua vez!`; }, 700 + p.ordem.length * 800);
    regra = (k, b) => {
      if (!pronto) { $('fala').textContent = T`Calma, ainda não terminei!`; return true; }
      if (k !== p.ordem[passo]) return false;
      toca([[330 + k * 110, 330 + k * 110, .2]]);
      if (++passo === p.ordem.length) certo(b); else $('fala').textContent = T`${passo} de ${p.ordem.length}`;
      return true;
    };
  }
  if (p.tipo === 'penalti') {
    const g = palco('<div class="gol"><img src="caramelo.png" alt="Goleiro caramelo"><i></i></div>').firstChild, gk = g.querySelector('img'), bola = g.querySelector('i');
    const t0 = performance.now(), pos = () => .5 + .5 * Math.sin((performance.now() - t0) / 520); // 0 = esquerda, 1 = direita
    cada(() => { if (!preso) gk.style.left = pos() * 68 + '%'; }, 30);
    regra = (k, b) => {
      if (k !== p.c) return false;
      const x = pos();
      bola.classList.add('chute');
      if (p.lado === 'e' ? x > .55 : x < .45) { $('q').textContent = T`GOOOOL!`; certo(b); } else errado(b, p.z[0]);
      return true;
    };
  }
  if (p.tipo === 'atrasa') { alvo.style.visibility = 'hidden'; depois(() => { alvo.style.visibility = ''; somTec(); }, 6000); }
  if (p.tipo === 'copos') {
    // lugar[k] = casa da grade em que está o copo k
    let lugar = [0, 1, 2, 3], pronto = false;
    const casas = bs.map(b => [b.offsetLeft, b.offsetTop]);
    bs.forEach((b, k) => b.setAttribute('aria-label', `Copo ${k + 1}`));
    alvo.innerHTML = desenho('bola'); alvo.classList.add('comdes');
    $('fala').textContent = T`Ela está aqui. Decore!`;
    depois(() => { alvo.textContent = ''; alvo.classList.remove('comdes'); $('fala').textContent = T`Misturando…`; }, 1300);
    const trocas = p.rapido ? [[2, 0], [1, 3], [2, 3], [0, 1], [2, 1], [3, 0], [2, 0], [1, 3], [2, 3]] : [[1, 0], [1, 3], [2, 0], [1, 2], [3, 1]], passoMs = p.rapido ? 400 : 620;
    trocas.forEach(([a, b], n) => depois(() => {
      [lugar[a], lugar[b]] = [lugar[b], lugar[a]];
      bs.forEach((x, k) => x.style.transform = `translate(${casas[lugar[k]][0] - casas[k][0]}px,${casas[lugar[k]][1] - casas[k][1]}px)`);
      somTec();
    }, 1700 + n * passoMs));
    depois(() => { pronto = true; $('fala').textContent = T`Onde está a bolinha?`; }, 1800 + trocas.length * passoMs);
    regra = () => !pronto;
  }

  /* ===== Trollagens da edição 2 ===== */
  const mistura = l => l.map(x => [Math.random(), x]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
  if (p.tipo === 'muda') depois(() => { if (!preso) { $('q').textContent = p.q2; somTec(); } }, 2600);
  if (p.tipo === 'certeza') {
    const etapas = [[T`Tem certeza?`, [T`Não`, T`Sim`, T`Não`, T`Não`], 1], [T`Certeza ABSOLUTA?`, [T`Não`, T`Não`, T`Não`, T`Sim`], 3], [T`Quer mudar de ideia?`, [T`Sim`, T`Sim`, T`Não`, T`Sim`], 2]];
    regra = (k, b) => {
      const ok = passo ? etapas[passo - 1][2] : p.c;
      if (k !== ok) { if (!passo) return false; errado(b, T`Na dúvida, perdeu. Eu sou LINDO!`); return true; }
      if (passo === etapas.length) { certo(b); return true; }
      const e = etapas[passo++];
      $('q').textContent = e[0]; bs.forEach((x, n) => x.textContent = e[1][n]); somTec();
      return true;
    };
  }
  if (p.tipo === 'trocou') regra = (k, b) => { // o primeiro toque só troca as placas de lugar
    if (!passo) { passo = 1; bs.forEach((x, n) => x.textContent = p.a[3 - n]); $('fala').textContent = T`TROQUEI TUDO! Leia de novo.`; somTec(); return true; }
    if (k === 3 - p.c) certo(b); else errado(b, p.z[3 - k]);
    return true;
  };
  if (p.tipo === 'pisca') bs.forEach((b, k) => { b.classList.add('timido'); b.style.animationDelay = k * .55 + 's'; });
  if (p.tipo === 'chuva') { $('jogo').classList.add('chuva'); bs.forEach((b, k) => b.style.animationDelay = -k * 1.5 + 's'); }
  if (p.tipo === 'gira') bs.forEach((b, k) => { b.classList.add('tonto'); b.style.animationDirection = k % 2 ? 'reverse' : 'normal'; });
  if (p.tipo === 'espelho') $('jogo').classList.add('espelhado');
  if (p.tintas) bs.forEach((b, k) => { b.style.background = '#fff'; b.style.color = p.tintas[k]; b.style.webkitTextStroke = '1.5px'; });
  if (p.tipo === 'engorda') {
    const g = bs[(p.c + 1) % 4]; let e = 1;
    g.style.zIndex = 5;
    cada(() => { if (preso) return; e += .22; if (e > 3.6) { e = 1; $('fala').textContent = T`BUUURP! Ele vai comer de novo!`; somTec(); } g.style.transform = `scale(${e})`; }, 400);
  }
  if (p.tipo === 'baratas') {
    $('rs').hidden = true;
    const c = palco('<div class="cozinha"></div>').firstChild;
    const anda = b => { b.style.left = Math.random() * 82 + '%'; b.style.top = Math.random() * 82 + '%'; b.style.rotate = Math.random() * 360 + 'deg'; };
    for (let n = 0; n < p.total; n++) {
      const b = document.createElement('button');
      b.innerHTML = desenho('barata'); b.setAttribute('aria-label', T`Barata`); anda(b);
      b.onpointerdown = () => {
        if (preso || !b.isConnected) return;
        b.remove(); somTec();
        const f = c.children.length;
        if (f) $('fala').textContent = ['', T`Só mais UMA!`, T`Eca!`, T`Que nojo!`, T`Peguei!`, T`PLAFT!`][f]; else certo();
      };
      c.append(b);
    }
    cada(() => { if (!preso) [...c.children].forEach(anda); }, 850);
  }
  if (p.tipo === 'anuncios') {
    $('rs').hidden = true;
    const textos = p.anuncios || [[T`PARABÉNS!`, T`Você é o visitante número 1.000.000!`, 'confete'], [T`Seu celular está com 87 vírus`, T`E um deles é um cachorro.`, 'virus'], [T`Ração 50% OFF`, T`Compre 2 e pague 4!`, 'osso'], [T`Este anúncio não fecha`, T`Tente. Eu duvido.`, 'convencido']];
    const c = palco('<div class="anuncios"></div>').firstChild;
    textos.slice().reverse().forEach(([t, s, e], n) => {
      const d = document.createElement('div');
      d.className = 'anuncio'; d.style.transform = `translate(${(n % 2 ? 1 : -1) * n * 4}px,${n * 9}px) rotate(${[-3, 2, -1, 3][n]}deg)`;
      d.innerHTML = `<button class="x" aria-label="${T`Fechar anúncio`}">X</button><span>${desenho(e)}</span><b>${t}</b><p>${s}</p><button class="clica">${T`CLIQUE AQUI`}</button>`;
      let foge = n === 0 ? 3 : 0; // o último anúncio brinca com o X
      const x = d.querySelector('.x');
      x.onclick = ev => {
        ev.stopPropagation();
        if (preso) return;
        somTec();
        if (foge) { foge--; x.style.cssText = [['right:auto;left:8px'], ['top:auto;bottom:8px;right:auto;left:8px'], ['top:auto;bottom:8px']][foge][0]; $('fala').textContent = [T`Tá bom, pode fechar.`, T`Lento!`, T`Ops!`][foge]; return; }
        d.remove(); if (!c.children.length) certo();
      };
      d.querySelector('.clica').onclick = () => errado(null, T`Clicou no anúncio! Agora você tem 88 vírus.`);
      c.append(d);
    });
  }
  if (p.tipo === 'caca') {
    $('rs').hidden = true;
    const N = 56, onde = 8 + Math.floor(Math.random() * 40);
    palco('<div class="caca">' + '<button></button>'.repeat(N) + '</div>').querySelectorAll('button').forEach((b, k) => {
      poe(b, p.grade[k === onde ? 1 : 0]);
      if (k === onde) b.dataset.alvo = '1';
      b.onclick = () => k === onde ? (b.style.background = '#3fbf5f', certo()) : errado(null, p.z[0]);
    });
  }
  if (p.tipo === 'digita') {
    $('rs').hidden = true;
    const c = palco(`<div class="arte">${artes(p.arte)}</div><div class="casas">${'<b></b>'.repeat(p.palavra.length)}</div><div class="teclas"></div>`);
    const t = c.querySelector('.teclas'), casas = c.querySelectorAll('.casas b');
    mistura([...new Set(p.palavra + p.extras)]).forEach(l => {
      const b = document.createElement('button');
      b.textContent = l;
      b.onclick = () => {
        if (preso) return;
        if (l !== p.palavra[passo]) return errado(null, p.z[0]);
        casas[passo++].textContent = l; somTec();
        if (passo === p.palavra.length) return certo();
        if (p.embaralha) t.append(...mistura([...t.children]));
      };
      t.append(b);
    });
  }
  if (p.tipo === 'bomba' || p.tipo === 'coragem') {
    let s = p.tipo === 'bomba' ? 12 : 7;
    const c = palco(`<div class="arte treme">${desenho(p.icone || 'bomba')}</div><div class="visor">${s}</div><div class="fios"></div>`), v = c.querySelector('.visor');
    if (p.fios) {
      $('rs').hidden = true;
      p.fios.forEach(([cor, nome], k) => {
        const b = document.createElement('button');
        b.style.setProperty('--f', cor); b.innerHTML = `<span>${nome}</span>`;
        b.onclick = () => { if (preso) return; b.classList.add('cortado'); k === p.c ? certo() : errado(null, p.z[k]); };
        c.querySelector('.fios').append(b);
      });
    }
    cada(() => {
      if (preso) return;
      v.textContent = --s; somTec();
      if (s > 0) return;
      if (p.fios) return errado(null, T`BUM! Acabou o tempo.`);
      c.querySelector('.arte').innerHTML = desenho('confete'); $('q').textContent = p.fim || T`Era confete!`; certo();
    }, 1000);
  }
  if (p.tipo === 'raspa') {
    const c = palco(`<div class="raspa"><b>${p.segredo}</b><canvas width="600" height="220" aria-label="${T`Raspadinha`}"></canvas></div>`).querySelector('canvas'), x = c.getContext('2d');
    x.fillStyle = '#9aa3ad'; x.fillRect(0, 0, 600, 220);
    x.fillStyle = '#fff'; x.font = '56px Paint, sans-serif'; x.textAlign = 'center'; x.fillText(T`RASPE AQUI`, 300, 130);
    x.globalCompositeOperation = 'destination-out'; x.lineWidth = 70; x.lineCap = 'round';
    const pt = e => { const r = c.getBoundingClientRect(); return [(e.clientX - r.left) * 600 / r.width, (e.clientY - r.top) * 220 / r.height]; };
    let u = null;
    c.onpointerdown = e => { u = pt(e); c.setPointerCapture(e.pointerId); };
    c.onpointermove = e => { if (!u) return; const n = pt(e); x.beginPath(); x.moveTo(...u); x.lineTo(...n); x.stroke(); u = n; };
    c.onpointerup = c.onpointercancel = () => u = null;
  }
  if (p.tipo === 'balao') {
    let n = 0;
    const c = palco(`<div class="arte balao">${desenho('balao')}</div><div class="conta">0</div>`);
    regra = (k, b) => {
      if (k === 0) {
        n++; somTec();
        c.firstChild.style.scale = 1 + n * .1;
        c.lastChild.textContent = n < 4 ? n : 'zzz…';
        if (n > p.alvo) { c.firstChild.innerHTML = desenho('bum'); errado(b, p.z[0]); }
        return true;
      }
      if (k !== p.c) return false;
      c.lastChild.textContent = n;
      if (n === p.alvo) certo(b); else errado(b, T`Você parou no ${n}. Era para parar no ${p.alvo}!`);
      return true;
    };
  }
  if (p.tipo === 'flash') {
    const s = ['hamburguer', 'cachorroquente', 'rosquinha', 'batata', 'pizza', 'queijo', 'melancia', 'taco', 'pizza', 'rosquinha', 'melancia'], c = palco(`<div class="arte">${desenho('hamburguer')}</div>`).firstChild;
    let n = 0, saiu = 0;
    c.dataset.pizza = '';
    cada(() => {
      if (preso) return;
      if (s[n % s.length] === 'pizza') saiu = performance.now();
      const x = s[++n % s.length]; c.innerHTML = desenho(x); c.dataset.pizza = x === 'pizza' ? '1' : '';
    }, 850);
    regra = (k, b) => k === p.c && !c.dataset.pizza && performance.now() - saiu > 200 && (errado(b, p.z[0]), true); // 0,2 s de tolerância
  }
  if (p.tipo === 'bate') {
    let v = 0;
    const c = palco('<div class="balde"><i></i></div>').querySelector('i');
    cada(() => { if (preso) return; v = Math.max(0, v - 1.3); c.style.height = v + '%'; }, 100);
    regra = (k, b) => {
      if (k !== p.c) return false;
      v += 7; c.style.height = Math.min(100, v) + '%'; toca([[300 + v * 5, 320 + v * 5, .05]]);
      if (v >= 100) certo(b);
      return true;
    };
  }
  /* ===== Futebol: novidades da edição 3 ===== */
  if (p.tipo === 'embaixa') {
    $('rs').hidden = true;
    const c = palco(`<div class="campo"><b class="conta">0</b><button aria-label="${T`Bola`}">${desenho('bola')}</button></div>`).firstChild, b = c.querySelector('button'), conta = c.querySelector('.conta');
    const G = p.pressa ? 1000 : 720, V = p.pressa ? 500 : 460, L = () => c.clientWidth - b.offsetWidth, A = () => c.clientHeight - b.offsetHeight;
    let x = L() / 2, y = A() * .55, vx = 0, vy = 0, solta = false, giro = 0, antes = 0;
    const poeBola = () => { b.style.transform = `translate(${x}px,${y}px) rotate(${giro}deg)`; };
    poeBola(); $('fala').textContent = T`Toque na bola para começar!`;
    b.onpointerdown = e => {
      if (preso || solta && vy < -V * .6) return; // um toque por subida
      e.preventDefault();
      if (!solta) { solta = true; antes = performance.now(); $('fala').textContent = ''; }
      vy = -V; vx = (Math.random() - .5) * (p.pressa ? 260 : 170); somTec();
      conta.textContent = ++passo;
      if (passo === p.alvo) certo();
    };
    cada(() => {
      if (preso || !solta) return;
      const d = Math.min(.05, (performance.now() - antes) / 1000); antes = performance.now();
      vy += G * d; x += vx * d; y += vy * d; giro += vx * d * 1.5;
      if (x < 0 || x > L()) { vx = -vx; x = Math.max(0, Math.min(L(), x)); }
      if (y < 0) { y = 0; vy = Math.abs(vy) * .4; }
      c.dataset.cai = vy > 0 ? '1' : '';
      if (y >= A()) { y = A(); poeBola(); return errado(null, p.z[0]); }
      poeBola();
    }, 16);
  }
  if (p.tipo === 'mira') {
    const c = palco(`<div class="falta">${[0, 1, 2, 3, 4].map(n => n === 3 ? '<span></span>' : desenho('boneco')).join('')}<i>${desenho('bola')}</i></div>`).firstChild, bola = c.querySelector('i');
    const t0 = performance.now(), pos = () => .5 + .5 * Math.sin((performance.now() - t0) / 620 - 1.5); // 0 = esquerda, 1 = direita
    const livre = () => pos() > .64 && pos() < .87; // o buraco vai de 60% a 80%; a bola ocupa 20%
    cada(() => { if (preso) return; bola.style.left = pos() * 80 + '%'; c.dataset.livre = livre() ? '1' : ''; }, 16);
    regra = (k, b) => {
      if (k !== p.c) return false;
      const ok = livre(); bola.classList.add('chute');
      if (ok) { $('q').textContent = T`GOOOOL!`; certo(b); } else errado(b, p.z[0]);
      return true;
    };
  }
  if (p.tipo === 'album') {
    $('rs').hidden = true;
    const c = palco('<div class="album"></div>').firstChild;
    let aberta = null, espera = false, erros = 0, feitos = 0;
    mistura([...p.pares, ...p.pares]).forEach(n => {
      const b = document.createElement('button');
      const fecha = () => { b.textContent = '?'; b.classList.remove('vista'); b.setAttribute('aria-label', T`Figurinha virada`); };
      fecha(); b.dataset.fig = n;
      b.onclick = () => {
        if (preso || espera || b.classList.contains('vista')) return;
        b.innerHTML = desenho(n); b.classList.add('vista'); b.removeAttribute('aria-label'); somTec();
        if (!aberta) { aberta = { n, fecha }; return; }
        const a = aberta; aberta = null;
        if (a.n === n) { if (++feitos === p.pares.length) certo(); return; }
        $('fala').textContent = T`Erros: ${++erros} de ${p.erros}`;
        if (erros > p.erros) return errado(null, p.z[0]);
        espera = true; depois(() => { a.fecha(); fecha(); espera = false; }, 800);
      };
      c.append(b);
    });
  }
  if (p.tipo === 'zoom' || p.tipo === 'sombra') {
    const c = $('palco').firstChild; c.classList.add(p.tipo);
    regra = () => { c.classList.remove(p.tipo); return false; }; // mostra o desenho inteiro na hora da resposta
  }
  if (p.tipo === 'apaga') {
    $('rs').hidden = true; $('fala').textContent = T`Decorando…`;
    depois(() => { $('q').textContent = p.q2; $('fala').textContent = ''; $('rs').hidden = false; somTec(); }, 4500);
  }
  if (p.tipo === 'atras') {
    alvo.style.visibility = 'hidden';
    const d = $('dogq');
    d.onclick = () => { if (preso) return; d.classList.add('saiu'); alvo.style.visibility = ''; $('fala').textContent = T`Tá bom, eu devolvo.`; somTec(); };
  }
  if (p.tipo === 'rachada') {
    palco('<svg class="racha" viewBox="0 0 400 800" preserveAspectRatio="none" aria-hidden="true"><path d="M230 330L170 250L190 170L110 90L90 0M230 330L300 240L290 150L350 60L340 0M230 330L320 350L360 320L400 340M230 330L250 450L210 540L260 660L230 800M230 330L130 380L80 350L0 400M170 250L240 215L300 240L320 350L250 450L130 380Z M190 170L290 150M80 350L110 210L190 170M210 540L100 520L80 350M360 320L340 480L250 450"/></svg>');
    toca([[900, 200, .12], [1400, 300, .1], [700, 90, .2]], 'square');
    regra = (k, b) => { if (k !== p.c) return false; $('palco').innerHTML = `<div class="fita">${T`FITA ADESIVA`}</div>`; $('q').textContent = T`Novinha em folha!`; certo(b); return true; };
  }
  if (p.tipo === 'chamada') { $('palco').firstChild.classList.add('treme'); cada(() => { if (!preso) toca([[880, 880, .1], [1100, 1100, .1], [880, 880, .1]]); }, 1100); }
}

function responde(k, b) {
  if (preso) return;
  const p = PERGUNTAS[mem.run.i];
  if (regra && regra(k, b)) return;
  if (b.dataset.fugiu === '1' && $('fala').textContent !== T`Tá bom, cansei.`) return;
  if (b.dataset.fugiu === '1') { b.dataset.fugiu = 'parou'; return; } // o toque que cansou o botão ainda não vale
  if (p.tipo === 'ordem' && k === p.ordem[passo]) {
    b.classList.add('feito'); somTec();
    if (++passo === p.ordem.length) certo(b); else b.disabled = true;
    return;
  }
  if (p.tipo === 'cinco' && k === p.c) {
    if (++passo === 5) return certo(b);
    b.textContent = ['', 'Um!', 'Dois!', 'Três, faz cócegas!', 'Quatro…'][passo]; somTec();
    return;
  }
  if (k === p.c) certo(b); else errado(b, p.z[k]);
}

function certo(b) {
  if (preso) return;
  preso = true; limpa(); somCerto();
  $('jogo').classList.remove('escuro');
  if (b && b.closest('#rs')) b.classList.add('ok');
  $('fala').textContent = ELOGIOS[Math.floor(Math.random() * ELOGIOS.length)];
  const r = mem.run;
  r.i++;
  mem.rec[r.modo] = Math.max(mem.rec[r.modo], r.i);
  const acabou = r.i === TOTAL;
  if (acabou) mem.run = null;
  salva();
  depois(() => acabou ? final(r.modo, TOTAL) : mostra(), 750);
}

function errado(b, zoeira) {
  if (preso) return;
  preso = true; limpa(); somErro();
  $('jogo').classList.remove('escuro');
  const r = mem.run;
  const morreu = r.modo === 'classico' || --r.vidas === 0;
  if (b) { b.classList.add('nao'); b.textContent = [T`Errou!`, T`Eu não!`, T`Ha, ha!`, T`Caiu!`][r.i % 4]; }
  $('fala').textContent = zoeira;
  if (morreu) mem.run = null;
  salva();
  if (morreu) return depois(() => final(r.modo, r.i, zoeira), 900);
  mostraVidas();
  depois(mostra, 2200); // tempo de ler a piada e tentar de novo
}

/* ---------- A cena do Rodrigo: só para quem acerta as 10 ---------- */
const papel = () => [...Array(46)].map((_, i) => `<i class="papel" style="left:${(i * 37) % 100}%;background:${['#ffd21f', '#0b9a48', '#2563c9', '#e3342f', '#d98c3b'][i % 5]};animation-delay:${(i * 7 % 26) / 10}s;animation-duration:${2.2 + (i % 5) * .35}s"></i>`).join('');
function festa(fim) {
  const calmo = matchMedia('(prefers-reduced-motion:reduce)').matches; // sem tremores para quem pede menos movimento
  const f = $('festa'), relogio = [], quando = (g, s) => relogio.push(setTimeout(g, s * 1000));
  const acaba = () => { relogio.forEach(clearTimeout); f.hidden = true; f.innerHTML = ''; fim(); };
  f.innerHTML = `<div class="cena"><b class="legenda"></b>
    <svg class="rede" viewBox="0 0 120 150" fill="none" stroke="#000" stroke-linecap="round" stroke-linejoin="round"><path stroke-width="2" d="M22 32L108 30M20 52L110 50M21 72L110 71M20 92L111 91M21 112L110 113M32 12L30 140M48 11L49 141M64 12L63 140M80 10L81 141M96 11L95 140"/><path stroke-width="8" d="M16 144L18 10L112 8L113 144"/></svg>
    <div class="zag"><div class="normal">${desenho('rodrigo')}</div><div class="ko">${desenho('rodrigoko')}</div></div>
    <span class="tontas">${desenho('estrela').repeat(3)}</span>
    <div class="cao"><span class="fum f1">${desenho('fumaca')}</span><span class="fum f2">${desenho('fumaca')}</span><img src="caramelo.png" alt="">
      <svg class="brava" viewBox="0 0 486 358" fill="none" stroke="#000" stroke-width="20" stroke-linecap="round"><path d="M140 38L232 80M362 38L270 80"/></svg><span class="soco">${desenho('boxe')}</span></div>
    <span class="bol">${desenho('bola')}</span><span class="pow">${desenho('pow')}</span><b class="balao"></b><b class="gool">${T`GOOOOL!`}</b></div>
    <button class="b" id="pular">${T`Pular`}</button>`;
  f.hidden = false; $('pular').onclick = acaba;
  const e = c => f.querySelector('.' + c), L = e('cena').clientWidth, fora = .55 + (innerWidth - L) / 2 / L; // fora = distância até sair da tela
  // anima(quem, quadros [x, y, resto] em fração da largura, início e duração em segundos)
  const anima = (c, quadros, ini, dur, mais = {}) => e(c).animate(quadros.map(q => Array.isArray(q) ? { transform: `translate(${q[0] * L}px,${q[1] * L}px) ${q[2] || ''}`, ...q[3] } : q), { delay: ini * 1000, duration: dur * 1000, fill: 'forwards', easing: 'linear', ...mais });
  const diz = (s, txt) => quando(() => { e('legenda').textContent = txt; e('legenda').animate([{ transform: 'scale(.6)' }, { transform: 'scale(1.08)' }, { transform: 'none' }], 250); }, s);
  const fala = (s, txt, ate) => { quando(() => { e('balao').textContent = txt; e('balao').style.opacity = 1; }, s); quando(() => { e('balao').style.opacity = 0; }, ate); };
  const some = [{ opacity: 1 }, { opacity: 0 }], surge = [{ opacity: 0 }, { opacity: 1 }];

  // 1. O caramelo vem tocando a bola
  diz(0, T`O caramelo está na cara do gol…`);
  anima('cao', [0, 1, 2, 3, 4, 5, 6].map(n => [-fora * (1 - n / 6), n % 2 ? -.05 : 0]), 0, 2.4);
  anima('bol', [0, 1, 2, 3, 4, 5, 6].map(n => [-fora * (1 - n / 6), n % 2 ? -.07 : 0, `rotate(${n * 120}deg)`]), 0, 2.4);
  [.4, .8, 1.2, 1.6, 2].forEach(s => quando(somTec, s));
  // 2. O Rodrigo entra e rouba a bola
  diz(2.4, T`Mas chegou o RODRIGO!`);
  anima('zag', [[fora + .1, 0, 'rotate(12deg)'], [-.06, 0, 'rotate(-14deg)'], [0, 0]], 2.4, .8, { easing: 'ease-out' });
  anima('bol', [[0, 0], [.06, -.12, 'rotate(200deg)'], [.11, 0, 'rotate(400deg)']], 3.05, .45);
  quando(() => toca([[300, 180, .1], [260, 120, .15]], 'square'), 3.05);
  diz(3.6, T`Roubou a bola!`); fala(4, T`Perdeu, totó!`, 6.4);
  // 3. O caramelo fica bravo; o Rodrigo nem se mexe
  diz(5, T`O caramelo ficou BRAVO!`);
  anima('brava', surge, 4.6, .15);
  e('cao').querySelector('img').animate([{ filter: 'none' }, { filter: 'sepia(1) saturate(5) hue-rotate(-38deg)' }], { delay: 4700, duration: 900, fill: 'forwards' });
  if (!calmo) anima('cao', [[0, 0], [-.012, 0, 'rotate(-2deg)'], [.012, 0, 'rotate(2deg)'], [0, 0]], 4.8, .16, { iterations: 11 });
  ['f1', 'f2'].forEach((c, n) => anima(c, [[0, 0, 'scale(.6)', { opacity: 1 }], [n ? .07 : -.07, -.22, 'scale(1.7)', { opacity: 0 }]], 4.9 + n * .1, .65, { iterations: 3, fill: 'none' }));
  quando(() => toca([[110, 90, .5], [120, 80, .6]], 'sawtooth'), 4.8);
  // 4. Sai para buscar a luva de boxe
  diz(6.7, T`E foi buscar uma coisa…`);
  anima('cao', [[0, 0], [-fora, 0]], 6.7, .6, { easing: 'ease-in' });
  anima('soco', surge, 7.4, .05);
  anima('cao', [[-fora, 0], [0, 0]], 8, .6, { easing: 'ease-out' });
  diz(8.5, T`Luva de BOXE?!`);
  anima('soco', [[0, 0, '', { opacity: 1 }], [0, -.05, 'rotate(-18deg)', { opacity: 1 }], [0, 0, '', { opacity: 1 }]], 8.7, .3, { iterations: 3 });
  [8.7, 9, 9.3].forEach(s => quando(somTec, s));
  // 5. POW!
  anima('cao', [[0, 0], [-.08, 0, 'rotate(-8deg)'], [.17, -.13, 'rotate(6deg)'], [.17, -.13, 'rotate(6deg)'], [0, 0]], 9.8, 1.1);
  anima('soco', [[0, 0, '', { opacity: 1 }], [-.07, 0, '', { opacity: 1 }], [.1, -.05, 'scale(1.35)', { opacity: 1 }], [.1, -.05, 'scale(1.35)', { opacity: 1 }], [0, 0, '', { opacity: 1 }]], 9.8, 1.1);
  anima('pow', [{ opacity: 1, transform: 'scale(.2)' }, { opacity: 1, transform: 'scale(1.2) rotate(8deg)' }, { opacity: 1, transform: 'scale(1)' }, { opacity: 0, transform: 'scale(1.1)' }], 10.3, .75);
  if (!calmo) anima('cena', [[0, 0], [.02, .01], [-.02, -.01], [.01, 0], [0, 0]], 10.32, .3);
  quando(() => { e('legenda').textContent = ''; toca([[200, 40, .25]], 'square'); }, 10.3);
  anima('normal', some, 10.32, .01); anima('ko', surge, 10.32, .01);
  anima('zag', [[0, 0], [.03, -.12, 'rotate(30deg)'], [.05, .06, 'rotate(88deg)'], [.05, .03, 'rotate(82deg)'], [.05, .06, 'rotate(88deg)']], 10.45, .9);
  anima('bol', [[.11, 0], [.05, -.18, 'rotate(-200deg)'], [0, 0, 'rotate(-400deg)']], 10.4, .8);
  // 6. O Rodrigo vê estrelas, mas está inteiro
  diz(11.4, T`O Rodrigo foi dormir.`); fala(11.9, T`Foi falta…`, 13.3);
  anima('tontas', [{ opacity: 1, transform: 'translateX(-12%) rotate(-8deg)' }, { opacity: 1, transform: 'translateX(12%) rotate(8deg)' }], 11.3, .4, { iterations: 6, direction: 'alternate' });
  anima('brava', some, 11.4, .3);
  e('cao').querySelector('img').animate([{ filter: 'sepia(1) saturate(5) hue-rotate(-38deg)' }, { filter: 'none' }], { delay: 11400, duration: 500, fill: 'forwards' });
  // 7. Agora sim, gol!
  anima('cao', [[0, 0], [-.06, 0], [.06, -.03, 'rotate(8deg)'], [0, 0]], 13.3, .7);
  anima('bol', [[0, 0], [.2, -.33, 'rotate(300deg)'], [.38, -.2, 'rotate(540deg)']], 13.7, .55);
  anima('rede', [{ transform: 'none' }, { transform: 'rotate(4deg)' }, { transform: 'rotate(-3deg)' }, { transform: 'none' }], 14.2, .5, { iterations: 2 });
  quando(() => { e('legenda').textContent = ''; f.insertAdjacentHTML('beforeend', papel()); toca([[523, 523, .1], [659, 659, .1], [784, 784, .3]]); }, 14.2);
  anima('gool', [{ opacity: 1, transform: 'scale(.1) rotate(-20deg)' }, { opacity: 1, transform: 'scale(1.15) rotate(5deg)' }, { opacity: 1, transform: 'rotate(-4deg)' }], 14.2, .5);
  quando(acaba, 16.2);
}

function final(modo, acertos, zoeira) {
  tela('fimjogo');
  const venceu = acertos === TOTAL;
  $('ft').textContent = venceu ? T`Você zerou!` : T`Errou!`;
  $('zoa').textContent = venceu ? T`Você venceu as 10 perguntas, a Copa e o Rodrigo!` : zoeira;
  $('placar').textContent = T`${NOMES[modo]}: ${acertos} de ${TOTAL} certas. Recorde: ${mem.rec[modo]}.`;
  $('titulo').textContent = TITULOS.filter(t => acertos >= t[0]).pop()[1];
  $('denovo').textContent = venceu ? T`Jogar de novo` : T`Voltar à pergunta 1`;
  $('denovo').onclick = () => comeca(modo);
  $('defesta').hidden = !venceu;
  $('defesta').onclick = () => festa(() => {});
  $('fimjogo').classList.toggle('venceu', venceu);
  $('vitoria').innerHTML = venceu ? `${papel()}<div class="podio"><span class="tac">${desenho('copa')}</span><img src="caramelo.png" alt=""><span class="tri">${desenho('rodrigocurativo')}</span></div>` : '';
  if (venceu) festa(() => toca([[523, 523, .14], [523, 523, .14], [784, 784, .28], [659, 659, .14], [784, 784, .14], [1046, 1046, .5]]));
}

/* ---------- Troca de idioma ---------- */
const PT = { perguntas: [...PERGUNTAS], titulos: TITULOS.map(t => [...t]), elogios: [...ELOGIOS] };
const fixos = []; // textos do index.html: [onde, original, como trocar]
{
  const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (w.nextNode()) { const x = w.currentNode, s = x.data.trim(); if (s && x.parentNode.tagName !== 'SCRIPT') fixos.push([s, v => x.data = x.data.replace(x.data.trim(), () => v)]); }
  for (const a of ['aria-label', 'alt']) document.querySelectorAll(`[${a}]`).forEach(e => e.getAttribute(a) && fixos.push([e.getAttribute(a), v => e.setAttribute(a, v)]));
}
function traduz() {
  const en = ingles();
  PERGUNTAS.splice(0, TOTAL, ...PT.perguntas.map((p, i) => en ? { ...p, ...EN.perguntas[i] } : p));
  TITULOS.forEach((t, i) => t[1] = en ? EN.titulos[i] : PT.titulos[i][1]);
  ELOGIOS.splice(0, ELOGIOS.length, ...(en ? EN.elogios : PT.elogios));
  fixos.forEach(([s, poe]) => poe(en && EN.textos[s] || s));
  document.documentElement.lang = en ? 'en' : 'pt-BR';
  $('idioma').textContent = en ? 'Português' : 'English';
  $('idioma').lang = en ? 'pt-BR' : 'en';
}
traduz();
$('idioma').onclick = () => { mem.idioma = ingles() ? 'pt' : 'en'; salva(); traduz(); mostraSom(); tela('menu'); };

/* ---------- Botões fixos ---------- */
$('enfeites').innerHTML = artes('bola copa boxe apito');
document.documentElement.style.setProperty('--cor', EDICAO.cor);
let trollou = false; // a primeira trollagem é no próprio menu
$('jogar').onclick = () => { if (trollou) { $('jogar').textContent = T`Começar`; return tela('modos'); } trollou = true; $('jogar').textContent = T`De novo!`; somTec(); };
$('bcomo').onclick = () => tela('como');
$('bcred').onclick = () => tela('creditos');
$('classico').onclick = () => comeca('classico');
$('tranquilo').onclick = () => comeca('tranquilo');
$('continuar').onclick = () => { mostra(); if (saiu === mem.run.i) { saiu = -1; certo(); } };
$('pmenu').onclick = () => tela('menu');
let saiu = -1; // pergunta que só passa saindo e voltando
$('sair').onclick = () => { if (!preso && tipoAtual() === 'sair') saiu = mem.run.i; tela('menu'); };
document.querySelectorAll('.volta').forEach(b => b.onclick = () => tela('menu'));
const tipoAtual = () => mem.run && PERGUNTAS[mem.run.i].tipo;
$('num').onclick = () => { if (!preso && tipoAtual() === 'numero') certo(); };
$('barra').onclick = () => { if (!preso && tipoAtual() === 'barra') certo(); };
function carinho() {
  if (preso || tipoAtual() !== 'carinho') return;
  if (++passo < 3) { $('fala').textContent = ['', 'Hmm… mais.', 'Atrás da orelha…'][passo]; somTec(); } else certo();
}
const mostraSom = () => $('som').textContent = mem.som ? T`Som: sim` : T`Som: não`;
$('som').onclick = () => {
  if (!preso && tipoAtual() === 'som') return certo(); // silêncio! não muda a preferência de som
  mem.som = !mem.som; salva(); mostraSom(); };
mostraSom();
tela('menu');

/* Funciona sem internet quando instalado pelo GitHub Pages */
if (location.hostname.endsWith('github.io') && 'serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
}

// Endereço terminado em #festa mostra só a animação, sem contar como vitória
if (location.hash === '#festa') festa(() => {});
