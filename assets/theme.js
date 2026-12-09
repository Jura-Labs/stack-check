/* theme.js: Light and dark theme switch.
   Loaded without defer so the theme applies before the page paints.
   3.8.0 (Paul, 9 Dec 2026, W48-19): the theme follows the device's own setting (prefers-color-scheme), and is light where
   the device sets none. It was dark for everyone (Paul, 30 Sep). A choice made with the switch is remembered in this
   browser and wins over the device. Only the words "light" or "dark" are stored, never anything the person enters. */
"use strict";
(function(){
  var KEY="stackcheck.theme",root=document.documentElement;
  var mq=window.matchMedia?window.matchMedia("(prefers-color-scheme: dark)"):null;
  function saved(){try{var v=localStorage.getItem(KEY);return v==="light"||v==="dark"?v:"";}catch(e){return "";}}
  function device(){return mq&&mq.matches?"dark":"light";}
  function isDark(){return root.getAttribute("data-theme")==="dark";}
  root.setAttribute("data-theme",saved()||device());
  function sync(){var b=document.getElementById("themeBtn");if(b)b.setAttribute("aria-pressed",isDark()?"true":"false");}
  // The device's setting changing while the page is open (for example at sunset) is followed, unless a choice was made here.
  if(mq){var follow=function(){if(!saved()){root.setAttribute("data-theme",device());sync();}};if(mq.addEventListener)mq.addEventListener("change",follow);else if(mq.addListener)mq.addListener(follow);}
  document.addEventListener("DOMContentLoaded",function(){
    var b=document.getElementById("themeBtn");if(!b)return;
    sync();
    b.addEventListener("click",function(){var next=isDark()?"light":"dark";root.setAttribute("data-theme",next);try{localStorage.setItem(KEY,next);}catch(e){}sync();});
  });
})();
