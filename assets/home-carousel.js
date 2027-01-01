(() => {
    'use strict';

    // FEATURED CONTENT: update the 11-character ID to switch the YouTube feature.
    const FEATURED_YOUTUBE = '9brVRKPdI6Y';
    const SEEN_KEY = 'adoris-dominion-intro-v11-seen';
    const carousel = document.getElementById('featured');
    const slides = [...carousel.querySelectorAll('.feature-slide')];
    const shell = document.getElementById('teaser-shell');
    const video = document.getElementById('teaser');
    const controls = document.getElementById('feature-controls');
    const meta = document.getElementById('feature-meta');
    const label = document.getElementById('feature-label');
    const dots = document.getElementById('feature-dots');
    const replay = document.getElementById('replay');
    const sound = document.getElementById('sound');
    const skip = document.getElementById('skip');
    const playIntro = document.getElementById('play-intro');
    const youtubeFrame = document.getElementById('youtube-frame');
    const youtubeWatch = document.getElementById('youtube-watch');
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const background = [...document.querySelectorAll('header, nav, main > .wrap, footer')];
    let index = 0;
    let stage = 'idle';
    let fallbackTimer;
    let pausedGuard;
    let introWatchdog;
    let previousOverflow = '';
    let seen = false;
    try { seen = sessionStorage.getItem(SEEN_KEY) === '1'; } catch (_) {}
    const setSeen = () => { try { sessionStorage.setItem(SEEN_KEY, '1'); } catch (_) {} };

    // Register all slides dynamically; add a new slide above with a data-label to add a dot.
    slides.forEach((slide, i) => {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'feature-dot';
        button.setAttribute('aria-label', 'Show ' + slide.dataset.label);
        button.addEventListener('click', () => showSlide(i));
        dots.appendChild(button);
    });

    function showSlide(next) {
        if (stage !== 'idle') return;
        index = (next + slides.length) % slides.length;
        if (index !== 0) video.pause();
        if (slides[index].id !== 'slide-youtube') youtubeFrame.replaceChildren();
        slides.forEach((slide, i) => { slide.hidden = i !== index; });
        [...dots.children].forEach((dot, i) => dot.setAttribute('aria-current', String(i === index)));
        label.textContent = slides[index].dataset.label;
        if (slides[index].id === 'slide-youtube' && !youtubeFrame.firstChild) {
            const id = FEATURED_YOUTUBE.trim();
            if (/^[\w-]{11}$/.test(id)) {
                const iframe = document.createElement('iframe');
                iframe.src = 'https://www.youtube-nocookie.com/embed/' + id + '?rel=0';
                iframe.title = 'Featured YouTube video from Adoriorrttv';
                iframe.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share';
                iframe.allowFullscreen = true;
                iframe.referrerPolicy = 'strict-origin-when-cross-origin';
                youtubeFrame.appendChild(iframe);
                youtubeWatch.href = 'https://www.youtube.com/watch?v=' + id;
            } else {
                const link = document.createElement('a');
                link.href = 'https://www.youtube.com/@Adoriorr';
                link.textContent = "Explore Adori's YouTube channel";
                youtubeFrame.appendChild(link);
            }
        }
    }
    document.getElementById('previous-feature').addEventListener('click', () => showSlide(index - 1));
    document.getElementById('next-feature').addEventListener('click', () => showSlide(index + 1));
    carousel.addEventListener('keydown', event => {
        if (stage !== 'idle' || event.target.closest('video, iframe, input, textarea')) return;
        if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
            event.preventDefault();
            showSlide(index + (event.key === 'ArrowRight' ? 1 : -1));
        }
    });

    function setSound(enabled) {
        video.muted = !enabled;
        sound.textContent = enabled ? 'Mute' : 'Sound on';
        sound.setAttribute('aria-pressed', String(enabled));
    }

    function restoreDocked() {
        clearTimeout(fallbackTimer);
        clearTimeout(pausedGuard);
        clearTimeout(introWatchdog);
        stage = 'idle';
        shell.classList.remove('is-intro', 'is-docking');
        ['top', 'left', 'width', 'height'].forEach(property => shell.style.removeProperty(property));
        shell.removeAttribute('role');
        shell.removeAttribute('aria-modal');
        shell.removeAttribute('aria-label');
        document.body.classList.remove('intro-active');
        document.body.style.overflow = previousOverflow;
        background.forEach(el => { el.inert = false; });
        video.poster = "assets/teaser-poster.jpg";
        video.controls = true;
        controls.hidden = false;
        meta.hidden = false;
        replay.hidden = false;
        showSlide(0);
        replay.focus({preventScroll: true});
    }

    function finishIntro(skipped = false) {
        if (stage !== 'playing') return;
        stage = 'docking';
        clearTimeout(pausedGuard);
        clearTimeout(introWatchdog);
        setSeen();
        video.pause();
        if (skipped && Number.isFinite(video.duration)) {
            video.currentTime = Math.max(0, video.duration - 0.12);
        }
        const target = slides[0].getBoundingClientRect();
        const open = shell.getBoundingClientRect();
        shell.style.top = open.top + 'px';
        shell.style.left = open.left + 'px';
        shell.style.width = open.width + 'px';
        shell.style.height = open.height + 'px';
        shell.classList.add('is-docking');
        shell.classList.remove('is-intro');
        if (reduceMotion.matches) { restoreDocked(); return; }
        // Commit the existing full-screen geometry, then animate down to its real slide.
        shell.getBoundingClientRect();
        requestAnimationFrame(() => {
            shell.style.top = target.top + 'px';
            shell.style.left = target.left + 'px';
            shell.style.width = target.width + 'px';
            shell.style.height = target.height + 'px';
        });
        fallbackTimer = setTimeout(restoreDocked, 1100);
    }
    video.addEventListener('ended', () => {
        if (stage === 'playing') finishIntro();
        else replay.hidden = false;
    });
    video.addEventListener('error', () => {
        if (stage === 'playing') finishIntro(true);
    });
    video.addEventListener('playing', () => {
        playIntro.hidden = true;
        if (stage === 'idle') replay.hidden = true;
    });
    video.addEventListener('pause', () => {
        if (stage === 'idle') replay.hidden = false;
    });
    // A stalled or blocked autoplay must never trap a visitor behind the intro.
    video.addEventListener('waiting', () => {
        if (stage === 'playing') {
            clearTimeout(pausedGuard);
            pausedGuard = setTimeout(() => { if (stage === 'playing' && video.readyState < 3) playIntro.hidden = false; }, 2500);
        }
    });
    skip.addEventListener('click', () => finishIntro(true));
    sound.addEventListener('click', () => {
        setSound(video.muted);
        video.play().catch(() => { if (stage === 'playing') playIntro.hidden = false; });
    });
    playIntro.addEventListener('click', () => {
        setSound(true);
        video.play().then(() => { playIntro.hidden = true; }).catch(() => { playIntro.hidden = false; });
    });
    replay.addEventListener('click', () => {
        video.currentTime = 0;
        setSound(true);
        video.play().catch(() => { replay.hidden = false; });
    });
    document.addEventListener('keydown', event => {
        if (stage !== 'playing') return;
        if (event.key === 'Escape') { event.preventDefault(); finishIntro(true); }
        else if (event.key === 'Tab') {
            const active = [sound, skip, playIntro].filter(button => !button.hidden);
            const i = active.indexOf(document.activeElement);
            event.preventDefault();
            active[(i + (event.shiftKey ? -1 + active.length : 1)) % active.length].focus();
        }
    });
    function startIntro() {
        stage = 'playing';
        previousOverflow = document.body.style.overflow;
        document.body.classList.add('intro-active');
        document.body.style.overflow = 'hidden';
        background.forEach(el => { el.inert = true; });
        window.scrollTo(0, 0);
        shell.classList.add('is-intro');
        shell.setAttribute('role', 'dialog');
        shell.setAttribute('aria-modal', 'true');
        shell.setAttribute('aria-label', 'Cinematic introduction');
        video.controls = false;
        video.removeAttribute("poster"); // Do not spoil the ending while the intro loads.
        setSound(false);
        skip.focus({preventScroll: true});
        video.play().catch(() => { if (stage === 'playing') playIntro.hidden = false; });
        introWatchdog = setTimeout(() => { if (stage === 'playing') finishIntro(true); }, 60000);
    }
    showSlide(0);
    if (!seen && !reduceMotion.matches && !location.hash) {
        startIntro();
    } else {
        controls.hidden = false;
        meta.hidden = false;
        replay.hidden = false;
        showSlide(1);
    }
})();
