export const KEY = "sidebar";
export const COLLAPSED = "collapsed";

/** Run before the first paint, so that a collapsed sidebar never flashes open. */
export const SIDEBAR_SCRIPT = `try{if(localStorage.getItem("${KEY}")==="${COLLAPSED}")document.documentElement.dataset.sidebar="${COLLAPSED}"}catch{}`;
