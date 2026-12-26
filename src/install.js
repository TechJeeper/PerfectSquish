// Putting the game on a phone's home screen: the header button, and one message on the title screen.
// The message comes back until it is dismissed, then never again. Its key is separate, so resetting the shop keeps it away.
const $ = i => document.getElementById(i), KEY = 'perfect-squish-app';
const seen = () => { try { return !!localStorage.getItem(KEY); } catch { return true; } };
const N = navigator, UA = N.userAgent, IOS = /iPhone|iPad|iPod/.test(UA) || /Macintosh/.test(UA) && N.maxTouchPoints > 1;
const PHONE = matchMedia('(pointer: coarse)').matches && (IOS || /Android/.test(UA));
const APP = () => N.standalone === true || ['standalone', 'fullscreen', 'minimal-ui'].some(m => matchMedia(`(display-mode: ${m})`).matches);
const INAPP = /; wv\)|FBAN|FBAV|FB_IAB|Instagram|TikTok|musical_ly|BytedanceWebview|Snapchat|Line\/|Twitter|Reddit|Discord|Pinterest|LinkedInApp/i.test(UA); // these cannot install anything
let game = null, offer = null;
// Listen from the first moment: the browser can make its offer while the workshop is still loading.
addEventListener('beforeinstallprompt', e => { e.preventDefault(); offer = e; game?.canInstall(); });
addEventListener('appinstalled', () => { offer = null; game?.appTipNo(); if (game) { $('bInstall').hidden = true; game.toast('Installed. It works offline now.'); } });

const share = '<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 15V3M8 6.5 12 3l4 3.5M7 10H5v11h14V10h-2"/></svg>';

export const Install = {
  installs() { game = this; if (offer) this.canInstall(); else this.appTip(); },
  canInstall() { $('bInstall').hidden = false; this.appTip(); },
  install() { const o = offer; if (!o) return; offer = null; $('bInstall').hidden = true; this.appTipNo(); o.prompt(); }, // an offer works once; the browser may make another later
  appTip() {
    const e = $('app'); if (this.state !== 'menu' || !PHONE || INAPP || APP() || seen()) { e.hidden = true; return; }
    const how = offer ? 'Full screen, and it works offline.' : IOS ? `Tap ${share} Share, then <b>Add to Home Screen</b>.` : /Firefox/.test(UA) ? 'Open the browser menu, then tap <b>Add to Home screen</b>.' : '';
    if (!how) { e.hidden = true; return; }
    e.innerHTML = `<p><strong>Play it like an app</strong><span>${how}</span></p>${offer ? '<button class="go" data-a="install">Install</button><button class="x" data-a="apptipno" aria-label="Dismiss">&times;</button>' : '<button class="go" data-a="apptipno">Got it</button>'}`; e.hidden = false;
  },
  appTipNo() { try { localStorage.setItem(KEY, '1'); } catch { } const e = $('app'); if (e) e.hidden = true; },
};
