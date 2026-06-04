/**
 * 정적 웹 빌드 스크립트 (Capacitor 용).
 *
 * Flask 템플릿/정적 파일을 서버 없이 동작하는 정적 사이트(www/)로 변환한다.
 *   - app/templates/index.html  -> www/index.html  ({{ url_for(...) }} 를 상대경로로 치환)
 *   - app/static/css/*          -> www/css/*
 *   - app/static/js/*           -> www/js/*
 *
 * 실행: node build-www.js  (또는 npm run build:www)
 */
const fs = require("fs");
const path = require("path");

const ROOT = __dirname;
const SRC_STATIC = path.join(ROOT, "app", "static");
const SRC_TEMPLATE = path.join(ROOT, "app", "templates", "index.html");
const OUT = path.join(ROOT, "www");

function rmrf(target) {
    if (fs.existsSync(target)) {
        fs.rmSync(target, { recursive: true, force: true });
    }
}

function copyDir(src, dest) {
    fs.mkdirSync(dest, { recursive: true });
    for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
        const s = path.join(src, entry.name);
        const d = path.join(dest, entry.name);
        if (entry.isDirectory()) {
            copyDir(s, d);
        } else {
            fs.copyFileSync(s, d);
        }
    }
}

// {{ url_for('static', filename='css/style.css') }} -> css/style.css
function transformTemplate(html) {
    return html.replace(
        /\{\{\s*url_for\(\s*['"]static['"]\s*,\s*filename\s*=\s*['"]([^'"]+)['"]\s*\)\s*\}\}/g,
        "$1"
    );
}

rmrf(OUT);
fs.mkdirSync(OUT, { recursive: true });

// css / js 복사 (app/static 하위 폴더를 www 루트로)
for (const sub of ["css", "js"]) {
    const src = path.join(SRC_STATIC, sub);
    if (fs.existsSync(src)) {
        copyDir(src, path.join(OUT, sub));
    }
}

// index.html 변환
const rawHtml = fs.readFileSync(SRC_TEMPLATE, "utf8");
fs.writeFileSync(path.join(OUT, "index.html"), transformTemplate(rawHtml), "utf8");

console.log("[build-www] 완료 -> " + OUT);
