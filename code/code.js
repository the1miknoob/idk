'use strict';
const CodeBox = { make(el, { changed }) { const t = document.createElement('textarea'); el.append(t); t.oninput = () => changed(); return { set(s) { t.value = s; }, get: () => t.value, mark() {}, wrong() {}, tools() {}, freeze() {} }; } };
