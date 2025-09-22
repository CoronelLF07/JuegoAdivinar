
(() => {
  const numerosArea = document.getElementById('numerosArea');
  const cajaSoltar = document.getElementById('cajaSoltar');
  const bigHint = document.getElementById('bigHint');
  const attemptsEl = document.getElementById('attempts');
  const secretDisplay = document.getElementById('secretDisplay');
  const reiniciarBtn = document.getElementById('reiniciarBtn');
  const nuevoNumeroBtn = document.getElementById('nuevoNumeroBtn');

  let secret = randomBetween(1,10);
  let attempts = 0;
  let disabledNumbers = new Set();

  renderNumbers();
  updateStatus();

  function renderNumbers() {
    numerosArea.innerHTML = '';
    for (let i = 1; i <= 10; i++) {
      const span = document.createElement('div');
      span.className = 'number-circle';
      span.setAttribute('draggable', 'true');
      span.dataset.num = i;
      span.id = `num-${i}`;
      span.innerText = i;
      span.setAttribute('role', 'button');
      span.setAttribute('aria-label', `Número ${i}`);
      // Eventos
      span.addEventListener('dragstart', onDragStart);
      span.addEventListener('touchstart', onTouchStart, {passive:false});
      numerosArea.appendChild(span);
    }
  }
//eventos por default
  cajaSoltar.addEventListener('dragover', (e) => {
    e.preventDefault();
    cajaSoltar.classList.add('drag-over');
  });
  cajaSoltar.addEventListener('dragleave', () => {
    cajaSoltar.classList.remove('drag-over');
  });
  cajaSoltar.addEventListener('drop', async (e) => {
    e.preventDefault();
    cajaSoltar.classList.remove('drag-over');
    const num = e.dataTransfer.getData('text/plain');
    if (!num) return;
    await animateAndResolve(Number(num), e);
  });

  let touchDragging = null;
  function onTouchStart(ev){
    ev.preventDefault();
    const el = ev.currentTarget;
    const touch = ev.touches[0];
    startTouchDrag(el, touch);
  }

  function startTouchDrag(el, touch){
    if (touchDragging) {
      return;
    }
    touchDragging = el;
    el.classList.add('dragging-touch');
    const onEnd = async (endEvent) => {
      const touchend = (endEvent.changedTouches && endEvent.changedTouches[0]) || endEvent;
      const x = touchend.clientX, y = touchend.clientY;
      const rect = cajaSoltar.getBoundingClientRect();
      if (x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom) {
        await animateAndResolve(Number(el.dataset.num), {clientX: x, clientY: y, isTouch:true});
      }
      el.classList.remove('dragging-touch');
      touchDragging = null;
      window.removeEventListener('touchend', onEnd);
    };
    window.addEventListener('touchend', onEnd);
  }

// dibujar numro 
  function onDragStart(e) {
    const num = e.currentTarget.dataset.num;
    e.dataTransfer.setData('text/plain', num);
    const ghost = document.createElement('div');
    ghost.style.width = '0px';
    ghost.style.height = '0px';
    document.body.appendChild(ghost);
    e.dataTransfer.setDragImage(ghost, 0, 0);
    setTimeout(()=> ghost.remove(), 0);
  }

  // animar numero
  async function animateAndResolve(num, eventLike) {
    if (disabledNumbers.has(num)) {
      flashMessage('Este número ya fue usado', 'small');
      return;
    }

    const sourceEl = document.getElementById(`num-${num}`);
    if (!sourceEl) return;

    // clon encima del numero
    const rectSrc = sourceEl.getBoundingClientRect();
    const rectDrop = cajaSoltar.getBoundingClientRect();
    const clone = sourceEl.cloneNode(true);
    clone.classList.add('moving-clone');
    // primera pocision
    clone.style.left = `${rectSrc.left + window.scrollX}px`;
    clone.style.top = `${rectSrc.top + window.scrollY}px`;
    clone.style.width = `${rectSrc.width}px`;
    clone.style.height = `${rectSrc.height}px`;
    document.body.appendChild(clone);

    clone.getBoundingClientRect();

    const targetX = rectDrop.left + window.scrollX + (rectDrop.width/2) - (rectSrc.width/2);
    const targetY = rectDrop.top + window.scrollY + (rectDrop.height/2) - (rectSrc.height/2);
    clone.style.transition = 'transform 520ms cubic-bezier(.2,.9,.3,1), opacity 220ms ease';
    const deltaX = targetX - (rectSrc.left + window.scrollX);
    const deltaY = targetY - (rectSrc.top + window.scrollY);
    clone.style.transform = `translate(${deltaX}px, ${deltaY}px) scale(0.95)`;
    clone.style.opacity = '1';
    sourceEl.classList.add('removed');
    await wait(540);
    clone.style.opacity = '0';
    await wait(220);
    clone.remove();

    // Evaluar el número
    attempts++;
    attemptsEl.innerText = attempts;

    if (num === secret) {
      // correcto
      cajaSoltar.classList.remove('drop-bad');
      cajaSoltar.classList.add('drop-good');
      bigHint.innerText = '¡Correcto!';
      flashMessage(`¡Acertaste! El número era ${secret}.`, 'success');
      secretDisplay.innerText = secret;
      // animación ligera
      cajaSoltar.style.animation = 'pulseSuccess 650ms ease';
      setTimeout(()=> cajaSoltar.style.animation = '', 700);
      // bloquear número usado
      disabledNumbers.add(num);
      disableAllAfterWin();
    } else {
      cajaSoltar.classList.remove('drop-good');
      cajaSoltar.classList.add('drop-bad');
      const hint = (num < secret) ? 'Es mayor' : 'Es menor';
      bigHint.innerText = hint;
      flashMessage(`Incorrecto. ${hint}.`, 'danger');
      disabledNumbers.add(num);
      setTimeout(()=> {
        cajaSoltar.classList.remove('drop-bad');
        bigHint.innerText = '—';
      }, 1400);
    }
  }

  function disableAllAfterWin(){
    for (let i = 1; i <= 10; i++) {
      const el = document.getElementById(`num-${i}`);
      if (el) el.classList.add('removed');
    }
  }

  function randomBetween(a,b){ return Math.floor(Math.random()*(b-a+1))+a; }

  reiniciarBtn.addEventListener('click', () => {
    secret = randomBetween(1,10);
    attempts = 0;
    disabledNumbers.clear();
    renderNumbers();
    updateStatus();
    cajaSoltar.classList.remove('drop-good','drop-bad');
    bigHint.innerText = '—';
  });

  nuevoNumeroBtn.addEventListener('click', () => {
    secret = randomBetween(1,10);
    attempts = 0;
    disabledNumbers.clear();
    renderNumbers();
    updateStatus(true);
    cajaSoltar.classList.remove('drop-good','drop-bad');
    bigHint.innerText = '—';
  });

  function updateStatus(showSecret=false){
    attemptsEl.innerText = attempts;
    secretDisplay.innerText = showSecret ? secret : '¿?';
  }

  function flashMessage(text, type='info'){
    const sub = document.getElementById('subHint');
    const prev = sub.querySelector('.flash');
    if (prev) prev.remove();
    const div = document.createElement('div');
    div.className = `flash mt-2 small text-${type==='danger' ? 'danger' : (type==='success' ? 'success' : 'muted')}`;
    div.innerText = text;
    sub.appendChild(div);
    setTimeout(()=> {
      div.style.opacity = '0';
      setTimeout(()=> div.remove(), 300);
    }, 2000);
  }

  function wait(ms){ return new Promise(r=>setTimeout(r, ms)); }

  numerosArea.addEventListener('click', async (e) => {
    const el = e.target.closest('.number-circle');
    if (!el) return;
    const num = Number(el.dataset.num);
    const rectDrop = cajaSoltar.getBoundingClientRect();
    const fakeEvt = { clientX: rectDrop.left + rectDrop.width/2, clientY: rectDrop.top + rectDrop.height/2 };
    await animateAndResolve(num, fakeEvt);
  });

})();


