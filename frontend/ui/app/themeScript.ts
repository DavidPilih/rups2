export const THEME_KEY = 'meridiani.theme';

// Skripta v layout.tsx nastavi data-theme že pred prvim izrisom, da stran ne utripne
export const themeInitScript = `try{var t=localStorage.getItem('${THEME_KEY}');if(t!=='light'&&t!=='dark'){t=matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'}document.documentElement.dataset.theme=t}catch(e){}`;
