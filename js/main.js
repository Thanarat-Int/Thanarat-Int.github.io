document.addEventListener('DOMContentLoaded', () => {
    const menuButton = document.getElementById('mobile-menu-button');
    const menu = document.getElementById('mobile-menu');
    const compactNavigation = matchMedia('(max-width: 940px)');
    const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

    function setMenu(open) {
        if (!menuButton || !menu) return;
        menu.classList.toggle('is-open', open);
        menuButton.setAttribute('aria-expanded', String(open));
        menuButton.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation');
    }

    if (menuButton && menu) {
        menuButton.addEventListener('click', () => setMenu(!menu.classList.contains('is-open')));
        menu.addEventListener('click', event => {
            if (event.target.closest('a')) setMenu(false);
        });
        menu.addEventListener('keydown', event => {
            if (event.key === 'Escape' && menu.classList.contains('is-open')) {
                event.preventDefault();
                setMenu(false);
                menuButton.focus();
            }
        });
        compactNavigation.addEventListener('change', () => setMenu(false));
    }

    // --- Portfolio Intro ---
    const intro = document.getElementById('verse-gate');
    const enterPortfolio = document.getElementById('gate-enter-btn');
    const returnToPortal = document.getElementById('return-to-portal');

    if (intro && enterPortfolio) {
        const crossing = intro.querySelector('.vg-crossing');
        let portalVisit = 0;

        function showPortal() {
            portalVisit += 1;
            intro.classList.remove('is-opening');
            document.body.classList.remove('entering-site');
            document.body.classList.add('gate-locked');
            intro.showModal();
        }

        enterPortfolio.addEventListener('click', async () => {
            if (intro.classList.contains('is-opening')) return;

            const visit = portalVisit;
            intro.classList.add('is-opening');
            await Promise.allSettled(crossing.getAnimations().map(animation => animation.finished));

            if (intro.open && visit === portalVisit) intro.close();
        });

        intro.addEventListener('close', () => {
            if (intro.open) return;

            document.body.classList.remove('gate-locked');
            document.body.classList.add('entering-site');
            const focusTarget = portalVisit === 1 ? document.getElementById('home-title') : returnToPortal;
            focusTarget?.focus({ preventScroll: true });
        });

        intro.removeAttribute('open');
        showPortal();

        if (returnToPortal) {
            returnToPortal.hidden = false;
            returnToPortal.addEventListener('click', () => {
                setMenu(false);
                showPortal();
            });
        }
    }

    const restored = document.querySelector('.restored-portfolio');
    if (restored) {
        const reveal = new IntersectionObserver(entries => {
            for (const entry of entries) {
                if (!entry.isIntersecting) continue;
                entry.target.classList.add('is-visible');
                reveal.unobserve(entry.target);
            }
        }, { threshold: 0.06 });
        restored.querySelectorAll('.fade-in-section').forEach(section => reveal.observe(section));
        restored.classList.add('restored-ready');
        // --- Interactive Card Glow Effect ---
        restored.querySelectorAll('.card-glow').forEach(card => {
            card.addEventListener('mousemove', e => {
                const rect = card.getBoundingClientRect();
                card.style.setProperty('--mouse-x-card', `${e.clientX - rect.left}px`);
                card.style.setProperty('--mouse-y-card', `${e.clientY - rect.top}px`);
            });
        });

    }

    const ambientMotion = new IntersectionObserver(entries => {
        for (const { target, isIntersecting } of entries) {
            target.classList.toggle('is-in-view', isIntersecting);
        }
    });
    document.querySelectorAll('[data-ambient-motion]').forEach(section => ambientMotion.observe(section));

    const worldStars = document.getElementById('world-stars');
    const starContext = worldStars?.getContext('2d');

    if (starContext) {
        function scatter(seed) {
            const value = Math.sin(seed * 127.1 + 43.2) * 43758.5453;
            return value - Math.floor(value);
        }

        const stars = Array.from({ length: 144 }, (_, index) => ({
            x: scatter(index * 7 + 1),
            y: scatter(index * 7 + 2),
            size: 0.42 + Math.pow(scatter(index * 7 + 3), 2) * 0.94,
            phase: scatter(index * 7 + 4) * Math.PI * 2,
            alpha: 0.2 + scatter(index * 7 + 5) * 0.43,
            color: ['#abdfff', '#bfb1ff', '#deefff'][index % 3],
        }));
        let frame = 0;
        let lastDraw = 0;

        function drawStars(seconds) {
            const { width, height } = worldStars;
            starContext.clearRect(0, 0, width, height);
            const count = Math.min(stars.length, Math.max(58, Math.round(worldStars.clientWidth / 9)));

            for (let index = 0; index < count; index += 1) {
                const star = stars[index];
                const drift = Math.sin(seconds * 0.13 + star.phase);
                const x = star.x * width + drift * 7;
                const y = star.y * height + drift * 4;
                starContext.globalAlpha = star.alpha * (0.68 + 0.32 * Math.sin(seconds * 0.79 + star.phase) ** 2);
                starContext.fillStyle = star.color;
                if (star.size > 1.22) {
                    starContext.fillRect(x - 2.4, y - 0.32, 4.8, 0.64);
                    starContext.fillRect(x - 0.32, y - 2.4, 0.64, 4.8);
                }
                starContext.beginPath();
                starContext.arc(x, y, star.size, 0, Math.PI * 2);
                starContext.fill();
            }
        }

        function resizeStars() {
            const density = Math.min(window.devicePixelRatio || 1, 1.35);
            worldStars.width = Math.round(worldStars.clientWidth * density);
            worldStars.height = Math.round(worldStars.clientHeight * density);
            drawStars(0);
        }

        function tickStars(timestamp) {
            if (timestamp - lastDraw > 42) {
                drawStars(timestamp / 1000);
                lastDraw = timestamp;
            }
            frame = requestAnimationFrame(tickStars);
        }

        function syncStars() {
            if (intro?.open || reducedMotion.matches || document.hidden) {
                cancelAnimationFrame(frame);
                frame = 0;
                if (reducedMotion.matches) drawStars(0);
            } else if (!frame) {
                frame = requestAnimationFrame(tickStars);
            }
        }

        resizeStars();
        new ResizeObserver(resizeStars).observe(worldStars);
        if (intro) new MutationObserver(syncStars).observe(intro, { attributeFilter: ['open'] });
        document.addEventListener('visibilitychange', syncStars);
        reducedMotion.addEventListener('change', syncStars);
        syncStars();
    }

    document.querySelectorAll('[data-tabbed]').forEach(group => {
        const tabList = group.querySelector('[data-tab-list]');
        if (!tabList) return;

        const tabs = [...tabList.querySelectorAll('button[aria-controls]')];
        const panels = tabs.map(tab => document.getElementById(tab.getAttribute('aria-controls')));
        if (!tabs.length || !panels.every(panel => panel && group.contains(panel))) return;

        function selectTab(index) {
            tabs.forEach((tab, tabIndex) => {
                const active = index === tabIndex;
                tab.setAttribute('aria-selected', String(active));
                tab.tabIndex = active ? 0 : -1;
                panels[tabIndex].hidden = !active;
            });
        }

        tabList.setAttribute('role', 'tablist');
        tabs.forEach((tab, index) => {
            tab.setAttribute('role', 'tab');
            tab.addEventListener('click', () => selectTab(index));
            panels[index].setAttribute('role', 'tabpanel');
            panels[index].setAttribute('aria-labelledby', tab.id);
            panels[index].tabIndex = 0;
        });

        tabList.addEventListener('keydown', event => {
            const current = tabs.indexOf(event.target);
            if (current === -1) return;

            let next;
            switch (event.key) {
                case 'ArrowUp':
                case 'ArrowLeft': next = (current + tabs.length - 1) % tabs.length; break;
                case 'ArrowDown':
                case 'ArrowRight': next = (current + 1) % tabs.length; break;
                case 'Home': next = 0; break;
                case 'End': next = tabs.length - 1; break;
                default: return;
            }

            event.preventDefault();
            selectTab(next);
            tabs[next].focus();
        });

        selectTab(0);
        group.classList.add('tabbed-ready');
        tabList.hidden = false;
    });


    const shelf = document.getElementById('certificate-shelf');
    const previous = document.getElementById('certificates-prev');
    const next = document.getElementById('certificates-next');
    const certificateDock = document.querySelector('.certificate-dock');
    const certificateDialog = document.getElementById('certificate-dialog');

    if (shelf && previous && next && certificateDock && certificateDialog) {
        const fullImage = document.getElementById('certificate-dialog-image');
        const caption = document.getElementById('certificate-dialog-title');
        const formatPosition = value => String(value).padStart(2, '0');
        const slideDuration = 680;
        const animation = typeof Swiper === 'function' ? new Swiper(shelf, {
            effect: 'coverflow',
            grabCursor: true,
            centeredSlides: true,
            slidesPerView: 'auto',
            speed: reducedMotion.matches ? 0 : slideDuration,
            coverflowEffect: { rotate: 29, stretch: 18, depth: 295, scale: 0.83, slideShadows: false },
            pagination: {
                el: certificateDock.querySelector('.certificate-count'),
                type: 'fraction',
                formatFractionCurrent: formatPosition,
                formatFractionTotal: formatPosition,
            },
            navigation: { prevEl: previous, nextEl: next },
            a11y: { prevSlideMessage: 'Previous certificates', nextSlideMessage: 'Next certificates' },
            loop: true,
            watchOverflow: true,
        }) : null;

        if (animation) {
            certificateDock.hidden = false;

            function updateCertificateFocus() {
                const activeSlide = animation.slides[animation.activeIndex];
                if (!activeSlide) return;
                animation.slides.forEach(slide => {
                    slide.querySelector('[data-certificate]').tabIndex = slide === activeSlide ? 0 : -1;
                });
            }

            updateCertificateFocus();
            animation.on('slideChange loopFix', updateCertificateFocus);
            reducedMotion.addEventListener('change', () => {
                animation.params.speed = reducedMotion.matches ? 0 : slideDuration;
            });

            shelf.addEventListener('keydown', event => {
                if (!event.target.closest('[data-certificate]') || event.altKey || event.ctrlKey || event.metaKey) return;
                if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
                event.preventDefault();
                if (event.key === 'ArrowLeft') animation.slidePrev();
                else animation.slideNext();
                animation.slides[animation.activeIndex]?.querySelector('[data-certificate]')?.focus({ preventScroll: true });
            });
        }

        shelf.querySelectorAll('[data-certificate]').forEach(card => card.setAttribute('aria-haspopup', 'dialog'));

        shelf.addEventListener('click', event => {
            const card = event.target.closest('[data-certificate]');
            if (!card || event.defaultPrevented || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
            event.preventDefault();
            const title = card.querySelector('h3').textContent;
            caption.textContent = title;
            fullImage.alt = title;
            fullImage.src = card.href;
            certificateDialog.showModal();
        });

        certificateDialog.addEventListener('click', event => {
            if (event.target === certificateDialog) certificateDialog.close();
        });
    }

    const babataDock = document.querySelector('.babata-dock');
    const babataPanel = document.getElementById('ai-companion');
    const babataLauncher = document.getElementById('babata-launcher');
    const babataClose = document.getElementById('babata-close');
    const babataTitle = document.getElementById('babata-title');
    const aiChatLog = document.getElementById('ai-chat-log');

    if (babataDock && babataPanel && babataLauncher && babataClose && babataTitle) {
        const babataOpeners = [babataLauncher, ...document.querySelectorAll('[data-babata-open]')];
        let lastOpener = babataLauncher;

        function setBabataOpen(open) {
            babataLauncher.hidden = open;
            babataPanel.hidden = !open;
            babataOpeners.forEach(button => button.setAttribute('aria-expanded', String(open)));
            if (open && aiChatLog) aiChatLog.scrollTop = aiChatLog.scrollHeight;
        }

        function closeBabata(restoreFocus) {
            if (babataPanel.hidden) return;
            setBabataOpen(false);
            if (restoreFocus) {
                const focusTarget = lastOpener.getClientRects().length ? lastOpener : babataLauncher;
                focusTarget.focus({ preventScroll: true });
            }
        }

        babataOpeners.forEach(button => {
            button.hidden = false;
            button.addEventListener('click', () => {
                if (babataPanel.hidden) lastOpener = button;
                setMenu(false);
                setBabataOpen(true);
                babataTitle.focus({ preventScroll: true });
            });
        });
        babataClose.addEventListener('click', () => closeBabata(true));
        returnToPortal?.addEventListener('click', () => closeBabata(false));
        document.addEventListener('keydown', event => {
            if (event.key === 'Escape' && !event.defaultPrevented && !intro?.open && !certificateDialog?.open) {
                closeBabata(true);
            }
        });
        babataDock.hidden = false;
    }

    // The companion reads the portfolio knowledge base in the browser.
    const aiQuestionInput = document.getElementById('ai-question-input');
    const aiQuestionForm = document.getElementById('ai-question-form');
    const aiQuestionSend = document.getElementById('ai-question-send');
    const status = document.getElementById('hud-text');

    if (!babataPanel || !aiChatLog || !aiQuestionInput || !aiQuestionForm || !aiQuestionSend || !status) return;

    const technologyIcons = new Map();
    const technologyIconSelector = 'img[data-tech-brand]';
    const replyIcons = document.getElementById('babata-technology-icons')?.content.querySelectorAll(technologyIconSelector) ?? [];
    const registeredIcons = [...document.querySelectorAll(technologyIconSelector), ...replyIcons];
    for (const icon of registeredIcons) {
        for (const name of icon.dataset.techBrand.split('|')) {
            technologyIcons.set(name.toLowerCase(), icon);
        }
    }
    const technologyNames = Array.from(technologyIcons.keys())
        .sort((left, right) => right.length - left.length)
        .map(name => name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
    const technologyPattern = technologyNames.length
        ? new RegExp(`(?<!\\w)(?:${technologyNames.join('|')})(?!\\w)`, 'gi')
        : null;

    function appendBrandedReply(bubble, text) {
        const displayedIcons = new Set();
        let offset = 0;

        for (const match of text.matchAll(technologyPattern)) {
            const icon = technologyIcons.get(match[0].toLowerCase());
            if (displayedIcons.has(icon.src)) continue;

            bubble.append(text.slice(offset, match.index));
            const label = document.createElement('span');
            label.className = 'technology-inline';
            const image = icon.cloneNode();
            image.removeAttribute('data-tech-brand');
            label.append(image, match[0]);
            bubble.append(label);

            displayedIcons.add(icon.src);
            offset = match.index + match[0].length;
        }
        bubble.append(text.slice(offset));
    }

    function appendMessage(text, role, sourceIds = []) {
        const bubble = document.createElement('div');
        bubble.className = `ai-bubble ${role === 'user' ? 'ai-bubble-user' : 'ai-bubble-bot'}`;
        if (/[\u0E00-\u0E7F]/.test(text)) bubble.lang = 'th';
        const speaker = document.createElement('span');
        speaker.className = 'visually-hidden';
        speaker.lang = 'en';
        speaker.textContent = role === 'bot' ? 'Bābātǎ: ' : 'You: ';
        bubble.append(speaker);
        if (role === 'bot' && technologyPattern) {
            appendBrandedReply(bubble, text);
        } else {
            bubble.append(text);
        }
        if (sourceIds.length) appendSources(bubble, sourceIds);
        aiChatLog.appendChild(bubble);
        aiChatLog.scrollTop = bubble.offsetHeight > aiChatLog.clientHeight
            ? bubble.getBoundingClientRect().top - aiChatLog.getBoundingClientRect().top + aiChatLog.scrollTop
            : aiChatLog.scrollHeight;
    }

    function appendTypingIndicator() {
        const bubble = document.createElement('div');
        bubble.className = 'ai-bubble ai-bubble-bot';
        bubble.classList.add('ai-bubble-typing');
        bubble.setAttribute('aria-hidden', 'true');
        bubble.innerHTML = '<span class="ai-typing"><span></span><span></span><span></span></span>';
        aiChatLog.appendChild(bubble);
        aiChatLog.scrollTop = aiChatLog.scrollHeight;
        return bubble;
    }

    const sourceLinks = {
        resume: ['Résumé PDF', document.getElementById('download-resume-btn')?.getAttribute('href')],
        home: ['Overview', '#home'],
        experience: ['Work experience', '#experience'],
        skills: ['Skills', '#skills'],
        projects: ['Projects', '#projects'],
        education: ['Education', '#education'],
        certificates: ['Certificates', '#certificates'],
        contact: ['Contact', '#contact'],
        portfolio: ['Portfolio', 'https://thanarat-int.github.io/'],
        github: ['GitHub', document.querySelector('#contact a[href*="github.com"]')?.getAttribute('href')],
        'ai-project-x': ['AI-ProjectX source', document.querySelector('[aria-labelledby="project-x-title"] .project-gate-link')?.getAttribute('href')],
        'ai-dict-x': ['AI-DictX', document.querySelector('[aria-labelledby="dict-x-title"] .project-gate-link')?.getAttribute('href')]
    };

    function appendSources(bubble, sourceIds) {
        const sources = document.createElement('div');
        sources.className = 'ai-sources';
        sources.lang = 'en';
        const heading = document.createElement('span');
        heading.className = 'visually-hidden';
        heading.textContent = 'Sources';
        sources.append(heading);
        for (const id of sourceIds) {
            const [label, href] = sourceLinks[id] ?? [];
            if (!href) continue;
            const link = document.createElement('a');
            link.textContent = label;
            link.href = href;
            if (href.startsWith('#')) {
                link.addEventListener('click', () => {
                    babataClose.click();
                    document.getElementById(href.slice(1))?.focus({ preventScroll: true });
                });
            } else {
                link.target = '_blank';
                link.rel = 'noopener noreferrer';
            }
            sources.append(link);
        }
        if (sources.querySelector('a')) bubble.append(sources);
    }

    const certificates = [...document.querySelectorAll('.certificate-card-caption')].map(caption => ({
        title: caption.querySelector('h3')?.textContent.trim(),
        issuer: caption.querySelector('p')?.textContent.trim()
    })).filter(certificate => certificate.title && certificate.issuer);
    const skills = [...document.querySelectorAll('#skills .skill-panel')].flatMap(panel => {
        const category = panel.querySelector('h3')?.textContent.trim();
        return [...panel.querySelectorAll('.skill-entries .technology-label > span')].map(label => ({
            name: label.textContent.trim(),
            category
        }));
    }).filter(skill => skill.name && skill.category);

let knowledgeStatus = 'loading';
    let portfolioKnowledge;

    function setChatSignal(signal) {
        babataPanel.dataset.signal = signal;
        const announcements = {
            loading: 'Loading portfolio information…',
            answering: 'Bābātǎ is responding…',
            limited: 'Portfolio information could not be loaded.'
        };
        status.textContent = announcements[signal] ?? '';
    }

    async function fetchKnowledgeFile(url, format) {
        const response = await fetch(url, { cache: 'no-cache' });
        if (!response.ok) throw new Error('Could not load ' + url);
        return format === 'json' ? response.json() : response.text();
    }

    async function loadPortfolioKnowledge() {
        try {
            const [{ createPortfolioKnowledge }, markdown, profile] = await Promise.all([
                import('./babata-knowledge.mjs?v=2'),
                fetchKnowledgeFile('data/knowledge.md', 'text'),
                fetchKnowledgeFile('data/profile.json', 'json').catch(() => null)
            ]);
            portfolioKnowledge = createPortfolioKnowledge(markdown, { profile, certificates, skills });
            knowledgeStatus = 'idle';
        } catch (error) {
            console.warn('Bābātǎ could not load portfolio information.', error);
            knowledgeStatus = 'limited';
        } finally {
            setChatSignal(knowledgeStatus);
            aiQuestionSend.disabled = false;
        }
    }

    aiQuestionForm.addEventListener('submit', event => {
        event.preventDefault();
        const question = aiQuestionInput.value.trim();
        if (!question || aiQuestionSend.disabled) return;

        aiQuestionSend.disabled = true;
        aiQuestionInput.value = '';
        aiQuestionInput.focus();
        appendMessage(question, 'user');
        const typingBubble = appendTypingIndicator();
        setChatSignal('answering');

        const answer = portfolioKnowledge?.answer(question) ?? {
            text: /[\u0E00-\u0E7F]/.test(question)
                ? 'ตอนนี้เปิดฐานข้อมูลไม่ได้ค่ะ ลองโหลดหน้าใหม่อีกครั้ง หรือตรวจสอบข้อมูลจากเรซูเม่ได้ค่ะ'
                : 'The portfolio knowledge could not be loaded. Reload the page to try again, or open the résumé.',
            sources: ['resume']
        };
        setTimeout(() => {
            typingBubble.remove();
            appendMessage(answer.text, 'bot', answer.sources);
            aiQuestionSend.disabled = false;
            setChatSignal(knowledgeStatus);
        }, reducedMotion.matches ? 0 : 450);
    });

    loadPortfolioKnowledge();
});
