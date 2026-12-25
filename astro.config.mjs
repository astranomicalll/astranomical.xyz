import { defineConfig } from 'astro/config';

// The front page is public/index.html: the MCU draft game, one self-contained file.
// Earlier versions of the site live under /archive/. Old addresses are sent there.
const archived = ['36', '76', '81', '83'];

export default defineConfig({
  site: 'https://astranomical.xyz',
  redirects: Object.fromEntries(
    archived.map((no) => [`/cue/${no}`, `/archive/genius-society/cue/${no}/`]),
  ),
  // Static output. GitHub Pages serves the built dist/ via the deploy workflow;
  // public/CNAME rides along so the custom domain survives every build.
});
