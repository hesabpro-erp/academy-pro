import { doc, esc, icon, brandLockup, langSwitch } from '../ui.js';
import { pick } from '../i18n.js';
import { dec, money, num, plural } from '../format.js';

function shell({ t, lang, dir, path, children, loggedIn, screen }) {
  const pageTitle = screen ? `${screen} · ${t('brand.name')}` : t('brand.name');
  return doc({ lang, dir, title: pageTitle, bodyClass: 'phone-page', body: `<div class="phone">
    <div class="phone-status"><span>9:41</span><span class="phone-sig"><i></i><i></i><i></i><i></i></span></div>
    <div class="phone-head">${brandLockup(lang, { size: 28 })}<span style="margin-inline-start:auto">${langSwitch(t, path)}</span></div>
    <div class="phone-body">${children}</div>
    <nav class="phone-tabs">${[['m.home', 'home'], ['m.courses', 'book'], ['m.lessons', 'layers'], ['m.profile', 'user']].map(([k, ic], i) => `<a class="phone-tab${i === 0 ? ' on' : ''}" href="${path}">${icon(ic, 18)}<span>${esc(t(k))}</span></a>`).join('')}</nav>
    <div class="phone-note">${esc(t('m.preview'))} · ${esc(loggedIn ? t('top.signed') : t('m.login'))}</div>
  </div>` });
}

export function teacherAppPage({ t, lang, dir, path, user, instructor, courses, stats, loggedIn }) {
  const children = `
    <div class="phone-hero">
      <h2>${esc(t('m.greeting'))}, ${esc(pick(lang, user, 'name').split(' ')[0])}</h2>
      <p>${esc(pick(lang, instructor, 'title'))}</p>
      <div class="amount">${esc(money(lang, stats.revenue))}</div>
      <p>${esc(t('m.revenue'))}</p>
    </div>
    <div class="phone-stats">
      <div class="phone-stat"><b>${esc(num(courses.length))}</b><span>${esc(t('m.courses'))}</span></div>
      <div class="phone-stat"><b>${esc(num(stats.students))}</b><span>${esc(t('m.students'))}</span></div>
      <div class="phone-stat"><b>${esc(dec(instructor.rating))}</b><span>${esc(t('ov.kpi.rating'))}</span></div>
    </div>
    <div>
      <div class="phone-sec-title"><span>${esc(t('m.myCourses'))}</span><a href="/app/courses">${esc(t('m.viewAll'))}</a></div>
      ${courses.slice(0, 4).map((c) => `<div class="phone-card">
        <span class="avatar">${icon('book', 15)}</span>
        <span style="flex:1"><b>${esc(pick(lang, c, 'title'))}</b><small>${esc(plural(lang, c.lessons, 'm.lessons', t))} · ${esc(t('lv.' + c.level))}</small></span>
        <span class="svc-price">${esc(money(lang, c.price))}</span>
      </div>`).join('')}
    </div>`;
  return shell({ t, lang, dir, path, children, loggedIn, screen: t('m.teacher') });
}

export function studentAppPage({ t, lang, dir, path, user, student, rows, loggedIn }) {
  const children = `
    <div class="phone-hero">
      <h2>${esc(t('m.greeting'))}, ${esc(pick(lang, user, 'name').split(' ')[0])}</h2>
      <p>${esc(t('login.role.student'))}${pick(lang, student, 'city') ? ' · ' + esc(pick(lang, student, 'city')) : ''}</p>
      <div class="amount">${esc(plural(lang, rows.length, 'm.courses', t))}</div>
      <p>${esc(t('m.myCourses'))}</p>
    </div>
    <div class="phone-stats">
      <div class="phone-stat"><b>${esc(String(rows.filter((r) => r.status === 'completed').length))}</b><span>${esc(t('st.completed'))}</span></div>
      <div class="phone-stat"><b>${esc(String(rows.length))}</b><span>${esc(t('m.courses'))}</span></div>
      <div class="phone-stat"><b>${esc(String(Math.round(rows.reduce((s, r) => s + r.progress, 0) / (rows.length || 1))))}%</b><span>${esc(t('m.progress'))}</span></div>
    </div>
    <div>
      <div class="phone-sec-title"><span>${esc(t('m.myCourses'))}</span></div>
      ${rows.length ? rows.slice(0, 4).map((r) => `<div class="phone-card">
        <span class="avatar">${icon('book', 15)}</span>
        <span style="flex:1"><b>${esc(pick(lang, r, 'title'))}</b><small>${esc(pick(lang, r, 'instructor'))} · ${esc(String(r.progress))}%</small></span>
        <span class="chip">${esc(t('m.continue'))}</span>
      </div>`).join('') : `<div class="phone-card"><span style="flex:1"><small>${esc(t('m.noCourses'))}</small></span></div>`}
    </div>`;
  return shell({ t, lang, dir, path, children, loggedIn, screen: t('m.student') });
}
