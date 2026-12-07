(()=>{"use strict";
if(!/^\/(?:[a-z]{2,3}\/)?calculators\//i.test(location.pathname)||new URLSearchParams(location.search).get("embed")==="1")return;
const toolbar=document.querySelector(".fc-phase1-toolbar");
if(toolbar){const print=toolbar.querySelector('[data-fc-action="print"]');if(print)print.textContent="Print / Save as PDF";const note=toolbar.querySelector(".fc-phase1-note");if(note)note.textContent="PDF export uses your browser print dialog; choose Save as PDF. History stays on this device.";}
const type=document.getElementById("type"),from=document.getElementById("from"),to=document.getElementById("to");
if(!type||!from||!to||!/^\/[^/]*calculators\/all-in-one-converter\.html$/i.test(location.pathname)&&!/\/calculators\/all-in-one-converter\.html$/i.test(location.pathname))return;
const codes=["INR","USD","EUR","GBP","AED","JPY","CAD","AUD","SGD","CHF","CNY","HKD","SAR","QAR","KWD","NZD","ZAR","BRL","MXN","THB","MYR","IDR","KRW","TRY","BDT","PKR","PHP","VND","NGN","EGP","SEK","NOK","DKK","PLN","CZK","HUF","RON","ILS","CLP","COP","ARS","PEN","KES","GHS","MAD","LKR","NPR"];
const label=code=>{try{const name=new Intl.DisplayNames([document.documentElement.lang||"en"],{type:"currency"}).of(code);return code+(name&&name!==code?" · "+name:"")}catch{return code}};
function expand(){if(type.value!=="currency")return;for(const select of [from,to]){const chosen=select.value,known=new Set([...select.options].map(o=>o.value));codes.forEach(code=>{if(!known.has(code)){const option=document.createElement("option");option.value=code;option.textContent=label(code);select.append(option)}});if(chosen)select.value=chosen;select.setAttribute("aria-label",select===from?"Source currency":"Target currency");}}
type.addEventListener("change",()=>window.setTimeout(expand,0));expand();
})();
