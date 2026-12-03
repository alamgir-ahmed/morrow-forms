// Marketing landing page (shown when signed out).

import { icon } from "../icons.js";

export const brand = () => `<span class="brand-mark" aria-hidden="true">m</span><span>Morrow</span>`;

const PORTFOLIO_URL = "https://portfolio-sigma-one-2gn0jugkzy.vercel.app/";

export function landingView() {
  return `
  <div class="landing">
    <a class="skip-link" href="#main" data-action="skip">Skip to main content</a>
    <header class="topbar">
      <a class="brand" href="#">${brand()}</a>
      <nav class="navlinks" aria-label="Main">
        <a href="#how">How it works</a>
        <a href="#features">Features</a>
      </nav>
      <div class="nav-actions">
        <button type="button" class="btn btn-text" data-action="signin">Log in</button>
        <button type="button" class="btn btn-dark" data-action="start">Start for free ${icon("arrowUpRight", "icon icon-sm")}</button>
      </div>
    </header>

    <main id="main" tabindex="-1">
      <section class="hero" aria-labelledby="hero-title">
        <div>
          <p class="eyebrow">Forms for the work that matters</p>
          <h1 id="hero-title">Ask better.<br><em>Hear more.</em></h1>
          <p class="hero-copy">Make thoughtful forms that feel human, collect the details you need, and keep every answer close at hand.</p>
          <div class="hero-ctas">
            <button type="button" class="btn btn-dark" data-action="start">Make your first form ${icon("arrowUpRight", "icon icon-sm")}</button>
            <a class="btn btn-soft" href="#how">See how it works</a>
          </div>
          <p class="hero-note">No card, no fuss. This demo keeps everything in your browser.</p>
        </div>

        <div class="hero-art" aria-hidden="true">
          <div class="art-orbit"></div>
          <div class="tiny-sticker">${icon("spark", "icon icon-lg")}</div>
          <div class="art-card form-card">
            <div class="mini-label">A little introduction</div>
            <div class="mini-title">Let's make something good.</div>
            <div class="mini-caption">Your name</div>
            <div class="mini-input">Jamie Lee</div>
            <div class="mini-caption mini-caption-gap">What are you working on?</div>
            <div class="mini-input tall">A new idea we've been dreaming up…</div>
            <div class="mini-send">Send your answer &nbsp;→</div>
          </div>
          <div class="art-card floating-note">
            <div class="note-row"><span class="avatar">J</span> Jamie Lee <span class="note-dot">●</span></div>
            <div class="note-small">JUST NOW · PROJECT BRIEF</div>
            <div class="note-answer">“We’re ready to build something that feels like us.”</div>
          </div>
          <div class="art-card stats-card">
            <div class="stat-top"><span>Responses</span><span>this week</span></div>
            <div class="stat-number">24</div>
            <div class="sparkline"><i></i><i></i><i></i><i></i><i></i><i></i><i></i></div>
          </div>
        </div>
      </section>

      <div class="trusted">
        <span>Good questions make good work. Made for</span>
        <div class="logos"><span>independent studios</span><span>small teams</span><span>solo operators</span></div>
      </div>

      <section class="section" id="how" aria-labelledby="how-title">
        <div class="section-heading">
          <p class="eyebrow eyebrow-center">How it works</p>
          <h2 id="how-title">Create, share, review.</h2>
          <p>One calm loop from your first question to the answers you need.</p>
        </div>
        <ol class="steps">
          <li class="step"><span class="step-num">1</span><h3>Create a form</h3><p>Name it, add short, long, email or choice questions, and see a live preview as you type.</p></li>
          <li class="step"><span class="step-num">2</span><h3>Publish and share</h3><p>Publish when it's ready and copy one link. Drafts stay private until you do.</p></li>
          <li class="step"><span class="step-num">3</span><h3>Review the answers</h3><p>Read every response in one place, then download a spreadsheet-ready CSV.</p></li>
        </ol>
      </section>

      <section class="section" id="features" aria-labelledby="features-title">
        <div class="section-heading">
          <p class="eyebrow eyebrow-center">A simpler kind of builder</p>
          <h2 id="features-title">From blank page to<br>useful answers.</h2>
          <p>Everything you need to ask clearly, share simply, and make sense of what comes back.</p>
        </div>
        <div class="feature-grid">
          <article class="feature"><div class="feature-icon">${icon("forms")}</div><h3>Build in a breath</h3><p>Start with a question, add the fields you need, and shape the flow without getting lost in settings.</p></article>
          <article class="feature"><div class="feature-icon">${icon("link")}</div><h3>Share wherever</h3><p>Publish a clean, responsive form and send one simple link. Your form is ready for any screen.</p></article>
          <article class="feature"><div class="feature-icon">${icon("inbox")}</div><h3>Answers, together</h3><p>See every response in one place, with the details that help you follow up thoughtfully.</p></article>
        </div>
      </section>

      <section class="section" aria-labelledby="cta-title">
        <div class="cta-band">
          <div><h2 id="cta-title">Make space for better answers.</h2><p>Your next good question can start right here.</p></div>
          <button type="button" class="btn btn-dark" data-action="start">Create your first form ${icon("arrowUpRight", "icon icon-sm")}</button>
        </div>
      </section>
    </main>

    <footer class="footer">
      <a class="brand brand-sm" href="#">${brand()}</a>
      <p>Morrow is a portfolio concept by <a class="text-link" href="${PORTFOLIO_URL}">Alamgir Ahmed</a>. Forms and answers stay in your browser.</p>
      <p>© 2026 Morrow</p>
    </footer>
  </div>`;
}
