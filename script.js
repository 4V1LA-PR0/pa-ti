// ====== TUS IMÁGENES DE GATITOS ======
// Guarda las dos imágenes en esta carpeta y cambia aquí los nombres si hace falta.
var IMG_GATITO = 'gatito.png';              // el gatito cuando sale del agujero
var IMG_GOLPEADO = 'gatito-golpeado.png';   // el gatito cuando lo golpean
var IMG_FONDO = 'fondo.gif';                // tu imagen de fondo (cubre toda la pantalla)
var IMG_FLOR = 'tulipan.png';               // tu primera flor (se repite varias veces con brillo)
var CANTIDAD_FLORES = 10;                   // cuántas salen de la primera flor
var IMG_FLOR2 = 'flor2.png';                // tu segunda flor
var CANTIDAD_FLORES2 = 8;                   // cuántas salen de la segunda flor
var IMG_ASOMA = ['Hello Kitty.gif', 'oscal.gif'];   // tu gatito que se asoma (usa el primero que encuentre: gif o png)
var ASOMA_SE_ESCONDE = true;                // true = entra y sale; false = se queda quieto asomado
var ASOMA_LADO = 'izquierda';               // por qué lado se asoma: 'izquierda' o 'derecha'
// (si no encuentra las imágenes, usa los gatitos dibujados con CSS)

// ====== MÚSICA, META Y MENSAJE ======
var MUSICA = 'musica.mp3';            // tu música (suena al tocar "Jugar", en bucle)
var META_PUNTOS = 12;                 // gatitos que hay que atrapar para ganar
var MENSAJE_TITULO = 'Para ti 💜';    // título de la carta
var MENSAJE_PAGINAS = [               // tu mensaje en páginas (usa \n para saltos de línea)
  // ---- PÁGINA 1 ----
  'Mi amor, feliz inicio de diciembre. ❤️\n\n' +
  'Hoy comienza un mes muy especial, el mes en el que nació una de las personas más bonitas que la vida me ha permitido conocer. Y desde hoy quiero recordarte lo mucho que admiro a la mujer que eres: tan fuerte, persistente, responsable, aplicada y con esa manera tan tuya de seguir adelante, de sonreír y de encontrar fuerzas incluso cuando las cosas no son fáciles.\n\n' +
  'No sé si alguna vez te he dicho lo suficiente lo feliz que me haces. Me encanta poder compartir mis días contigo, contarte mis cosas, ser sincero, soñar a tu lado y pensar en todo aquello que alguna vez hemos hablado, planeado e imaginado juntos. Me hace ilusión pensar que algún día podremos vivir muchas de esas cosas, abrazarnos sin tener que despedirnos tan pronto y convertir todos esos pequeños sueños en recuerdos reales. Y si Dios quiere, sé que lo vamos a lograr.',

  // ---- PÁGINA 2 ----
  'Quiero que este diciembre te recuerde lo valiosa que eres, lo mucho que mereces ser querida y lo orgulloso que estoy de ti. Ojalá este nuevo mes te regale motivos para sonreír, momentos bonitos y mucha felicidad.\n\n' +
  'Y si pudiera pedir algo para este diciembre, sería seguir teniendo la dicha de compartirlo contigo, de hacerte feliz y de seguir construyendo, poquito a poquito, todo eso que un día soñamos.\n\n' +
  'Te quiero muchísimo, mi niña. Que este sea un diciembre tan bonito como lo eres tú. 🫶🏻🌷'
];

(function () {
  // Elementos de la página
  var field = document.getElementById('field');
  var scoreEl = document.getElementById('score');
  var timeEl = document.getElementById('time');
  var bestEl = document.getElementById('best');
  var msg = document.getElementById('msg');
  var playBtn = document.getElementById('play');
  var againBtn = document.getElementById('again');
  var intro = document.getElementById('intro');
  var game = document.getElementById('game');
  var sky = document.getElementById('sky');

  // Estado del juego
  var holes = [], score = 0, left = 30, running = false, best = 0, last = -1;
  var tick, spawn, hideT = {};

  // Estrellitas del fondo
  for (var s = 0; s < 90; s++) {
    var st = document.createElement('span');
    var size = 1 + Math.random() * 2.5;
    st.className = 'star';
    st.style.left = Math.random() * 100 + '%';
    st.style.top = Math.random() * 58 + '%';   // solo en el cielo (58% de arriba de la pantalla)
    if (Math.random() < 0.1) {            // algunas son destellos ✦
      st.className = 'star spark';
      st.textContent = '✦';
      st.style.fontSize = (9 + Math.random() * 9) + 'px';
    } else {
      st.style.width = st.style.height = size + 'px';
    }
    st.style.animationDelay = (Math.random() * 3) + 's';
    st.style.animationDuration = (2 + Math.random() * 3) + 's';
    sky.appendChild(st);
  }

  // Cargar tus imágenes (si existen)
  function cargar(archivo, clase, selector) {
    var t = new Image();
    t.onload = function () {
      document.body.classList.add(clase);
      var imgs = document.querySelectorAll(selector);
      for (var k = 0; k < imgs.length; k++) imgs[k].src = archivo;
    };
    t.src = archivo;
  }
  cargar(IMG_GATITO, 'img-gato', '.g-up');
  cargar(IMG_GOLPEADO, 'img-golpe', '.g-hit');

  // Cargar récord guardado en el navegador
  try { best = parseInt(localStorage.getItem('topos-best'), 10) || 0; } catch (e) {}
  bestEl.textContent = best;

  // Crear los 9 agujeros
  for (var i = 0; i < 9; i++) {
    var h = document.createElement('button');
    h.className = 'hole';
    h.type = 'button';
    h.setAttribute('aria-label', 'Agujero ' + (i + 1));
    h.innerHTML =
      '<div class="pit"></div>' +
      '<div class="clip"><div class="mole"><i class="ear l"></i><i class="ear r"></i><div class="nose"></div><img class="gato g-up" alt="" draggable="false"><img class="gato g-hit" alt="" draggable="false"></div></div>';
    (function (idx, el) {
      el.addEventListener('pointerdown', function (e) { e.preventDefault(); whack(idx); });
      el.addEventListener('keydown', function (e) {
        if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); whack(idx); }
      });
    })(i, h);
    field.appendChild(h);
    holes.push(h);
  }

  // Esconder el topo de un agujero
  function hide(i) {
    clearTimeout(hideT[i]);
    holes[i].classList.remove('up', 'hit');
  }

  // Sacar un topo en un agujero aleatorio
  function show() {
    var i;
    do { i = Math.floor(Math.random() * 9); }
    while (i === last || holes[i].classList.contains('up'));
    last = i;
    holes[i].classList.add('up');

    // Cuanto menos tiempo queda, más rápido va todo
    var stay = Math.max(450, 1000 - (30 - left) * 18);
    hideT[i] = setTimeout(function () { hide(i); }, stay);
    spawn = setTimeout(function () { if (running) show(); }, Math.max(350, 750 - (30 - left) * 14));
  }

  // Golpear un agujero
  function whack(i) {
    var h = holes[i];
    if (!running || !h.classList.contains('up') || h.classList.contains('hit')) return;
    h.classList.add('hit');
    score++;
    scoreEl.textContent = score;
    if (score >= META_PUNTOS) {            // ¡meta alcanzada!
      running = false;
      clearInterval(tick);
      clearTimeout(spawn);
      setTimeout(ganar, 450);
    }

    var p = document.createElement('span');
    p.className = 'pop';
    p.textContent = '+1';
    h.appendChild(p);
    setTimeout(function () { p.remove(); }, 600);

    clearTimeout(hideT[i]);
    hideT[i] = setTimeout(function () { hide(i); }, 260);
  }

  // Terminar la partida
  function end() {
    running = false;
    clearInterval(tick);
    clearTimeout(spawn);
    for (var i = 0; i < 9; i++) hide(i);

    var rec = score > best;
    if (rec) {
      best = score;
      bestEl.textContent = best;
      try { localStorage.setItem('topos-best', String(best)); } catch (e) {}
    }
    msg.textContent = rec ? '¡Nuevo récord: ' + score + ' gatitos! ⭐' : 'Fin del juego: ' + score + ' gatitos.';
    againBtn.hidden = false;
    againBtn.focus();
  }

  // Empezar la partida
  function startGame() {
    score = 0; left = 30; running = true; last = -1;
    scoreEl.textContent = 0;
    timeEl.textContent = 30;
    msg.textContent = '¡Atrapa ' + META_PUNTOS + ' gatitos!';
    fondoSobre.hidden = true;
    againBtn.hidden = true;

    tick = setInterval(function () {
      left--;
      timeEl.textContent = left;
      if (left <= 0) end();
    }, 1000);
    show();
  }

  // ----- Música -----
  var musicaBtn = document.getElementById('musica-btn');
  var audio = null;
  function iniciarMusica() {
    if (audio) return;
    audio = new Audio(MUSICA);
    audio.loop = true;
    audio.volume = 0.6;
    audio.addEventListener('playing', function () { musicaBtn.hidden = false; });
    var p = audio.play();
    if (p && p.catch) p.catch(function () {});   // si no hay archivo, no pasa nada
  }
  musicaBtn.addEventListener('click', function () {
    if (!audio) return;
    audio.muted = !audio.muted;
    musicaBtn.textContent = audio.muted ? '🔇' : '🔊';
  });

  // ----- Sobre y carta al ganar -----
  var fondoSobre = document.getElementById('sobre-fondo');
  var zonaSobre = document.getElementById('sobre-zona');
  var sobre = document.getElementById('sobre');
  var carta = document.getElementById('carta');
  document.getElementById('carta-titulo').textContent = MENSAJE_TITULO;
  var textoEl = document.getElementById('carta-texto');
  var pagEl = document.getElementById('carta-pag');
  var btnAtras = document.getElementById('atras');
  var btnSig = document.getElementById('siguiente');
  var btnOtra = document.getElementById('otra');
  var pagina = 0;

  // Muestra una página del mensaje y los botones que le tocan
  function mostrarPagina(n) {
    pagina = n;
    var ultima = n === MENSAJE_PAGINAS.length - 1;
    textoEl.textContent = MENSAJE_PAGINAS[n];
    pagEl.textContent = (n + 1) + ' / ' + MENSAJE_PAGINAS.length;
    btnAtras.hidden = n === 0;
    btnSig.hidden = ultima;
    btnOtra.hidden = !ultima;
    carta.scrollTop = 0;
    textoEl.classList.remove('cambia');
    void textoEl.offsetWidth;          // reinicia la animación
    textoEl.classList.add('cambia');
  }
  btnSig.addEventListener('click', function () { mostrarPagina(pagina + 1); });
  btnAtras.addEventListener('click', function () { mostrarPagina(pagina - 1); });

  function ganar() {
    for (var i = 0; i < 9; i++) hide(i);
    if (score > best) {
      best = score;
      bestEl.textContent = best;
      try { localStorage.setItem('topos-best', String(best)); } catch (e) {}
    }
    msg.textContent = '¡Lo lograste! 🎉';
    sobre.classList.remove('abierto');
    zonaSobre.hidden = false;
    carta.hidden = true;
    mostrarPagina(0);
    fondoSobre.hidden = false;
    sobre.focus();
  }
  sobre.addEventListener('click', function () {
    if (sobre.classList.contains('abierto')) return;
    sobre.classList.add('abierto');
    setTimeout(function () {
      zonaSobre.hidden = true;
      carta.hidden = false;
      btnSig.focus();
    }, 1100);
  });
  btnOtra.addEventListener('click', function () { startGame(); });

  // ----- Gatito que se asoma (solo en la pantalla de inicio) -----
  var asoma = document.getElementById('asoma');
  if (ASOMA_LADO === 'derecha') asoma.classList.add('der');
  if (!ASOMA_SE_ESCONDE) asoma.classList.add('fijo');
  (function probar(i) {                     // prueba cada nombre hasta que uno exista
    if (i >= IMG_ASOMA.length) return;
    var t = new Image();
    t.onload = function () {
      document.getElementById('asoma-img').src = IMG_ASOMA[i];
      asoma.classList.add('con-img');
    };
    t.onerror = function () { probar(i + 1); };
    t.src = IMG_ASOMA[i];
  })(0);

  // Botón "Jugar" de la pantalla de inicio
  playBtn.addEventListener('click', function () {
    intro.hidden = true;
    asoma.hidden = true;
    iniciarMusica();
    game.hidden = false;
    startGame();
  });
  againBtn.addEventListener('click', startGame);
})();

// Fondo propio y flores con brillo
(function () {
  var garden = document.getElementById('garden');

  // Fondo: si no encuentra la imagen, queda un azul noche liso
  var bg = new Image();
  bg.onload = function () { document.body.style.backgroundImage = 'url("' + IMG_FONDO + '")'; };
  bg.src = IMG_FONDO;

  // Pone varias copias de una imagen de flor en el borde de abajo
  function ponerFlores(archivo, cantidad, altoMin, altoMax) {
    var test = new Image();
    test.onload = function () {
      for (var n = 0; n < cantidad; n++) {
        var f = document.createElement('img');
        f.className = 'tulipan';
        f.src = archivo;
        f.alt = '';
        f.draggable = false;
        f.style.left = ((n + Math.random() * 0.7) / cantidad * 100) + '%';
        f.style.height = (altoMin + Math.random() * (altoMax - altoMin)) + 'px';
        f.style.setProperty('--lean', (Math.random() * 6 - 3).toFixed(1) + 'deg');
        f.style.animationDelay = (-Math.random() * 5) + 's, ' + (-Math.random() * 3) + 's';
        garden.appendChild(f);
      }
    };
    test.src = archivo;
  }

  ponerFlores(IMG_FLOR, CANTIDAD_FLORES, 80, 170);
  ponerFlores(IMG_FLOR2, CANTIDAD_FLORES2, 60, 140);
})();