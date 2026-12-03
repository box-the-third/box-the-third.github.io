/** localStorage key: set once the vault intro has opened (or been skipped). */
export const VAULT_SEEN = "intro:vault";

/** localStorage key: fastest vault crack, in seconds. */
export const VAULT_BEST = "intro:vault-best";

/**
 * Inlined in <head> order before paint. First visit to the home page gets the vault;
 * everyone else, and anyone who prefers reduced motion, gets the quick loader.
 * Arriving on a section link (/#work) or an OAuth redirect also skips it.
 */
export const introScript = `(function(){try{var d=document.documentElement,l=location;if(l.search.indexOf('intro=vault')>-1||(l.pathname==='/'&&!l.hash&&!l.search.match(/[?&]code=/)&&!localStorage.getItem('${VAULT_SEEN}')&&!matchMedia('(prefers-reduced-motion: reduce)').matches))d.setAttribute('data-intro','vault');}catch(e){}})();`;
