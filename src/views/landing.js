import { doc, esc, icon, catIcon, brandLockup, langSwitch } from '../ui.js';
import { getSetting, getSettingEn } from '../db.js';
import { pick } from '../i18n.js';
import { dayMonth, dec, money, num, plural } from '../format.js';

function nav({ t, lang, path }) {
  return `<header class="nav"><div class="nav-inner">
    <a href="/">${brandLockup(lang, { size: 34 })}</a>
    <nav class="nav-links">
      <a href="/">${esc(t('nav.home'))}</a><a href="/#courses">${esc(t('nav.courses'))}</a><a href="/#instructors">${esc(t('nav.instructors'))}</a>
    </nav>
    <div class="nav-actions">${langSwitch(t, path)}<a class="btn btn-sm" href="/login">${esc(t('nav.login'))}</a></div>
  </div></header>`;
}

function footer({ t, lang }) {
  const phone = lang === 'en' ? getSettingEn('support_phone') : getSetting('support_phone');
  const email = getSetting('support_email');
  const note = lang === 'en' ? getSettingEn('footer_note') : getSetting('footer_note');
  return `<footer class="footer"><div class="footer-inner">
    <div><a href="/">${brandLockup(lang, { size: 36, light: true, tag: true })}</a><p>${esc(t('brand.tagline'))}</p>
      <div class="footer-badges"><span>${icon('check', 14)} ${esc(t('home.proof.1'))}</span><span>${icon('check', 14)} ${esc(t('home.proof.2'))}</span></div></div>
    <div><h4>${esc(t('footer.platform'))}</h4><ul>
      <li><a href="/#courses">${esc(t('nav.courses'))}</a></li><li><a href="/#instructors">${esc(t('nav.instructors'))}</a></li>
      <li><a href="/login">${esc(t('nav.login'))}</a></li></ul></div>
    <div><h4>${esc(t('footer.support'))}</h4><ul>
      <li dir="ltr">${esc(phone)}</li><li dir="ltr">${esc(email)}</li><li>${esc(t('footer.help'))}</li></ul></div>
    <div><h4>${esc(t('footer.legal'))}</h4><ul><li>${esc(t('footer.terms'))}</li><li>${esc(t('footer.privacy'))}</li></ul></div>
  </div>
  <div class="footer-note"><span>© 2026 ${esc(t('brand.name'))} · ${esc(t('footer.rights'))}</span><span>${esc(note)}</span></div></footer>`;
}

export function landingPage({ t, lang, dir, path, kpis, series, courses, categories, instructors }) {
  const s12 = series.slice(-12);
  const max = Math.max(...s12.map((s) => s.orders), 1);
  const bars = `<div class="chart" aria-hidden="true">${s12.map((s) => `<div class="chart-col"><div class="chart-bar" style="height:${Math.max(8, Math.round((s.orders / max) * 100))}%"></div></div>`).join('')}</div>
      <div class="mini-axis"><span>${esc(dayMonth(lang, s12[0].day))}</span><span>${esc(dayMonth(lang, s12[Math.floor((s12.length - 1) / 2)].day))}</span><span>${esc(dayMonth(lang, s12[s12.length - 1].day))}</span></div>`;
  const body = `${nav({ t, lang, path })}
<main>
  <section class="hero"><div class="hero-inner">
    <div class="hero-copy">
      <h1>${esc(t('home.hero.title'))}</h1>
      <p class="lead">${esc(t('home.hero.sub'))}</p>
      <div class="hero-actions">
        <a class="btn btn-lg" href="#courses">${esc(t('home.hero.cta1'))}${icon('arrow', 17).replace('class="i"', 'class="i i-fwd"')}</a>
        <a class="btn btn-outline btn-lg" href="/login">${esc(t('home.hero.cta2'))}</a>
      </div>
      <div class="hero-proof">
        <span>${icon('check', 15)} ${esc(t('home.proof.1'))}</span>
        <span>${icon('check', 15)} ${esc(t('home.proof.2'))}</span>
        <span>${icon('check', 15)} ${esc(t('home.proof.3'))}</span>
      </div>
    </div>
    <div class="hero-panel">
      <div class="hero-panel-head"><h3>${esc(t('home.panel.title'))}</h3><span>${esc(t('home.panel.note'))}</span></div>
      <div class="mini-kpis">
        <div class="mini-kpi"><b>${esc(num(kpis.courses))}</b><span>${esc(t('home.kpi.courses'))}</span></div>
        <div class="mini-kpi"><b>${esc(num(kpis.students))}</b><span>${esc(t('home.kpi.students'))}</span></div>
        <div class="mini-kpi"><b>${esc(dec(kpis.rating))}</b><span>${esc(t('home.kpi.rating'))}</span></div>
      </div>
      ${bars}
    </div>
  </div></section>

  <section class="section" id="courses">
    <div class="section-head"><div><h2>${esc(t('home.courses.title'))}</h2><p>${esc(t('home.courses.sub'))}</p></div></div>
    <div class="svc-grid">
      ${courses.map((c) => `<article class="svc-card">
        <div class="svc-thumb">${c.photo ? `<img src="${esc(c.photo)}" alt="${esc(pick(lang, c, 'title'))}" loading="lazy" />` : catIcon(c.category_id, 26)}</div>
        <div class="svc-body">
          <h4>${esc(pick(lang, c, 'title'))}</h4>
          <span class="cell-sub">${esc(pick(lang, c, 'instructor'))} · ${esc(t('lv.' + c.level))}</span>
          <div class="svc-meta"><span class="svc-price">${c.price > 0 ? esc(money(lang, c.price)) : esc(t('c.all'))}</span><span class="svc-rate">${c.students > 0 || c.rating > 0 ? `${icon('star', 14)} ${esc(dec(c.rating))}` : esc(t('rv.new'))}</span></div>
        </div>
      </article>`).join('')}
    </div>
  </section>

  <section class="section alt">
    <div class="section-head"><div><h2>${esc(t('home.cats.title'))}</h2><p>${esc(t('home.cats.sub'))}</p></div></div>
    <div class="cat-grid">
      ${categories.map((c) => `<div class="cat-card"><span class="cat-ico">${icon(c.icon, 18)}</span><span><b>${esc(pick(lang, c, 'name'))}</b><small>${esc(plural(lang, courses.filter((x) => x.category_id === c.id).length, 'co.count', t))}</small></span></div>`).join('')}
    </div>
  </section>

  <section class="section">
    <div class="section-head"><div><h2>${esc(t('home.how.title'))}</h2><p>${esc(t('home.how.sub'))}</p></div></div>
    <div class="feature-grid">
      ${[['book', 1], ['wallet', 2], ['layers', 3], ['check', 4]].map(([ic, n]) => `<div class="feature"><div class="ico">${icon(ic, 21)}</div><h3>${esc(t(`home.how.${n}.t`))}</h3><p>${esc(t(`home.how.${n}.d`))}</p></div>`).join('')}
    </div>
  </section>

  <section class="section alt" id="instructors">
    <div class="section-head"><div><h2>${esc(t('home.instructors.title'))}</h2><p>${esc(t('home.instructors.sub'))}</p></div></div>
    <div class="two-col">
      <div class="list-card"><h3>${esc(t('home.instructors.title'))}</h3>
        ${instructors.map((i) => `<div class="row-item">
          <span class="avatar">${esc(pick(lang, i, 'name').charAt(0))}</span>
          <span><b>${esc(pick(lang, i, 'name'))}</b><small>${esc(pick(lang, i, 'title'))}</small></span>
          <span class="right"><b>${icon('star', 13)} ${esc(dec(i.rating))}</b><small>${esc(num(i.students))} ${esc(t('m.students'))}</small></span>
        </div>`).join('')}
      </div>
      <div class="list-card"><h3>${esc(t('home.how.title'))}</h3>
        <div class="meta-list">
          <div class="meta-row"><span>${esc(t('home.kpi.courses'))}</span><b>${esc(num(kpis.courses))}</b></div>
          <div class="meta-row"><span>${esc(t('home.kpi.students'))}</span><b>${esc(num(kpis.students))}</b></div>
          <div class="meta-row"><span>${esc(t('ov.kpi.revenue'))}</span><b>${esc(money(lang, kpis.revenue))}</b></div>
        </div>
      </div>
    </div>
  </section>

  <section class="cta-band"><div class="cta-inner">
    <div><h2>${esc(t('home.cta.title'))}</h2><p>${esc(t('home.cta.sub'))}</p></div>
    <div class="cta-actions"><a class="btn btn-lg" href="/login">${esc(t('home.cta.btn'))}</a></div>
  </div></section>
</main>
${footer({ t, lang })}`;
  return doc({ lang, dir, title: `${t('brand.name')} · ${t('brand.tag')}`, description: t('brand.tagline'), body });
}
