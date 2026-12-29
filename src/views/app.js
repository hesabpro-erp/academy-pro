import { appShell, pageHead, card, table, kpi, badge, field, esc, icon, statBar } from '../ui.js';
import { pick } from '../i18n.js';
import { date, dec, money, num, plural, shownLine, statusKey } from '../format.js';

const td = (label, content, cls = '') => `<td data-label="${esc(label)}" class="${cls}">${content}</td>`;
const base = ({ t, lang, dir, user, path }) => ({ t, lang, dir, user, path });

export function dashboardPage({ t, lang, dir, user, path, kpis, series, top, enrolls, flash, error }) {
  const content = `
    <div class="page-head"><div></div><div class="page-actions">
      <a class="btn btn-outline btn-sm" href="/app/courses">${icon('book', 16)} ${esc(t('side.courses'))}</a>
      <a class="btn btn-sm" href="/app/courses/new">${icon('plus', 16)} ${esc(t('co.new'))}</a>
    </div></div>
    <div class="kpi-grid">
      ${kpi({ label: t('ov.kpi.courses'), value: num(kpis.courses), iconName: 'book' })}
      ${kpi({ label: t('ov.kpi.students'), value: num(kpis.students), iconName: 'users' })}
      ${kpi({ label: `${t('ov.kpi.revenue')} (${t('c.currency')})`, value: num(kpis.revenue), iconName: 'cash' })}
      ${kpi({ label: t('ov.kpi.enrollments'), value: num(kpis.enrollments), iconName: 'receipt' })}
      ${kpi({ label: t('ov.kpi.rating'), value: dec(kpis.rating), iconName: 'star' })}
    </div>
    <div class="grid-2 balanced">
      ${card({ title: t('ov.chart.title'), sub: t('ov.chart.note'), body: `<div class="card-body">${statBar(lang, series, t)}</div>` })}
      ${card({ title: t('ov.top'), body: `<div class="card-body top-list">
        ${top.map((c) => `<div class="top-row">
          <span class="top-name">${esc(pick(lang, c, 'title'))}</span>
          <span class="top-meta">${esc(plural(lang, c.students, 'co.col.students', t))} · ${esc(money(lang, c.revenue))}</span>
        </div>`).join('')}
      </div>` })}
    </div>
    ${card({ title: t('ov.recent'), actions: `<a class="btn btn-outline btn-sm" href="/app/enrollments">${esc(t('side.enrollments'))}</a>`,
      body: table({ t, head: [{ label: t('c.student') }, { label: t('c.course') }, { label: t('c.amount'), align: 'end' }, { label: t('c.progress') }, { label: t('c.status') }],
        rows: enrolls.map((e) => `<tr>
          ${td(t('c.student'), esc(pick(lang, e, 'student')))}
          ${td(t('c.course'), esc(pick(lang, e, 'title')))}
          ${td(t('c.amount'), esc(money(lang, e.amount)), 'ta-end')}
          ${td(t('c.progress'), `<div class="progress"><span style="width:${Math.min(100, e.progress)}%"></span></div><div class="cell-sub">${esc(String(e.progress))}%</div>`)}
          ${td(t('c.status'), badge(t, e.status))}
        </tr>`) }) })}`;
  return appShell({ ...base({ t, lang, dir, user, path }), title: t('ov.title'), subtitle: t('ov.sub'), content, flash, error, active: '/app' });
}

export function coursesPage({ t, lang, dir, user, path, rows, categories, cat, q, total, pagerHtml = '', flash, error }) {
  // A capped list says so: "60 of 95 courses" when the limit cuts the result
  // short, the plain total when the whole set fits.
  const countLine = shownLine(lang, rows.length, total, 'co.count', t);
  const content = `
    ${pageHead({ t, title: t('co.title'), sub: '', actions: `<a class="btn btn-sm" href="/app/courses/new">${icon('plus', 16)} ${esc(t('co.new'))}</a>` })}
    ${card({ title: t('co.title'), sub: countLine,
      actions: `<form class="searchbar" method="get" action="/app/courses">
        <input type="search" name="q" value="${esc(q)}" placeholder="${esc(t('co.search'))}" />
        <select name="cat">${[{ value: 0, label: t('c.all') }, ...categories.map((c) => ({ value: c.id, label: pick(lang, c, 'name') }))].map((o) => `<option value="${o.value}"${Number(o.value) === Number(cat) ? ' selected' : ''}>${esc(o.label)}</option>`).join('')}</select>
        <button class="btn btn-outline btn-sm" type="submit">${icon('filter', 15)} ${esc(t('c.filter'))}</button></form>`,
      body: table({ t, pager: pagerHtml,
        head: [{ label: t('c.course') }, { label: t('c.category') }, { label: t('c.teacher') }, { label: t('co.col.price'), align: 'end' }, { label: t('co.col.lessons'), align: 'end' }, { label: t('co.col.students'), align: 'end' }, { label: t('c.status') }, { label: t('c.actions'), align: 'end' }],
        rows: rows.map((c) => `<tr>
          ${td(t('c.course'), `<div class="cell-course">${c.photo ? `<img class="thumb" src="${esc(c.photo)}" alt="" loading="lazy" />` : ''}<span><span class="cell-strong">${esc(pick(lang, c, 'title'))}</span><div class="cell-sub">${esc(t('lv.' + c.level))}</div></span></div>`)}
          ${td(t('c.category'), esc(pick(lang, c, 'category')))}
          ${td(t('c.teacher'), esc(pick(lang, c, 'instructor')))}
          ${td(t('co.col.price'), esc(money(lang, c.price)), 'ta-end')}
          ${td(t('co.col.lessons'), esc(String(c.lessons)), 'ta-end')}
          ${td(t('co.col.students'), esc(String(c.students)), 'ta-end')}
          ${td(t('c.status'), badge(t, c.status))}
          ${td(t('c.actions'), `<div class="row-actions">
            <a class="btn btn-outline btn-sm" href="/app/course/${c.id}">${esc(t('co.detail'))}</a>
            <a class="btn btn-outline btn-sm btn-icon" href="/app/courses/${c.id}/delete" aria-label="${esc(t('c.delete'))}">${icon('trash', 15)}</a>
          </div>`, 'ta-end')}
        </tr>`) }) })}`;
  return appShell({ ...base({ t, lang, dir, user, path }), title: t('co.title'), subtitle: countLine, content, flash, error, active: '/app/courses' });
}

export function courseFormPage({ t, lang, dir, user, path, categories, instructors, values = {}, error }) {
  const levels = ['beginner', 'intermediate', 'advanced'].map((v) => ({ value: v, label: t('lv.' + v) }));
  const content = `
    ${pageHead({ t, title: t('co.form.title'), sub: t('co.form.sub'), actions: `<a class="btn btn-outline btn-sm" href="/app/courses">${icon('arrow', 15).replace('class="i"', 'class="i i-back"')} ${esc(t('c.back'))}</a>` })}
    ${card({ title: t('co.form.title'), body: `<div class="card-body"><form method="post" action="/app/courses">
      <div class="form-grid">
        ${field({ t, label: t('co.form.name'), name: 'title', value: values.title || '', required: true })}
        ${field({ t, label: t('co.form.name_en'), name: 'title_en', value: values.title_en || '', ltr: true, hint: t('co.form.name_en.hint') })}
        ${field({ t, label: t('co.form.cat'), name: 'category_id', value: values.category_id || (categories[0] && categories[0].id), options: categories.map((c) => ({ value: c.id, label: pick(lang, c, 'name') })) })}
        ${field({ t, label: t('co.form.instructor'), name: 'instructor_id', value: values.instructor_id || (instructors[0] && instructors[0].id), options: instructors.map((i) => ({ value: i.id, label: pick(lang, i, 'name') })) })}
        ${field({ t, label: t('co.form.price'), name: 'price', type: 'number', value: values.price || '', required: true, min: '0' })}
        ${field({ t, label: t('co.form.hours'), name: 'hours', type: 'number', value: values.hours || 12, required: true, min: '1' })}
        ${field({ t, label: t('co.form.level'), name: 'level', value: values.level || 'beginner', options: levels })}
        ${field({ t, label: t('co.form.photo'), name: 'photo', value: values.photo || '/img/c-code.jpg', options: [
          { value: '/img/c-code.jpg', label: t('ph.code') }, { value: '/img/c-design.jpg', label: t('ph.design') },
          { value: '/img/c-excel.jpg', label: t('ph.accounting') }, { value: '/img/c-marketing.jpg', label: t('ph.marketing') },
          { value: '/img/c-tablet.jpg', label: t('ph.business') }, { value: '/img/c-english.jpg', label: t('ph.languages') },
          { value: '/img/c-math.jpg', label: t('ph.math') }, { value: '/img/c-photo.jpg', label: t('ph.photo') },
          { value: '/img/c-data.jpg', label: t('ph.data') },
        ] })}
        <div class="span-2">${field({ t, label: t('co.form.desc'), name: 'description', textarea: true, value: values.description || '' })}</div>
      </div>
      <div class="form-actions"><button class="btn" type="submit">${icon('check', 16)} ${esc(t('c.save'))}</button><a class="btn btn-outline" href="/app/courses">${esc(t('c.cancel'))}</a></div>
    </form></div>` })}`;
  return appShell({ ...base({ t, lang, dir, user, path }), title: t('co.form.title'), content, error, active: '/app/courses' });
}

export function coursePage({ t, lang, dir, user, path, course, lessons, reviews, reviewTotal = 0 }) {
  const content = `
    ${pageHead({ t, title: pick(lang, course, 'title'), sub: `${pick(lang, course, 'category')} · ${pick(lang, course, 'instructor')}`,
      actions: `<a class="btn btn-outline btn-sm" href="/app/courses">${icon('arrow', 15).replace('class="i"', 'class="i i-back"')} ${esc(t('c.back'))}</a>
        <a class="btn btn-outline btn-sm" href="/app/courses/${course.id}/delete">${icon('trash', 15)} ${esc(t('c.delete'))}</a>` })}
    <div class="detail-grid">
      ${card({ title: t('co.detail.lessons'), body: table({ t,
        head: [{ label: '#', align: 'end' }, { label: t('c.lesson') }, { label: t('c.minutes'), align: 'end' }, { label: t('c.actions'), align: 'end' }],
        rows: lessons.map((l, i) => `<tr>
          ${td('#', esc(String(i + 1)), 'ta-end')}
          ${td(t('c.lesson'), `<span class="cell-strong">${esc(pick(lang, l, 'title'))}</span>`)}
          ${td(t('c.minutes'), esc(String(l.duration_min)), 'ta-end')}
          ${td(t('c.actions'), `<div class="row-actions"><a class="btn btn-outline btn-sm btn-icon" href="/app/lessons/${l.id}/delete" aria-label="${esc(t('c.delete'))}">${icon('trash', 15)}</a></div>`, 'ta-end')}
        </tr>`),
        empty: `<div class="empty">${icon('book', 22)}<p>${esc(t('c.none'))}</p></div>` }) })}
      ${card({ title: t('co.lesson.new'), body: `<div class="card-body"><form method="post" action="/app/course/${course.id}/lessons">
        ${field({ t, label: t('co.lesson.title'), name: 'title', required: true })}
        ${field({ t, label: t('co.lesson.duration'), name: 'duration', type: 'number', value: 15, min: '1' })}
        <div class="form-actions"><button class="btn" type="submit">${icon('plus', 16)} ${esc(t('co.lesson.new'))}</button></div>
      </form></div>` })}
    </div>
    <div class="grid-2 even">
      ${card({ title: t('co.detail.about'), body: `<div class="card-body">
        ${course.photo ? `<img class="course-hero" src="${esc(course.photo)}" alt="${esc(pick(lang, course, 'title'))}" />` : ''}
        <div class="meta-list">
        <div class="meta-row"><span>${esc(t('co.col.price'))}</span><b>${esc(money(lang, course.price))}</b></div>
        <div class="meta-row"><span>${esc(t('c.hours'))}</span><b>${esc(String(course.hours))}</b></div>
        <div class="meta-row"><span>${esc(t('c.level'))}</span><b>${esc(t('lv.' + course.level))}</b></div>
        <div class="meta-row"><span>${esc(t('co.col.students'))}</span><b>${esc(String(course.students))}</b></div>
        <div class="meta-row"><span>${esc(t('ov.kpi.rating'))}</span><b>${course.rating > 0 ? `${icon('star', 13)} ${esc(dec(course.rating))}` : esc(t('rv.new'))}</b></div>
      </div></div><p class="cell-sub" style="margin-top:12px">${esc(pick(lang, course, 'description'))}</p>` })}
      ${card({ title: t('co.detail.reviews'), sub: shownLine(lang, reviews.length, reviewTotal, 'n.reviews', t), body: reviews.length ? `<div class="card-body" style="display:grid;gap:12px">${reviews.map((r) => `<div><b>${esc(pick(lang, r, 'student'))}</b> <span class="svc-rate">${icon('star', 12)} ${esc(String(r.rating))}</span><p class="cell-sub">${esc(pick(lang, r, 'body'))}</p></div>`).join('')}</div>` : `<div class="empty">${icon('star', 22)}<p>${esc(t('rv.none'))}</p></div>` })}
    </div>`;
  return appShell({ ...base({ t, lang, dir, user, path }), title: t('co.detail'), content, active: '/app/courses' });
}

export function studentsPage({ t, lang, dir, user, path, rows, total = 0, pagerHtml = '', flash, error }) {
  const countLine = shownLine(lang, rows.length, total, 'n.students', t);
  const content = `${pageHead({ t, title: t('st2.title'), sub: t('st2.sub') })}
    ${card({ title: t('st2.title'), sub: countLine, body: table({ t, pager: pagerHtml,
      head: [{ label: t('c.student') }, { label: t('c.email') }, { label: t('c.city') }, { label: t('st2.col.courses'), align: 'end' }, { label: t('st2.col.spent'), align: 'end' }, { label: t('c.date') }],
      rows: rows.map((s) => `<tr>
        ${td(t('c.student'), `<span class="cell-strong">${esc(pick(lang, s, 'name'))}</span><div class="cell-sub" dir="ltr">${esc(s.phone)}</div>`)}
        ${td(t('c.email'), `<span dir="ltr">${esc(s.email)}</span>`)}
        ${td(t('c.city'), esc(pick(lang, s, 'city')))}
        ${td(t('st2.col.courses'), esc(String(s.courses)), 'ta-end')}
        ${td(t('st2.col.spent'), esc(money(lang, s.spent)), 'ta-end')}
        ${td(t('c.date'), esc(date(lang, s.joined_at)))}
      </tr>`),
      empty: `<div class="empty">${icon('users', 22)}<p>${esc(t('st2.none'))}</p></div>` }) })}`;
  return appShell({ ...base({ t, lang, dir, user, path }), title: t('st2.title'), subtitle: t('st2.sub'), content, flash, error, active: '/app/students' });
}

export function enrollmentsPage({ t, lang, dir, user, path, rows, total = 0, pagerHtml = '', flash, error }) {
  const countLine = shownLine(lang, rows.length, total, 'n.enrollments', t);
  const content = `${pageHead({ t, title: t('en.title'), sub: countLine })}
    ${card({ title: t('en.title'), sub: countLine, body: table({ t, pager: pagerHtml,
      head: [{ label: t('c.student') }, { label: t('c.course') }, { label: t('c.amount'), align: 'end' }, { label: t('c.progress') }, { label: t('c.status') }, { label: t('en.col.date') }],
      rows: rows.map((e) => `<tr>
        ${td(t('c.student'), esc(pick(lang, e, 'student')))}
        ${td(t('c.course'), esc(pick(lang, e, 'title')))}
        ${td(t('c.amount'), esc(money(lang, e.amount)), 'ta-end')}
        ${td(t('c.progress'), `${esc(String(e.progress))}%`)}
        ${td(t('c.status'), badge(t, e.status))}
        ${td(t('en.col.date'), esc(date(lang, e.created_at)))}
      </tr>`),
      empty: `<div class="empty">${icon('receipt', 22)}<p>${esc(t('en.none'))}</p></div>` }) })}`;
  return appShell({ ...base({ t, lang, dir, user, path }), title: t('en.title'), subtitle: t('en.sub'), content, flash, error, active: '/app/enrollments' });
}

export function instructorsPage({ t, lang, dir, user, path, rows, flash, error }) {
  const content = `${pageHead({ t, title: t('ins.title'), sub: t('ins.sub') })}
    ${card({ title: t('ins.title'), body: table({ t,
      head: [{ label: t('c.teacher') }, { label: t('c.title') }, { label: t('ins.col.rating') }, { label: t('ins.col.courses'), align: 'end' }, { label: t('ins.col.students'), align: 'end' }],
      rows: rows.map((i) => `<tr>
        ${td(t('c.teacher'), `<span class="cell-strong">${esc(pick(lang, i, 'name'))}</span>`)}
        ${td(t('c.title'), esc(pick(lang, i, 'title')))}
        ${td(t('ins.col.rating'), `<span class="svc-rate">${icon('star', 13)} ${esc(dec(i.rating))}</span>`)}
        ${td(t('ins.col.courses'), esc(String(i.courses)), 'ta-end')}
        ${td(t('ins.col.students'), esc(String(i.students)), 'ta-end')}
      </tr>`) }) })}`;
  return appShell({ ...base({ t, lang, dir, user, path }), title: t('ins.title'), subtitle: t('ins.sub'), content, flash, error, active: '/app/instructors' });
}

export function reviewsPage({ t, lang, dir, user, path, rows, avg, total = 0, pagerHtml = '', flash, error }) {
  const countLine = shownLine(lang, rows.length, total, 'n.reviews', t);
  const content = `${pageHead({ t, title: t('rv.title'), sub: countLine })}
    <div class="grid-2">
      ${card({ title: t('rv.title'), body: table({ t, pager: pagerHtml,
        head: [{ label: t('c.course') }, { label: t('c.student') }, { label: t('c.review') }, { label: t('c.date') }],
        rows: rows.map((r) => `<tr>
          ${td(t('c.course'), esc(pick(lang, r, 'title')))}
          ${td(t('c.student'), esc(pick(lang, r, 'student')))}
          ${td(t('c.review'), `<span class="svc-rate">${icon('star', 12)} ${esc(String(r.rating))}</span> ${esc(pick(lang, r, 'body'))}`)}
          ${td(t('c.date'), esc(date(lang, r.created_at)))}
        </tr>`),
        empty: `<div class="empty">${icon('star', 22)}<p>${esc(t('rv.none'))}</p></div>` }) })}
      ${card({ title: t('rv.avg'), body: `<div class="card-body meta-list"><div class="meta-row"><span>${esc(t('rv.avg'))}</span><b>${esc(dec(avg))}</b></div></div>` })}
    </div>`;
  return appShell({ ...base({ t, lang, dir, user, path }), title: t('rv.title'), subtitle: t('rv.sub'), content, flash, error, active: '/app/reviews' });
}

export function teamPage({ t, lang, dir, user, path, rows, flash, error }) {
  const content = `${pageHead({ t, title: t('team.title'), sub: '', actions: `<a class="btn btn-sm" href="/app/team/new">${icon('plus', 16)} ${esc(t('team.new'))}</a>` })}
    ${card({ title: t('team.title'), sub: t('team.sub'), body: table({ t,
      head: [{ label: t('c.name') }, { label: t('c.email') }, { label: t('c.role') }, { label: t('c.phone') }, { label: t('c.date') }, { label: t('c.actions'), align: 'end' }],
      rows: rows.map((u) => {
        const self = Number(u.id) === Number(user.id);
        return `<tr>
          ${td(t('c.name'), `<span class="cell-strong">${esc(pick(lang, u, 'name'))}</span>${self ? ` <span class="badge badge-info">${esc(t('team.you'))}</span>` : ''}<div class="cell-sub">${esc(pick(lang, u, 'job_title'))}</div>`)}
          ${td(t('c.email'), `<span dir="ltr">${esc(u.email)}</span>`)}
          ${td(t('c.role'), `<span class="badge ${u.role === 'admin' ? 'badge-info' : 'badge-muted'}">${esc(t('role.' + u.role))}</span>`)}
          ${td(t('c.phone'), `<span dir="ltr">${esc(u.phone || '—')}</span>`)}
          ${td(t('c.date'), esc(date(lang, u.created_at)))}
          ${td(t('c.actions'), self ? `<span class="cell-sub">${esc(t('team.you'))}</span>` : `<div class="row-actions"><a class="btn btn-outline btn-sm btn-icon" href="/app/team/${u.id}/delete" aria-label="${esc(t('c.delete'))}">${icon('trash', 15)}</a></div>`, 'ta-end')}
        </tr>`;
      }),
      empty: `<div class="empty">${icon('users', 22)}<p>${esc(t('c.none'))}</p></div>` }) })}`;
  return appShell({ ...base({ t, lang, dir, user, path }), title: t('team.title'), subtitle: t('team.sub'), content, flash, error, active: '/app/team' });
}

export function teamFormPage({ t, lang, dir, user, path, values = {}, error }) {
  const roles = [{ value: 'admin', label: t('role.admin') }, { value: 'staff', label: t('role.staff') }];
  const content = `${pageHead({ t, title: t('team.form.title'), sub: t('team.form.sub'), actions: `<a class="btn btn-outline btn-sm" href="/app/team">${icon('arrow', 15).replace('class="i"', 'class="i i-back"')} ${esc(t('c.back'))}</a>` })}
    ${card({ title: t('team.form.title'), body: `<div class="card-body"><form method="post" action="/app/team">
      <div class="form-grid">
        ${field({ t, label: t('team.form.name'), name: 'name', value: values.name || '', required: true })}
        ${field({ t, label: t('co.form.name_en'), name: 'name_en', value: values.name_en || '', ltr: true, hint: t('co.form.name_en.hint') })}
        ${field({ t, label: t('c.email'), name: 'email', type: 'email', value: values.email || '', required: true, ltr: true })}
        ${field({ t, label: t('team.form.password'), name: 'password', type: 'password', required: true, ltr: true, hint: t('team.form.password.hint') })}
        ${field({ t, label: t('team.form.role'), name: 'role', value: values.role || 'staff', options: roles })}
        ${field({ t, label: t('c.phone'), name: 'phone', value: values.phone || '', ltr: true })}
      </div>
      <div class="form-actions"><button class="btn" type="submit">${icon('check', 16)} ${esc(t('c.save'))}</button><a class="btn btn-outline" href="/app/team">${esc(t('c.cancel'))}</a></div>
    </form></div>` })}`;
  return appShell({ ...base({ t, lang, dir, user, path }), title: t('team.form.title'), content, error, active: '/app/team' });
}

export function settingsPage({ t, lang, dir, user, path, settings, kpis, flash, error }) {
  const content = `${pageHead({ t, title: t('set.title'), sub: t('set.sub') })}
    <div class="grid-2">
      ${card({ title: t('set.title'), body: `<div class="card-body"><form method="post" action="/app/settings">
        ${field({ t, label: t('set.name'), name: 'academy_name', value: settings.academy_name })}
        ${field({ t, label: t('set.phone'), name: 'support_phone', value: settings.support_phone, ltr: true })}
        ${field({ t, label: t('set.email'), name: 'support_email', value: settings.support_email, ltr: true })}
        <div class="form-actions"><button class="btn" type="submit">${icon('check', 16)} ${esc(t('c.save'))}</button></div>
      </form></div>` })}
      ${card({ title: t('ov.title'), body: `<div class="card-body meta-list">
        <div class="meta-row"><span>${esc(t('ov.kpi.courses'))}</span><b>${esc(num(kpis.courses))}</b></div>
        <div class="meta-row"><span>${esc(t('ov.kpi.students'))}</span><b>${esc(num(kpis.students))}</b></div>
        <div class="meta-row"><span>${esc(t('ov.kpi.revenue'))}</span><b>${esc(money(lang, kpis.revenue))}</b></div>
        <div class="meta-row"><span>${esc(t('ov.kpi.rating'))}</span><b>${esc(dec(kpis.rating))}</b></div>
      </div>` })}
    </div>`;
  return appShell({ ...base({ t, lang, dir, user, path }), title: t('set.title'), subtitle: t('set.sub'), content, flash, error, active: '/app/settings' });
}
