import { useEffect, useState } from 'react'
import { Clock, Users } from '@phosphor-icons/react'
import { dicts, getList, getText, loadLang, saveLang, type Lang } from './i18n'
import { CookieBar, Faq, FinalCta, Header, LegalDialog, LeadForm, Pricing, SiteFooter, useLead } from './Shared'

type Period = { time: string; subject: string; teacher: string; state: string }
type Att = { label: string; value: string; tone: string }
type Item = { title: string; text: string }
type Step = { title: string; text: string }
type Quote = { quote: string; name: string; role: string; avatar: string }
type Stat = { value: string; label: string }

const KEY = '076-lang'
const COOKIE = '076-cookie'

export default function App() {
  const [lang, setLang] = useState<Lang>(() => loadLang(KEY))
  const dict = dicts[lang]
  const t = (k: string) => getText(dict, k)
  const list = <T,>(k: string) => getList<T>(dict, k)
  const lead = useLead(t)
  const [legal, setLegal] = useState<'' | 'privacy' | 'terms'>('')
  const [cookieOpen, setCookieOpen] = useState(() => { try { return !localStorage.getItem(COOKIE) } catch { return true } })
  useEffect(() => {
    document.documentElement.lang = lang
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr'
    saveLang(KEY, lang)
  }, [lang])
  function closeCookie(c: string) { try { localStorage.setItem(COOKIE, c) } catch { /* ignore */ } setCookieOpen(false) }

  const periods = list<Period>('day.periods')
  const attendance = list<Att>('day.attendance')
  const problems = list<Item>('problem.items')
  const features = list<Item>('features.items')
  const steps = list<Step>('steps.items')
  const stats = list<Stat>('stats.items')
  const quotes = list<Quote>('social.items')
  const nav = [
    { href: '#day', label: t('nav.product') },
    { href: '#features', label: t('nav.features') },
    { href: '#how', label: t('nav.how') },
    { href: '#pricing', label: t('nav.pricing') },
    { href: '#faq', label: t('nav.faq') },
  ]
  const tone: Record<string, string> = { ok: 'text-emerald-700', warn: 'text-amber-600', bad: 'text-rose-600' }

  return (
    <div id="top" className="min-h-screen bg-paper text-ink">
      <Header t={t} list={list} lang={lang} setLang={setLang} brand="Chalk" nav={nav} />
      <main>
        <section className="mx-auto max-w-6xl px-5 pt-14 text-center lg:pt-20">
          <p className="mono inline-block rounded-full border border-line bg-panel px-3 py-1 text-muted">{t('hero.eyebrow')}</p>
          <h1 className="mx-auto mt-5 max-w-3xl text-4xl font-bold leading-[1.05] sm:text-5xl lg:text-6xl">{t('hero.title')}</h1>
          <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-muted sm:text-lg">{t('hero.subtitle')}</p>
          <div className="mx-auto mt-8 max-w-lg"><LeadForm t={t} list={list} email={lead.email} setEmail={lead.setEmail} error={lead.error} sent={lead.sent} submit={lead.submit} id="email-hero" label={t('form.button')} /></div>
          <p className="mono mt-3 text-muted">{t('hero.proof')}</p>
          <div className="mt-10 grid grid-cols-3 gap-3">
            {['hero-class.jpg', 'students.jpg', 'lecture.jpg'].map((p, i) => (
              <img key={p} src={`/photos/${p}`} alt={i === 0 ? t('hero.photoAlt') : ''} className={`w-full rounded-[var(--radius)] object-cover ${i === 1 ? 'h-56 sm:h-72' : 'h-44 sm:h-56'}`} loading="lazy" />
            ))}
          </div>
          <p className="mono mt-3 text-muted">{t('hero.caption')} · {t('hero.trust')}</p>
        </section>

        <section id="day" className="mx-auto max-w-6xl px-5 py-16">
          <div className="grid gap-6 lg:grid-cols-[1.4fr_0.6fr]">
            <div className="rounded-[var(--radius)] border border-line bg-white p-6 shadow-[0_20px_50px_-40px_rgba(22,24,43,0.6)]">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="mono text-accent">{t('day.label')}</p>
                  <p className="mt-1 text-sm text-muted">{t('day.teacher')} · {t('day.room')}</p>
                </div>
                <Clock size={20} className="text-muted" />
              </div>
              <ul className="mt-5 divide-y divide-line">
                {periods.map((p) => (
                  <li key={p.time} className="flex items-center gap-4 py-2.5">
                    <span className="w-14 text-sm tabular-nums text-muted">{p.time}</span>
                    <span className={`h-8 w-1 rounded-full ${p.state === 'now' ? 'bg-accent' : p.state === 'done' ? 'bg-emerald-400' : 'bg-line'}`} />
                    <span className="flex-1 font-medium">{p.subject}</span>
                    <span className="text-sm text-muted">{p.teacher}</span>
                    <span className={`mono ${p.state === 'now' ? 'text-accent' : 'text-muted'}`}>{t(`day.states.${p.state}`)}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="rounded-[var(--radius)] border border-line bg-panel p-6">
              <div className="flex items-center gap-2">
                <Users size={18} className="text-accent" />
                <p className="mono text-accent">{t('day.attendanceTitle')}</p>
              </div>
              <div className="mt-4 space-y-3">
                {attendance.map((a) => (
                  <div key={a.label} className="flex items-baseline justify-between border-b border-line pb-2">
                    <span className="text-sm text-muted">{a.label}</span>
                    <span className={`text-2xl font-semibold ${tone[a.tone]}`}>{a.value}</span>
                  </div>
                ))}
              </div>
              <p className="mt-4 rounded-[var(--radius)] bg-white px-3 py-2 text-xs text-ink/80">{t('day.alert')}</p>
            </div>
          </div>
        </section>

        <section className="bg-panel py-16">
          <div className="mx-auto max-w-6xl px-5">
            <p className="mono text-accent">{t('problem.eyebrow')}</p>
            <h2 className="mt-3 max-w-2xl text-3xl font-bold sm:text-4xl">{t('problem.title')}</h2>
            <p className="mt-3 max-w-2xl text-muted">{t('problem.text')}</p>
            <div className="mt-10 grid gap-6 md:grid-cols-3">
              {problems.map((p, i) => (
                <div key={p.title} className="rounded-[var(--radius)] border border-line bg-white p-5">
                  <span className="mono text-accent">0{i + 1}</span>
                  <h3 className="mt-2 text-lg font-semibold">{p.title}</h3>
                  <p className="mt-1 text-sm leading-relaxed text-muted">{p.text}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
        <section id="features" className="mx-auto max-w-6xl px-5 py-16">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="max-w-xl">
              <p className="mono text-accent">{t('features.eyebrow')}</p>
              <h2 className="mt-3 text-3xl font-bold sm:text-4xl">{t('features.title')}</h2>
            </div>
            <img src="/photos/classroom.jpg" alt="" className="h-28 w-44 rounded-[var(--radius)] object-cover" loading="lazy" />
          </div>
          <div className="mt-9 grid gap-5 sm:grid-cols-2">
            {features.map((f) => (
              <article key={f.title} className="rounded-[var(--radius)] border border-line bg-white p-6">
                <h3 className="text-lg font-semibold">{f.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted">{f.text}</p>
              </article>
            ))}
          </div>
        </section>

        <section id="how" className="mx-auto max-w-6xl px-5 pb-16">
          <p className="mono text-accent">{t('steps.eyebrow')}</p>
          <h2 className="mt-3 max-w-xl text-3xl font-bold sm:text-4xl">{t('steps.title')}</h2>
          <ol className="mt-8 space-y-4">
            {steps.map((s, i) => (
              <li key={s.title} className="flex flex-col gap-4 rounded-[var(--radius)] border border-line bg-white p-5 sm:flex-row sm:items-center">
                <span className="grid size-10 shrink-0 place-items-center rounded-full bg-accent text-sm font-semibold text-onaccent">{i + 1}</span>
                <div className="flex-1">
                  <h3 className="text-lg font-semibold">{s.title}</h3>
                  <p className="mt-1 text-sm text-muted">{s.text}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>

        <section className="bg-[#ffd447] py-12">
          <div className="mx-auto grid max-w-6xl gap-8 px-5 sm:grid-cols-3">
            {stats.map((s) => (
              <div key={s.label}>
                <p className="text-4xl font-bold text-ink">{s.value}</p>
                <p className="mt-1 text-sm text-ink/75">{s.label}</p>
              </div>
            ))}
          </div>
          <p className="mono mx-auto mt-6 max-w-6xl px-5 text-ink/60">{t('stats.note')}</p>
        </section>

        <section className="mx-auto max-w-6xl px-5 py-16">
          <p className="mono text-accent">{t('social.eyebrow')}</p>
          <h2 className="mt-3 max-w-xl text-3xl font-bold sm:text-4xl">{t('social.title')}</h2>
          <div className="mt-9 grid gap-5 md:grid-cols-2">
            {quotes.map((q) => (
              <figure key={q.name} className="rounded-[var(--radius)] bg-panel p-6">
                <blockquote className="text-base leading-relaxed">“{q.quote}”</blockquote>
                <figcaption className="mt-4 flex items-center gap-3 border-t border-line pt-4">
                  <img src={`/photos/${q.avatar}`} alt="" className="size-10 rounded-full object-cover" loading="lazy" />
                  <div>
                    <p className="text-sm font-semibold">{q.name}</p>
                    <p className="text-xs text-muted">{q.role}</p>
                  </div>
                </figcaption>
              </figure>
            ))}
          </div>
        </section>
        <Pricing t={t} list={list} />
        <Faq t={t} list={list} />
        <FinalCta t={t} list={list} lead={lead} photo="cta-office.jpg" />
      </main>
      <SiteFooter t={t} list={list} brand="Chalk" onLegal={setLegal} />
      <LegalDialog t={t} list={list} legal={legal} onClose={() => setLegal('')} />
      {cookieOpen && <CookieBar t={t} list={list} onClose={closeCookie} />}
    </div>
  )
}
