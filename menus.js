"use strict";
(function () {
    "use strict";
    /* options: tabs, slider readouts, remembering settings */
    const screen = document.getElementById('options-screen');
    const tabs = screen.querySelectorAll('.tab');
    tabs.forEach(tab => tab.addEventListener('click', () => {
        tabs.forEach(t => t.classList.toggle('active', t === tab));
        screen.querySelectorAll('[data-panel]').forEach((p) => { p.hidden = p.dataset.panel !== tab.dataset.tab; });
    }));
    const KEY = 'mocean.options.v1';
    let saved = {};
    try {
        saved = JSON.parse(localStorage.getItem(KEY)) || {};
    }
    catch (err) { }
    function remember(id, prop, event) {
        const el = document.getElementById(id);
        const out = screen.querySelector('output[for="' + id + '"]');
        const show = () => { if (out)
            out.textContent = el.value + '%'; };
        if (id in saved) {
            el[prop] = saved[id];
            el.dispatchEvent(new Event(event));
        }
        show();
        el.addEventListener(event, () => {
            saved[id] = el[prop];
            show();
            try {
                localStorage.setItem(KEY, JSON.stringify(saved));
            }
            catch (err) { }
        });
    }
    remember('volume-slider', 'value', 'input');
    remember('brightness-slider', 'value', 'input');
})();
