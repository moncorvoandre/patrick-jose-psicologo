/* =========================================================
   Patrick José · Psicólogo Clínico — interações
   ========================================================= */

/* ---------------------------------------------------------
   ⚙️  CONFIGURAÇÃO — edite apenas este bloco
   --------------------------------------------------------- */
const CONFIG = {
  // WhatsApp profissional: só números, com DDI 55 + DDD. Ex.: '5521912345678'
  whatsapp: '5521966803210',

  // E-mail profissional que recebe o formulário de contato (via FormSubmit)
  email: 'psi.albuquerquepj@gmail.com',

  // Redes sociais
  instagram: 'https://www.instagram.com/psi.albuquerquepj/',
  linkedin: 'https://www.linkedin.com/in/patrick-jos%C3%A9-rebelo-albuquerque-100109454/',

  // LinkedIn do desenvolvedor (rodapé: "developed by Andre Moncorvo")
  devLinkedin: 'https://www.linkedin.com/in/andremoncorvo/',

  // Mensagem padrão ao abrir o WhatsApp
  whatsappMessage: 'Olá, Patrick! Vim pelo seu site e gostaria de agendar uma conversa.'
};

(() => {
  'use strict';

  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));
  const root = document.documentElement;
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const clamp = (v, min, max) => Math.min(max, Math.max(min, v));
  const THEME_KEY = 'pj-theme';

  const waLink = (msg = CONFIG.whatsappMessage) =>
    `https://wa.me/${CONFIG.whatsapp}?text=${encodeURIComponent(msg)}`;

  /* ---------- Links dinâmicos (lidos do CONFIG) ---------- */
  function initLinks() {
    $$('[data-link]').forEach((el) => {
      const type = el.dataset.link;
      const map = {
        whatsapp: () => waLink(el.dataset.msg || CONFIG.whatsappMessage),
        instagram: () => CONFIG.instagram,
        linkedin: () => CONFIG.linkedin,
        email: () => `mailto:${CONFIG.email}`,
        dev: () => CONFIG.devLinkedin
      };
      if (!map[type]) return;
      el.setAttribute('href', map[type]());
      if (type !== 'email') {
        el.setAttribute('target', '_blank');
        el.setAttribute('rel', 'noopener noreferrer');
      }
    });
    $$('[data-text="email"]').forEach((el) => { el.textContent = CONFIG.email; });
    $$('[data-year]').forEach((el) => { el.textContent = new Date().getFullYear(); });
  }

  /* ---------- Preloader ---------- */
  function initPreloader() {
    const pre = $('.preloader');
    const start = performance.now();
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      const minTime = reduceMotion ? 0 : 1100;
      const wait = Math.max(0, minTime - (performance.now() - start));
      setTimeout(() => {
        document.body.classList.add('is-ready');
        if (pre) {
          pre.classList.add('is-hidden');
          setTimeout(() => pre.remove(), 1300);
        }
        document.dispatchEvent(new CustomEvent('site:ready'));
      }, wait);
    };
    if (document.readyState === 'complete') finish();
    else {
      window.addEventListener('load', finish, { once: true });
      setTimeout(finish, 2600); // nunca segura o usuário por muito tempo
    }
  }

  /* ---------- Tema claro / escuro ---------- */
  function initTheme() {
    const buttons = $$('[data-theme-toggle]');
    const meta = $('meta[name="theme-color"]');

    const sync = () => {
      const dark = root.dataset.theme === 'dark';
      buttons.forEach((b) => {
        b.setAttribute('aria-pressed', String(dark));
        b.setAttribute('aria-label', dark ? 'Ativar modo claro' : 'Ativar modo escuro');
      });
      if (meta) meta.setAttribute('content', dark ? '#0C192B' : '#F7F4EF');
    };

    const apply = (theme) => {
      root.dataset.theme = theme;
      try { localStorage.setItem(THEME_KEY, theme); } catch (e) { /* modo privado */ }
      sync();
    };

    buttons.forEach((btn) => {
      btn.addEventListener('click', () => {
        const next = root.dataset.theme === 'dark' ? 'light' : 'dark';

        if (reduceMotion) { apply(next); return; }

        // Revelação circular a partir do botão (View Transitions API)
        if (document.startViewTransition) {
          const r = btn.getBoundingClientRect();
          const x = r.left + r.width / 2;
          const y = r.top + r.height / 2;
          const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
          const transition = document.startViewTransition(() => apply(next));
          transition.ready.then(() => {
            root.animate(
              { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
              { duration: 750, easing: 'cubic-bezier(.65,0,.35,1)', pseudoElement: '::view-transition-new(root)' }
            );
          }).catch(() => {});
          return;
        }

        // Fallback: transição suave de cores
        root.classList.add('theme-fade');
        apply(next);
        setTimeout(() => root.classList.remove('theme-fade'), 600);
      });
    });

    // Acompanha o sistema enquanto o usuário não escolher manualmente
    window.matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change', (e) => {
      let saved = null;
      try { saved = localStorage.getItem(THEME_KEY); } catch (err) { /* */ }
      if (!saved) { root.dataset.theme = e.matches ? 'dark' : 'light'; sync(); }
    });

    sync();
  }

  /* ---------- Header, barra de progresso, voltar ao topo ---------- */
  function initScroll() {
    const header = $('[data-header]');
    const bar = $('.scroll-progress');
    const toTop = $('.to-top');
    const ring = $('.to-top__progress');
    const CIRC = 2 * Math.PI * 22;
    const steps = $('[data-steps]');
    const stepsLine = steps && $('.steps__line', steps);
    const stepItems = steps ? $$('.step', steps) : [];
    const verticalMQ = window.matchMedia('(max-width: 980px)');
    let fractions = [];
    let ticking = false;

    // Posiciona a linha exatamente entre o primeiro e o último marcador
    // (usa offsets, que não são afetados pelas animações de entrada)
    const layoutSteps = () => {
      if (!steps) return;
      const centers = stepItems.map((step) => {
        const dot = $('.step__dot', step);
        return {
          x: step.offsetLeft + dot.offsetLeft + dot.offsetWidth / 2,
          y: step.offsetTop + dot.offsetTop + dot.offsetHeight / 2
        };
      });
      const first = centers[0];
      const last = centers[centers.length - 1];
      const s = stepsLine.style;
      s.right = 'auto';
      s.bottom = 'auto';
      if (verticalMQ.matches) {
        s.left = `${first.x - 1}px`;
        s.top = `${first.y}px`;
        s.width = '2px';
        s.height = `${last.y - first.y}px`;
        fractions = centers.map((c) => (c.y - first.y) / ((last.y - first.y) || 1));
      } else {
        s.left = `${first.x}px`;
        s.top = `${first.y - 1}px`;
        s.width = `${last.x - first.x}px`;
        s.height = '2px';
        fractions = centers.map((c) => (c.x - first.x) / ((last.x - first.x) || 1));
      }
    };

    const updateSteps = () => {
      if (!steps) return;
      const vh = window.innerHeight;
      const rect = steps.getBoundingClientRect();
      let p = verticalMQ.matches
        ? clamp((vh * 0.62 - rect.top) / rect.height, 0, 1)
        : clamp((vh * 0.85 - rect.top) / (vh * 0.45), 0, 1);
      if (reduceMotion) p = rect.top < vh ? 1 : 0;
      steps.style.setProperty('--progress', p.toFixed(3));
      stepItems.forEach((step, k) => step.classList.toggle('is-active', p > 0 && p >= fractions[k] - 0.02));
    };

    const update = () => {
      const y = window.scrollY;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const p = max > 0 ? clamp(y / max, 0, 1) : 0;
      header.classList.toggle('is-scrolled', y > 24);
      bar.style.transform = `scaleX(${p})`;
      toTop.classList.toggle('is-visible', y > window.innerHeight * 0.9);
      ring.style.strokeDashoffset = String(CIRC * (1 - p));
      updateSteps();
      ticking = false;
    };

    window.addEventListener('scroll', () => {
      if (!ticking) { requestAnimationFrame(update); ticking = true; }
    }, { passive: true });
    window.addEventListener('resize', () => { layoutSteps(); update(); });
    window.addEventListener('load', () => { layoutSteps(); update(); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { layoutSteps(); update(); });
    toTop.addEventListener('click', () => window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' }));
    layoutSteps();
    update();
  }

  /* ---------- Navegação: indicador deslizante + seção ativa ---------- */
  function initNav() {
    const list = $('.nav ul');
    if (!list) return;
    const links = $$('a[href^="#"]', list);
    const indicator = $('.nav__indicator', list);
    let current = null;

    const move = (a) => {
      if (!a) { indicator.style.opacity = '0'; return; }
      indicator.style.opacity = '1';
      indicator.style.width = `${a.offsetWidth}px`;
      indicator.style.transform = `translateX(${a.offsetLeft}px)`;
    };

    const setActive = (id) => {
      current = links.find((a) => a.getAttribute('href') === `#${id}`) || null;
      links.forEach((a) => a.classList.toggle('is-active', a === current));
      move(current);
    };

    const sections = $$('main section[id]');
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => { if (e.isIntersecting) setActive(e.target.id); });
    }, { rootMargin: '-45% 0px -50% 0px' });
    sections.forEach((s) => io.observe(s));

    links.forEach((a) => a.addEventListener('mouseenter', () => move(a)));
    list.addEventListener('mouseleave', () => move(current));
    window.addEventListener('resize', () => move(current));
  }

  /* ---------- Menu mobile ---------- */
  function initMenu() {
    const btn = $('.menu-toggle');
    const menu = $('#mobile-menu');
    if (!btn || !menu) return;

    const toggle = (open = !document.body.classList.contains('menu-open')) => {
      document.body.classList.toggle('menu-open', open);
      btn.setAttribute('aria-expanded', String(open));
      btn.setAttribute('aria-label', open ? 'Fechar menu' : 'Abrir menu');
      menu.inert = !open;
    };

    btn.addEventListener('click', () => toggle());
    $$('a', menu).forEach((a) => a.addEventListener('click', () => toggle(false)));
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') toggle(false); });
    window.matchMedia('(min-width: 1121px)').addEventListener?.('change', (e) => { if (e.matches) toggle(false); });
  }

  /* ---------- Revelação ao rolar ---------- */
  function initReveal() {
    $$('[data-stagger]').forEach((group) => {
      const step = parseFloat(group.dataset.stagger) || 0.1;
      $$(':scope > [data-reveal]', group).forEach((el, i) => el.style.setProperty('--delay', `${(i * step).toFixed(2)}s`));
    });

    const items = $$('[data-reveal]');
    if (!('IntersectionObserver' in window)) { items.forEach((el) => el.classList.add('is-visible')); return; }

    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) { e.target.classList.add('is-visible'); io.unobserve(e.target); }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
    items.forEach((el) => io.observe(el));
  }

  /* ---------- Contadores ---------- */
  function initCounters() {
    const els = $$('[data-count]');
    const run = (el) => {
      const target = Number(el.dataset.count);
      if (reduceMotion) { el.textContent = target; return; }
      const dur = 1800;
      const t0 = performance.now();
      const tick = (now) => {
        const t = clamp((now - t0) / dur, 0, 1);
        const eased = 1 - Math.pow(1 - t, 4);
        el.textContent = Math.round(target * eased);
        if (t < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    };
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => { if (e.isIntersecting) { run(e.target); io.unobserve(e.target); } });
    }, { threshold: 0.6 });
    els.forEach((el) => io.observe(el));
  }

  /* ---------- Respiração guiada (hero) ---------- */
  function initBreath() {
    const el = $('[data-breath]');
    const btn = $('[data-breath-toggle]');
    if (!el || !btn) return;
    const label = $('.breath__label', el);
    const text = $('.breath__text', el);
    const count = $('.breath__count', el);
    const btnText = $('span', btn);
    const btnIcon = $('use', btn);

    const phases = [
      { label: 'Inspire', d: 4, s: 1 },
      { label: 'Segure', d: 3, s: 1 },
      { label: 'Expire', d: 6, s: 0.6 }
    ];
    let i = 0;
    let remaining = 0;
    let timer = null;
    let running = false;
    let userPaused = reduceMotion;
    let visible = true;

    const setLabel = (a, b) => {
      text.textContent = a;
      count.textContent = b;
      label.classList.remove('is-swap');
      void label.offsetWidth;
      label.classList.add('is-swap');
    };

    const phase = () => {
      const p = phases[i];
      el.style.setProperty('--d', `${p.d}s`);
      el.style.setProperty('--s', p.s);
      el.dataset.phase = p.label.toLowerCase();
      remaining = p.d;
      setLabel(p.label, remaining);
    };

    const tick = () => {
      remaining -= 1;
      if (remaining <= 0) { i = (i + 1) % phases.length; phase(); }
      else count.textContent = remaining;
    };

    const start = () => {
      if (running) return;
      running = true;
      i = 0;
      phase();
      timer = setInterval(tick, 1000);
      btn.setAttribute('aria-pressed', 'true');
      btnText.textContent = 'Pausar respiração';
      btnIcon.setAttribute('href', '#i-pause');
    };

    const stop = () => {
      running = false;
      clearInterval(timer);
      el.style.setProperty('--d', '1.2s');
      el.style.setProperty('--s', 0.6);
      delete el.dataset.phase;
      setLabel('Respire', 'comigo');
      btn.setAttribute('aria-pressed', 'false');
      btnText.textContent = 'Iniciar respiração guiada';
      btnIcon.setAttribute('href', '#i-play');
    };

    btn.addEventListener('click', () => {
      if (running) { userPaused = true; stop(); }
      else { userPaused = false; start(); }
    });

    // Pausa automaticamente fora da tela (economia de recursos)
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (!visible && running) stop();
      else if (visible && !running && !userPaused && document.body.classList.contains('is-ready')) start();
    }, { threshold: 0.2 }).observe(el);

    document.addEventListener('site:ready', () => {
      if (!userPaused && visible) setTimeout(start, 900);
    });
  }

  /* ---------- Hexaflex (modelo da ACT) ---------- */
  function initHexaflex() {
    const wrap = $('[data-hexaflex]');
    if (!wrap) return;
    const nodes = $$('.hex-node', wrap);
    const center = $('.hexaflex__center', wrap);
    const spokes = $$('.hexaflex__spoke', wrap);
    const detail = $('.hexaflex__detail');
    const num = $('[data-hx-num]', detail);
    const title = $('[data-hx-title]', detail);
    const text = $('[data-hx-text]', detail);
    let idx = 0;
    let auto = null;
    let interacted = false;

    const show = (i) => {
      idx = i;
      const isCenter = i === -1;
      nodes.forEach((n, k) => {
        n.classList.toggle('is-active', k === i);
        n.setAttribute('aria-pressed', String(k === i));
      });
      center.classList.toggle('is-active', isCenter);
      center.setAttribute('aria-pressed', String(isCenter));
      spokes.forEach((s, k) => s.classList.toggle('is-active', isCenter || k === i));

      const src = isCenter ? center : nodes[i];
      num.textContent = isCenter ? (center.dataset.num || '★') : String(i + 1).padStart(2, '0');
      title.textContent = src.dataset.title;
      text.textContent = src.dataset.text;
      detail.classList.remove('is-changing');
      void detail.offsetWidth;
      detail.classList.add('is-changing');
    };

    const stopAuto = () => { clearInterval(auto); auto = null; };
    const startAuto = () => {
      if (interacted || reduceMotion || auto) return;
      auto = setInterval(() => show((idx + 1) % nodes.length), 4200);
    };

    nodes.forEach((n, k) => n.addEventListener('click', () => { interacted = true; stopAuto(); show(k); }));
    center.addEventListener('click', () => { interacted = true; stopAuto(); show(-1); });

    new IntersectionObserver(([e]) => { if (e.isIntersecting) startAuto(); else stopAuto(); }, { threshold: 0.35 }).observe(wrap);
    show(0);
    detail.classList.remove('is-changing');
  }

  /* ---------- Efeito "spotlight" nos cards ---------- */
  function initSpotlight() {
    if (!finePointer) return;
    $$('[data-spotlight]').forEach((el) => {
      el.addEventListener('pointermove', (e) => {
        const r = el.getBoundingClientRect();
        el.style.setProperty('--mx', `${e.clientX - r.left}px`);
        el.style.setProperty('--my', `${e.clientY - r.top}px`);
      });
    });
  }

  /* ---------- Botões magnéticos ---------- */
  function initMagnetic() {
    if (!finePointer || reduceMotion) return;
    $$('.magnetic').forEach((el) => {
      el.addEventListener('pointermove', (e) => {
        const r = el.getBoundingClientRect();
        const x = e.clientX - r.left - r.width / 2;
        const y = e.clientY - r.top - r.height / 2;
        el.style.translate = `${x * 0.18}px ${y * 0.3}px`;
      });
      el.addEventListener('pointerleave', () => { el.style.translate = ''; });
    });
  }

  /* ---------- Parallax suave no hero ---------- */
  function initParallax() {
    if (!finePointer || reduceMotion) return;
    const hero = $('.hero');
    const layers = $$('[data-depth]', hero);
    let raf = 0;
    hero.addEventListener('pointermove', (e) => {
      const x = e.clientX / window.innerWidth - 0.5;
      const y = e.clientY / window.innerHeight - 0.5;
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        layers.forEach((l) => {
          const d = Number(l.dataset.depth);
          l.style.translate = `${(x * d).toFixed(1)}px ${(y * d).toFixed(1)}px`;
        });
      });
    });
    hero.addEventListener('pointerleave', () => layers.forEach((l) => { l.style.translate = ''; }));
  }

  /* ---------- Slider de avaliações ---------- */
  function initSlider() {
    const slider = $('[data-slider]');
    if (!slider) return;
    const track = $('.slider__track', slider);
    const slides = $$('.review', track);
    const dotsWrap = $('.slider__dots', slider);
    const prev = $('[data-prev]', slider);
    const next = $('[data-next]', slider);
    let pages = 1;
    let timer = null;
    let inView = false;
    let hovering = false;

    // média e total calculados a partir dos depoimentos
    const ratings = slides.map((s) => Number(s.dataset.rating) || 5);
    const avg = ratings.reduce((a, b) => a + b, 0) / (ratings.length || 1);
    const avgEl = $('[data-avg]');
    const countEl = $('[data-review-count]');
    if (avgEl) avgEl.textContent = avg.toFixed(1).replace('.', ',');
    if (countEl) countEl.textContent = ratings.length;

    const stepSize = () => {
      if (!slides.length) return 1;
      const gap = parseFloat(getComputedStyle(track).columnGap) || 0;
      return slides[0].getBoundingClientRect().width + gap;
    };
    const visibleCount = () => Math.max(1, Math.round((track.clientWidth + 1) / stepSize()));
    const currentPage = () => clamp(Math.round(track.scrollLeft / stepSize()), 0, pages - 1);

    const updateDots = () => {
      const c = currentPage();
      $$('button', dotsWrap).forEach((d, k) => {
        d.classList.toggle('is-active', k === c);
        d.setAttribute('aria-current', k === c ? 'true' : 'false');
      });
    };

    const go = (i) => {
      const n = ((i % pages) + pages) % pages;
      track.scrollTo({ left: n * stepSize(), behavior: reduceMotion ? 'auto' : 'smooth' });
    };

    const build = () => {
      pages = Math.max(1, slides.length - visibleCount() + 1);
      dotsWrap.innerHTML = '';
      for (let k = 0; k < pages; k++) {
        const b = document.createElement('button');
        b.type = 'button';
        b.setAttribute('aria-label', `Ir para o depoimento ${k + 1}`);
        b.addEventListener('click', () => { go(k); restart(); });
        dotsWrap.appendChild(b);
      }
      const hide = pages <= 1;
      dotsWrap.style.visibility = hide ? 'hidden' : '';
      updateDots();
    };

    const stop = () => { clearInterval(timer); timer = null; };
    const play = () => {
      stop();
      if (reduceMotion || !inView || hovering || pages <= 1) return;
      timer = setInterval(() => go(currentPage() + 1), 6000);
    };
    const restart = () => play();

    prev.addEventListener('click', () => { go(currentPage() - 1); restart(); });
    next.addEventListener('click', () => { go(currentPage() + 1); restart(); });
    track.addEventListener('scroll', () => requestAnimationFrame(updateDots), { passive: true });
    track.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight') { e.preventDefault(); go(currentPage() + 1); restart(); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); go(currentPage() - 1); restart(); }
    });
    slider.addEventListener('pointerenter', () => { hovering = true; stop(); });
    slider.addEventListener('pointerleave', () => { hovering = false; play(); });
    slider.addEventListener('focusin', () => { hovering = true; stop(); });
    slider.addEventListener('focusout', () => { hovering = false; play(); });
    track.addEventListener('touchstart', () => stop(), { passive: true });

    new IntersectionObserver(([e]) => { inView = e.isIntersecting; play(); }, { threshold: 0.3 }).observe(slider);

    let rt;
    window.addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(build, 200); });
    build();
  }

  /* ---------- FAQ (acordeão) ---------- */
  function initFaq() {
    const items = $$('.faq__item');
    items.forEach((item) => {
      const btn = $('.faq__q', item);
      const panel = $('.faq__a', item);
      btn.addEventListener('click', () => {
        const open = !item.classList.contains('is-open');
        items.forEach((other) => {
          other.classList.remove('is-open');
          $('.faq__q', other).setAttribute('aria-expanded', 'false');
          $('.faq__a', other).inert = true;
        });
        item.classList.toggle('is-open', open);
        btn.setAttribute('aria-expanded', String(open));
        panel.inert = !open;
      });
    });
  }

  /* ---------- Toast ---------- */
  let toastTimer;
  function toast(message, type = 'success') {
    const t = $('.toast');
    if (!t) return;
    $('.toast__text', t).textContent = message;
    $('.toast__icon use', t).setAttribute('href', type === 'error' ? '#i-alert' : '#i-check');
    t.classList.toggle('toast--error', type === 'error');
    t.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove('is-visible'), 5500);
  }

  /* ---------- Utilitários de formulário ---------- */
  const onlyDigits = (v) => v.replace(/\D/g, '');

  const maskCPF = (v) => onlyDigits(v).slice(0, 11)
    .replace(/(\d{3})(\d)/, '$1.$2')
    .replace(/(\d{3})(\d)/, '$1.$2')
    .replace(/(\d{3})(\d{1,2})$/, '$1-$2');

  const maskPhone = (v) => {
    const d = onlyDigits(v).slice(0, 11);
    if (!d.length) return '';
    if (d.length <= 2) return `(${d}`;
    if (d.length <= 6) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
    if (d.length <= 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
    return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
  };

  const isValidCPF = (value) => {
    const c = onlyDigits(value);
    if (c.length !== 11 || /^(\d)\1{10}$/.test(c)) return false;
    const calc = (len) => {
      let sum = 0;
      for (let k = 0; k < len; k++) sum += Number(c[k]) * (len + 1 - k);
      const r = (sum * 10) % 11;
      return r === 10 ? 0 : r;
    };
    return calc(9) === Number(c[9]) && calc(10) === Number(c[10]);
  };

  function setFieldState(form, name, message) {
    let input = form.elements[name];
    // grupos de rádio (estrelas) retornam uma RadioNodeList
    if (input && !(input instanceof Element) && input.length) input = input[0];
    const holder = input instanceof Element ? input.closest('.field, .check, .star-input') : null;
    const err = $(`[data-error-for="${name}"]`, form);
    const invalid = Boolean(message);
    if (holder) holder.classList.toggle('is-invalid', invalid);
    if (err) { err.textContent = message || ''; err.classList.toggle('is-shown', invalid); }
    if (input instanceof Element && input.type !== 'radio') input.setAttribute('aria-invalid', String(invalid));
    return !invalid;
  }

  function shake(el) {
    if (!el || reduceMotion) return;
    el.classList.remove('is-shake');
    void el.offsetWidth;
    el.classList.add('is-shake');
  }

  /* ---------- Formulário de contato → e-mail (FormSubmit) ---------- */
  function initContactForm() {
    const form = $('#contact-form');
    if (!form) return;
    const card = form.closest('.form-card');
    const success = $('.form-success', card);
    const submit = $('button[type="submit"]', form);
    const { nome, cpf, telefone, genero, consentimento } = form.elements;

    const validators = {
      nome: () => {
        const v = nome.value.trim();
        if (!v) return 'Informe o seu nome.';
        if (v.length < 3) return 'O nome parece curto demais.';
        return '';
      },
      cpf: () => {
        if (!cpf.value.trim()) return 'Informe o seu CPF.';
        return isValidCPF(cpf.value) ? '' : 'CPF inválido. Confira os números.';
      },
      telefone: () => {
        const d = onlyDigits(telefone.value);
        if (!d) return 'Informe um telefone para contato.';
        return d.length >= 10 ? '' : 'Telefone incompleto. Inclua o DDD.';
      },
      genero: () => (genero.value ? '' : 'Selecione uma opção.'),
      consentimento: () => (consentimento.checked ? '' : 'É preciso concordar para enviarmos o contato.')
    };

    const validate = (name) => setFieldState(form, name, validators[name]());

    cpf.addEventListener('input', () => { cpf.value = maskCPF(cpf.value); if (cpf.closest('.field').classList.contains('is-invalid')) validate('cpf'); });
    telefone.addEventListener('input', () => { telefone.value = maskPhone(telefone.value); if (telefone.closest('.field').classList.contains('is-invalid')) validate('telefone'); });
    nome.addEventListener('input', () => { if (nome.closest('.field').classList.contains('is-invalid')) validate('nome'); });
    genero.addEventListener('change', () => validate('genero'));
    consentimento.addEventListener('change', () => validate('consentimento'));
    ['nome', 'cpf', 'telefone'].forEach((n) => form.elements[n].addEventListener('blur', () => {
      if (form.elements[n].value.trim()) validate(n);
    }));

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const order = ['nome', 'cpf', 'telefone', 'genero', 'consentimento'];
      const results = order.map((n) => validate(n));
      const firstInvalid = order[results.indexOf(false)];
      if (firstInvalid) {
        const el = form.elements[firstInvalid];
        el.focus({ preventScroll: false });
        shake(el.closest('.field'));
        return;
      }

      // Honeypot preenchido = robô. Finge sucesso e não envia.
      if (form.elements._honey.value) { showSuccess(); return; }

      submit.classList.add('is-loading');
      submit.setAttribute('aria-busy', 'true');

      const payload = {
        Nome: nome.value.trim(),
        CPF: cpf.value,
        'Gênero': genero.value,
        Telefone: telefone.value,
        'Consentimento LGPD': 'Sim',
        _subject: `Novo contato pelo site — ${nome.value.trim()}`,
        _template: 'table',
        _captcha: 'false'
      };

      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 15000);

      try {
        const res = await fetch(`https://formsubmit.co/ajax/${encodeURIComponent(CONFIG.email)}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify(payload),
          signal: controller.signal
        });
        const data = await res.json().catch(() => ({}));
        const ok = res.ok && (data.success === true || data.success === 'true');
        if (!ok) throw new Error(data.message || 'Falha no envio');
        showSuccess();
      } catch (err) {
        const activation = /activat/i.test(String(err && err.message));
        toast(
          activation
            ? 'Formulário aguardando ativação: confirme o e-mail enviado pelo FormSubmit.'
            : 'Não foi possível enviar agora. Tente novamente ou fale comigo pelo WhatsApp.',
          'error'
        );
      } finally {
        clearTimeout(timeout);
        submit.classList.remove('is-loading');
        submit.removeAttribute('aria-busy');
      }
    });

    function showSuccess() {
      success.hidden = false;
      form.setAttribute('aria-hidden', 'true');
      form.inert = true;
      $('button', success).focus({ preventScroll: true });
    }

    $('[data-form-reset]', card).addEventListener('click', () => {
      form.reset();
      $$('.is-invalid', form).forEach((el) => el.classList.remove('is-invalid'));
      $$('.field__error', form).forEach((el) => { el.textContent = ''; el.classList.remove('is-shown'); });
      success.hidden = true;
      form.removeAttribute('aria-hidden');
      form.inert = false;
      nome.focus();
    });
  }

  /* ---------- Formulário de avaliação → WhatsApp ---------- */
  function initReviewForm() {
    const form = $('#review-form');
    if (!form) return;
    const labelEl = $('[data-star-label]', form);
    const counter = $('[data-counter]', form);
    const textArea = form.elements['rv-text'];
    const labels = { 1: 'Ruim', 2: 'Regular', 3: 'Bom', 4: 'Muito bom', 5: 'Excelente' };
    const getRating = () => Number((form.querySelector('input[name="rating"]:checked') || {}).value || 0);

    $$('input[name="rating"]', form).forEach((r) => r.addEventListener('change', () => {
      labelEl.textContent = labels[getRating()] || 'Selecione uma nota';
      setFieldState(form, 'rating', '');
    }));
    $$('.star-input__stars label', form).forEach((l) => {
      l.addEventListener('mouseenter', () => { labelEl.textContent = l.title; });
      l.addEventListener('mouseleave', () => { labelEl.textContent = labels[getRating()] || 'Selecione uma nota'; });
    });

    textArea.addEventListener('input', () => {
      counter.textContent = textArea.value.length;
      if (textArea.closest('.field').classList.contains('is-invalid') && textArea.value.trim().length >= 10) setFieldState(form, 'rv-text', '');
    });

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const rating = getRating();
      const text = textArea.value.trim();
      const name = form.elements['rv-name'].value.trim();
      const consent = form.elements['rv-consent'].checked;

      const okRating = setFieldState(form, 'rating', rating ? '' : 'Escolha de 1 a 5 estrelas.');
      const okText = setFieldState(form, 'rv-text', text.length >= 10 ? '' : 'Escreva pelo menos 10 caracteres.');
      if (!okRating) { shake($('.star-input', form)); return; }
      if (!okText) { textArea.focus(); shake(textArea.closest('.field')); return; }

      const message = [
        '⭐ *Nova avaliação pelo site*',
        '',
        `*Nome:* ${name || 'Prefere não se identificar'}`,
        `*Nota:* ${'★'.repeat(rating)}${'☆'.repeat(5 - rating)} (${rating}/5 · ${labels[rating]})`,
        `*Comentário:* ${text}`,
        `*Autoriza publicação anônima:* ${consent ? 'Sim' : 'Não'}`
      ].join('\n');

      window.open(waLink(message), '_blank', 'noopener');
      toast('Obrigado pela avaliação! Finalize o envio no WhatsApp.');
      form.reset();
      counter.textContent = '0';
      labelEl.textContent = 'Selecione uma nota';
    });
  }

  /* ---------- Inicialização ---------- */
  initLinks();
  initTheme();
  initPreloader();
  initScroll();
  initNav();
  initMenu();
  initReveal();
  initCounters();
  initBreath();
  initHexaflex();
  initSpotlight();
  initMagnetic();
  initParallax();
  initSlider();
  initFaq();
  initContactForm();
  initReviewForm();
})();
