(() => {
  "use strict";

  const TELEGRAM_HANDLE = "tsyupro";
  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* =========================================================================
     Theme Switcher (Light default + Dark mode persisted in localStorage)
     ========================================================================= */
  const themeButtons = document.querySelectorAll("[data-theme-toggle]");
  const metaThemeColor = document.getElementById("metaThemeColor");

  function getCurrentTheme() {
    return document.documentElement.getAttribute("data-theme") === "dark" ? "dark" : "light";
  }

  function applyTheme(theme) {
    const isDark = theme === "dark";
    document.documentElement.setAttribute("data-theme", theme);
    if (metaThemeColor) {
      metaThemeColor.setAttribute("content", isDark ? "#0B1120" : "#F8FAFC");
    }
    const actionLabel = isDark ? "Увімкнути світлу тему" : "Увімкнути темну тему";
    const shortTitle = isDark ? "Світла тема" : "Темна тема";
    themeButtons.forEach((btn) => {
      btn.setAttribute("aria-pressed", String(isDark));
      btn.setAttribute("aria-label", actionLabel);
      btn.setAttribute("title", shortTitle);
    });
  }

  applyTheme(getCurrentTheme());

  themeButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const next = getCurrentTheme() === "dark" ? "light" : "dark";
      applyTheme(next);
      try {
        localStorage.setItem("theme", next);
      } catch (_) {}
    });
  });

  /* =========================================================================
     Mobile Navigation
     ========================================================================= */
  const nav = document.getElementById("nav");
  const navToggle = document.getElementById("navToggle");
  const navLinks = document.getElementById("navLinks");
  const navMask = document.getElementById("navMask");

  const mobileMenuMq = window.matchMedia("(max-width: 900px)");

  function syncMenuAccessibility(open) {
    if (!navLinks) return;
    if (mobileMenuMq.matches) {
      navLinks.setAttribute("aria-hidden", String(!open));
      if ("inert" in navLinks) {
        navLinks.inert = !open;
      }
    } else {
      navLinks.removeAttribute("aria-hidden");
      if ("inert" in navLinks) {
        navLinks.inert = false;
      }
    }
  }

  function setMenuOpen(open, restoreFocus = false) {
    if (!nav || !navLinks || !navToggle || !navMask) return;
    navLinks.classList.toggle("is-open", open);
    navMask.classList.toggle("is-open", open);
    nav.classList.toggle("nav--menu", open);
    document.body.classList.toggle("menu-open", open);
    navToggle.setAttribute("aria-expanded", String(open));
    navToggle.setAttribute("aria-label", open ? "Закрити меню" : "Відкрити меню");
    syncMenuAccessibility(open);
    if (!open && restoreFocus) {
      navToggle.focus();
    }
  }

  if (navToggle && navLinks && navMask) {
    syncMenuAccessibility(false);

    navToggle.addEventListener("click", () => {
      setMenuOpen(!navLinks.classList.contains("is-open"));
    });

    navMask.addEventListener("click", () => setMenuOpen(false, true));

    navLinks.addEventListener("click", (e) => {
      if (e.target.closest("a") || e.target.closest("[data-open-modal]")) {
        setMenuOpen(false);
      }
    });

    const handleBreakpointChange = () => {
      if (!mobileMenuMq.matches && navLinks.classList.contains("is-open")) {
        setMenuOpen(false);
      } else {
        syncMenuAccessibility(navLinks.classList.contains("is-open"));
      }
    };

    if (typeof mobileMenuMq.addEventListener === "function") {
      mobileMenuMq.addEventListener("change", handleBreakpointChange);
    } else {
      window.addEventListener("resize", handleBreakpointChange, { passive: true });
    }
  }

  /* =========================================================================
     Header Scroll Progress, Elevation & Section Scroll-Spy
     ========================================================================= */
  const navProgress = document.getElementById("navProgress");
  const navAnchorLinks = navLinks
    ? Array.from(navLinks.querySelectorAll('a[href^="#"]'))
    : [];
  const spyTargets = navAnchorLinks
    .map((link) => {
      const id = link.getAttribute("href").slice(1);
      const section = id ? document.getElementById(id) : null;
      return section ? { id, link, section } : null;
    })
    .filter(Boolean);

  function setActiveNavSection(activeId) {
    spyTargets.forEach(({ id, link }) => {
      const isActive = id === activeId;
      link.classList.toggle("is-active", isActive);
      if (isActive) {
        link.setAttribute("aria-current", "location");
      } else {
        link.removeAttribute("aria-current");
      }
    });
  }

  let scrollRafId = null;
  let cachedMaxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);

  function recalcScrollBounds() {
    cachedMaxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
    scheduleHeaderUpdate();
  }

  function updateHeaderOnScroll() {
    scrollRafId = null;
    const scrollY = window.scrollY || window.pageYOffset || 0;

    if (nav) {
      nav.classList.toggle("nav--scrolled", scrollY > 12);
    }

    if (navProgress) {
      const ratio = cachedMaxScroll > 0 ? Math.min(1, Math.max(0, scrollY / cachedMaxScroll)) : 0;
      navProgress.style.transform = `scaleX(${ratio.toFixed(4)})`;
    }

    if (scrollY < 160) {
      setActiveNavSection(null);
    }
  }

  function scheduleHeaderUpdate() {
    if (scrollRafId === null) {
      scrollRafId = window.requestAnimationFrame(updateHeaderOnScroll);
    }
  }

  window.addEventListener("scroll", scheduleHeaderUpdate, { passive: true });
  window.addEventListener("resize", recalcScrollBounds, { passive: true });
  if ("ResizeObserver" in window && document.body) {
    const bodyResizeObserver = new ResizeObserver(recalcScrollBounds);
    bodyResizeObserver.observe(document.body);
  }
  updateHeaderOnScroll();

  if ("IntersectionObserver" in window && spyTargets.length) {
    const visibleMap = new Map();
    const spyObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          visibleMap.set(entry.target.id, entry.isIntersecting ? entry.intersectionRatio : 0);
        });

        if ((window.scrollY || 0) < 160) {
          setActiveNavSection(null);
          return;
        }

        let bestId = null;
        let bestRatio = 0;
        spyTargets.forEach(({ id }) => {
          const ratio = visibleMap.get(id) || 0;
          if (ratio > bestRatio) {
            bestRatio = ratio;
            bestId = id;
          }
        });

        if (bestId) {
          setActiveNavSection(bestId);
        }
      },
      {
        rootMargin: "-20% 0px -55% 0px",
        threshold: [0, 0.15, 0.35, 0.6],
      }
    );

    spyTargets.forEach(({ section }) => spyObserver.observe(section));
  }

  /* =========================================================================
     Hero Live 4-Track Code Showcase
     ========================================================================= */
  let activateSandboxTrack = () => {};

  const heroShowcase = document.getElementById("heroShowcase");
  if (heroShowcase) {
    const heroTabs = Array.from(heroShowcase.querySelectorAll("[data-hero-track]"));
    const heroCodePanel = document.getElementById("heroCodePanel");
    const heroCodeLang = document.getElementById("heroCodeLang");
    const heroCodeLines = document.getElementById("heroCodeLines");
    const heroOutputBox = document.getElementById("heroOutputBox");
    const heroOutputLabel = document.getElementById("heroOutputLabel");
    const heroOutputMeta = document.getElementById("heroOutputMeta");
    const heroOutputBody = document.getElementById("heroOutputBody");
    const heroCodeNote = document.getElementById("heroCodeNote");
    const heroOpenSandbox = document.getElementById("heroOpenSandbox");

    const heroTrackOrder = ["python", "web", "unity", "vibe"];
    const heroTracks = {
      python: {
        tabId: "heroTabPython",
        lang: "Python",
        outputLabel: "Результат запуску",
        outputMeta: "Перше заняття · 10+ років",
        note: "Логіка, змінні та перша гра без складної теорії",
        lines: [
          [{ cls: "tok-kw", t: "def" }, { t: " " }, { cls: "tok-fn", t: "collect_coin" }, { t: "(score, combo):" }],
          [{ t: "    bonus = " }, { cls: "tok-num", t: "10" }, { t: " * combo" }],
          [{ t: "    " }, { cls: "tok-kw", t: "return" }, { t: " score + bonus" }],
          [],
          [{ t: "score = " }, { cls: "tok-fn", t: "collect_coin" }, { t: "(" }, { cls: "tok-num", t: "90" }, { t: ", combo=" }, { cls: "tok-num", t: "3" }, { t: ")" }],
          [{ cls: "tok-kw", t: "if" }, { t: " score >= " }, { cls: "tok-num", t: "100" }, { t: ":" }],
          [{ t: "    " }, { cls: "tok-fn", t: "print" }, { t: "(" }, { cls: "tok-str", t: 'f"Рівень 3 · Бали: {score}"' }, { t: ")" }],
        ],
        renderOutput(container) {
          const wrap = document.createElement("div");
          wrap.className = "hero-out-terminal";
          const prompt = document.createElement("span");
          prompt.className = "hero-out-prompt";
          prompt.textContent = ">";
          const text = document.createElement("span");
          text.textContent = "Рівень 3 · Бали: 120 · Новий рекорд!";
          wrap.append(prompt, text);
          container.appendChild(wrap);
        },
      },
      web: {
        tabId: "heroTabWeb",
        lang: "HTML / CSS",
        outputLabel: "Прев'ю у браузері",
        outputMeta: "Живий сайт · 12+ років",
        note: "Результат видно в браузері вже через 15 хвилин уроку",
        lines: [
          [{ cls: "tok-tag", t: "<article" }, { t: " class=" }, { cls: "tok-str", t: '"profile-card"' }, { cls: "tok-tag", t: ">" }],
          [{ t: "  " }, { cls: "tok-tag", t: "<h3>" }, { t: "Мій перший сайт" }, { cls: "tok-tag", t: "</h3>" }],
          [{ t: "  " }, { cls: "tok-tag", t: "<p>" }, { t: "Портфоліо · HTML + CSS + JS" }, { cls: "tok-tag", t: "</p>" }],
          [{ t: "  " }, { cls: "tok-tag", t: "<button" }, { t: " id=" }, { cls: "tok-str", t: '"likeBtn"' }, { cls: "tok-tag", t: ">" }],
          [{ t: "    Вподобати ★ 12" }],
          [{ t: "  " }, { cls: "tok-tag", t: "</button>" }],
          [{ cls: "tok-tag", t: "</article>" }],
        ],
        renderOutput(container) {
          const card = document.createElement("div");
          card.className = "hero-out-web";
          const info = document.createElement("div");
          info.className = "hero-out-web__info";
          const title = document.createElement("span");
          title.className = "hero-out-web__title";
          title.textContent = "Мій перший сайт";
          const sub = document.createElement("span");
          sub.className = "hero-out-web__sub";
          sub.textContent = "Портфоліо · HTML + CSS + JS";
          info.append(title, sub);
          const cta = document.createElement("span");
          cta.className = "hero-out-web__cta";
          cta.textContent = "Вподобати ★ 12";
          card.append(info, cta);
          container.appendChild(card);
        },
      },
      unity: {
        tabId: "heroTabUnity",
        lang: "C# / Unity",
        outputLabel: "Фізика 2D-сцени",
        outputMeta: "Власна гра · 11+ років",
        note: "Реальний C#-код для керування героєм і стрибками",
        lines: [
          [{ cls: "tok-kw", t: "void" }, { t: " " }, { cls: "tok-fn", t: "Update" }, { t: "() {" }],
          [{ t: "  " }, { cls: "tok-kw", t: "if" }, { t: " (Input." }, { cls: "tok-fn", t: "GetKeyDown" }, { t: "(KeyCode.Space) && isGrounded) {" }],
          [{ t: "    rb.velocity = " }, { cls: "tok-kw", t: "new" }, { t: " " }, { cls: "tok-fn", t: "Vector2" }, { t: "(rb.velocity.x, " }, { cls: "tok-num", t: "8.5f" }, { t: ");" }],
          [{ t: "    jumpsCount += " }, { cls: "tok-num", t: "1" }, { t: ";" }],
          [{ t: "    audio." }, { cls: "tok-fn", t: "PlayOneShot" }, { t: "(jumpClip);" }],
          [{ t: "  }" }],
          [{ t: "}" }],
        ],
        renderOutput(container) {
          const grid = document.createElement("div");
          grid.className = "hero-out-unity";
          const stats = [
            { k: "Імпульс vY", v: "+8.5 м/с" },
            { k: "Висота", v: "3.6 м" },
            { k: "Стан героя", v: "У стрибку" },
          ];
          stats.forEach((item) => {
            const box = document.createElement("div");
            box.className = "hero-out-stat";
            const k = document.createElement("span");
            k.className = "hero-out-stat__k";
            k.textContent = item.k;
            const v = document.createElement("span");
            v.className = "hero-out-stat__v";
            v.textContent = item.v;
            box.append(k, v);
            grid.appendChild(box);
          });
          container.appendChild(grid);
        },
      },
      vibe: {
        tabId: "heroTabVibe",
        lang: "AI / Prompt",
        outputLabel: "Зібраний міні-додаток",
        outputMeta: "Вайб кодинг · 13+ років",
        note: "Точна постановка задачі для ШІ + перевірка кожного рядка",
        lines: [
          [{ cls: "tok-cm", t: "# Задача для AI-помічника" }],
          [{ cls: "tok-kw", t: "Мета:" }, { t: " " }, { cls: "tok-str", t: "Таймер навчання 25/5 хв для школяра" }],
          [{ cls: "tok-kw", t: "Стек:" }, { t: " HTML, CSS, чистий JavaScript" }],
          [{ cls: "tok-kw", t: "Функції:" }, { t: " Старт, Пауза, Скидання, лічильник сесій" }],
          [{ cls: "tok-kw", t: "Перевірка:" }, { t: " без зовнішніх бібліотек," }],
          [{ t: "           збереження прогресу в localStorage" }],
          [{ cls: "tok-cm", t: "# Далі: розбираємо код разом із викладачем" }],
        ],
        renderOutput(container) {
          const list = document.createElement("div");
          list.className = "hero-out-vibe";
          const items = [
            { badge: "✓", text: "Таймер 25:00" },
            { badge: "✓", text: "Старт / Пауза" },
            { badge: "✓", text: "Збереження сесій" },
          ];
          items.forEach((it) => {
            const span = document.createElement("span");
            const strong = document.createElement("strong");
            strong.textContent = it.badge;
            span.append(strong, document.createTextNode(it.text));
            list.appendChild(span);
          });
          container.appendChild(list);
        },
      },
    };

    let activeHeroKey = "python";
    let autoRotateTimer = null;
    let userLockedShowcase = false;
    let switchTimer = null;

    function renderHeroTrack(key, animate, fromUser = false) {
      const track = heroTracks[key];
      if (!track || !heroCodeLines || !heroOutputBody) return;
      activeHeroKey = key;

      if (heroOutputBox) {
        heroOutputBox.setAttribute("aria-live", fromUser ? "polite" : "off");
      }

      heroTabs.forEach((tab) => {
        const isCurrent = tab.dataset.heroTrack === key;
        tab.classList.toggle("is-active", isCurrent);
        tab.setAttribute("aria-selected", String(isCurrent));
        tab.tabIndex = isCurrent ? 0 : -1;
      });

      const applyContent = () => {
        if (heroCodePanel) heroCodePanel.setAttribute("aria-labelledby", track.tabId);
        if (heroCodeLang) heroCodeLang.textContent = track.lang;
        if (heroOutputLabel) heroOutputLabel.textContent = track.outputLabel;
        if (heroOutputMeta) heroOutputMeta.textContent = track.outputMeta;
        if (heroCodeNote) heroCodeNote.textContent = track.note;

        heroCodeLines.textContent = "";
        track.lines.forEach((tokens, idx) => {
          const lineEl = document.createElement("span");
          lineEl.className = "code-line";

          const lnEl = document.createElement("span");
          lnEl.className = "code-ln";
          lnEl.setAttribute("aria-hidden", "true");
          lnEl.textContent = String(idx + 1);

          const srcEl = document.createElement("span");
          srcEl.className = "code-src";
          tokens.forEach((tok) => {
            if (tok.cls) {
              const span = document.createElement("span");
              span.className = tok.cls;
              span.textContent = tok.t;
              srcEl.appendChild(span);
            } else {
              srcEl.appendChild(document.createTextNode(tok.t));
            }
          });

          lineEl.append(lnEl, srcEl);
          heroCodeLines.appendChild(lineEl);
        });

        heroOutputBody.textContent = "";
        track.renderOutput(heroOutputBody);
      };

      if (animate && !prefersReducedMotion && heroCodePanel) {
        if (switchTimer) window.clearTimeout(switchTimer);
        heroCodePanel.classList.add("is-switching");
        switchTimer = window.setTimeout(() => {
          applyContent();
          heroCodePanel.classList.remove("is-switching");
          switchTimer = null;
        }, 120);
      } else {
        applyContent();
      }
    }

    function stopHeroAutoRotate() {
      if (autoRotateTimer) {
        window.clearInterval(autoRotateTimer);
        autoRotateTimer = null;
      }
    }

    function startHeroAutoRotate() {
      if (prefersReducedMotion || userLockedShowcase || autoRotateTimer) return;
      autoRotateTimer = window.setInterval(() => {
        const nextIdx = (heroTrackOrder.indexOf(activeHeroKey) + 1) % heroTrackOrder.length;
        renderHeroTrack(heroTrackOrder[nextIdx], true, false);
      }, 5000);
    }

    heroTabs.forEach((tab, index) => {
      tab.addEventListener("click", () => {
        userLockedShowcase = true;
        stopHeroAutoRotate();
        renderHeroTrack(tab.dataset.heroTrack, true, true);
      });

      tab.addEventListener("keydown", (e) => {
        let nextIndex = null;
        if (e.key === "ArrowRight") nextIndex = (index + 1) % heroTabs.length;
        if (e.key === "ArrowLeft") nextIndex = (index - 1 + heroTabs.length) % heroTabs.length;
        if (e.key === "Home") nextIndex = 0;
        if (e.key === "End") nextIndex = heroTabs.length - 1;
        if (nextIndex !== null) {
          e.preventDefault();
          userLockedShowcase = true;
          stopHeroAutoRotate();
          heroTabs[nextIndex].focus();
          renderHeroTrack(heroTabs[nextIndex].dataset.heroTrack, true, true);
        }
      });
    });

    heroShowcase.addEventListener("mouseenter", stopHeroAutoRotate);
    heroShowcase.addEventListener("mouseleave", startHeroAutoRotate);
    heroShowcase.addEventListener("focusin", stopHeroAutoRotate);
    heroShowcase.addEventListener("focusout", (e) => {
      if (!heroShowcase.contains(e.relatedTarget)) {
        startHeroAutoRotate();
      }
    });

    if (heroOpenSandbox) {
      heroOpenSandbox.addEventListener("click", (e) => {
        const sandboxEl = document.getElementById("sandbox");
        activateSandboxTrack(activeHeroKey);
        if (sandboxEl) {
          e.preventDefault();
          sandboxEl.scrollIntoView({ behavior: prefersReducedMotion ? "auto" : "smooth", block: "start" });
        }
      });
    }

    renderHeroTrack("python", false);
    startHeroAutoRotate();
  }

  /* =========================================================================
     Expandable Course Syllabi
     ========================================================================= */
  document.querySelectorAll(".syllabus-toggle").forEach((btn) => {
    const panelId = btn.getAttribute("aria-controls");
    const panel = panelId ? document.getElementById(panelId) : null;
    if (!panel) return;

    btn.addEventListener("click", () => {
      const expanded = btn.getAttribute("aria-expanded") === "true";
      btn.setAttribute("aria-expanded", String(!expanded));
      panel.hidden = expanded;
    });
  });

  /* =========================================================================
     Interactive Quiz (History-based state machine, balanced across 4 tracks)
     ========================================================================= */
  const quizQuestions = [
    {
      title: "Що дитині найцікавіше створити власними руками?",
      options: [
        { text: "Власну комп'ютерну гру з персонажами та рівнями", point: "unity" },
        { text: "Справжній сайт для себе, друзів або проєкту", point: "web" },
        { text: "Програму або Telegram-бота, які вирішують задачі", point: "python" },
        { text: "Сучасний додаток за допомогою штучного інтелекту", point: "vibe" },
      ],
    },
    {
      title: "Який підхід до навчання найкраще мотивує дитину?",
      options: [
        { text: "Послідовна логіка, задачі та спокійний темп", point: "python" },
        { text: "Відразу бачити красивий результат у браузері", point: "web" },
        { text: "Ігрові механіки, фізика й творчі експерименти", point: "unity" },
        { text: "Швидко тестувати власні ідеї разом з AI-інструментами", point: "vibe" },
      ],
    },
    {
      title: "Що зараз найбільше приваблює в технологіях?",
      options: [
        { text: "Як працюють алгоритми, боти й автоматизація", point: "python" },
        { text: "Дизайн інтерфейсів та інтерактивні веб-сторінки", point: "web" },
        { text: "Ігрові світи, керування героями й анімація", point: "unity" },
        { text: "Штучний інтелект і швидке створення прототипів", point: "vibe" },
      ],
    },
    {
      title: "Яка головна мета на найближчі 3 місяці?",
      options: [
        { text: "Опанувати базову мову програмування та підготуватися до школи/НМТ", point: "python" },
        { text: "Зробити і показати іншим власний живий сайт", point: "web" },
        { text: "Створити 2D-гру, у яку зможуть зіграти друзі", point: "unity" },
        { text: "Навчитися грамотно керувати AI для розробки реальних проєктів", point: "vibe" },
      ],
    },
  ];

  const quizResults = {
    python: {
      title: "Python",
      direction: "Python",
      text: "Оптимальний старт із нуля: зрозумілий синтаксис, розвиток логіки, власні міні-ігри та Telegram-боти. Дає міцний фундамент для подальшого розвитку й інформатики.",
    },
    web: {
      title: "Веб-розробка",
      direction: "Веб-розробка",
      text: "Ідеально для тих, хто любить бачити результат одразу. Навчимося створювати сучасні адаптивні сайти на HTML, CSS та JavaScript — від візитівки до інтерактивного каталогу.",
    },
    unity: {
      title: "Ігри на Unity",
      direction: "Ігри на Unity",
      text: "Чудовий спосіб перетворити інтерес до ігор на справжнє програмування. Крок за кроком створимо власну 2D-гру на C# із фізикою, рівнями та ігровими механіками.",
    },
    vibe: {
      title: "Вайб кодинг",
      direction: "Вайб кодинг",
      text: "Сучасний формат для підлітків, які хочуть швидко втілювати ідеї. Навчимося формулювати точні запити для ШІ, розуміти кожен рядок коду та запускати робочі веб-додатки.",
    },
  };

  const quizCard = document.getElementById("quizCard");
  if (quizCard) {
    const quizBody = document.getElementById("quizBody");
    const quizStepText = document.getElementById("quizStepText");
    const quizBarFill = document.getElementById("quizBarFill");
    const quizQuestion = document.getElementById("quizQuestion");
    const quizOptions = document.getElementById("quizOptions");
    const quizBack = document.getElementById("quizBack");
    const quizResult = document.getElementById("quizResult");
    const quizResultTitle = document.getElementById("quizResultTitle");
    const quizResultText = document.getElementById("quizResultText");
    const quizBookBtn = document.getElementById("quizBookBtn");
    const quizRestart = document.getElementById("quizRestart");

    let step = 0;
    let answers = [];

    function renderQuizStep() {
      const current = quizQuestions[step];
      quizBody.hidden = false;
      quizResult.hidden = true;
      quizStepText.textContent = `Крок ${step + 1} з ${quizQuestions.length}`;
      quizBarFill.style.width = `${((step + 1) / quizQuestions.length) * 100}%`;
      quizQuestion.textContent = current.title;
      quizBack.hidden = step === 0;

      quizOptions.innerHTML = "";
      current.options.forEach((opt) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "quiz__option";
        if (answers[step] === opt.point) {
          btn.classList.add("is-selected");
        }
        btn.textContent = opt.text;
        btn.addEventListener("click", () => {
          answers[step] = opt.point;
          if (step < quizQuestions.length - 1) {
            step += 1;
            renderQuizStep();
          } else {
            renderQuizResult();
          }
        });
        quizOptions.appendChild(btn);
      });
    }

    function renderQuizResult() {
      const totals = { python: 0, web: 0, unity: 0, vibe: 0 };
      answers.forEach((key) => {
        if (key && Object.prototype.hasOwnProperty.call(totals, key)) {
          totals[key] += 1;
        }
      });

      const bestKey = Object.entries(totals).sort((a, b) => b[1] - a[1])[0][0];
      const rec = quizResults[bestKey];

      quizResultTitle.textContent = rec.title;
      quizResultText.textContent = rec.text;
      quizBookBtn.textContent = `Записатися на ${rec.title}`;
      quizBookBtn.setAttribute("data-direction", rec.direction);
      quizBookBtn.setAttribute("data-plan", "Пробне заняття (0 грн)");

      quizBody.hidden = true;
      quizResult.hidden = false;
    }

    quizBack.addEventListener("click", () => {
      if (step > 0) {
        step -= 1;
        renderQuizStep();
      }
    });

    quizRestart.addEventListener("click", () => {
      step = 0;
      answers = [];
      renderQuizStep();
    });

    renderQuizStep();
  }

  /* =========================================================================
     Interactive Live Code Sandbox (Python / Web / Unity / Vibe Coding)
     ========================================================================= */
  const sandboxTabs = document.querySelectorAll("[data-sandbox-tab]");
  const sbParentSkill = document.getElementById("sbParentSkill");
  const sbParentFirst = document.getElementById("sbParentFirst");
  const sbParentAge = document.getElementById("sbParentAge");
  const sbBookBtn = document.getElementById("sbBookBtn");

  const sandboxMeta = {
    python: {
      panelId: "sbPanelPython",
      direction: "Python",
      cta: "Спробувати Python безкоштовно",
      skill: "Алгоритмічне мислення, цикли та геометричну логіку",
      first: "Учень сам напише перший скрипт і побачить візуальний результат",
      age: "Від 10 років · Можна з нуля",
    },
    web: {
      panelId: "sbPanelWeb",
      direction: "Веб-розробка",
      cta: "Спробувати веб-розробку безкоштовно",
      skill: "Роботу зі структурою сайту, стилями CSS та інтерактивом JS",
      first: "Збере власну міні-сторінку й відкриє її у браузері на першому занятті",
      age: "Від 12 років · HTML / CSS / JS",
    },
    unity: {
      panelId: "sbPanelUnity",
      direction: "Ігри на Unity",
      cta: "Спробувати Unity безкоштовно",
      skill: "Основи C#, фізику руху, координати та логіку ігрових механік",
      first: "Створить сцену й запрограмує керування та стрибок персонажа",
      age: "Від 11 років · C# та 2D-ігри",
    },
    vibe: {
      panelId: "sbPanelVibe",
      direction: "Вайб кодинг",
      cta: "Спробувати вайб кодинг безкоштовно",
      skill: "Уміння ставити точні задачі для ШІ, читати та перевіряти код",
      first: "Перетворить власну ідею на перший робочий міні-додаток за 60 хв",
      age: "Від 13 років · AI-інструменти",
    },
  };

  let stopPyAnimation = () => {};
  let stopUnityJump = () => {};
  let pauseVibeTimer = () => {};

  if (sandboxTabs.length) {
    activateSandboxTrack = (key) => {
      const meta = sandboxMeta[key];
      if (!meta) return;

      stopPyAnimation();
      stopUnityJump();
      pauseVibeTimer();

      sandboxTabs.forEach((t) => {
        const active = t.dataset.sandboxTab === key;
        t.classList.toggle("is-active", active);
        t.setAttribute("aria-selected", String(active));
        t.tabIndex = active ? 0 : -1;
      });

      Object.values(sandboxMeta).forEach((m) => {
        const panel = document.getElementById(m.panelId);
        if (panel) panel.hidden = m.panelId !== meta.panelId;
      });

      if (sbParentSkill) sbParentSkill.textContent = meta.skill;
      if (sbParentFirst) sbParentFirst.textContent = meta.first;
      if (sbParentAge) sbParentAge.textContent = meta.age;
      if (sbBookBtn) {
        sbBookBtn.textContent = meta.cta;
        sbBookBtn.setAttribute("data-direction", meta.direction);
        sbBookBtn.setAttribute("data-plan", "Пробне заняття (0 грн)");
      }
    };

    const sandboxTabList = Array.from(sandboxTabs);
    sandboxTabList.forEach((tab, index) => {
      tab.addEventListener("click", () => {
        activateSandboxTrack(tab.dataset.sandboxTab);
      });

      tab.addEventListener("keydown", (e) => {
        let nextIndex = null;
        if (e.key === "ArrowRight") nextIndex = (index + 1) % sandboxTabList.length;
        if (e.key === "ArrowLeft") nextIndex = (index - 1 + sandboxTabList.length) % sandboxTabList.length;
        if (e.key === "Home") nextIndex = 0;
        if (e.key === "End") nextIndex = sandboxTabList.length - 1;
        if (nextIndex !== null) {
          e.preventDefault();
          sandboxTabList[nextIndex].focus();
          activateSandboxTrack(sandboxTabList[nextIndex].dataset.sandboxTab);
        }
      });
    });

    /* --- 1. Python Geometry Loop --- */
    const pySides = document.getElementById("pySides");
    const pySteps = document.getElementById("pySteps");
    const pyAngle = document.getElementById("pyAngle");
    const pySidesVal = document.getElementById("pySidesVal");
    const pyStepsVal = document.getElementById("pyStepsVal");
    const pyAngleVal = document.getElementById("pyAngleVal");
    const pyCodeSides = document.getElementById("pyCodeSides");
    const pyCodeSteps = document.getElementById("pyCodeSteps");
    const pyCodeAngle = document.getElementById("pyCodeAngle");
    const pyStageStat = document.getElementById("pyStageStat");
    const pyCanvasGroup = document.getElementById("pyCanvasGroup");
    const pyAnimateBtn = document.getElementById("pyAnimateBtn");
    const pyResetBtn = document.getElementById("pyResetBtn");

    if (pySides && pySteps && pyAngle && pyCanvasGroup) {
      let pyAnimTimer = null;

      stopPyAnimation = () => {
        if (pyAnimTimer) {
          clearInterval(pyAnimTimer);
          pyAnimTimer = null;
        }
      };

      function buildPolygonPoints(cx, cy, sides, radius, rotDeg) {
        const pts = [];
        const baseRad = (rotDeg * Math.PI) / 180;
        for (let k = 0; k < sides; k += 1) {
          const a = baseRad + (k * 2 * Math.PI) / sides;
          const x = cx + Math.cos(a) * radius;
          const y = cy + Math.sin(a) * radius;
          pts.push(`${x.toFixed(1)},${y.toFixed(1)}`);
        }
        return pts.join(" ");
      }

      function renderPython(limitSteps) {
        const sides = Number(pySides.value);
        const totalSteps = Number(pySteps.value);
        const angle = Number(pyAngle.value);
        const count = typeof limitSteps === "number" ? limitSteps : totalSteps;

        pySidesVal.textContent = String(sides);
        pyStepsVal.textContent = String(totalSteps);
        pyAngleVal.textContent = `${angle}°`;
        pyCodeSides.textContent = String(sides);
        pyCodeSteps.textContent = String(totalSteps);
        pyCodeAngle.textContent = String(angle);
        pyStageStat.textContent = `Кроків: ${count} · Вершин: ${count * sides}`;

        const ns = "http://www.w3.org/2000/svg";
        pyCanvasGroup.innerHTML = "";

        for (let i = 0; i < count; i += 1) {
          const poly = document.createElementNS(ns, "polygon");
          const r = 20 + i * (96 / Math.max(totalSteps, 1));
          poly.setAttribute("points", buildPolygonPoints(210, 140, sides, r, i * angle));
          poly.setAttribute("class", "py-poly");
          poly.setAttribute("opacity", (0.28 + (i / Math.max(totalSteps, 1)) * 0.72).toFixed(2));
          pyCanvasGroup.appendChild(poly);
        }
      }

      [pySides, pySteps, pyAngle].forEach((input) => {
        input.addEventListener("input", () => {
          stopPyAnimation();
          renderPython();
        });
      });

      if (pyAnimateBtn) {
        pyAnimateBtn.addEventListener("click", () => {
          stopPyAnimation();
          const total = Number(pySteps.value);
          if (prefersReducedMotion) {
            renderPython(total);
            return;
          }
          let stepCount = 1;
          renderPython(stepCount);
          pyAnimTimer = setInterval(() => {
            stepCount += 1;
            renderPython(stepCount);
            if (stepCount >= total) {
              stopPyAnimation();
            }
          }, 55);
        });
      }

      if (pyResetBtn) {
        pyResetBtn.addEventListener("click", () => {
          stopPyAnimation();
          pySides.value = "5";
          pySteps.value = "24";
          pyAngle.value = "15";
          renderPython();
        });
      }

      renderPython();
    }

    /* --- 2. Web HTML/CSS/JS Live Card --- */
    const webTitleInput = document.getElementById("webTitleInput");
    const webRadiusInput = document.getElementById("webRadiusInput");
    const webRadiusVal = document.getElementById("webRadiusVal");
    const webCodeRadius = document.getElementById("webCodeRadius");
    const webCodeColor = document.getElementById("webCodeColor");
    const webCodeTitle = document.getElementById("webCodeTitle");
    const webPreviewCard = document.getElementById("webPreviewCard");
    const webPreviewTitle = document.getElementById("webPreviewTitle");
    const webPreviewBtn = document.getElementById("webPreviewBtn");
    const webPreviewFeedback = document.getElementById("webPreviewFeedback");
    const webClickStat = document.getElementById("webClickStat");
    const webResetBtn = document.getElementById("webResetBtn");
    const webSwatches = document.querySelectorAll("[data-web-color]");

    if (webTitleInput && webRadiusInput && webPreviewCard) {
      let webColor = "#1D4ED8";
      let webPalette = "cobalt";
      let webClicks = 0;

      function renderWeb() {
        const title = webTitleInput.value.trim() || "Мій перший сайт";
        const radius = Number(webRadiusInput.value);

        webRadiusVal.textContent = `${radius} px`;
        webCodeRadius.textContent = `${radius}px`;
        webCodeColor.textContent = webColor;
        webCodeTitle.textContent = title;
        webPreviewTitle.textContent = title;
        webPreviewCard.dataset.palette = webPalette;
        webPreviewCard.style.setProperty("--preview-radius", `${radius}px`);
      }

      webTitleInput.addEventListener("input", renderWeb);
      webRadiusInput.addEventListener("input", renderWeb);

      webSwatches.forEach((btn) => {
        btn.addEventListener("click", () => {
          webColor = btn.dataset.webColor || "#1D4ED8";
          webPalette = btn.dataset.webPalette || "cobalt";
          webSwatches.forEach((b) => {
            const active = b === btn;
            b.classList.toggle("is-active", active);
            b.setAttribute("aria-pressed", String(active));
          });
          renderWeb();
        });
      });

      if (webPreviewBtn) {
        webPreviewBtn.addEventListener("click", () => {
          webClicks += 1;
          webClickStat.textContent = `Кліків: ${webClicks}`;
          webPreviewFeedback.textContent =
            webClicks === 1 ? "JavaScript спрацював!" : `Оброблено кліків: ${webClicks}`;
        });
      }

      if (webResetBtn) {
        webResetBtn.addEventListener("click", () => {
          webTitleInput.value = "Мій перший сайт";
          webRadiusInput.value = "14";
          webColor = "#1D4ED8";
          webPalette = "cobalt";
          webClicks = 0;
          webClickStat.textContent = "Кліків: 0";
          webPreviewFeedback.textContent = "Натисніть кнопку";
          webSwatches.forEach((b, i) => {
            b.classList.toggle("is-active", i === 0);
            b.setAttribute("aria-pressed", String(i === 0));
          });
          renderWeb();
        });
      }

      renderWeb();
    }

    /* --- 3. Unity 2D Physics Jump --- */
    const unityForce = document.getElementById("unityForce");
    const unityGravity = document.getElementById("unityGravity");
    const unityForceVal = document.getElementById("unityForceVal");
    const unityGravityVal = document.getElementById("unityGravityVal");
    const unityCodeForce = document.getElementById("unityCodeForce");
    const unityCodeGravity = document.getElementById("unityCodeGravity");
    const unityCodeHeight = document.getElementById("unityCodeHeight");
    const unityStageStat = document.getElementById("unityStageStat");
    const unityArc = document.getElementById("unityArc");
    const unityHero = document.getElementById("unityHero");
    const unityJumpBtn = document.getElementById("unityJumpBtn");
    const unityResetBtn = document.getElementById("unityResetBtn");
    const unityStageTrigger = document.getElementById("unityStageTrigger");

    if (unityForce && unityGravity && unityArc && unityHero) {
      const START_X = 88;
      const GROUND_Y = 192;
      const PX_PER_METER = 26;
      const HORIZ_SPEED = 115;
      let jumpRaf = null;

      stopUnityJump = () => {
        if (jumpRaf) {
          cancelAnimationFrame(jumpRaf);
          jumpRaf = null;
        }
        unityHero.setAttribute("transform", `translate(${START_X}, ${GROUND_Y})`);
      };

      function getPhysics() {
        const v0 = Number(unityForce.value);
        const g = Number(unityGravity.value);
        const maxH = (v0 * v0) / (2 * g);
        const flightTime = (2 * v0) / g;
        return { v0, g, maxH, flightTime };
      }

      function renderUnityStatic() {
        const { v0, g, maxH, flightTime } = getPhysics();
        unityForceVal.textContent = `${v0} м/с`;
        unityGravityVal.textContent = `${g} м/с²`;
        unityCodeForce.textContent = `${v0.toFixed(1)}f`;
        unityCodeGravity.textContent = `${g.toFixed(1)}f`;
        unityCodeHeight.textContent = `${maxH.toFixed(2)} м`;
        unityStageStat.textContent = `Висота: ${maxH.toFixed(2)} м · Час: ${flightTime.toFixed(2)} с`;

        const points = [];
        const samples = 24;
        for (let i = 0; i <= samples; i += 1) {
          const t = (flightTime * i) / samples;
          const h = v0 * t - 0.5 * g * t * t;
          const x = Math.min(378, START_X + 14 + t * HORIZ_SPEED);
          const y = Math.max(24, GROUND_Y + 16 - h * PX_PER_METER);
          points.push(`${i === 0 ? "M" : "L"} ${x.toFixed(1)} ${y.toFixed(1)}`);
        }
        unityArc.setAttribute("d", points.join(" "));
      }

      function triggerUnityJump() {
        stopUnityJump();
        const { v0, g, flightTime } = getPhysics();
        if (prefersReducedMotion) {
          const peakX = Math.min(364, START_X + (flightTime / 2) * HORIZ_SPEED);
          const peakY = Math.max(12, GROUND_Y - ((v0 * v0) / (2 * g)) * PX_PER_METER);
          unityHero.setAttribute("transform", `translate(${peakX.toFixed(1)}, ${peakY.toFixed(1)})`);
          setTimeout(stopUnityJump, 450);
          return;
        }

        const startTime = performance.now();
        function frame(now) {
          const t = (now - startTime) / 1000;
          if (t >= flightTime) {
            stopUnityJump();
            return;
          }
          const h = Math.max(0, v0 * t - 0.5 * g * t * t);
          const x = Math.min(364, START_X + t * HORIZ_SPEED);
          const y = Math.max(12, GROUND_Y - h * PX_PER_METER);
          unityHero.setAttribute("transform", `translate(${x.toFixed(1)}, ${y.toFixed(1)})`);
          jumpRaf = requestAnimationFrame(frame);
        }
        jumpRaf = requestAnimationFrame(frame);
      }

      [unityForce, unityGravity].forEach((input) => {
        input.addEventListener("input", () => {
          stopUnityJump();
          renderUnityStatic();
        });
      });

      if (unityJumpBtn) unityJumpBtn.addEventListener("click", triggerUnityJump);

      if (unityStageTrigger) {
        unityStageTrigger.addEventListener("click", triggerUnityJump);
        unityStageTrigger.addEventListener("keydown", (e) => {
          if (e.key === " " || e.key === "Enter") {
            e.preventDefault();
            triggerUnityJump();
          }
        });
      }

      if (unityResetBtn) {
        unityResetBtn.addEventListener("click", () => {
          stopUnityJump();
          unityForce.value = "11";
          unityGravity.value = "18";
          renderUnityStatic();
        });
      }

      renderUnityStatic();
    }

    /* --- 4. Vibe Coding Working Mini-Widgets --- */
    const vibePresetBtns = document.querySelectorAll("[data-vibe-preset]");
    const vibePromptText = document.getElementById("vibePromptText");
    const vibeExplainBtn = document.getElementById("vibeExplainBtn");
    const vibeExplainBox = document.getElementById("vibeExplainBox");
    const vibeStageLabel = document.getElementById("vibeStageLabel");
    const vibeWidgetTimer = document.getElementById("vibeWidgetTimer");
    const vibeWidgetGrades = document.getElementById("vibeWidgetGrades");
    const vibeWidgetIdeas = document.getElementById("vibeWidgetIdeas");

    const vibePresetsData = {
      timer: {
        label: "Таймер концентрації",
        prompt:
          "Створи шкільний таймер підготовки:\n• режим 25 хв навчання і 5 хв перерви\n• кнопки Старт, Пауза, Скинути\n• чистий формат MM:SS без стрибків цифр",
        explain:
          "Учень не просто копіює таймер, а перевіряє, чи зупиняється інтервал при паузі, чи правильно форматуються секунди з нулем попереду і чи не запускаються два таймери одночасно.",
      },
      grades: {
        label: "Конвертер оцінок 1–12",
        prompt:
          "Зроби конвертер української 12-бальної шкали:\n• приймає бал від 1 до 12\n• визначає рівень (Початковий → Високий)\n• додає шкалу ECTS та коротку пораду",
        explain:
          "Разом розбираємо умовні розгалуження if/else та граничні випадки (1, 4, 7, 10, 12), щоб згенерований код не помилявся на межах рівнів.",
      },
      ideas: {
        label: "Генератор ідей проєктів",
        prompt:
          "Створи генератор ідей для IT-проєкту школяра:\n• вказуй напрямок і тривалість у заняттях\n• не повторюй попередню ідею двічі поспіль\n• показуй зрозумілий опис результату",
        explain:
          "Учень тестує роботу з масивом об'єктів, перевіряє захист від повторів та вчиться просити ШІ про чисту структуру даних замість хаотичного коду.",
      },
    };

    if (vibePresetBtns.length && vibePromptText) {
      function selectVibePreset(key) {
        const data = vibePresetsData[key];
        if (!data) return;

        pauseVibeTimer();
        vibePresetBtns.forEach((b) => {
          const active = b.dataset.vibePreset === key;
          b.classList.toggle("is-active", active);
          b.setAttribute("aria-pressed", String(active));
        });

        vibePromptText.textContent = data.prompt;
        vibeExplainBox.textContent = data.explain;
        vibeStageLabel.textContent = data.label;

        vibeWidgetTimer.hidden = key !== "timer";
        vibeWidgetGrades.hidden = key !== "grades";
        vibeWidgetIdeas.hidden = key !== "ideas";
      }

      vibePresetBtns.forEach((btn) => {
        btn.addEventListener("click", () => selectVibePreset(btn.dataset.vibePreset));
      });

      if (vibeExplainBtn && vibeExplainBox) {
        vibeExplainBtn.addEventListener("click", () => {
          const expanded = vibeExplainBtn.getAttribute("aria-expanded") === "true";
          vibeExplainBtn.setAttribute("aria-expanded", String(!expanded));
          vibeExplainBox.hidden = expanded;
        });
      }

      /* Widget 4.1: Timer */
      const vibeTimerDisplay = document.getElementById("vibeTimerDisplay");
      const vibeTimerStatus = document.getElementById("vibeTimerStatus");
      const vibeTimerToggle = document.getElementById("vibeTimerToggle");
      const vibeTimerReset = document.getElementById("vibeTimerReset");
      const vibeTimerMode = document.getElementById("vibeTimerMode");

      let isBreakMode = false;
      let remainingSec = 25 * 60;
      let timerInterval = null;

      function formatTimer(sec) {
        const m = String(Math.floor(sec / 60)).padStart(2, "0");
        const s = String(sec % 60).padStart(2, "0");
        return `${m}:${s}`;
      }

      function renderTimer() {
        if (vibeTimerDisplay) vibeTimerDisplay.textContent = formatTimer(remainingSec);
      }

      pauseVibeTimer = () => {
        if (timerInterval) {
          clearInterval(timerInterval);
          timerInterval = null;
        }
        if (vibeTimerToggle) vibeTimerToggle.textContent = "Старт";
      };

      if (vibeTimerToggle) {
        vibeTimerToggle.addEventListener("click", () => {
          if (timerInterval) {
            pauseVibeTimer();
            vibeTimerStatus.textContent = "На паузі";
            return;
          }
          if (remainingSec <= 0) {
            remainingSec = isBreakMode ? 5 * 60 : 25 * 60;
          }
          vibeTimerToggle.textContent = "Пауза";
          vibeTimerStatus.textContent = isBreakMode ? "Триває коротка перерва" : "Триває фокус-сесія";
          timerInterval = setInterval(() => {
            remainingSec -= 1;
            renderTimer();
            if (remainingSec <= 0) {
              pauseVibeTimer();
              vibeTimerStatus.textContent = "Сесію завершено! Чудова робота.";
            }
          }, 1000);
        });
      }

      if (vibeTimerReset) {
        vibeTimerReset.addEventListener("click", () => {
          pauseVibeTimer();
          remainingSec = isBreakMode ? 5 * 60 : 25 * 60;
          vibeTimerStatus.textContent = isBreakMode
            ? "Готовий до перерви · 5 хв"
            : "Готовий до старту · Фокус-сесія";
          renderTimer();
        });
      }

      if (vibeTimerMode) {
        vibeTimerMode.addEventListener("click", () => {
          pauseVibeTimer();
          isBreakMode = !isBreakMode;
          remainingSec = isBreakMode ? 5 * 60 : 25 * 60;
          vibeTimerMode.textContent = isBreakMode ? "25 хв фокус" : "5 хв перерва";
          vibeTimerStatus.textContent = isBreakMode
            ? "Режим перерви · 5 хв"
            : "Готовий до старту · Фокус-сесія";
          renderTimer();
        });
      }

      /* Widget 4.2: Grade Converter */
      const vibeGradeInput = document.getElementById("vibeGradeInput");
      const vibeGradeVal = document.getElementById("vibeGradeVal");
      const vibeGradeLevel = document.getElementById("vibeGradeLevel");
      const vibeGradeDesc = document.getElementById("vibeGradeDesc");

      function renderGrade() {
        if (!vibeGradeInput) return;
        const g = Number(vibeGradeInput.value);
        vibeGradeVal.textContent = String(g);

        if (g >= 10) {
          vibeGradeLevel.textContent = "Високий рівень · ECTS A";
          vibeGradeDesc.textContent = "Впевнене володіння матеріалом і самостійне вирішення задач.";
        } else if (g >= 7) {
          vibeGradeLevel.textContent = "Достатній рівень · ECTS B–C";
          vibeGradeDesc.textContent = "Хороше розуміння теми, варто додати більше практики на проєктах.";
        } else if (g >= 4) {
          vibeGradeLevel.textContent = "Середній рівень · ECTS D–E";
          vibeGradeDesc.textContent = "Базові знання є — індивідуальний план швидко закриє прогалини.";
        } else {
          vibeGradeLevel.textContent = "Початковий рівень · ECTS FX";
          vibeGradeDesc.textContent = "Найкраще почати з простих покрокових задач у комфортному темпі.";
        }
      }

      if (vibeGradeInput) {
        vibeGradeInput.addEventListener("input", renderGrade);
        renderGrade();
      }

      /* Widget 4.3: Project Idea Generator */
      const vibeIdeaMeta = document.getElementById("vibeIdeaMeta");
      const vibeIdeaTitle = document.getElementById("vibeIdeaTitle");
      const vibeIdeaDesc = document.getElementById("vibeIdeaDesc");
      const vibeIdeaNext = document.getElementById("vibeIdeaNext");

      const projectIdeas = [
        {
          meta: "Python · 4–6 занять",
          title: "Трекер домашніх завдань у Telegram",
          desc: "Бот нагадує про дедлайни контрольних і допомагає розподілити підготовку на тиждень.",
        },
        {
          meta: "Веб-розробка · 6–8 занять",
          title: "Інтерактивна візитівка улюбленого хобі",
          desc: "Адаптивний сайт із фільтром карток, перемикачем теми та формою зворотного зв'язку.",
        },
        {
          meta: "Ігри на Unity · 8–12 занять",
          title: "2D-платформер «Космічний рятувальник»",
          desc: "Гра з трьома рівнями, подвійним стрибком, збором енергії та таблицею рекордів.",
        },
        {
          meta: "Вайб кодинг · 3–5 занять",
          title: "Тренажер англійських слів із картками",
          desc: "Веб-додаток із власним словником, перевіркою правопису та статистикою повторень.",
        },
      ];
      let ideaIdx = 0;

      if (vibeIdeaNext) {
        vibeIdeaNext.addEventListener("click", () => {
          ideaIdx = (ideaIdx + 1) % projectIdeas.length;
          const item = projectIdeas[ideaIdx];
          vibeIdeaMeta.textContent = item.meta;
          vibeIdeaTitle.textContent = item.title;
          vibeIdeaDesc.textContent = item.desc;
        });
      }

      selectVibePreset("timer");
    }
  }

  /* =========================================================================
     Reviews Scroll-Snap Carousel (Accurate offsetLeft positioning + A11y)
     ========================================================================= */
  const revTrack = document.getElementById("revTrack");
  const revPrev = document.getElementById("revPrev");
  const revNext = document.getElementById("revNext");
  const revDots = document.getElementById("revDots");

  if (revTrack && revPrev && revNext && revDots) {
    const slides = Array.from(revTrack.children);
    let currentIdx = 0;
    let autoTimer = null;
    let scrollRaf = null;

    function getVisibleCount() {
      const w = window.innerWidth;
      if (w > 1080) return 3;
      if (w > 640) return 2;
      return 1;
    }

    function getMaxIndex() {
      return Math.max(0, slides.length - getVisibleCount());
    }

    function renderDots() {
      const max = getMaxIndex();
      currentIdx = Math.min(currentIdx, max);
      revDots.innerHTML = "";
      for (let i = 0; i <= max; i += 1) {
        const dot = document.createElement("button");
        dot.type = "button";
        dot.className = "reviews-dot";
        dot.setAttribute("role", "tab");
        dot.setAttribute("aria-controls", "revTrack");
        dot.setAttribute("aria-label", `Показати відгук ${i + 1}`);
        dot.setAttribute("aria-selected", String(i === currentIdx));
        dot.tabIndex = i === currentIdx ? 0 : -1;
        dot.addEventListener("click", () => {
          scrollToSlide(i);
          resetAutoTimer();
        });
        dot.addEventListener("keydown", (e) => {
          const allDots = revDots.querySelectorAll(".reviews-dot");
          if (!allDots.length) return;
          let targetIdx = null;
          if (e.key === "ArrowRight") targetIdx = (i + 1) % allDots.length;
          if (e.key === "ArrowLeft") targetIdx = (i - 1 + allDots.length) % allDots.length;
          if (e.key === "Home") targetIdx = 0;
          if (e.key === "End") targetIdx = allDots.length - 1;
          if (targetIdx !== null) {
            e.preventDefault();
            scrollToSlide(targetIdx);
            resetAutoTimer();
            const targetDot = revDots.querySelectorAll(".reviews-dot")[targetIdx];
            if (targetDot) targetDot.focus();
          }
        });
        revDots.appendChild(dot);
      }
    }

    function updateDotStates() {
      const dots = revDots.querySelectorAll(".reviews-dot");
      dots.forEach((dot, i) => {
        const active = i === currentIdx;
        dot.setAttribute("aria-selected", String(active));
        dot.tabIndex = active ? 0 : -1;
      });
    }

    function scrollToSlide(index) {
      const max = getMaxIndex();
      currentIdx = Math.max(0, Math.min(index, max));
      const target = slides[currentIdx];
      if (!target) return;
      revTrack.scrollTo({
        left: target.offsetLeft - revTrack.offsetLeft,
        behavior: prefersReducedMotion ? "auto" : "smooth",
      });
      updateDotStates();
    }

    function syncIndexFromScroll() {
      const max = getMaxIndex();
      const scrollLeft = revTrack.scrollLeft;
      const maxScrollLeft = revTrack.scrollWidth - revTrack.clientWidth;
      let closest = 0;

      if (maxScrollLeft > 0 && Math.abs(scrollLeft - maxScrollLeft) <= 6) {
        closest = max;
      } else {
        let minDiff = Infinity;
        for (let i = 0; i <= max; i += 1) {
          const pos = slides[i].offsetLeft - revTrack.offsetLeft;
          const diff = Math.abs(pos - scrollLeft);
          if (diff < minDiff) {
            minDiff = diff;
            closest = i;
          }
        }
      }

      if (closest !== currentIdx) {
        currentIdx = closest;
        updateDotStates();
      }
    }

    function stopAutoTimer() {
      if (autoTimer) {
        clearInterval(autoTimer);
        autoTimer = null;
      }
    }

    function resetAutoTimer() {
      stopAutoTimer();
      if (prefersReducedMotion) return;
      autoTimer = setInterval(() => {
        const nextIdx = currentIdx >= getMaxIndex() ? 0 : currentIdx + 1;
        scrollToSlide(nextIdx);
      }, 6500);
    }

    revPrev.addEventListener("click", () => {
      const prevIdx = currentIdx <= 0 ? getMaxIndex() : currentIdx - 1;
      scrollToSlide(prevIdx);
      resetAutoTimer();
    });

    revNext.addEventListener("click", () => {
      const nextIdx = currentIdx >= getMaxIndex() ? 0 : currentIdx + 1;
      scrollToSlide(nextIdx);
      resetAutoTimer();
    });

    revTrack.addEventListener(
      "scroll",
      () => {
        if (scrollRaf) return;
        scrollRaf = requestAnimationFrame(() => {
          syncIndexFromScroll();
          scrollRaf = null;
        });
      },
      { passive: true }
    );

    revTrack.addEventListener("mouseenter", stopAutoTimer);
    revTrack.addEventListener("mouseleave", resetAutoTimer);
    revTrack.addEventListener("touchstart", stopAutoTimer, { passive: true });
    revTrack.addEventListener("touchend", resetAutoTimer, { passive: true });
    revTrack.addEventListener("focusin", stopAutoTimer);
    revTrack.addEventListener("focusout", resetAutoTimer);

    let resizeTimer = null;
    window.addEventListener("resize", () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => {
        renderDots();
        scrollToSlide(currentIdx);
      }, 150);
    });

    renderDots();
    resetAutoTimer();
  }

  /* =========================================================================
     Accessible Modal Utilities (Focus Trap + Focus Restore)
     ========================================================================= */
  const FOCUSABLE_SELECTOR =
    'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

  let activeModal = null;
  let lastFocusedElement = null;

  function openDialog(modalEl, initialFocusEl) {
    if (!modalEl) return;
    if (activeModal && activeModal !== modalEl) {
      closeDialog(activeModal, false);
    }
    lastFocusedElement = document.activeElement;
    activeModal = modalEl;
    modalEl.hidden = false;
    modalEl.setAttribute("aria-hidden", "false");
    document.body.classList.add("modal-open");

    const target =
      initialFocusEl ||
      modalEl.querySelector(FOCUSABLE_SELECTOR);
    if (target) {
      requestAnimationFrame(() => target.focus());
    }
  }

  function closeDialog(modalEl, restoreFocus = true) {
    if (!modalEl) return;
    modalEl.hidden = true;
    modalEl.setAttribute("aria-hidden", "true");
    if (activeModal === modalEl) {
      activeModal = null;
      document.body.classList.remove("modal-open");
    }
    if (restoreFocus && lastFocusedElement && typeof lastFocusedElement.focus === "function") {
      lastFocusedElement.focus();
      lastFocusedElement = null;
    }
  }

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      if (activeModal) {
        closeDialog(activeModal);
      } else if (navLinks && navLinks.classList.contains("is-open")) {
        setMenuOpen(false, true);
      }
      return;
    }

    if (e.key === "Tab" && activeModal) {
      const focusables = Array.from(activeModal.querySelectorAll(FOCUSABLE_SELECTOR)).filter(
        (el) => !el.closest("[hidden]") && el.offsetParent !== null
      );
      if (!focusables.length) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];

      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }
  });

  /* =========================================================================
     Booking Modal + Direct Telegram Pre-filled Message
     ========================================================================= */
  const bookingModal = document.getElementById("bookingModal");
  const bookingFormView = document.getElementById("bookingFormView");
  const bookingReadyView = document.getElementById("bookingReadyView");
  const bookForm = document.getElementById("bookForm");
  const fieldName = document.getElementById("fieldName");
  const fieldAge = document.getElementById("fieldAge");
  const fieldDirection = document.getElementById("fieldDirection");
  const fieldPlan = document.getElementById("fieldPlan");
  const fieldComment = document.getElementById("fieldComment");
  const telegramPreview = document.getElementById("telegramPreview");
  const telegramOpenLink = document.getElementById("telegramOpenLink");
  const copyBookingText = document.getElementById("copyBookingText");
  const editBookingBtn = document.getElementById("editBookingBtn");

  let lastGeneratedMessage = "";

  function clearFieldError(inputEl, errId) {
    if (!inputEl) return;
    inputEl.removeAttribute("aria-invalid");
    const errEl = document.getElementById(errId);
    if (errEl) errEl.textContent = "";
  }

  function setFieldError(inputEl, errId, message) {
    if (!inputEl) return;
    inputEl.setAttribute("aria-invalid", "true");
    const errEl = document.getElementById(errId);
    if (errEl) errEl.textContent = message;
  }

  function openBookingModal(context = {}) {
    if (!bookingModal || !bookForm) return;
    bookingFormView.hidden = false;
    bookingReadyView.hidden = true;

    clearFieldError(fieldName, "errName");
    clearFieldError(fieldAge, "errAge");
    clearFieldError(fieldDirection, "errDirection");

    if (context.direction && fieldDirection) {
      fieldDirection.value = context.direction;
    }
    if (context.plan && fieldPlan) {
      fieldPlan.value = context.plan;
    }

    openDialog(bookingModal, fieldName);
  }

  document.querySelectorAll("[data-open-modal]").forEach((trigger) => {
    trigger.addEventListener("click", () => {
      openBookingModal({
        direction: trigger.getAttribute("data-direction") || "",
        plan: trigger.getAttribute("data-plan") || "",
      });
    });
  });

  if (bookingModal) {
    bookingModal.querySelectorAll("[data-close-modal]").forEach((el) => {
      el.addEventListener("click", () => closeDialog(bookingModal));
    });
  }

  if (bookForm) {
    fieldName.addEventListener("input", () => clearFieldError(fieldName, "errName"));
    fieldAge.addEventListener("input", () => clearFieldError(fieldAge, "errAge"));
    fieldDirection.addEventListener("change", () => clearFieldError(fieldDirection, "errDirection"));

    bookForm.addEventListener("submit", (e) => {
      e.preventDefault();

      const nameVal = fieldName.value.trim();
      const ageVal = Number(fieldAge.value);
      const directionVal = fieldDirection.value.trim();
      const planVal = fieldPlan.value.trim();
      const commentVal = fieldComment.value.trim();

      let firstInvalid = null;

      if (nameVal.length < 2) {
        setFieldError(fieldName, "errName", "Вкажіть, будь ласка, ваше ім'я.");
        firstInvalid = firstInvalid || fieldName;
      }

      if (!fieldAge.value.trim() || !Number.isInteger(ageVal) || ageVal < 8 || ageVal > 18) {
        setFieldError(fieldAge, "errAge", "Вкажіть вік дитини від 8 до 18 років.");
        firstInvalid = firstInvalid || fieldAge;
      }

      if (!directionVal) {
        setFieldError(fieldDirection, "errDirection", "Оберіть напрямок або пункт «Потрібна порада».");
        firstInvalid = firstInvalid || fieldDirection;
      }

      if (firstInvalid) {
        firstInvalid.focus();
        return;
      }

      const lines = [
        "Вітаю! Хочу записатися на заняття з програмування.",
        `Ім'я: ${nameVal}`,
        `Вік дитини: ${ageVal}`,
        `Напрямок: ${directionVal}`,
      ];
      if (planVal) {
        lines.push(`Тариф: ${planVal}`);
      }
      if (commentVal) {
        lines.push(`Коментар: ${commentVal}`);
      }

      lastGeneratedMessage = lines.join("\n");
      telegramPreview.textContent = lastGeneratedMessage;
      telegramOpenLink.href = `https://t.me/${TELEGRAM_HANDLE}?text=${encodeURIComponent(lastGeneratedMessage)}`;

      bookingFormView.hidden = true;
      bookingReadyView.hidden = false;
      requestAnimationFrame(() => telegramOpenLink.focus());
    });
  }

  if (editBookingBtn) {
    editBookingBtn.addEventListener("click", () => {
      bookingReadyView.hidden = true;
      bookingFormView.hidden = false;
      requestAnimationFrame(() => fieldName.focus());
    });
  }

  if (copyBookingText) {
    copyBookingText.addEventListener("click", () => {
      if (!lastGeneratedMessage) return;
      copyToClipboard(lastGeneratedMessage, () => {
        showToast("Текст заявки скопійовано в буфер обміну");
      });
    });
  }

  /* =========================================================================
     Footer Utility Action (Back to Top)
     ========================================================================= */
  const scrollTopBtn = document.getElementById("scrollTopBtn");
  if (scrollTopBtn) {
    scrollTopBtn.addEventListener("click", () => {
      window.scrollTo({
        top: 0,
        behavior: prefersReducedMotion ? "auto" : "smooth",
      });
    });
  }

  /* =========================================================================
     Clipboard Helper & Toast
     ========================================================================= */
  const toastEl = document.getElementById("toast");
  let toastTimer = null;

  function showToast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add("is-visible");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastEl.classList.remove("is-visible");
    }, 2400);
  }

  function copyToClipboard(text, onDone) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(onDone).catch(() => fallbackCopy(text, onDone));
    } else {
      fallbackCopy(text, onDone);
    }
  }

  function fallbackCopy(text, onDone) {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    try {
      document.execCommand("copy");
    } catch (_) {}
    document.body.removeChild(ta);
    onDone();
  }
})();