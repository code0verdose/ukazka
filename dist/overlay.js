"use strict";(()=>{var er=Object.defineProperty;var tr=(e,t,n)=>t in e?er(e,t,{enumerable:!0,configurable:!0,writable:!0,value:n}):e[t]=n;var se=(e,t,n)=>tr(e,typeof t!="symbol"?t+"":t,n);function J(e){let t=0,n=!1;function o(){t=0,e()&&!t&&!n&&(t=requestAnimationFrame(o))}return{request(){!t&&!n&&(t=requestAnimationFrame(o))},stop(){n=!0,t&&cancelAnimationFrame(t),t=0}}}var nr=["__reactFiber$","__reactInternalInstance$"],or=Symbol.for("react.forward_ref"),rr=Symbol.for("react.memo"),ir=8,sr=500,ar=4;function ee(e){let t=[];try{let n=new Set,o=lr(e);for(let r=0;Ot(o)&&!n.has(o)&&r<sr;r++){n.add(o);let s=o,i=_t(s.type,0);if(i!==null&&t[t.length-1]!==i&&(t.push(i),t.length>=ir))break;o=s.return}}catch{}for(;t.length>0&&t[t.length-1]?.endsWith("Provider");)t.pop();return t}function lr(e){let t=Object.getOwnPropertyNames(e).find(n=>nr.some(o=>n.startsWith(o)));return t===void 0?null:e[t]}function Ot(e){return typeof e=="object"&&e!==null}function he(e){return typeof e=="string"&&e!==""?e:null}function _t(e,t){if(typeof e=="function"){let o=e;return he(o.displayName)??he(o.name)}if(!Ot(e)||t>ar)return null;let n=e;if(n.$$typeof===or){let o=n.render;return he(n.displayName)??he(o?.displayName)??he(o?.name)}return n.$$typeof===rr?he(n.displayName)??_t(n.type,t+1):null}var Je=["display","position","width","height","margin","padding","gap","font-size","font-weight","line-height","color","background-color","border-radius"],cr=["flex-direction","justify-content","align-items"],dr=["grid-auto-flow","justify-content","align-items"],ur=/^0(px)?(\s+0(px)?){0,3}$/,pr=/^(transparent|rgba\(\s*0,\s*0,\s*0,\s*0\s*\))$/;function mr(e,t){switch(e){case"position":return t==="static";case"gap":return/^normal(\s+normal)?$/.test(t);case"margin":case"padding":case"border-radius":return ur.test(t);case"background-color":return pr.test(t);case"font-weight":return t==="400";default:return!1}}function Mt(e){let t=e.ownerDocument.defaultView?.getComputedStyle(e);if(!t)return{};let n=t.getPropertyValue("display"),o=n.includes("grid")?[...Je,...dr]:n.includes("flex")?[...Je,...cr]:Je,r={};for(let s of o){let i=t.getPropertyValue(s).trim();i&&!mr(s,i)&&(r[s]=i)}return r}var Qe="/__ukazka";var ge="data-uk-src",te="ukazka-root";var ne={textChars:4e3,jsonBytes:262144,attachmentBytes:8388608,attachmentsPerMessage:4,anchorTextChars:160};var Pt=["open","in_progress","question","review"],Ht=["done","dismissed"];var $t=/^(localhost|127\.0\.0\.1|\[::1\]|([a-z0-9-]+\.)+localhost)$/i;var fr={start:{from:["open","question"],to:"in_progress"},resolve:{from:["open","in_progress","question"],to:"review"},ask:{from:["open","in_progress"],to:"question"},reply:{from:["open","in_progress","question"],to:e=>e==="question"?"open":e},edit:{from:["open"],to:"open"},accept:{from:["review"],to:"done"},reopen:{from:["review","done","dismissed"],to:"open"},dismiss:{from:["open","in_progress","question","review"],to:"dismissed"}};function Bt(e,t){let n=fr[t];return n.from.includes(e)?typeof n.to=="function"?n.to(e):n.to:null}var et="\\p{Cc}\\p{Cf}\\u2028\\u2029\\ufe00-\\ufe0f\\u{e0000}-\\u{e007f}\\u{e0100}-\\u{e01ef}",as=new RegExp(`[${et}]`,"gu"),ls=new RegExp(`(?!\\n)[${et}]`,"gu"),cs=new RegExp(`[${et}]`,"u");var hr=/^[\p{L}\p{M}\p{N}._@()+[\]-]+(?: [\p{L}\p{M}\p{N}._@()+[\]-]+)*$/u,gr=/^\.+$/;function Dt(e){return e.length===0||e.length>1024?!1:e.split("/").every(t=>t.length<=255&&hr.test(t)&&!gr.test(t))}var yr=["src","alt","href","name","type","placeholder"],br=["aria-label","alt","title"],zt=200,xr=new Set(["script","style","noscript","template"]);function tt(e,t){return e.length<=t?e:`${e.slice(0,t-1)}\u2026`}function Oe(e){if(xr.has(e.localName))return"";let t=(e.textContent??"").replace(/\s+/g," ").trim();return tt(t,ne.anchorTextChars)}function Ft(e){for(let t of br){let n=e.getAttribute(t)?.trim();if(n)return tt(n,zt)}}function Xt(e){let t={};for(let n of yr){let o=e.getAttribute(n)?.trim();o&&(t[n]=tt(o,zt))}return t}var vr=/^(mantine|radix|headlessui|react-aria|rc[-_]|downshift|mui|chakra|ember|ui-id)/i,wr=/^(css-|sc-|jsx-|svelte-|astro-)/,Er=/^m_[a-z0-9]+$/i,Sr=/^_.+_[a-z0-9]{4,}_\d+$/i,kr=/^[a-z]+\d{1,2}$/i;function Wt(e){return e.length>=5&&/\d/.test(e)&&/[a-z]/i.test(e)}function _e(e){return!(e===""||/[:«»]/.test(e)||e.startsWith("_r_")||vr.test(e)||/^\d/.test(e)||/\d{5,}/.test(e)||/^(?=.*\d)[a-f0-9]{8,}$/i.test(e))}function Me(e){if(e===""||/^\d/.test(e)||/[^A-Za-z0-9_-]/.test(e)||wr.test(e)||Er.test(e)||Sr.test(e))return!1;let t=e.split("_").filter(Boolean),n=t[t.length-1]??"";return!(t.length>=2&&Wt(n)||!/[-_]/.test(e)&&e.length>=6&&Wt(e)&&!kr.test(e))}var Tr=/^mantine-[A-Z]/,Ar=new Set(["mantine-focus-auto","mantine-focus-always","mantine-focus-never","mantine-active"]);function Nr(e){let t=Se(e).filter(Me);return t.find(n=>Tr.test(n))??t.find(n=>!Ar.has(n))??t[0]}function V(e){let t=e.localName;if(_e(e.id))return`${t}#${e.id}`;let n=Nr(e);return n?`${t}.${n}`:t}function Se(e){return(e.getAttribute("class")??"").split(/\s+/).filter(Boolean)}function nt(e){let t=typeof CSS<"u"?CSS.escape:void 0;return typeof t=="function"?t.call(CSS,e):Cr(e)}function Cr(e){let t="";for(let n=0;n<e.length;n++){let o=e.charCodeAt(n),r=e.charAt(n);o===0?t+="\uFFFD":o<=31||o===127?t+=`\\${o.toString(16)} `:n===0&&o>=48&&o<=57?t+=`\\${o.toString(16)} `:n===1&&o>=48&&o<=57&&e.charCodeAt(0)===45?t+=`\\${o.toString(16)} `:n===0&&e.length===1&&o===45?t+=`\\${r}`:o>=128||o===45||o===95||o>=48&&o<=57||o>=65&&o<=90||o>=97&&o<=122?t+=r:t+=`\\${r}`}return t}function ae(e){if(e.localName===te||e.closest(te))return!0;let n=e.getRootNode().host;return n!==void 0&&ae(n)}var Lr=3;function Gt(e){let t=e.getRootNode(),n=[];for(let o=e;o;o=o.parentElement){let r=Ir(o,t);n.unshift(r);let s=n.join(" > ");if(_r(t,s,e))return s;if(r.startsWith("#"))break}return Rr(e)}function Ir(e,t){if(_e(e.id)){let d=`#${nt(e.id)}`;if(Ut(t,d).length===1)return d}let n=Se(e).filter(Me).slice(0,Lr),o=e.localName+n.map(d=>`.${nt(d)}`).join(""),r=e.parentNode;if(!r||ot(r).filter(d=>Or(d,o)).length<2)return o;let i=ot(r).filter(d=>d.localName===e.localName);return`${o}:nth-of-type(${i.indexOf(e)+1})`}function Rr(e){let t=[];for(let n=e;n;n=n.parentElement){let o=n.parentNode,r=o!==null&&o.nodeType!==Node.DOCUMENT_NODE,s=r?ot(o).indexOf(n)+1:0;t.unshift(r?`${n.localName}:nth-child(${s})`:n.localName)}return t.join(" > ")}function ot(e){return Array.from(e.children).filter(t=>!ae(t))}function Or(e,t){try{return e.matches(t)}catch{return!1}}function Ut(e,t){try{return Array.from(e.querySelectorAll(t)).filter(n=>!ae(n))}catch{return[]}}function _r(e,t,n){let o=Ut(e,t);return o.length===1&&o[0]===n}var Kt="data-astro-source-file",Mr="data-astro-source-loc",Pr=`[${ge}],[${Kt}]`,Vt=/^[1-9]\d*$/;function Yt(e){let t=e.lastIndexOf(":"),n=e.lastIndexOf(":",t-1);if(t<1||n<1)return null;let o=e.slice(0,n),r=e.slice(n+1,t),s=e.slice(t+1);return!Vt.test(r)||!Vt.test(s)?null:{file:o,line:Number(r),column:Number(s)}}function Hr(e,t){if(!e||!t)return null;let n=Yt(`${e}:${t}`);return n&&n.file===e?n:null}function le(e){let t=e.getAttribute(ge);return t!==null?Yt(t):Hr(e.getAttribute(Kt),e.getAttribute(Mr))}function qt(e){let t=1;for(let n=e.parentElement;n;n=n.parentElement,t++){let o=le(n);if(o)return{...o,distance:t}}return null}function rt(e,t){return Array.from(e.querySelectorAll(Pr)).filter(n=>{let o=le(n);return o!==null&&o.file===t.file&&o.line===t.line&&o.column===t.column&&!ae(n)})}function jt(e){let t=le(e);if(!t)return;let n=rt(e.getRootNode(),t);return n.length>1?n.indexOf(e):void 0}function $r(e){let t=[];for(let n=e;n;n=n.parentElement)t.unshift(V(n));return t}function Pe(e){let t=e.ownerDocument.defaultView??window,n=e.getBoundingClientRect(),o={selector:Gt(e),path:$r(e),tag:e.localName,rect:{x:n.x+t.scrollX,y:n.y+t.scrollY,width:n.width,height:n.height}},r=Se(e),s=e.getAttribute("role")?.trim(),i=Oe(e),d=Xt(e),l=Ft(e),p=le(e),u=ee(e),m=Mt(e);if(e.id&&(o.id=e.id),r.length>0&&(o.classes=r),s&&(o.role=s),l&&(o.label=l),i&&(o.text=i),Object.keys(d).length>0&&(o.attrs=d),p){o.source=p;let g=jt(e);g!==void 0&&(o.sourceIndex=g)}else{let g=qt(e);g&&(o.sourceNearest=g)}return u.length>0&&(o.components=u),Object.keys(m).length>0&&(o.styles=m),o}function Zt(e,t){try{return Array.from(e.querySelectorAll(t)).filter(n=>!ae(n))}catch{return[]}}function Br(e,t){if(!e.source)return null;let n=rt(t,e.source),o=e.sourceIndex===void 0?n.length===1?n[0]:void 0:n[e.sourceIndex];return o&&o.localName===e.tag?o:null}function Dr(e,t){let n=Zt(t,e.selector).filter(o=>o.localName===e.tag);return n.length===1?n[0]??null:null}function zr(e,t){let n=e;for(let o=t.length-1;o>=0;o--){if(!n||V(n)!==t[o])return!1;n=n.parentElement}return!0}function Fr(e,t){if(e.path.length===0)return null;let n=Zt(t,e.tag).filter(o=>zr(o,e.path));return e.text===void 0?n.length===1?n[0]??null:null:n.find(o=>Oe(o)===e.text)??null}function it(e,t=document){return Br(e,t)??Dr(e,t)??Fr(e,t)}function Jt(e){return e.slice(0,e.lastIndexOf("/")+1)}function Xr(e){return e.slice(e.lastIndexOf("/")+1)}function q(e){let t=e[0];if(!t)return null;let n=Jt(t);if(!n)return t;let o=t;for(let r of e){if(Jt(r)!==n)break;o=r}return Xr(o)}function f(e,t={},n=[]){let o=document.createElement(e);for(let[r,s]of Object.entries(t))o.setAttribute(r,s);for(let r of n)r==null||r===!1||o.append(typeof r=="string"?document.createTextNode(r):r);return o}function Qt(e,t=ee){let n=q(t(e));if(!n)return null;let o=e.parentElement;return(o?q(t(o)):null)===n?null:n}function Wr(e){let t=[];for(let n=e;n;n=n.parentElement)if(t.unshift(n),n===document.body)return t;return[e]}function Gr(e){return e.every((t,n)=>{let o=e[n-1];return t.isConnected&&(!o||t.parentElement===o)})}function en(e,t){let n=e.indexOf(t);if(n!==-1&&Gr(e))return{chain:e,index:n};let o=Wr(t);return{chain:o,index:o.length-1}}function tn(e,t,n){let o=Array.from({length:e},(l,p)=>p);if(e<=n)return o;let r=n-2,s=Math.min(e,t+2),i=Math.max(1,s-r),d=[0];i>1&&d.push("gap");for(let l=i;l<s;l++)d.push(l);return s<e&&d.push("gap"),d}var pe={select:"\u0412\u044B\u0431\u043E\u0440",pause:"\u041F\u0430\u0443\u0437\u0430",crumbsLabel:"\u041F\u0443\u0442\u044C \u043A \u044D\u043B\u0435\u043C\u0435\u043D\u0442\u0443",chipSeparator:"\xB7",sizeSeparator:"\xD7"};var nn=["canvas","highlight","pins","panels","popovers","chrome"],st="ukazka:dock-corner",on="/ukazka",ke="#3d7bff",rn="Alt+U",ye=.5,sn=.2,an=1,Q=160,oe=16,ln=4,cn=140,at=Symbol.for("ukazka.overlay.booted"),be=new Set(["script","style","link","meta","head","title","base","noscript","template","source","track","param","area",te]);function ce(e){return`${e} { opacity: var(--uk-idle-opacity, ${ye}); }
${e}:hover,
${e}:has(:focus-visible),
${e}[data-dragging] { opacity: 1; }`}var S={fab:56,toolButton:44,toolIcon:22,toolIconStroke:1.75,toolGap:4,fabIcon:24,toolPadding:6,inlineIcon:18,inlineIconStroke:1.5,chipHeight:30,chipPaddingX:10,chipGap:8,chipMargin:8,crumbsHeight:40,crumbPaddingY:6,crumbPaddingX:10,layersPanelWidth:380,panelHeadHeight:52,layerRowHeight:32,layerIndent:18,layerRowPaddingX:12,notesPanelWidth:420,notesTabHeight:42,noteRowPaddingY:14,noteRowPaddingX:18,windowWidth:440,windowPadding:18,fieldMinHeight:104,buttonHeight:38,buttonPaddingX:16,pin:30,pinStep:24,pinIcon:16,pinFont:13,tipPaddingY:8,tipPaddingX:12,closePanel:40,closeWindow:36,closeIcon:20,xrayCharWidth:7.3,xrayLabelHeight:18,fontBase:15,fontSmall:14,fontMono:13.5,fontXray:12};var lt=S.crumbsHeight,dn=`
.hl-part {
  position: absolute;
  left: 0;
  top: 0;
  transform-origin: 0 0;
  pointer-events: none;
}
.hl-part[hidden], .hl-chip[hidden] { display: none; }

/* Only a change of target glides; scrolling and layout shifts are applied at once. */
.hl[data-anim='on'] .hl-animated,
.hl[data-anim='on'] .hl-chip {
  transition:
    transform 110ms var(--uk-ease),
    width 110ms var(--uk-ease),
    height 110ms var(--uk-ease),
    border-width 110ms var(--uk-ease);
}

.hl-parent { border: 1px dashed var(--uk-accent-40); }

/* The block spans the outer edge of the margin zone; its borders are the margins and are hatched. */
.hl-margin {
  border-style: solid;
  border-color: transparent;
  background: repeating-linear-gradient(135deg, var(--uk-accent-14) 0 1px, transparent 1px 5px);
  background-origin: border-box;
  -webkit-mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0);
  -webkit-mask-composite: xor;
  mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0);
  mask-composite: exclude;
}

.hl-box {
  border: 1.5px solid var(--uk-accent);
  outline: 1px solid rgba(255, 255, 255, 0.6);
  background: var(--uk-accent-8);
}

/* The block spans the inner edge of the border; its borders are the paddings and are filled. */
.hl-padding {
  border-style: solid;
  border-color: var(--uk-accent-16);
}

.hl-selected {
  border: 2px solid var(--uk-accent);
  outline: 1px solid rgba(255, 255, 255, 0.6);
}

.hl-chip {
  position: absolute;
  left: 0;
  top: 0;
  pointer-events: none;
}
.uk-chip .hl-comp { color: var(--uk-accent); }

.crumbs {
  position: absolute;
  left: var(--uk-inset-left, 0px);
  right: var(--uk-inset-right, 0px);
  bottom: 0;
  height: ${lt}px;
  display: flex;
  align-items: center;
  padding: 0 12px;
  overflow: hidden;
  font-size: var(--uk-font-small);
  background: var(--uk-bg);
  border-top: 1px solid var(--uk-border);
  pointer-events: auto;
  transition: opacity ${Q}ms var(--uk-ease);
}
${ce(".crumbs")}
.crumbs[data-empty] { visibility: hidden; }
.crumbs ol { display: flex; align-items: center; min-width: 0; white-space: nowrap; }
.crumbs li { display: flex; align-items: center; flex: none; }
.crumbs li + li::before {
  content: '\\203A' / '';
  padding: 0 4px;
  color: var(--uk-text-dim);
}
.crumbs li.gap { color: var(--uk-text-dim); }
.crumb {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: ${S.crumbPaddingY}px ${S.crumbPaddingX}px;
  line-height: 18px;
  border-radius: var(--uk-radius-chip);
  color: var(--uk-text-dim);
  transition: background-color 120ms var(--uk-ease), color 120ms var(--uk-ease);
}
.crumb:active { transform: scale(0.97); }
.crumb:hover { background: var(--uk-bg-hover); color: var(--uk-text); }
.crumb[aria-current='true'] { color: var(--uk-text); background: var(--uk-bg-hover); }
.crumb[data-deeper] { opacity: 0.6; }
.crumb .hl-comp { color: var(--uk-accent); }
`;function Te(e,t){e.store.set({selected:t}),e.events.emit("pick",{element:t})}var Ur=8;function un(e){let{store:t}=e,n=f("ol"),o=f("nav",{class:"crumbs","data-empty":""},[n]);o.setAttribute("aria-label",pe.crumbsLabel),e.layers.chrome.append(o);let r=[],s=-1,i=null,d=!1,l=null;function p(a,y){let h=Qt(a),c=f("button",{class:"crumb",type:"button"},[f("span",{class:"uk-mono"},[V(a)]),h?f("span",{class:"hl-comp"},[h]):null]);return y===s&&c.setAttribute("aria-current","true"),y>s&&c.setAttribute("data-deeper",""),c.addEventListener("pointerenter",()=>t.set({hovered:a})),c.addEventListener("focus",()=>t.set({hovered:a})),c.addEventListener("click",()=>{l=a,Te(e,a)}),c}function u(){if(i?.chain===r&&i.index===s)return;i={chain:r,index:s};let a=tn(r.length,s,Ur).map(y=>{if(y==="gap")return f("li",{class:"gap","aria-hidden":"true"},["\u2026"]);let h=r[y];return f("li",{},[h?p(h,y):null])});n.replaceChildren(...a)}function m(){let{mode:a,hovered:y,selected:h}=t.get(),c=a==="off"?null:y??h;if(e.setInset("bottom",a==="off"?0:lt),!c){r=[],s=-1,o.setAttribute("data-empty","");return}d&&r.length>0||({chain:r,index:s}=en(r,c),o.removeAttribute("data-empty"),u())}o.addEventListener("pointerenter",()=>{d=!0,l=t.get().hovered??t.get().selected}),o.addEventListener("pointerleave",()=>{d=!1,l&&t.get().mode!=="off"&&t.set({hovered:l}),m()});let g=t.subscribe(m);m(),e.onDestroy(()=>{g(),e.setInset("bottom",0)})}function He(e){let t=Number.parseFloat(e);return Number.isFinite(t)?t:0}function ct(e){return{top:He(e("Top")),right:He(e("Right")),bottom:He(e("Bottom")),left:He(e("Left"))}}function pn(e,t=n=>getComputedStyle(n)){let n=t(e),o=ct(r=>n[`margin${r}`]);return{margin:{top:Math.max(0,o.top),right:Math.max(0,o.right),bottom:Math.max(0,o.bottom),left:Math.max(0,o.left)},padding:ct(r=>n[`padding${r}`]),border:ct(r=>n[`border${r}Width`])}}function mn(e,t){return{x:e.x-t.left,y:e.y-t.top,width:e.width+t.left+t.right,height:e.height+t.top+t.bottom}}function fn(e,t){return{x:e.x+t.left,y:e.y+t.top,width:Math.max(0,e.width-t.left-t.right),height:Math.max(0,e.height-t.top-t.bottom)}}function hn(e,t){return!e||!t?e===t:e.x===t.x&&e.y===t.y&&e.width===t.width&&e.height===t.height}function $e(e){return{x:e.x,y:e.y,width:e.width,height:e.height}}var Vr="none";function gn(e){return e.top===0&&e.right===0&&e.bottom===0&&e.left===0}function yn(e){return`${e.top}px ${e.right}px ${e.bottom}px ${e.left}px`}var de=class e{constructor(t,n=!0){se(this,"element",t);se(this,"sized",n);se(this,"signature","")}static signatureOf(t,n=""){return t?`${t.x}|${t.y}|${t.width}|${t.height}|${n}`:Vr}differs(t,n=""){return this.signature!==e.signatureOf(t,n)}write(t,n=""){let o=e.signatureOf(t,n);if(o===this.signature)return;this.signature=o;let{style:r}=this.element;if(!t){this.element.hidden=!0;return}this.element.hidden=!1,r.transform=`translate(${t.x}px, ${t.y}px)`,this.sized&&(r.width=`${t.width}px`,r.height=`${t.height}px`),n&&(r.borderWidth=n)}};function bn(e){let t=(c,x)=>f("div",{class:`hl-part ${x}`,"data-part":c,hidden:""}),n=new de(t("parent","hl-parent hl-animated")),o=new de(t("margin","hl-margin hl-animated")),r=new de(t("hover","hl-box hl-animated")),s=new de(t("padding","hl-padding hl-animated")),i=new de(t("selected","hl-selected")),d=f("span",{class:"uk-mono"}),l=f("span",{class:"hl-comp",hidden:""}),p=f("span",{class:"uk-mono uk-dim"}),u=new de(f("div",{class:"hl-chip uk-chip","data-part":"chip",hidden:""},[d,l,p]),!1),m=f("div",{class:"hl","data-anim":"off"},[n.element,o.element,r.element,s.element,i.element,u.element]);e.append(m);let g="off",a=["","",""],y={width:0,height:0};function h(c){return c.every((x,E)=>x===a[E])?!1:(a=c,d.textContent=c[0]??"",l.textContent=c[1]??"",l.hidden=!c[1],p.textContent=c[2]??"",!0)}return{render({hover:c,selected:x,animate:E,placeChip:A}){let b=null;if(c){let R=h([c.chip.label,c.chip.component??"",c.chip.size]);u.element.hidden&&(u.element.hidden=!1),(R||y.width===0)&&(y={width:u.element.offsetWidth,height:u.element.offsetHeight}),b=A(y),b||(u.element.hidden=!0)}let T=c&&!gn(c.metrics.margin)?mn(c.rect,c.metrics.margin):null,L=c&&!gn(c.metrics.padding)?fn(c.rect,c.metrics.border):null,C=c?yn(c.metrics.margin):"",O=c?yn(c.metrics.padding):"",B=b?{x:b.x,y:b.y,width:0,height:0}:null;if(n.differs(c?.parent??null)||o.differs(T,C)||r.differs(c?.rect??null)||s.differs(L,O)||u.differs(B)){let R=E?"on":"off";R!==g&&(m.setAttribute("data-anim",R),g=R),n.write(c?.parent??null),o.write(T,C),r.write(c?.rect??null),s.write(L,O),u.write(B)}i.write(x)}}}var Kr="http://www.w3.org/2000/svg";function Ae(e){return!be.has(e.localName)}function Yr(e){let t=null;for(let n=e;n&&n.namespaceURI===Kr;n=n.parentElement)n.localName==="svg"&&(t=n);return t??e}function xn(e,t){let n=e[0];if(!n)return{kind:"none"};if(t(n))return{kind:"overlay"};for(let o of e)if(!(t(o)||!Ae(o)))return{kind:"element",element:Yr(o)};return{kind:"none"}}function vn(e,t){let n=e.parentElement;return!n||e===document.body||e===document.documentElement?null:{element:n,path:[...t,e]}}function wn(e,t){let n=t.at(-1);if(n&&n.parentElement===e&&Ae(n))return{element:n,path:t.slice(0,-1)};for(let o of e.children)if(Ae(o))return{element:o,path:[]};return null}function dt(e,t){let n=t===1?e.nextElementSibling:e.previousElementSibling;for(;n&&!Ae(n);)n=t===1?n.nextElementSibling:n.previousElementSibling;return n}var En=["click","dblclick","auxclick","mousedown","mouseup","pointerdown","pointerup","contextmenu","submit"];function Sn(e,t){let{store:n}=e,o=null,r=null,s=[],i=!1;function d(){o=null,r=null,s=[]}function l(){if(!o)return;let{x:b,y:T}=o;if(o=null,n.get().mode!=="inspect")return;let L=xn(document.elementsFromPoint(b,T),e.isOverlayNode);L.kind!=="element"||L.element===r||(r=L.element,s=[],n.set({hovered:L.element}))}function p(b){o={x:b.clientX,y:b.clientY},t()}function u(b){if(e.isOverlayNode(b.target)||(b.preventDefault(),b.stopImmediatePropagation(),b.type!=="click"))return;let{clientX:T,clientY:L}=b;o={x:T,y:L},l();let{hovered:C}=n.get();C&&Te(e,C)}function m(){if(!i){i=!0,window.addEventListener("pointermove",p,{capture:!0,passive:!0});for(let b of En)window.addEventListener(b,u,!0)}}function g(){if(i){i=!1,window.removeEventListener("pointermove",p,{capture:!0});for(let b of En)window.removeEventListener(b,u,!0)}}function a(){let{mode:b}=n.get();b==="inspect"?m():(g(),d(),b==="paused"&&n.get().hovered&&n.set({hovered:null}))}let y=n.subscribe((b,T)=>{b.mode!==T.mode&&a()});a();let h=b=>b.mode==="inspect",c=()=>n.get().hovered??n.get().selected;function x(b){return b&&n.set({hovered:b}),!0}function E(b){return()=>{let T=c();return T?x(b(T)):!1}}let A=[{code:"ArrowUp",run:E(b=>{let T=vn(b,s);return T?(s=T.path,T.element):null})},{code:"ArrowDown",run:E(b=>{let T=wn(b,s);return T?(s=T.path,T.element):null})},{code:"ArrowLeft",run:E(b=>(s=[],dt(b,-1)))},{code:"ArrowRight",run:E(b=>(s=[],dt(b,1)))}];for(let b of A)e.onDestroy(e.keys.add({...b,when:h}));return e.onDestroy(e.keys.add({code:"Enter",when:h,run:b=>{let T=b.composedPath()[0];if(T instanceof Element&&e.isOverlayNode(T)&&T.closest("button"))return!1;let L=c();return L?(Te(e,L),!0):!1}})),e.onDestroy(e.onEscape(()=>{let{mode:b,selected:T}=n.get();return T?(n.set({selected:null}),!0):b==="inspect"?(n.set({mode:"off"}),!0):!1},0)),{flushPointer:l,destroy(){y(),g()}}}function qr(e,t){return e.x<t.x+t.width&&e.x+e.width>t.x&&e.y<t.y+t.height&&e.y+e.height>t.y}function jr(e){let{sizeSeparator:t}=pe;return`${Math.round(e.width)} ${t} ${Math.round(e.height)}`}function kn(e,t,n){let{store:o}=e,r=null,s=null,i="top",d=null,l=[null,null],p=!0,u=typeof ResizeObserver=="function"?new ResizeObserver(()=>{p=!0,n()}):null;function m(){p=!0,n()}window.addEventListener("scroll",m,{capture:!0,passive:!0}),window.addEventListener("resize",m,{passive:!0});function g(h,c){!u||l[0]===h&&l[1]===c||(u.disconnect(),h&&u.observe(h),c&&c!==h&&u.observe(c),l=[h,c])}function a(h,c){return s?.element!==h&&(s={element:h,label:V(h),component:q(ee(h))}),{label:s.label,component:s.component,size:jr(c)}}function y(){let h=o.get();h.hovered&&!h.hovered.isConnected&&o.set({hovered:null}),h.selected&&!h.selected.isConnected&&o.set({selected:null});let{hovered:c,selected:x,mode:E}=o.get(),A=c?$e(c.getBoundingClientRect()):null;c&&A&&(r?.element!==c||p||!hn(r.rect,A))&&(r={element:c,rect:A,metrics:pn(c)});let b=c?.parentElement??null,T=b&&b!==document.documentElement?$e(b.getBoundingClientRect()):null,L=x?$e(x.getBoundingClientRect()):null;p=!1;let C=c&&A&&r?{rect:A,metrics:r.metrics,parent:T,chip:a(c,A)}:null,O=c!==null&&d!==null&&c!==d,B=M=>{if(A&&!qr(A,e.freeArea()))return null;let R=i==="top"?["top","bottom"]:["bottom","top"],_=e.place(A??{x:0,y:0,width:0,height:0},M,R,{gap:S.chipGap,margin:S.chipMargin,fallback:"inside"});return(_.side==="top"||_.side==="bottom")&&(i=_.side),{x:_.x,y:_.y}};return t.render({hover:C,selected:L,animate:O,placeChip:B}),g(c,x),d=c,E!=="off"&&(c!==null||x!==null)}return{frame:y,destroy(){window.removeEventListener("scroll",m,{capture:!0}),window.removeEventListener("resize",m),u?.disconnect()}}}function Tn(e){e.addStyles(dn);let t=bn(e.layers.highlight),n=null,o=()=>n?.request(),r=kn(e,t,o),s=Sn(e,o);n=J(()=>(s.flushPointer(),r.frame()));let i=e.store.subscribe(()=>o());un(e),e.onDestroy(e.toolbar.add({id:"select",label:pe.select,icon:"cursor",order:10,pressed:l=>l.mode==="inspect",onClick:()=>e.store.set({mode:"inspect"})}));let d=()=>{let{mode:l}=e.store.get();l!=="off"&&e.store.set({mode:l==="paused"?"inspect":"paused"})};e.onDestroy(e.toolbar.add({id:"pause",label:pe.pause,icon:"pause",pressedIcon:"play",hint:"P",order:50,pressed:l=>l.mode==="paused",onClick:d})),e.onDestroy(e.keys.add({code:"KeyP",when:l=>l.mode!=="off",run:()=>(d(),!0)})),e.onDestroy(()=>{i(),n?.stop(),s.destroy(),r.destroy()})}var G=S.layerRowHeight,Be=S.layersPanelWidth,Ne=S.layerRowPaddingX,An=6,Nn=8,De=S.layerIndent,Cn=14,ze=48,Ln=150,xe=180,In=100,Rn=4e3,ut=8,On=12e3,Fe=120,Xe=28,pt=S.xrayCharWidth,mt=S.xrayLabelHeight,Ce=4,_n=S.fontXray,Mn=3,me={fill:.03,fillTarget:.1,stroke:.35,strokeChain:.7,strokeTarget:1,label:.92},Pn="ArrowUp ArrowDown ArrowLeft ArrowRight Home End Enter Space";var Hn=`
.xray {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
}

.lp {
  position: absolute;
  left: 0;
  top: 0;
  bottom: 0;
  width: ${Be}px;
  display: flex;
  flex-direction: column;
  background: var(--uk-bg);
  border-right: 1px solid var(--uk-border);
  pointer-events: auto;
  transform: translateX(-100%);
  visibility: hidden;
  transition:
    transform ${xe}ms var(--uk-ease),
    opacity ${Q}ms var(--uk-ease),
    visibility 0s linear ${xe}ms;
}
.lp[data-open] {
  transform: none;
  visibility: visible;
  transition:
    transform ${xe}ms var(--uk-ease),
    opacity ${Q}ms var(--uk-ease),
    visibility 0s;
}
${ce(".lp")}
.lp [hidden] { display: none !important; }

.lp-head {
  flex: none;
  display: flex;
  align-items: center;
  justify-content: space-between;
  height: ${S.panelHeadHeight}px;
  padding: 0 6px 0 16px;
  border-bottom: 1px solid var(--uk-border);
}
.lp-close { width: ${S.closePanel}px; height: ${S.closePanel}px; }
.lp-title { margin: 0; font-size: var(--uk-font-size); font-weight: 600; }

.lp-scroll {
  flex: 1;
  min-height: 0;
  position: relative;
  overflow-x: hidden;
  overflow-y: auto;
  overscroll-behavior: contain;
  scrollbar-width: thin;
  scrollbar-color: var(--uk-border) transparent;
}
.lp-tree { position: relative; contain: layout style; }

.lp-row {
  position: absolute;
  left: 0;
  right: 0;
  top: 0;
  height: ${G}px;
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 0 ${Ne}px 0 calc(${Ne}px + var(--lp-level, 0) * ${De}px);
  font-size: var(--uk-font-small);
  transition: background-color 120ms var(--uk-ease);
  white-space: nowrap;
  overflow: hidden;
  cursor: default;
  user-select: none;
}
.lp-row[data-hover] { background: var(--uk-bg-hover); }
.lp-row[data-selected] {
  background: var(--uk-accent-16);
  box-shadow: inset 2px 0 0 var(--uk-accent);
}
.lp-row:focus-visible {
  outline: 2px solid var(--uk-accent);
  outline-offset: -2px;
}

.lp-guides { position: absolute; inset: 0; pointer-events: none; }
.lp-guides i {
  position: absolute;
  top: 0;
  bottom: 0;
  width: 1px;
  background: var(--uk-border);
}

.lp-twisty {
  position: relative;
  flex: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 16px;
  height: ${G}px;
  margin: 0 -2px;
  color: var(--uk-text-dim);
}
.lp-twisty svg { transition: transform 110ms var(--uk-ease); }
.lp-row[data-open] .lp-twisty svg { transform: rotate(90deg); }
.lp-row:not([data-parent]) .lp-twisty svg { visibility: hidden; }
.lp-row[data-parent] .lp-twisty { cursor: pointer; }
.lp-row[data-parent] .lp-twisty:hover { color: var(--uk-text); }

.lp-tag, .lp-name, .lp-text { font-family: var(--uk-mono); font-size: var(--uk-mono-size); }
.lp-tag { flex: none; }
.lp-name { flex: 0 1 auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; color: var(--uk-text-dim); }
.lp-comp {
  flex: none;
  padding: 0 6px;
  border: 1px solid var(--uk-border);
  border-radius: var(--uk-radius-chip);
  color: var(--uk-accent);
  font-size: 12px;
  line-height: 20px;
}
.lp-text {
  flex: 1 1 0;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  color: var(--uk-text-dim);
}

.lp-empty {
  margin: 0;
  padding: 24px;
  text-align: center;
  font-size: var(--uk-font-small);
  color: var(--uk-text-dim);
}
`;function $n(e,t,n){let o=t[n];if(!o)return null;let r=s=>s>=0&&s<t.length&&s!==n?{kind:"focus",index:s}:null;switch(e){case"ArrowDown":return r(n+1);case"ArrowUp":return r(n-1);case"Home":return r(0);case"End":return r(t.length-1);case"ArrowRight":return o.hasChildren?o.expanded?r(n+1):{kind:"expand",index:n}:null;case"ArrowLeft":return o.expanded?{kind:"collapse",index:n}:o.parentIndex>=0?r(o.parentIndex):null;default:return null}}function We(e,t=ee){let n=q(t(e));if(!n)return null;let o=e.parentElement;return o&&q(t(o))===n?null:n}function Zr(e){for(let t of e.childNodes){if(t.nodeType!==3)continue;let n=t.data.slice(0,ze*4).replace(/\s+/g," ").trim();if(n)return n.length>ze?`${n.slice(0,ze)}\u2026`:n}return null}function Bn(e,t){let n=e.localName,o=V(e).slice(n.length);return{tag:n,name:o||null,component:We(e),text:t?Zr(e):null}}var ft="http://www.w3.org/2000/svg";function Dn({root:e,accept:t}){let n=new Set([e]),o=new Map,r=null,s=new Map;function i(m){let g=o.get(m);return g||(g=m.namespaceURI===ft?[]:Array.from(m.children).filter(t),o.set(m,g)),g}function d(m){if(m.namespaceURI===ft)return!1;let g=o.get(m);if(g)return g.length>0;for(let a of m.children)if(t(a))return!0;return!1}document.body&&e===document.documentElement&&n.add(document.body);function l(){r=null}function p(){let m=[];s=new Map;let g=[{element:e,depth:0,parentIndex:-1,posInSet:1,setSize:1}];for(let a=g.pop();a;a=g.pop()){let{element:y}=a,h=n.has(y)&&d(y),c=m.length;if(m.push({element:y,depth:a.depth,hasChildren:h||d(y),expanded:h,parentIndex:a.parentIndex,posInSet:a.posInSet,setSize:a.setSize}),s.set(y,c),!h)continue;let x=i(y);for(let E=x.length-1;E>=0;E--)g.push({element:x[E],depth:a.depth+1,parentIndex:c,posInSet:E+1,setSize:x.length})}return m}function u(){return r??(r=p()),r}return{rows:u,indexOf(m){return u(),s.get(m)??-1},isExpanded:m=>n.has(m)&&d(m),expand(m){n.has(m)||!d(m)||(n.add(m),l())},collapse(m){n.delete(m)&&l()},toggle(m){n.has(m)?this.collapse(m):this.expand(m)},reveal(m){if(!e.contains(m))return-1;let g=[];for(let y=m;y&&(g.unshift(y),y!==e);y=y.parentElement);let a=e;for(let y of g.slice(1)){if(!t(y)||a.namespaceURI===ft)break;n.add(a),a=y}return l(),this.indexOf(a)},refresh(){o.clear();for(let m of[...n])m!==e&&!e.contains(m)&&n.delete(m);l()}}}function zn(e){let{scrollTop:t,viewportHeight:n,count:o,rowHeight:r,overscan:s}=e,i=Math.floor(Math.max(0,t)/r),d=Math.ceil((Math.max(0,t)+n)/r),l=Math.min(o,Math.max(0,i-s)),p=Math.min(o,Math.max(l,d+s));return{start:l,end:p}}function Fn(e){let{index:t,scrollTop:n,viewportHeight:o,count:r,rowHeight:s}=e,i=t*s;if(i>=n&&i+s<=n+o)return null;let d=Math.max(0,r*s-o);return d===0?null:Math.min(d,Math.max(0,i-(o-s)/2))}var Xn="http://www.w3.org/2000/svg",Wn={cursor:["M4.4 4.15 13.4 7.65 9.1 9.25 7.5 13.65z"],xray:["M2 5V3a1 1 0 0 1 1-1h2","M11 2h2a1 1 0 0 1 1 1v2","M14 11v2a1 1 0 0 1-1 1h-2","M5 14H3a1 1 0 0 1-1-1v-2","M6 6h4v4H6z"],layers:["M8 2 14 5.2 8 8.4 2 5.2z","M2 8.2l6 3.2 6-3.2","M2 11l6 3.2 6-3.2"],note:["M2.5 3.25h11v7h-6l-3 2.5v-2.5h-2z"],pause:["M5.5 3v10","M10.5 3v10"],play:["M4 3l8 5-8 5z"],close:["M3.5 3.5l9 9","M12.5 3.5l-9 9"],copy:["M5.5 5.75h7v7.5h-7z","M3.5 10.75V2.75h7"],check:["M3 8.5l3.2 3L13 4.5"],grip:["M6 4h.01","M10 4h.01","M6 8h.01","M10 8h.01","M6 12h.01","M10 12h.01"]},fl=Object.keys(Wn),Jr={size:S.inlineIcon,stroke:S.inlineIconStroke},fe={size:S.toolIcon,stroke:S.toolIconStroke},ve={size:S.closeIcon,stroke:S.inlineIconStroke};function X(e,t={}){let{size:n,stroke:o}={...Jr,...t},r=document.createElementNS(Xn,"svg");r.style.display="block",r.setAttribute("viewBox","0 0 16 16"),r.setAttribute("width",String(n)),r.setAttribute("height",String(n)),r.setAttribute("fill","none"),r.setAttribute("stroke","currentColor"),r.setAttribute("stroke-width",String(o)),r.setAttribute("stroke-linecap","round"),r.setAttribute("stroke-linejoin","round"),r.setAttribute("aria-hidden","true"),r.setAttribute("focusable","false");for(let s of Wn[e]){let i=document.createElementNS(Xn,"path");i.setAttribute("d",s),i.setAttribute("vector-effect","non-scaling-stroke"),r.append(i)}return r}var Gn="http://www.w3.org/2000/svg";function Qr(){let e=document.createElementNS(Gn,"svg");e.setAttribute("viewBox","0 0 16 16"),e.setAttribute("width","14"),e.setAttribute("height","14"),e.setAttribute("fill","none"),e.setAttribute("stroke","currentColor"),e.setAttribute("stroke-width","1.5"),e.setAttribute("stroke-linecap","round"),e.setAttribute("stroke-linejoin","round"),e.setAttribute("focusable","false");let t=document.createElementNS(Gn,"path");return t.setAttribute("d","M6 3.5 10.5 8 6 12.5"),e.append(t),e}function Un(){let e=f("span",{class:"lp-guides","aria-hidden":"true"}),t=f("span",{class:"lp-twisty","aria-hidden":"true"},[Qr()]),n=f("span",{class:"lp-tag"}),o=f("span",{class:"lp-name"}),r=f("span",{class:"lp-comp"}),s=f("span",{class:"lp-text"}),i=f("div",{class:"lp-row",role:"treeitem",tabindex:"-1"},[e,t,n,o,r,s]),d=-1,l="",p="",u=-1;function m(a){a!==d&&(d=a,i.style.setProperty("--lp-level",String(a)),e.replaceChildren(...Array.from({length:a},(y,h)=>{let c=f("i");return c.style.left=`${Ne+h*De+An}px`,c})))}function g(a){let y=[a.tag,a.name,a.component,a.text].join("\0");y!==p&&(p=y,n.textContent=a.tag,o.textContent=a.name??"",o.hidden=a.name===null,r.textContent=a.component??"",r.hidden=a.component===null,s.textContent=a.text??"",s.hidden=a.text===null)}return{el:i,apply({index:a,row:y,content:h,selected:c}){a!==u&&(u=a,i.style.transform=`translateY(${a*G}px)`),m(Math.min(y.depth,Cn));let E=[y.depth,y.hasChildren,y.expanded,y.posInSet,y.setSize,c].join("|");E!==l&&(l=E,i.setAttribute("aria-level",String(y.depth+1)),i.setAttribute("aria-posinset",String(y.posInSet)),i.setAttribute("aria-setsize",String(y.setSize)),i.setAttribute("aria-selected",String(c)),y.hasChildren?i.setAttribute("aria-expanded",String(y.expanded)):i.removeAttribute("aria-expanded"),i.toggleAttribute("data-parent",y.hasChildren),i.toggleAttribute("data-open",y.expanded),i.toggleAttribute("data-selected",c)),g(h)},setHover(a){i.toggleAttribute("data-hover",a)},setActive(a){i.setAttribute("tabindex",a?"0":"-1")}}}var we={title:"\u0421\u043B\u043E\u0438",close:"\u0417\u0430\u043A\u0440\u044B\u0442\u044C \u043F\u0430\u043D\u0435\u043B\u044C \u0441\u043B\u043E\u0435\u0432",treeLabel:"\u0414\u0435\u0440\u0435\u0432\u043E \u044D\u043B\u0435\u043C\u0435\u043D\u0442\u043E\u0432 \u0441\u0442\u0440\u0430\u043D\u0438\u0446\u044B",empty:"\u041D\u0430 \u0441\u0442\u0440\u0430\u043D\u0438\u0446\u0435 \u043D\u0435\u0442 \u044D\u043B\u0435\u043C\u0435\u043D\u0442\u043E\u0432"};function Vn(e){let t=f("h2",{class:"lp-title"},[we.title]),n=f("button",{class:"uk-iconbtn lp-close",type:"button","aria-label":we.close});n.append(X("close",ve));let o=f("header",{class:"lp-head"},[t,n]),r=f("div",{class:"lp-tree",role:"tree","aria-label":we.treeLabel,"data-own-keys":Pn}),s=f("div",{class:"lp-scroll"},[r]),i=f("p",{class:"lp-empty",hidden:""},[we.empty]),d=f("aside",{class:"lp","aria-label":we.title},[o,s,i]);e.append(d);let l=new Map,p=new WeakMap,u=null,m=-1;function g(){return e.getRootNode()}return{element:d,scroller:s,tree:r,closeButton:n,setOpen(a){d.toggleAttribute("data-open",a)},setEmpty(a){i.hidden=!a},paint({rows:a,start:y,end:h,active:c,activeIndex:x,selected:E,hovered:A,describe:b}){let T=a.length*G;T!==m&&(m=T,r.style.height=`${T}px`),u=A;let L=[];for(let R=y;R<h;R++)L.push(R);x>=0&&(x<y||x>=h)&&(L.push(x),L.sort((R,_)=>R-_));let C=new Set;for(let R of L)C.add(a[R].element);let O=c!==null&&g().activeElement===l.get(c)?.el;for(let[R,_]of l)C.has(R)||(_.el.remove(),l.delete(R));let B=r.firstElementChild;for(let R of L){let _=a[R],$=l.get(_.element);$||($=Un(),l.set(_.element,$),p.set($.el,_.element)),$.apply({index:R,row:_,content:b(_),selected:_.element===E}),$.setActive(_.element===c),$.setHover(_.element===u),$.el===B?B=B.nextElementSibling:r.insertBefore($.el,B)}let M=c?l.get(c):void 0;O&&M&&g().activeElement!==M.el&&M.el.focus({preventScroll:!0})},elementAt(a){let y=a instanceof Element?a.closest('[role="treeitem"]'):null;return y?p.get(y)??null:null},isTwisty(a){return a instanceof Element&&a.closest(".lp-twisty")!==null},markHover(a){u&&l.get(u)?.setHover(!1),u=a,a&&l.get(a)?.setHover(!0)},markActive(a){for(let[y,h]of l)h.setActive(y===a)},focusRow(a){l.get(a)?.el.focus({preventScroll:!0})},hasFocus(){let a=g().activeElement;return a!==null&&d.contains(a)},clear(){for(let a of l.values())a.el.remove();l.clear(),u=null,m=-1}}}var ei=2;function ti(){return typeof matchMedia=="function"&&matchMedia("(prefers-reduced-motion: reduce)").matches}function Kn(e){let{store:t}=e,n=Vn(e.layers.panels),o=Dn({root:document.documentElement,accept:k=>!be.has(k.localName)&&!e.isOverlayNode(k)}),{scroller:r}=n,s=!1,i=null,d=new Map,l=null,p;function u(k){let v=d.get(k.element);return v||(v=Bn(k.element,!k.hasChildren),d.set(k.element,v)),v}function m(){if(i&&o.indexOf(i)>=0)return;let{selected:k}=t.get(),v=k?o.reveal(k):-1;i=o.rows()[Math.max(v,0)]?.element??null}function g(){if(!s)return;m();let k=o.rows(),{start:v,end:w}=zn({scrollTop:r.scrollTop,viewportHeight:r.clientHeight,count:k.length,rowHeight:G,overscan:Nn});n.setEmpty(k.length<=ei),n.paint({rows:k,start:v,end:w,active:i,activeIndex:i?o.indexOf(i):-1,selected:t.get().selected,hovered:t.get().hovered,describe:u})}let a=J(()=>(g(),!1));function y(k){let v=k*G,w=v+G;v<r.scrollTop?r.scrollTop=v:w>r.scrollTop+r.clientHeight&&(r.scrollTop=w-r.clientHeight)}function h(k,v){i=k;let w=o.indexOf(k);w>=0&&y(w),g(),n.markActive(k),v&&n.focusRow(k)}function c(k,v){let w=o.reveal(k);if(w<0)return;i=o.rows()[w].element,g();let I=Fn({index:w,scrollTop:r.scrollTop,viewportHeight:r.clientHeight,count:o.rows().length,rowHeight:G});I!==null&&(typeof r.scrollTo=="function"?r.scrollTo({top:I,behavior:v&&!ti()?"smooth":"auto"}):r.scrollTop=I)}function x(k){t.set({selected:k})}function E(k){x(k),e.events.emit("pick",{element:k})}let A=null,b=!1;function T(k){return n.elementAt(k.target)}function L(k){let v=T(k);v&&(b||(b=!0,A=t.get().hovered),t.set({hovered:v}))}function C(){b&&(b=!1,t.set({hovered:A?.isConnected?A:null}),A=null)}function O(k){let v=T(k);v&&(i=v,n.markActive(v),t.set({hovered:v}))}function B(k){let v=T(k);if(v){if(i=v,n.isTwisty(k.target)){o.toggle(v),g();return}n.markActive(v),x(v)}}function M(k){let v=T(k);v&&!n.isTwisty(k.target)&&E(v)}function R(k){if(k.altKey||k.ctrlKey||k.metaKey||!i)return;if(k.code==="Enter"||k.code==="NumpadEnter"||k.code==="Space"){k.preventDefault(),k.code==="Space"?x(i):E(i);return}let v=$n(k.code,o.rows(),o.indexOf(i));if(!v)return;k.preventDefault();let w=o.rows()[v.index].element;v.kind==="expand"?o.expand(w):v.kind==="collapse"&&o.collapse(w),h(w,!0)}n.tree.addEventListener("pointerover",L),n.tree.addEventListener("pointerleave",C),n.tree.addEventListener("focusin",O),n.tree.addEventListener("click",B),n.tree.addEventListener("dblclick",M),n.tree.addEventListener("keydown",R),n.closeButton.addEventListener("click",()=>t.set({panel:"none"}));let _=e.onEscape(()=>!s||!n.hasFocus()?!1:(t.set({panel:"none"}),!0),10);function $(){let k;function v(){k=void 0;let P=r.scrollTop,D=Math.floor(P/G),ie=o.rows()[D]?.element??null;o.refresh(),d.clear();let K=ie?o.indexOf(ie):-1;K>=0&&K!==D&&(r.scrollTop=K*G+(P-D*G)),i&&o.indexOf(i)<0&&(i=null),g()}let w=new MutationObserver(P=>{k===void 0&&P.some(D=>!e.isOverlayNode(D.target))&&(k=setTimeout(v,Ln))});w.observe(document.documentElement,{subtree:!0,childList:!0,characterData:!0,attributes:!0,attributeFilter:["id","class"]});let I=()=>a.request();r.addEventListener("scroll",I,{passive:!0});let H=typeof ResizeObserver=="function"?new ResizeObserver(I):null;return H?.observe(r),()=>{clearTimeout(k),w.disconnect(),H?.disconnect(),r.removeEventListener("scroll",I)}}function F(){s=!0,clearTimeout(p),n.setOpen(!0),e.setInset("left",Be),o.refresh(),d.clear(),i=null,l=$();let{selected:k}=t.get();k?c(k,!1):g()}function z(){s=!1,l?.(),l=null,n.setOpen(!1),e.setInset("left",0),b=!1,p=setTimeout(()=>{n.clear(),d.clear()},xe)}let W=t.subscribe((k,v)=>{if(k.panel!==v.panel){k.panel==="layers"?F():s&&z();return}s&&(k.selected!==v.selected&&(k.selected?c(k.selected,!0):g()),k.hovered!==v.hovered&&n.markHover(k.hovered))});return t.get().panel==="layers"&&F(),{destroy(){W(),_(),a.stop(),clearTimeout(p),l?.(),l=null,s&&e.setInset("left",0),s=!1,n.element.remove()}}}function ht(e,t){try{if("adoptedStyleSheets"in e&&typeof CSSStyleSheet=="function"){let o=new CSSStyleSheet;o.replaceSync(t),e.adoptedStyleSheets=[...e.adoptedStyleSheets,o];return}}catch{}let n=document.createElement("style");n.textContent=t,e.append(n)}function ue(){let e=document.documentElement;return{width:e.clientWidth||window.innerWidth,height:e.clientHeight||window.innerHeight}}var ni={0:me.stroke,1:me.strokeChain,2:me.strokeTarget};function Yn(e,t){let n=f("canvas",{class:"xray"});n.setAttribute("aria-hidden","true"),e.append(n);let o=n.getContext("2d"),r=1,s=0,i=0;function d(l,p){if(!o)return;let u=l.filter(m=>m.emphasis===p);if(u.length!==0){o.globalAlpha=ni[p],o.beginPath();for(let m of u){let g=Math.round(m.x*r)/r+.5,a=Math.round(m.y*r)/r+.5,y=Math.round((m.x+m.width)*r)/r-.5,h=Math.round((m.y+m.height)*r)/r-.5;o.rect(g,a,Math.max(0,y-g),Math.max(0,h-a))}o.stroke()}}return{resize(l,p,u){l===s&&p===i&&u===r||(s=l,i=p,r=u,n.width=Math.round(s*r),n.height=Math.round(i*r))},draw(l){if(!o)return;o.setTransform(r,0,0,r,0,0),o.clearRect(0,0,s,i);let p=l.filter(u=>u.kind==="box");o.fillStyle=t.accent,o.strokeStyle=t.accent,o.lineWidth=1;for(let u of p)o.globalAlpha=u.emphasis===2?me.fillTarget:me.fill,o.fillRect(u.x,u.y,u.width,u.height);d(p,0),d(p,1),d(p,2),o.font=`${_n}px ${t.mono}`,o.textBaseline="middle";for(let u of l)u.kind==="label"&&(o.globalAlpha=me.label,o.fillStyle=t.background,o.fillRect(u.x,u.y,u.width,u.height),o.globalAlpha=1,o.fillStyle=t.text,o.fillText(u.text,u.x+Ce,u.y+u.height/2));o.globalAlpha=1},destroy(){n.remove()}}}var oi="http://www.w3.org/2000/svg";function ri(e,t){return t===document.body||t===document.documentElement?!1:[e.overflowX,e.overflowY,e.overflow].some(n=>n!==""&&n!=="visible")}function ii(e,t){return t==="fixed"||e==="fixed"?"fixed":e==="sticky"?"live":t}function gt(e,t=On){let n=[],o=new Map,r=[],s=window.scrollX,i=window.scrollY,d=[];for(document.body&&d.push({element:document.body,parent:-1,clipOwner:-1,mode:"page"});d.length>0&&n.length<t;){let l=d.pop(),{element:p}=l;if(be.has(p.localName)||e(p))continue;let u=getComputedStyle(p);if(u.display==="none"||u.opacity==="0")continue;let m=ii(u.position,l.mode),g=u.position==="absolute"||u.position==="fixed",a=g?-1:l.clipOwner,y=l.parent,h=a,c=p.getBoundingClientRect();if(c.width>0&&c.height>0&&u.visibility!=="hidden"&&u.visibility!=="collapse"){let A=n.length,b=c.width>=Fe&&c.height>=Xe;n.push({element:p,depth:y<0?0:n[y].depth+1,parent:y,clipParent:a,label:b?We(p)??V(p):null,x:c.x,y:c.y,width:c.width,height:c.height,mode:m,baseX:c.x,baseY:c.y,scrollX:s,scrollY:i}),o.set(p,A),m==="live"&&r.push(A),y=A,ri(u,p)&&(h=A)}else g&&(h=-1);if(p.namespaceURI===oi)continue;let E=p.children;for(let A=E.length-1;A>=0;A--)d.push({element:E[A],parent:y,clipOwner:h,mode:m})}return{items:n,indexOf:o,live:r}}function Ge(e,t,n){let o=e.element.getBoundingClientRect();e.baseX=o.x,e.baseY=o.y,e.x=o.x,e.y=o.y,e.width=o.width,e.height=o.height,e.scrollX=t,e.scrollY=n}function qn(e,t,n){for(let o of e)o.mode==="page"?(o.x=o.baseX-(t-o.scrollX),o.y=o.baseY-(n-o.scrollY)):o.mode==="fixed"&&(o.x=o.baseX,o.y=o.baseY)}function jn(e,t){let n=Math.max(e.x,t.x),o=Math.max(e.y,t.y),r=Math.min(e.x+e.width,t.x+t.width),s=Math.min(e.y+e.height,t.y+t.height);return{x:n,y:o,width:Math.max(0,r-n),height:Math.max(0,s-o)}}function Zn(e,t){return e.x<t.x+t.width&&t.x<e.x+e.width&&e.y<t.y+t.height&&t.y<e.y+e.height}function si(e,t,n,o){let r=Math.max(t.x,0)+1,s=Math.max(t.y,0)+1,i=Math.min(t.x+t.width,n.width),d=Math.min(t.y+t.height,n.height);if(s+mt>d)return null;let l=Math.floor((i-r-2*Ce)/pt);if(l<Mn)return null;let p=e.length>l?`${e.slice(0,l-1)}\u2026`:e,u=p.length*pt+2*Ce,m={x:r,y:s,width:u,height:mt};return o.some(g=>Zn(m,g))?null:{box:m,text:p}}function Jn(e,{viewport:t,highlight:n}){let o={x:0,y:0,width:t.width,height:t.height},r=e.length>Rn,s=new Map;function i(a){let y=s.get(a);if(y)return y;let h=e[a],c={x:h.x,y:h.y,width:h.width,height:h.height},x=h.clipParent>=0?jn(c,i(h.clipParent)):c;return s.set(a,x),x}let d=new Set;for(let a=n;a>=0&&a<e.length&&!d.has(a);){d.add(a);let y=e[a].parent;a=y<a?y:-1}let l=[],p=[],u=[];e.forEach((a,y)=>{let h=d.has(y);if(r&&!h&&a.width<ut&&a.height<ut)return;let c={x:a.x,y:a.y,width:a.width,height:a.height};if(a.clipParent>=0&&(c=jn(c,i(a.clipParent))),c.width<=0||c.height<=0||!Zn(c,o))return;let x=y===n?2:h?1:0,E={kind:"box",...c,depth:a.depth,emphasis:x};(x===0?l:p).push(E),a.label&&c.width>=Fe&&c.height>=Xe&&u.push({text:a.label,visible:c})});let m=[],g=[];for(let{text:a,visible:y}of u){let h=si(a,y,o,m);h&&(m.push(h.box),g.push({kind:"label",...h.box,text:h.text}))}return[...l,...p,...g]}var ai=8;function li(e){let t=getComputedStyle(e.host),n=(o,r)=>t.getPropertyValue(o).trim()||r;return{accent:e.config.accent,background:n("--uk-bg","#1b1c1f"),text:n("--uk-text","#ececee"),mono:n("--uk-mono","ui-monospace, Menlo, monospace")}}function Qn(e){let{store:t}=e,n=null;function o(){let i=Yn(e.layers.canvas,li(e)),d=gt(e.isOverlayNode),l=!1,p=new Set,u,m=0;function g(){let C=window.scrollX,O=window.scrollY,B=ue(),M=window.devicePixelRatio||1,{items:R,indexOf:_,live:$}=d;if(l)for(let W of R)Ge(W,C,O);else{if(p.size>0)for(let W of R)for(let k of p)k.contains(W.element)&&Ge(W,C,O);for(let W of $)Ge(R[W],C,O)}l=!1,p.clear(),qn(R,C,O);let F=t.get().hovered;for(;F&&!_.has(F);)F=F.parentElement;let z=Jn(R,{viewport:B,highlight:F?_.get(F):-1});return i.resize(B.width,B.height,M),i.draw(z),!1}let a=J(g);function y(){let C=performance.now();d=gt(e.isOverlayNode),m=performance.now()-C,l=!1,p.clear()}function h(){if(u!==void 0)return;let C=Math.max(In,m*ai);u=setTimeout(()=>{u=void 0,y(),a.request()},C)}function c(C){let O=C.target;O instanceof Element&&p.add(O),a.request()}function x(){l=!0,h(),a.request()}let E=()=>h(),A=C=>{C.target instanceof Node&&e.isOverlayNode(C.target)||h()};window.addEventListener("scroll",c,{capture:!0,passive:!0}),window.addEventListener("resize",x,{passive:!0});for(let C of["load","transitionend","animationend"])window.addEventListener(C,A,{capture:!0,passive:!0});let b=new MutationObserver(C=>{C.some(O=>!e.isOverlayNode(O.target))&&h()});b.observe(document.documentElement,{subtree:!0,childList:!0,characterData:!0,attributes:!0,attributeFilter:["class","style","hidden","open"]});let T=typeof ResizeObserver=="function"?new ResizeObserver(E):null;T?.observe(document.documentElement);let L=t.subscribe((C,O)=>{C.hovered!==O.hovered&&a.request()});return a.request(),()=>{a.stop(),clearTimeout(u),L(),b.disconnect(),T?.disconnect(),window.removeEventListener("scroll",c,{capture:!0}),window.removeEventListener("resize",x);for(let C of["load","transitionend","animationend"])window.removeEventListener(C,A,{capture:!0});i.destroy()}}function r(){let{xray:i,mode:d}=t.get(),l=i&&d!=="off";l&&!n?n=o():!l&&n&&(n(),n=null)}let s=t.subscribe(r);return r(),{destroy(){s(),n?.(),n=null}}}function eo(e){e.addStyles(Hn);let t=Qn(e),n=Kn(e);e.onDestroy(()=>{t.destroy(),n.destroy()})}var ci=150;function to(e){let t=new Map,n=new Set,o=null,r=null,s=!1;function i(){o=null,t.clear();for(let u of[...n])u()}function d(){t.clear(),!(r||typeof MutationObserver!="function")&&(r=new MutationObserver(()=>{o!==null&&clearTimeout(o),o=setTimeout(i,ci)}),r.observe(document.documentElement,{childList:!0,subtree:!0}))}function l(){r?.disconnect(),r=null,o!==null&&clearTimeout(o),o=null,t.clear()}e.get().mode!=="off"&&d();let p=e.subscribe((u,m)=>{s||u.mode===m.mode||(m.mode==="off"?d():u.mode==="off"&&l())});return{find(u){let m=t.get(u.id);if(m===null||m?.isConnected)return m;let g=it(u.anchor);return t.set(u.id,g),g},subscribe(u){return n.add(u),()=>{n.delete(u)}},destroy(){s=!0,p(),l(),n.clear()}}}function Ee(e){let t=e.source??e.sourceNearest;return{name:q(e.components??[])??e.path.at(-1)??e.tag,place:t?`${t.file}:${t.line}`:null}}var di=["image/png","image/jpeg","image/webp","image/gif"];function no(e,t){return di.includes(e.type)?t>=ne.attachmentsPerMessage?"count":e.size>ne.attachmentBytes?"size":null:"type"}function oo(e){if(!e)return[];let t=[];for(let n of Array.from(e.items??[])){if(n.kind!=="file"||!n.type.startsWith("image/"))continue;let o=n.getAsFile();o&&t.push(o)}return t}function ro(e){return new Promise((t,n)=>{let o=new FileReader;o.onerror=()=>n(o.error??new Error("read failed")),o.onload=()=>{let r=String(o.result);t(r.slice(r.indexOf(",")+1))},o.readAsDataURL(e)})}var ui={open:"\u041D\u043E\u0432\u043E\u0435",in_progress:"\u0412 \u0440\u0430\u0431\u043E\u0442\u0435",question:"\u0412\u043E\u043F\u0440\u043E\u0441 \u0430\u0433\u0435\u043D\u0442\u0430",review:"\u041D\u0430 \u043F\u0440\u043E\u0432\u0435\u0440\u043A\u0435",done:"\u0412\u044B\u043F\u043E\u043B\u043D\u0435\u043D\u043E",dismissed:"\u0423\u0434\u0430\u043B\u0435\u043D\u043E"},N={status:ui,commentDialog:"\u041D\u043E\u0432\u043E\u0435 \u0437\u0430\u043C\u0435\u0447\u0430\u043D\u0438\u0435",commentField:"\u0422\u0435\u043A\u0441\u0442 \u0437\u0430\u043C\u0435\u0447\u0430\u043D\u0438\u044F",commentPlaceholder:"\u0427\u0442\u043E \u043D\u0435 \u0442\u0430\u043A \u0441 \u044D\u0442\u0438\u043C \u044D\u043B\u0435\u043C\u0435\u043D\u0442\u043E\u043C?",anchorChip:"\u042D\u043B\u0435\u043C\u0435\u043D\u0442 \u0437\u0430\u043C\u0435\u0447\u0430\u043D\u0438\u044F",send:"\u041E\u0442\u043F\u0440\u0430\u0432\u0438\u0442\u044C",sending:"\u041E\u0442\u043F\u0440\u0430\u0432\u043A\u0430\u2026",cancel:"\u041E\u0442\u043C\u0435\u043D\u0430",save:"\u0421\u043E\u0445\u0440\u0430\u043D\u0438\u0442\u044C",textRequired:"\u041D\u0430\u043F\u0438\u0448\u0438\u0442\u0435 \u0442\u0435\u043A\u0441\u0442",imageAlt:e=>`\u0412\u0441\u0442\u0430\u0432\u043B\u0435\u043D\u043D\u0430\u044F \u043A\u0430\u0440\u0442\u0438\u043D\u043A\u0430 ${e}`,imageRemove:e=>`\u0423\u0431\u0440\u0430\u0442\u044C \u043A\u0430\u0440\u0442\u0438\u043D\u043A\u0443 ${e}`,imageTray:"\u0412\u043B\u043E\u0436\u0435\u043D\u043D\u044B\u0435 \u043A\u0430\u0440\u0442\u0438\u043D\u043A\u0438",imageType:"\u041F\u043E\u0434\u0445\u043E\u0434\u044F\u0442 PNG, JPEG, WebP \u0438 GIF",imageTooLarge:e=>`\u041A\u0430\u0440\u0442\u0438\u043D\u043A\u0430 \u0431\u043E\u043B\u044C\u0448\u0435 ${e} \u041C\u0411`,imageTooMany:e=>`\u041D\u0435 \u0431\u043E\u043B\u044C\u0448\u0435 ${e} \u043A\u0430\u0440\u0442\u0438\u043D\u043E\u043A`,imageFailed:"\u041D\u0435 \u0443\u0434\u0430\u043B\u043E\u0441\u044C \u043F\u0440\u043E\u0447\u0438\u0442\u0430\u0442\u044C \u043A\u0430\u0440\u0442\u0438\u043D\u043A\u0443",errors:{network:"\u041D\u0435\u0442 \u0441\u0432\u044F\u0437\u0438 \u0441 \u0441\u0435\u0440\u0432\u0435\u0440\u043E\u043C. \u0412\u0432\u0435\u0434\u0451\u043D\u043D\u043E\u0435 \u0441\u043E\u0445\u0440\u0430\u043D\u0435\u043D\u043E, \u043C\u043E\u0436\u043D\u043E \u043F\u043E\u0432\u0442\u043E\u0440\u0438\u0442\u044C.",invalid_transition:"\u0421\u0442\u0430\u0442\u0443\u0441 \u0437\u0430\u043C\u0435\u0447\u0430\u043D\u0438\u044F \u0443\u0436\u0435 \u0438\u0437\u043C\u0435\u043D\u0438\u043B\u0441\u044F, \u0434\u0435\u0439\u0441\u0442\u0432\u0438\u0435 \u043D\u0435\u0434\u043E\u0441\u0442\u0443\u043F\u043D\u043E.",not_found:"\u0417\u0430\u043C\u0435\u0447\u0430\u043D\u0438\u0435 \u043D\u0435 \u043D\u0430\u0439\u0434\u0435\u043D\u043E: \u0432\u043E\u0437\u043C\u043E\u0436\u043D\u043E, \u0435\u0433\u043E \u0443\u0434\u0430\u043B\u0438\u043B\u0438.",too_large:"\u0421\u043B\u0438\u0448\u043A\u043E\u043C \u0431\u043E\u043B\u044C\u0448\u043E\u0439 \u0437\u0430\u043F\u0440\u043E\u0441: \u0443\u043C\u0435\u043D\u044C\u0448\u0438\u0442\u0435 \u0442\u0435\u043A\u0441\u0442 \u0438\u043B\u0438 \u043A\u0430\u0440\u0442\u0438\u043D\u043A\u0438.",unsupported_media:"\u042D\u0442\u043E\u0442 \u0442\u0438\u043F \u0444\u0430\u0439\u043B\u0430 \u043D\u0435 \u043F\u043E\u0434\u0434\u0435\u0440\u0436\u0438\u0432\u0430\u0435\u0442\u0441\u044F.",bad_request:"\u0421\u0435\u0440\u0432\u0435\u0440 \u043D\u0435 \u043F\u0440\u0438\u043D\u044F\u043B \u0437\u0430\u043F\u0440\u043E\u0441. \u041F\u0440\u043E\u0432\u0435\u0440\u044C\u0442\u0435 \u0442\u0435\u043A\u0441\u0442.",forbidden:"\u0421\u0435\u0440\u0432\u0435\u0440 \u043E\u0442\u043A\u043B\u043E\u043D\u0438\u043B \u0437\u0430\u043F\u0440\u043E\u0441.",internal:"\u041D\u0435 \u0443\u0434\u0430\u043B\u043E\u0441\u044C \u0432\u044B\u043F\u043E\u043B\u043D\u0438\u0442\u044C \u0434\u0435\u0439\u0441\u0442\u0432\u0438\u0435. \u041F\u043E\u043F\u0440\u043E\u0431\u0443\u0439\u0442\u0435 \u0435\u0449\u0451 \u0440\u0430\u0437.",generic:"\u041D\u0435 \u0443\u0434\u0430\u043B\u043E\u0441\u044C \u0432\u044B\u043F\u043E\u043B\u043D\u0438\u0442\u044C \u0434\u0435\u0439\u0441\u0442\u0432\u0438\u0435. \u041F\u043E\u043F\u0440\u043E\u0431\u0443\u0439\u0442\u0435 \u0435\u0449\u0451 \u0440\u0430\u0437."},threadDialog:e=>`\u0417\u0430\u043C\u0435\u0447\u0430\u043D\u0438\u0435 ${e}`,close:"\u0417\u0430\u043A\u0440\u044B\u0442\u044C",authorUser:"\u0412\u044B",authorAgent:"\u0410\u0433\u0435\u043D\u0442",kindLabel:{comment:"",reply:"\u041E\u0442\u0432\u0435\u0442",reopen:"\u0412\u043E\u0437\u0432\u0440\u0430\u0449\u0435\u043D\u043E",accept:"\u041F\u0440\u0438\u043D\u044F\u0442\u043E",dismiss:"\u0423\u0434\u0430\u043B\u0435\u043D\u043E",question:"\u0412\u043E\u043F\u0440\u043E\u0441",resolution:"\u041E\u0442\u0447\u0451\u0442"},messages:"\u041F\u0435\u0440\u0435\u043F\u0438\u0441\u043A\u0430",filesChanged:"\u0418\u0437\u043C\u0435\u043D\u0451\u043D\u043D\u044B\u0435 \u0444\u0430\u0439\u043B\u044B",elementNotFoundNotice:"\u042D\u043B\u0435\u043C\u0435\u043D\u0442 \u043D\u0435 \u043D\u0430\u0439\u0434\u0435\u043D \u043D\u0430 \u0441\u0442\u0440\u0430\u043D\u0438\u0446\u0435",actions:{accept:"\u041F\u0440\u0438\u043D\u044F\u0442\u044C",reopen:"\u0412\u0435\u0440\u043D\u0443\u0442\u044C",reopenFromHistory:"\u0412\u0435\u0440\u043D\u0443\u0442\u044C \u0432 \u0440\u0430\u0431\u043E\u0442\u0443",reply:"\u041E\u0442\u0432\u0435\u0442\u0438\u0442\u044C",edit:"\u0418\u0437\u043C\u0435\u043D\u0438\u0442\u044C",dismiss:"\u0423\u0434\u0430\u043B\u0438\u0442\u044C"},replyField:"\u041E\u0442\u0432\u0435\u0442 \u0430\u0433\u0435\u043D\u0442\u0443",replyPlaceholder:"\u0412\u0430\u0448 \u043E\u0442\u0432\u0435\u0442",reopenField:"\u0423\u0442\u043E\u0447\u043D\u0435\u043D\u0438\u0435 \u043A \u0432\u043E\u0437\u0432\u0440\u0430\u0442\u0443",reopenPlaceholder:"\u0427\u0442\u043E \u043D\u0443\u0436\u043D\u043E \u0438\u0441\u043F\u0440\u0430\u0432\u0438\u0442\u044C?",editField:"\u041D\u043E\u0432\u044B\u0439 \u0442\u0435\u043A\u0441\u0442 \u0437\u0430\u043C\u0435\u0447\u0430\u043D\u0438\u044F",pinLabel:(e,t)=>`\u0417\u0430\u043C\u0435\u0447\u0430\u043D\u0438\u0435 ${e}: ${t}`,panel:"\u0417\u0430\u043C\u0435\u0447\u0430\u043D\u0438\u044F",panelClose:"\u0417\u0430\u043A\u0440\u044B\u0442\u044C \u043F\u0430\u043D\u0435\u043B\u044C \u0437\u0430\u043C\u0435\u0447\u0430\u043D\u0438\u0439",tabs:"\u0420\u0430\u0437\u0434\u0435\u043B\u044B \u0437\u0430\u043C\u0435\u0447\u0430\u043D\u0438\u0439",tabActive:"\u0410\u043A\u0442\u0438\u0432\u043D\u044B\u0435",tabHistory:"\u0418\u0441\u0442\u043E\u0440\u0438\u044F",emptyActive:"\u0410\u043A\u0442\u0438\u0432\u043D\u044B\u0445 \u0437\u0430\u043C\u0435\u0447\u0430\u043D\u0438\u0439 \u043D\u0435\u0442",emptyHistory:"\u0418\u0441\u0442\u043E\u0440\u0438\u044F \u043F\u0443\u0441\u0442\u0430",loading:"\u0417\u0430\u0433\u0440\u0443\u0437\u043A\u0430 \u0437\u0430\u043C\u0435\u0447\u0430\u043D\u0438\u0439",loadError:"\u041D\u0435 \u0443\u0434\u0430\u043B\u043E\u0441\u044C \u0437\u0430\u0433\u0440\u0443\u0437\u0438\u0442\u044C \u0437\u0430\u043C\u0435\u0447\u0430\u043D\u0438\u044F",retry:"\u041F\u043E\u0432\u0442\u043E\u0440\u0438\u0442\u044C",offline:"\u041D\u0435\u0442 \u0441\u0432\u044F\u0437\u0438 \u0441 \u0441\u0435\u0440\u0432\u0435\u0440\u043E\u043C",elementMissing:"\u044D\u043B\u0435\u043C\u0435\u043D\u0442 \u043D\u0435 \u043D\u0430\u0439\u0434\u0435\u043D",agentAnswer:"\u041E\u0442\u0432\u0435\u0442 \u0430\u0433\u0435\u043D\u0442\u0430"};var pi=new Set(["bad_request","forbidden","not_found","invalid_transition","too_large","unsupported_media","internal"]),Y=class extends Error{constructor(n,o,r){super(o);se(this,"code");se(this,"status");this.name="NotesTransportError",this.code=n,r!==void 0&&(this.status=r)}};function io(e){return typeof e=="string"&&pi.has(e)?e:"internal"}function re(e){return typeof e=="object"&&e!==null}function ao(e){try{return JSON.parse(e)}catch{return}}function mi(e){return re(e)?e.type==="upsert"?re(e.note):e.type==="remove"&&typeof e.id=="number":!1}function fi(e,t){let n=re(t)?t.error:void 0;return re(n)&&typeof n.message=="string"?new Y(io(n.code),n.message,e):new Y("internal",`Request failed with status ${e}`,e)}async function so(e,t){let n;try{n=await fetch(e,t)}catch(r){let s=r instanceof Error?r.message:String(r);throw new Y("network",`Cannot reach the ukazka server: ${s}`)}let o=ao(await n.text());if(!n.ok)throw fi(n.status,o);if(o===void 0)throw new Y("internal","The ukazka server sent an unreadable answer",n.status);return o}function yt(){return new Y("internal","The ukazka server sent an unexpected answer")}function lo(e){let t=e.replace(/\/+$/,""),n=new Set,o=null,r=(l,p)=>so(`${t}${l}`,{method:"POST",headers:{"content-type":"application/json",accept:"application/json"},body:JSON.stringify(p)}),s=l=>{for(let p of[...n])try{p.notify(l)}catch(u){queueMicrotask(()=>{throw u})}},i=()=>{o||typeof EventSource>"u"||(o=new EventSource(`${t}/api/events`),o.addEventListener("note",l=>{let p=ao(l.data);mi(p)&&s(p)}))},d=()=>{o?.close(),o=null};return{kind:"http",capabilities:{live:!0,attachments:!0,screenshot:!1},async list(){let l=await so(`${t}/api/notes`,{headers:{accept:"application/json"}});if(!re(l)||!Array.isArray(l.notes))throw yt();return l.notes},async create(l){let p=await r("/api/notes",l);if(!re(p)||!re(p.note))throw yt();return p.note},async act(l,p){let u=await r(`/api/notes/${l}/actions`,p);if(!re(u)||!re(u.note))throw yt();return u.note},subscribe(l){let p={notify:l};return n.add(p),i(),()=>{n.delete(p)&&n.size===0&&d()}},attachmentUrl(l){return`${t}/api/attachments/${encodeURIComponent(l)}`}}}var bt=N.errors;function Ue(e){return e instanceof Y&&e.code in bt?bt[e.code]:bt.generic}function xt(e){return e instanceof Y&&e.code==="network"}var hi={type:()=>N.imageType,size:()=>N.imageTooLarge(ne.attachmentBytes/(1024*1024)),count:()=>N.imageTooMany(ne.attachmentsPerMessage)};function gi(e,t,n){return typeof URL.createObjectURL=="function"?{url:URL.createObjectURL(e),owned:!0}:{url:`data:${t};base64,${n}`,owned:!1}}function Ve(e){let t=f("textarea",{class:"cmp-field",rows:"3",placeholder:e.placeholder,"aria-label":e.fieldLabel});t.value=e.initialText??"";let n=f("ul",{class:"cmp-tray","aria-label":N.imageTray,hidden:""}),o=f("p",{class:"cmp-msg",hidden:""}),r=f("button",{class:"cmp-send",type:"submit"},[e.submitLabel]),s=e.onCancel?f("button",{class:"cmp-cancel",type:"button"},[e.cancelLabel??N.cancel]):null,i=f("form",{class:"cmp",novalidate:""},[t,n,o,f("div",{class:"cmp-actions"},[s,r])]),d=[],l=0,p=!1,u=!1;function m(x,E="alert"){o.hidden=x===null,o.textContent=x??"",o.setAttribute("role",E)}function g(x){x.owned&&URL.revokeObjectURL(x.url)}function a(){n.hidden=d.length===0,n.replaceChildren(...d.map((x,E)=>{let A=E+1,b=f("button",{class:"cmp-thumb-remove",type:"button","aria-label":N.imageRemove(A)});return b.textContent="\xD7",b.addEventListener("click",()=>{d.splice(d.indexOf(x),1),g(x),a(),t.focus()}),f("li",{class:"cmp-thumb"},[f("img",{src:x.url,alt:N.imageAlt(A)}),b])}))}async function y(x){let E=no(x,d.length+l);if(E){m(hi[E](),"status");return}l++;try{let A=await ro(x);if(u)return;d.push({mime:x.type,dataBase64:A,...gi(x,x.type,A)}),m(null),a()}catch{m(N.imageFailed)}finally{l--}}function h(x){p=x,r.disabled=x,r.textContent=x?N.sending:e.submitLabel,i.setAttribute("aria-busy",String(x))}async function c(){if(p)return;let x=t.value.trim();if(x===""){m(N.textRequired),t.focus();return}m(null),h(!0);try{await e.onSubmit({text:x,attachments:d.map(({mime:E,dataBase64:A})=>({mime:E,dataBase64:A}))})}catch(E){if(u)return;m(Ue(E)),h(!1),t.focus();return}u||h(!1)}return i.addEventListener("submit",x=>{x.preventDefault(),c()}),t.addEventListener("keydown",x=>{x.key==="Enter"&&!x.shiftKey&&!x.isComposing?(x.preventDefault(),c()):x.key==="Escape"&&e.onCancel&&(x.preventDefault(),x.stopPropagation(),e.onCancel())}),t.addEventListener("paste",x=>{if(!e.allowImages)return;let E=oo(x.clipboardData);if(E.length!==0){x.preventDefault();for(let A of E)y(A)}}),s?.addEventListener("click",()=>e.onCancel?.()),{element:i,focus:()=>t.focus(),destroy(){u=!0;for(let x of d.splice(0))g(x)}}}function Ke(e,t=36){if(e.length<=t)return e;let n=e.split("/"),r=n.pop();if(n.length===0)return e;for(let s=n.length-1;s>=0;s--){let i=`${n[s]}/${r}`;if(`\u2026/${i}`.length>t)break;r=i}return`\u2026/${r}`}function Ye(e){let{summary:t}=e,n=f("span",{class:"uk-chip win-chip"},[f("span",{class:"uk-mono win-chip-name"},[t.name]),t.place?f("span",{class:"uk-mono uk-dim win-chip-place"},[Ke(t.place)]):null]);n.title=t.place?`${t.name} ${t.place}`:t.name;let o=f("button",{class:"uk-iconbtn win-close",type:"button"},[X("close",ve)]);return o.setAttribute("aria-label",N.close),o.addEventListener("click",e.onClose),f("header",{class:"win-head"},[e.title?f("span",{class:"win-title"},[e.title]):null,n,o])}var yi=S.windowWidth;function co(e,t,n){let{transport:o,store:r}=e,s=null;function i(p){let u=Pe(p),m={element:p};s=m;let g=Ve({fieldLabel:N.commentField,placeholder:N.commentPlaceholder,submitLabel:N.send,allowImages:o.capabilities.attachments,onCancel:()=>a.close("dismiss"),onSubmit:async({text:y,attachments:h})=>{let c=p.isConnected?Pe(p):u,x;try{x=await o.create({text:y,page:{url:location.href,path:location.pathname,...document.title?{title:document.title}:{}},viewport:{width:window.innerWidth,height:window.innerHeight,dpr:window.devicePixelRatio||1},anchor:c,...h.length>0?{attachments:h}:{}})}catch(E){throw t.report(E),E}t.apply(x),n.current()===a&&a.close("done")}}),a=n.open({label:N.commentDialog,width:yi,anchorRect:()=>p.getBoundingClientRect(),content:[Ye({summary:Ee(u),onClose:()=>a.close("dismiss")}),g.element],onClose(y){g.destroy(),s===m&&(s=null),(y==="dismiss"||y==="done")&&r.get().selected===p&&r.set({selected:null})}});g.focus()}let d=e.events.on("pick",({element:p})=>i(p)),l=r.subscribe(p=>{s&&p.selected!==s.element&&n.current()?.close("gone")});return()=>{d(),l()}}function uo(e,t){try{let n=new URL(e,t);return n.origin===t?n.href:null}catch{return null}}function po(e,t){let o=/^[a-z][a-z0-9+.-]*:/i.test(e.url)?uo(e.url,t):null;return o||(e.path.startsWith("/")&&!e.path.startsWith("//")?uo(e.path,t):null)}var vt="ukazka:open-note";function bi(){try{return window.sessionStorage}catch{return null}}function xi(){return{navigate:e=>location.assign(e),storage:bi()}}function vi(e){try{let t=e?.getItem(vt);e?.removeItem(vt);let n=t?Number(t):Number.NaN;return Number.isInteger(n)?n:null}catch{return null}}function mo(e,t,n,o,r=xi()){function s(p){let u=n.find(p);if(u&&typeof u.scrollIntoView=="function"){let m=window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;u.scrollIntoView({behavior:m?"auto":"smooth",block:"center",inline:"nearest"})}o.open(p.id)}function i(p){if(p.page.path===t.store.get().path){s(p);return}let u=po(p.page,location.origin);if(u){try{r.storage?.setItem(vt,String(p.id))}catch{}r.navigate(u)}}let d=null,l=vi(r.storage);if(l!==null){e.store.set({mode:"inspect",panel:"notes"});let p=()=>{let{phase:u,notes:m}=t.store.get();if(u==="loading")return;d?.(),d=null;let g=m.find(a=>a.id===l);g&&g.page.path===t.store.get().path&&s(g)};d=t.store.subscribe(p),p()}return{openNote:i,destroy(){d?.()}}}function Le(e){let t=e,n=new Set,o=[],r=!1;function s(){if(!r){r=!0;try{for(let i=o.shift();i;i=o.shift())for(let d of[...n])try{d(i[0],i[1])}catch(l){console.error("[ukazka] store listener failed",l)}}finally{r=!1}}}return{get:()=>t,set(i){if(!Object.keys(i).some(p=>!Object.is(t[p],i[p])))return;let l=t;t={...t,...i},o.push([t,l]),s()},subscribe(i){return n.add(i),()=>{n.delete(i)}}}}function fo(){return Le({mode:"off",hovered:null,selected:null,xray:!1,panel:"none"})}function wi(){let e=window.navigation;return e&&typeof e.addEventListener=="function"&&typeof e.removeEventListener=="function"?e:null}function ho(e){window.addEventListener("popstate",e),window.addEventListener("hashchange",e);let t=wi(),n;if(t)t.addEventListener("currententrychange",e);else{let o=location.href;n=setInterval(()=>{location.href!==o&&(o=location.href,e())},400)}return()=>{window.removeEventListener("popstate",e),window.removeEventListener("hashchange",e),t?.removeEventListener("currententrychange",e),clearInterval(n)}}function Ei(e){return[...e].sort((t,n)=>t.id-n.id)}function go(e,t){let n=Le({notes:[],phase:"loading",online:!0,path:location.pathname}),o=new Map,r=null,s=!1,i=(b={})=>n.set({notes:Ei(o.values()),...b});function d(b){let T=o.get(b.id);T&&T.updatedAt>b.updatedAt||(o.set(b.id,b),r?.touched.add(b.id),r?.removed.delete(b.id),i({online:!0}))}function l(b){if(b.type==="upsert"){d(b.note);return}o.delete(b.id),r?.removed.add(b.id),r?.touched.delete(b.id),i({online:!0})}async function p(){let b={touched:new Set,removed:new Set};r=b,n.get().phase==="error"&&n.set({phase:"loading"});try{let T=await e.list();if(s)return;let L=new Map;for(let C of T){if(b.removed.has(C.id))continue;let O=o.get(C.id);L.set(C.id,O&&O.updatedAt>C.updatedAt?O:C)}for(let C of b.touched){let O=o.get(C);O&&L.set(C,O)}o.clear();for(let[C,O]of L)o.set(C,O);i({phase:"ready",online:!0})}catch(T){if(s)return;n.set({phase:n.get().phase==="ready"?"ready":"error",online:!xt(T)})}finally{r===b&&(r=null)}}let u=()=>t.get().mode!=="off",m=()=>document.visibilityState==="visible",g=null,a=null;function y(){let b=u()&&m();b&&!g?g=e.subscribe(l):!b&&g&&(g(),g=null)}let h=()=>n.set({path:location.pathname});function c(){u()&&!a?(a=ho(h),h()):!u()&&a&&(a(),a=null)}let x=t.subscribe((b,T)=>{s||b.mode===T.mode||!(b.mode==="off"!=(T.mode==="off"))||(y(),c(),b.mode!=="off"&&m()&&p())}),E=()=>{y(),m()&&p()},A=()=>{p()};return document.addEventListener("visibilitychange",E),window.addEventListener("online",A),y(),c(),p(),{store:n,reload:p,apply:d,report(b){xt(b)&&n.set({online:!1})},destroy(){s=!0,g?.(),g=null,a?.(),a=null,x(),document.removeEventListener("visibilitychange",E),window.removeEventListener("online",A)}}}var Ie=S.notesPanelWidth,j=S.windowPadding,Si=`
.win {
  position: absolute;
  left: 0;
  top: 0;
  /* The free area: the window minus the strip at the bottom, with the placement margin. */
  max-height: calc(100vh - var(--uk-inset-bottom, 0px) - 16px);
  pointer-events: auto;
  outline: none;
}
.win-card {
  display: flex;
  flex-direction: column;
  max-height: inherit;
  background: var(--uk-bg-raised);
  border: 1px solid var(--uk-border);
  border-radius: var(--uk-radius-panel);
  box-shadow: var(--uk-shadow);
  animation: uk-appear 140ms var(--uk-ease) both;
}
@keyframes uk-appear {
  from { opacity: 0; translate: 0 4px; }
  to { opacity: 1; translate: 0 0; }
}

.win-head {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 12px 12px 0 ${j}px;
  min-width: 0;
}
.win-title { font-weight: 600; flex: none; }
.win-chip { min-width: 0; flex: 0 1 auto; overflow: hidden; }
.win-chip-name { flex: none; color: var(--uk-accent); }
.win-chip-place { min-width: 0; overflow: hidden; text-overflow: ellipsis; }
.win-close {
  margin-left: auto;
  flex: none;
  width: ${S.closeWindow}px;
  height: ${S.closeWindow}px;
}
`,ki=`
.cmp { display: flex; flex-direction: column; gap: 12px; padding: 12px ${j}px ${j}px; }
.cmp-field {
  display: block;
  width: 100%;
  min-height: ${S.fieldMinHeight}px;
  max-height: 200px;
  resize: none;
  field-sizing: content;
  padding: 10px 12px;
  font: inherit;
  color: var(--uk-text);
  background: var(--uk-bg-sunken);
  border: 1px solid var(--uk-border);
  border-radius: var(--uk-radius-control);
}
.cmp-field::placeholder { color: var(--uk-text-dim); }
.cmp-field:focus-visible { outline: 2px solid var(--uk-accent); outline-offset: -1px; }

.cmp-tray { display: flex; flex-wrap: wrap; gap: 8px; }
.cmp-tray[hidden], .cmp-msg[hidden] { display: none; }
.cmp-thumb { position: relative; width: 64px; height: 64px; }
.cmp-thumb img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  border: 1px solid var(--uk-border);
  border-radius: var(--uk-radius-control);
}
.cmp-thumb-remove {
  position: absolute;
  top: -7px;
  right: -7px;
  width: 20px;
  height: 20px;
  border-radius: 10px;
  line-height: 18px;
  text-align: center;
  background: var(--uk-bg-hover);
  border: 1px solid var(--uk-border);
  color: var(--uk-text);
}

.cmp-msg { margin: 0; color: var(--uk-text); font-size: var(--uk-font-small); }
.cmp-msg[role='alert'] { color: #ff8a8a; }
.cmp-actions { display: flex; justify-content: flex-end; gap: 8px; }

/* Secondary button: transparent with a border. Primary (send, data-primary): filled with the accent. */
.cmp-send, .cmp-cancel, .act {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  height: ${S.buttonHeight}px;
  padding: 0 ${S.buttonPaddingX}px;
  font-size: var(--uk-font-small);
  font-weight: 500;
  white-space: nowrap;
  border-radius: var(--uk-radius-control);
  border: 1px solid var(--uk-border);
  color: var(--uk-text);
  background: transparent;
  transition:
    background-color 120ms var(--uk-ease),
    filter 120ms var(--uk-ease),
    transform 120ms var(--uk-ease);
}
.cmp-send:hover, .cmp-cancel:hover, .act:hover { background: var(--uk-bg-hover); }
.cmp-send:active, .cmp-cancel:active, .act:active { transform: scale(0.97); }
.cmp-send, .act[data-primary] {
  background: var(--uk-accent);
  border-color: var(--uk-accent);
  color: var(--uk-on-accent);
}
.cmp-send:hover, .act[data-primary]:hover { background: var(--uk-accent); filter: brightness(1.1); }
.cmp-send:disabled { opacity: 0.6; cursor: default; }
.cmp-send:disabled:active { transform: none; }
`,Ti=`
.pin {
  position: absolute;
  left: 0;
  top: 0;
  width: ${S.pin}px;
  height: ${S.pin}px;
  border-radius: ${S.pin/2}px;
  pointer-events: auto;
}
.pin[hidden] { display: none; }
.pin-face {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 100%;
  border-radius: ${S.pin/2}px;
  font: 600 ${S.pinFont}px/1 var(--uk-font);
  background: var(--uk-accent);
  color: var(--uk-on-accent);
  border: 1.5px solid var(--uk-accent);
  outline: 1px solid rgba(255, 255, 255, 0.6);
  animation: uk-appear 140ms var(--uk-ease) both;
}
.pin[data-status='question'] .pin-face,
.pin[data-status='review'] .pin-face {
  background: var(--uk-bg);
  color: var(--uk-accent);
}
.pin-ring {
  position: absolute;
  inset: -6px;
  border-radius: 50%;
  border: 2px solid transparent;
  border-top-color: var(--uk-accent);
  border-right-color: var(--uk-accent-40);
  animation: uk-spin 900ms linear infinite;
}
@keyframes uk-spin { to { transform: rotate(360deg); } }
@media (prefers-reduced-motion: reduce) {
  .pin-ring { animation: none; }
}
`,Ai=`
.win-status { display: flex; align-items: center; gap: 8px; padding: 12px ${j}px 0; }
.win-missing { color: var(--uk-text-dim); font-size: var(--uk-font-small); }
.st { display: inline-flex; align-items: center; gap: 8px; min-width: 0; font-size: var(--uk-font-small); }
.st-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex: none;
  width: 16px;
  height: 16px;
  font-weight: 700;
  color: var(--uk-accent);
}
.st[data-status='done'] .st-icon, .st[data-status='dismissed'] .st-icon { color: var(--uk-text-dim); }
.st[data-status='open'] .st-icon::before,
.st[data-status='in_progress'] .st-icon::before {
  content: '';
  width: 10px;
  height: 10px;
  border-radius: 50%;
  background: var(--uk-accent);
}
.st[data-status='in_progress'] .st-icon::before { background: none; border: 2px solid var(--uk-accent); }

.win-body { min-height: 0; max-height: 320px; overflow: auto; padding: 12px ${j}px; }
.thread { display: flex; flex-direction: column; gap: 12px; }
/* The developer's message has no card; the agent's is a card with an accent bar on the left. */
.msg[data-author='agent'] {
  padding: 10px 12px;
  background: var(--uk-bg-raised);
  border: 1px solid var(--uk-border);
  border-left: 2px solid var(--uk-accent);
  border-radius: var(--uk-radius-control);
}
.msg-head { display: flex; align-items: baseline; gap: 8px; font-size: var(--uk-font-small); }
.msg-head time { margin-left: auto; }
.msg-text { margin: 4px 0 0; white-space: pre-wrap; overflow-wrap: anywhere; }
.msg-images { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 8px; }
.msg-images img {
  display: block;
  width: 80px;
  height: 80px;
  object-fit: cover;
  border: 1px solid var(--uk-border);
  border-radius: var(--uk-radius-control);
}
.msg-files { margin-top: 8px; font-size: var(--uk-font-small); }
.file-item { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }

.win-actions { display: flex; justify-content: flex-end; gap: 8px; padding: 12px ${j}px ${j}px; }
.win-actions .cmp { flex: 1; padding: 0; }
.win-card > .cmp-msg { padding: 0 ${j}px; }
`,Ni=`
.np {
  position: absolute;
  top: 0;
  right: 0;
  bottom: 0;
  width: ${Ie}px;
  display: flex;
  flex-direction: column;
  background: var(--uk-bg);
  border-left: 1px solid var(--uk-border);
  pointer-events: auto;
  transform: translateX(100%);
  visibility: hidden;
  transition:
    transform 180ms var(--uk-ease),
    opacity ${Q}ms var(--uk-ease),
    visibility 0s linear 180ms;
}
.np[data-open='true'] {
  transform: none;
  visibility: visible;
  transition:
    transform 180ms var(--uk-ease),
    opacity ${Q}ms var(--uk-ease),
    visibility 0s;
}
${ce(".np")}
.np [hidden] { display: none !important; }

.np-head {
  flex: none;
  display: flex;
  align-items: center;
  gap: 8px;
  height: ${S.panelHeadHeight}px;
  padding: 0 6px 0 ${j}px;
}
.np-title { margin: 0; font: 600 var(--uk-font-size)/1.45 var(--uk-font); }
.np-offline { color: #ffb86b; font-size: var(--uk-font-small); }
.np-close { margin-left: auto; width: ${S.closePanel}px; height: ${S.closePanel}px; }

.np-tabs { flex: none; display: flex; gap: 4px; padding: 0 12px; border-bottom: 1px solid var(--uk-border); }
.np-tab {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  height: ${S.notesTabHeight}px;
  padding: 0 8px;
  font-size: var(--uk-font-small);
  color: var(--uk-text-dim);
  border-bottom: 2px solid transparent;
  transition: color 120ms var(--uk-ease);
}
.np-tab:hover { color: var(--uk-text); }
.np-tab[aria-selected='true'] { color: var(--uk-text); border-bottom-color: var(--uk-accent); }

.np-view { flex: 1; min-height: 0; overflow: auto; overscroll-behavior: contain; }
.np-state { display: flex; flex-direction: column; align-items: flex-start; gap: 12px; padding: 24px ${j}px; }
.np-state-text { margin: 0; }
.np-empty { margin: 0; padding: 24px; text-align: center; font-size: var(--uk-font-small); color: var(--uk-text-dim); }

.np-skeleton-row {
  height: 60px;
  margin: 8px ${j}px;
  border-radius: var(--uk-radius-control);
  background: var(--uk-bg-hover);
  animation: uk-pulse 1.2s ease-in-out infinite;
}
@keyframes uk-pulse { 50% { opacity: 0.5; } }

.row-item { border-bottom: 1px solid var(--uk-border); }
.row {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  width: 100%;
  padding: ${S.noteRowPaddingY}px ${S.noteRowPaddingX}px;
  text-align: left;
  transition: background-color 120ms var(--uk-ease);
}
.row:hover { background: var(--uk-bg-hover); }
.row-id { flex: none; min-width: 32px; color: var(--uk-text-dim); }
.row-body { display: flex; flex-direction: column; gap: 4px; min-width: 0; }
.row-text {
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  overflow-wrap: anywhere;
}
.row-meta { display: flex; flex-wrap: wrap; align-items: center; gap: 2px 8px; font-size: var(--uk-font-small); }
.row-anchor, .row-page { max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.row-missing {
  width: fit-content;
  margin-top: 2px;
  padding: 1px 8px;
  border: 1px dashed var(--uk-border);
  border-radius: var(--uk-radius-chip);
  font-size: var(--uk-font-small);
  color: var(--uk-text-dim);
}
.row-answer {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 0 ${S.noteRowPaddingX}px ${S.noteRowPaddingY}px calc(${S.noteRowPaddingX}px + 32px + 8px);
}
.row-answer-text { margin: 0; white-space: pre-wrap; overflow-wrap: anywhere; }
.row-files { font-size: var(--uk-font-small); }
`,yo=`${Si}${ki}${Ti}${Ai}${Ni}`;function bo(e){let t=new Map;return{update(n){let o=new Map;for(let d of n){let l=t.get(d.key);o.set(d.key,l&&l.signature===d.signature?l:{signature:d.signature,node:d.build()})}t=o;let r=n.map(d=>o.get(d.key).node),s=Array.from(e.children);r.length===s.length&&r.every((d,l)=>d===s[l])||e.replaceChildren(...r)}}}function qe(e){let t=f("li",{class:"uk-mono file-item"},[Ke(e)]);return t.title=e,t}function Ci(e){switch(e){case"question":return"?";case"review":case"done":return X("check");case"dismissed":return X("close");default:return""}}function je(e){return f("span",{class:"st","data-status":e},[f("span",{class:"st-icon","aria-hidden":"true"},[Ci(e)]),f("span",{class:"st-label"},[N.status[e]])])}function Li(e){return[...e.thread].reverse().find(t=>t.author==="agent")}function xo(e,t,n){let o=Ee(e.anchor),r=e.thread[0]?.text??"",s=f("button",{class:"row",type:"button"},[f("span",{class:"row-id uk-mono"},[`#${e.id}`]),f("span",{class:"row-body"},[f("span",{class:"row-text"},[r]),f("span",{class:"row-meta"},[je(e.status),f("span",{class:"row-anchor uk-mono uk-dim"},[o.name]),t.onThisPage?null:f("span",{class:"row-page uk-mono uk-dim"},[e.page.path])]),t.onThisPage&&t.missing?f("span",{class:"row-missing"},[N.elementMissing]):null])]);s.addEventListener("click",t.onOpen);let i=n?Li(e):void 0,d=i?f("div",{class:"row-answer"},[f("span",{class:"uk-dim"},[`${N.agentAnswer}: ${i.agent??""}`.trimEnd()]),i.text?f("p",{class:"row-answer-text"},[i.text]):null,i.files?.length?f("ul",{class:"row-files"},i.files.map(l=>qe(l))):null]):null;return f("li",{class:"row-item","data-status":e.status},[s,d])}function wt(e){return Pt.includes(e.status)}function Et(e){return e.filter(wt).sort((t,n)=>t.id-n.id)}function vo(e){return e.filter(t=>Ht.includes(t.status)).sort((t,n)=>t.updatedAt===n.updatedAt?n.id-t.id:t.updatedAt<n.updatedAt?1:-1)}function St(e,t){return Et(e).filter(n=>n.page.path===t)}function wo(e,t){return{count:St(e,t).length,review:e.some(n=>n.status==="review")}}var Z=["active","history"],Ii=4;function Eo(e,t,n,o){let r="active",s=!1,i=f("h2",{class:"np-title"},[N.panel]),d=f("span",{class:"np-offline",role:"status",hidden:""},[N.offline]),l=f("button",{class:"uk-iconbtn np-close",type:"button"},[X("close",ve)]);l.setAttribute("aria-label",N.panelClose),l.addEventListener("click",()=>e.store.set({panel:"none"}));let p=new Map,u=new Map,m={active:N.tabActive,history:N.tabHistory};for(let M of Z){let R=f("span",{class:"np-count uk-dim"}),_=f("button",{class:"np-tab",type:"button",role:"tab",id:`np-tab-${M}`,"aria-controls":"np-view"},[m[M],R]);_.addEventListener("click",()=>L(M,!1)),_.addEventListener("keydown",$=>{let F=Z.indexOf(M),z=$.key==="ArrowRight"?Z[(F+1)%Z.length]:$.key==="ArrowLeft"?Z[(F+Z.length-1)%Z.length]:$.key==="Home"?Z[0]:$.key==="End"?Z[Z.length-1]:void 0;z&&($.preventDefault(),L(z,!0))}),p.set(M,_),u.set(M,R)}let g=f("div",{class:"np-tabs",role:"tablist"},[...p.values()]);g.setAttribute("aria-label",N.tabs);let a=f("ul",{class:"np-skeleton","aria-hidden":"true"},Array.from({length:Ii},()=>f("li",{class:"np-skeleton-row"}))),y=f("p",{class:"uk-sr",role:"status"},[N.loading]),h=f("div",{class:"np-state"},[f("p",{class:"np-state-text",role:"alert"},[N.loadError])]),c=f("button",{class:"act",type:"button"},[N.retry]);c.addEventListener("click",()=>{t.reload()}),h.append(c);let x=f("p",{class:"np-empty"}),E=f("ul",{class:"np-list"}),A=bo(E),b=f("div",{class:"np-view",role:"tabpanel",id:"np-view"},[y,a,h,x,E]),T=f("aside",{class:"np","data-open":"false",inert:""},[f("header",{class:"np-head"},[i,d,l]),g,b]);T.setAttribute("aria-label",N.panel),e.layers.panels.append(T);function L(M,R){r=M,C(),R&&p.get(M)?.focus()}function C(){for(let v of Z){let w=p.get(v),I=v===r;w.setAttribute("aria-selected",String(I)),w.tabIndex=I?0:-1}if(b.setAttribute("aria-labelledby",`np-tab-${r}`),!s)return;let{notes:M,phase:R,online:_,path:$}=t.store.get(),F=Et(M),z=vo(M),W=R==="ready";u.get("active").textContent=W?String(F.length):"",u.get("history").textContent=W?String(z.length):"",d.hidden=_||R==="error",y.hidden=a.hidden=R!=="loading",h.hidden=R!=="error";let k=R==="ready"?r==="active"?F:z:[];x.hidden=R!=="ready"||k.length>0,x.textContent=r==="active"?N.emptyActive:N.emptyHistory,E.hidden=k.length===0,A.update(k.map(v=>{let w=v.page.path===$,I=w&&wt(v)&&!n.find(v);return{key:v.id,signature:`${r}|${v.updatedAt}|${v.status}|${w}|${I}`,build:()=>xo(v,{onThisPage:w,missing:I,onOpen:()=>o(v)},r==="history")}}))}function O(){let{panel:M,mode:R}=e.store.get(),_=M==="notes"&&R!=="off";_!==s&&(s=_,T.dataset.open=String(s),s?T.removeAttribute("inert"):T.setAttribute("inert",""),e.setInset("right",s?Ie:0),C())}let B=[e.store.subscribe(O),t.store.subscribe(C),n.subscribe(C)];return O(),C(),()=>{for(let M of B)M();e.setInset("right",0),T.remove()}}function Ri(e){switch(e.status){case"question":return f("span",{class:"pin-face"},["?"]);case"review":return f("span",{class:"pin-face"},[X("check",{size:S.pinIcon})]);case"in_progress":return f("span",{class:"pin-face"},[f("span",{class:"pin-ring","aria-hidden":"true"}),String(e.id)]);default:return f("span",{class:"pin-face"},[String(e.id)])}}function So(e,t){let n=f("button",{class:"pin",type:"button",hidden:""});n.addEventListener("click",t);let o="",r="hidden";function s(i){n.setAttribute("aria-label",N.pinLabel(i.id,N.status[i.status])),n.dataset.status=i.status,i.status!==o&&(o=i.status,n.replaceChildren(Ri(i)))}return s(e),{element:n,update:s,place(i){let d=i?`${i.x}|${i.y}`:"hidden";if(d!==r){if(r=d,!i){n.hidden=!0;return}n.hidden=!1,n.style.transform=`translate(${i.x}px, ${i.y}px)`}}}}var kt=S.pin,Tt=2;function ko(e,t){if(e.width===0&&e.height===0||e.x+e.width<0||e.y+e.height<0||e.x>t.width||e.y>t.height)return null;let n=(o,r)=>Math.max(Tt,Math.min(o,r-kt-Tt));return{x:n(e.x+e.width-kt/2,t.width),y:n(e.y-kt/2,t.height)}}function To(e,t=S.pinStep){let n=[],o=new Map,r=(s,i)=>n.some(d=>Math.abs(d.x-s)<t&&Math.abs(d.y-i)<t);for(let s of e){let i=s.x;for(let d=0;d<8&&r(i,s.y)&&i-t>=Tt;d++)i-=t;n.push({x:i,y:s.y}),o.set(s.id,{x:i,y:s.y})}return o}function Ao(e,t,n,o){let r=new Map,s=J(()=>{let u=ue(),m=[];for(let[a,y]of r){let h=n.find(y.note),c=h?ko(h.getBoundingClientRect(),u):null;c&&m.push({id:a,...c})}let g=To(m);for(let[a,y]of r)y.view.place(g.get(a)??null);return r.size>0});function i(){let{mode:u}=e.store.get(),{notes:m,path:g}=t.store.get(),a=u==="off"?[]:St(m,g),y=new Set(a.map(h=>h.id));for(let[h,c]of r)y.has(h)||(c.view.element.remove(),r.delete(h));for(let h of a){let c=r.get(h.id);if(c){c.note=h,c.view.update(h);continue}let x=So(h,()=>o(h.id));e.layers.pins.append(x.element),r.set(h.id,{view:x,note:h})}s.request()}let d=e.store.subscribe((u,m)=>{u.mode!==m.mode&&i()}),l=t.store.subscribe(i),p=n.subscribe(()=>s.request());return i(),()=>{d(),l(),p(),s.stop();for(let u of r.values())u.view.element.remove();r.clear()}}function No(e){let t=new Date(e);return Number.isNaN(t.getTime())?"":new Intl.DateTimeFormat("ru-RU",{day:"numeric",month:"short",hour:"2-digit",minute:"2-digit"}).format(t)}function Co(e,t){let n=e.author==="user"?N.authorUser:e.agent||N.authorAgent,o=N.kindLabel[e.kind],r=f("time",{class:"uk-dim"},[No(e.at)]);r.setAttribute("datetime",e.at);let s=f("div",{class:"msg-head"},[f("strong",{class:"msg-author"},[n]),o?f("span",{class:"msg-kind uk-dim"},[o]):null,r]),i=e.attachments?.length?f("ul",{class:"msg-images"},e.attachments.map((l,p)=>{let u=f("img",{crossorigin:"anonymous",src:t.attachmentUrl(l.file),alt:N.imageAlt(p+1),loading:"lazy"});return f("li",{},[u])})):null,d=e.files?.length?f("div",{class:"msg-files"},[f("span",{class:"uk-dim"},[N.filesChanged]),f("ul",{},e.files.map(l=>qe(l)))]):null;return f("li",{class:"msg","data-author":e.author,"data-kind":e.kind},[s,e.text?f("p",{class:"msg-text"},[e.text]):null,i,d])}var Oi={open:["edit","dismiss"],in_progress:["dismiss"],question:["reply","dismiss"],review:["accept","reopen"],done:["reopen"],dismissed:["reopen"]};function Lo(e){return Oi[e].filter(t=>Bt(e,t)!==null)}var Io=S.windowWidth,_i=["reply","reopen","edit"],Mi=["accept","dismiss"];function Pi(e,t){return e==="reopen"?t.status==="review"?N.actions.reopen:N.actions.reopenFromHistory:N.actions[e]}var Hi={reply:{field:N.replyField,placeholder:N.replyPlaceholder,submit:N.send},reopen:{field:N.reopenField,placeholder:N.reopenPlaceholder,submit:N.send},edit:{field:N.editField,placeholder:N.commentPlaceholder,submit:N.save}};function Ro(e,t,n,o){let{transport:r}=e,s=null,i=l=>t.store.get().notes.find(p=>p.id===l);function d(l){let p=i(l);if(!p||s?.id===l&&o.current()===s.win)return;let u=f("ul",{class:"thread","aria-label":N.messages}),m=f("div",{class:"win-body"},[u]),g=f("div",{class:"win-status"}),a=f("div",{class:"win-actions"}),y=f("p",{class:"cmp-msg",role:"alert",hidden:""}),h=f("div",{}),c=null,x=null,E=!1,A="",b="",T=v=>v.page.path===t.store.get().path,L=v=>T(v)?n.find(v):null,C=()=>{let v=i(l),w=v?L(v):null;if(w?.isConnected)return w.getBoundingClientRect();let I=e.store.get().panel==="notes"?Ie:0;return{x:window.innerWidth-I-Io-16,y:56,width:0,height:0}};function O(v){y.hidden=v===null,y.textContent=v??""}async function B(v){let w;try{w=await r.act(l,v)}catch(I){throw t.report(I),I}t.apply(w),Mi.includes(v.type)&&o.current()===z&&z.close("done")}function M(v){let w=x;c?.destroy(),c=null,x=null,b="";let I=i(l);I&&$(I),v&&w&&a.querySelector(`[data-action=${w}]`)?.focus()}function R(v,w){x=v;let I=Hi[v],H=v==="edit"?w.thread[0]?.text??"":void 0;c=Ve({fieldLabel:I.field,placeholder:I.placeholder,submitLabel:I.submit,...H===void 0?{}:{initialText:H},allowImages:v!=="edit"&&r.capabilities.attachments,onCancel:()=>M(!0),onSubmit:async({text:P,attachments:D})=>{await B(v==="edit"?{type:"edit",text:P}:{type:v,text:P,...D.length>0?{attachments:D}:{}}),x===v&&M(!1)}}),a.replaceChildren(c.element),b=`composer:${v}`,c.focus(),z.invalidate()}async function _(v){if(!E){E=!0,O(null);for(let w of a.querySelectorAll("button"))w.disabled=!0;try{await B({type:v})}catch(w){O(Ue(w))}finally{E=!1;for(let w of a.querySelectorAll("button"))w.disabled=!1}}}function $(v){let w=Lo(v.status);if(x&&w.includes(x))return;x&&(c?.destroy(),c=null,x=null);let I=`${v.status}`;b!==I&&(b=I,a.replaceChildren(...w.map((H,P)=>{let D=f("button",{class:"act",type:"button","data-action":H},[Pi(H,v)]);return P===0&&H!=="dismiss"&&(D.dataset.primary=""),D.addEventListener("click",()=>{_i.includes(H)?R(H,v):_(H)}),D})),z.invalidate())}function F(v){let w=T(v)&&!n.find(v);g.replaceChildren(je(v.status)),w&&g.append(f("span",{class:"win-missing"},[N.elementNotFoundNotice]));let I=`${v.updatedAt}|${v.thread.length}`;I!==A&&(A=I,u.replaceChildren(...v.thread.map(H=>Co(H,r))),m.scrollTop=m.scrollHeight,z.invalidate()),$(v)}let z=o.open({label:N.threadDialog(l),width:Io,anchorRect:C,content:[h,g,m,y,a],onClose(){c?.destroy(),W(),k(),s?.win===z&&(s=null)}});s={id:l,win:z},h.replaceWith(Ye({title:`#${l}`,summary:Ee(p.anchor),onClose:()=>z.close("dismiss")}));let W=t.store.subscribe(()=>{let v=i(l);v?F(v):z.close("gone")}),k=n.subscribe(()=>{let v=i(l);v&&F(v)});F(p),(a.querySelector("button")??z.element).focus()}return{open:d,openId:()=>s&&o.current()===s.win?s.id:null,destroy(){s&&o.current()===s.win&&s.win.close("gone")}}}var Oo=["right","bottom","left","top"],$i="button:not([disabled]), textarea:not([disabled]), [href], input:not([disabled])";function Bi(e){return Array.from(e.querySelectorAll($i)).filter(t=>!t.hidden)}function _o(e){let t=null;function n(r){t?.window.close("replaced");let s=f("div",{class:"win-card"},[...r.content]),i=f("div",{class:"win",role:"dialog",tabindex:"-1"},[s]);i.setAttribute("aria-label",r.label),i.style.width=`${r.width}px`,e.layers.popovers.append(i);let d=e.root.activeElement??document.activeElement,l=d instanceof HTMLElement?d:null,p={width:r.width,height:i.offsetHeight},u=!1,m=null,g="",a=!1,y=()=>{p={width:i.offsetWidth||r.width,height:i.offsetHeight},u=!0},h=J(()=>{u||y();let E=m?[m,...Oo.filter(T=>T!==m)]:Oo,A=e.place(r.anchorRect(),p,E,{gap:8,margin:8});A.side!=="inside"&&(m=A.side);let b=`translate(${Math.round(A.x)}px, ${Math.round(A.y)}px)`;return b!==g&&(g=b,i.style.transform=b),!0});h.request();let c=typeof ResizeObserver=="function"?new ResizeObserver(()=>u=!1):null;c?.observe(i),i.addEventListener("keydown",E=>{if(E.key!=="Tab")return;let A=Bi(i),b=A[0],T=A[A.length-1];if(!b||!T){E.preventDefault();return}let L=e.root.activeElement;E.shiftKey&&(L===b||L===i)?(E.preventDefault(),T.focus()):!E.shiftKey&&L===T&&(E.preventDefault(),b.focus())});let x={element:i,invalidate:()=>{u=!1,h.request()},close(E){if(a)return;a=!0,h.stop(),c?.disconnect();let A=i.contains(e.root.activeElement);i.remove(),t?.window===x&&(t=null),E!=="replaced"&&E!=="gone"&&A&&l?.isConnected&&l.focus?.(),r.onClose(E)}};return t={window:x,spec:r,stop:()=>x.close("gone")},i.focus(),x}let o=e.onEscape(()=>t?(t.window.close("dismiss"),!0):!1,10);return{open:n,current:()=>t?.window??null,destroy(){o(),t?.stop()}}}function Mo(e){e.addStyles(yo);let t=go(e.transport,e.store),n=to(e.store),o=_o(e),r=co(e,t,o),s=Ro(e,t,n,o),i=Ao(e,t,n,s.open),d=mo(e,t,n,s),l=Eo(e,t,n,d.openNote),p=()=>{let{notes:g,path:a}=t.store.get(),y=wo(g,a);e.setBadge(y.count,y.review)},u=t.store.subscribe(p),m=e.store.subscribe((g,a)=>{g.mode==="off"&&a.mode!=="off"&&o.current()?.close("gone")});e.onDestroy(()=>{m(),u(),l(),d.destroy(),i(),s.destroy(),r(),o.destroy(),n.destroy(),t.destroy()})}var Po=`
.dock {
  position: absolute;
  display: flex;
  align-items: center;
  pointer-events: auto;
  background: var(--uk-bg);
  border: 1px solid var(--uk-border);
  box-shadow: var(--uk-shadow);
  touch-action: none;
  transition: opacity ${Q}ms var(--uk-ease);
}
${ce(".dock")}
.dock[data-open='false'] {
  width: ${S.fab}px;
  height: ${S.fab}px;
  border-radius: ${S.fab/2}px;
}
.dock[data-open='true'] {
  border-radius: var(--uk-radius-panel);
  padding: ${S.toolPadding}px;
}
.dock[data-dragging] { cursor: grabbing; }

.dock[data-corner='br'] {
  right: calc(${oe}px + var(--uk-inset-right, 0px));
  bottom: calc(${oe}px + var(--uk-inset-bottom, 0px));
}
.dock[data-corner='bl'] {
  left: calc(${oe}px + var(--uk-inset-left, 0px));
  bottom: calc(${oe}px + var(--uk-inset-bottom, 0px));
}
.dock[data-corner='tr'] {
  right: calc(${oe}px + var(--uk-inset-right, 0px));
  top: ${oe}px;
}
.dock[data-corner='tl'] {
  left: calc(${oe}px + var(--uk-inset-left, 0px));
  top: ${oe}px;
}

.fab {
  position: relative;
  display: grid;
  place-items: center;
  line-height: 0;
  width: ${S.fab-2}px;
  height: ${S.fab-2}px;
  border-radius: ${(S.fab-2)/2}px;
  color: var(--uk-accent);
  touch-action: none;
  transition: background-color 120ms var(--uk-ease), transform 120ms var(--uk-ease);
}
.fab:hover { background: var(--uk-bg-hover); }
.fab:active { transform: scale(0.97); }
.fab[hidden], .bar[hidden] { display: none; }

.bar { display: flex; align-items: center; gap: ${S.toolGap}px; }
.buttons { display: flex; align-items: center; gap: ${S.toolGap}px; }
.grip {
  display: grid;
  place-items: center;
  line-height: 0;
  width: 20px;
  height: ${S.toolButton}px;
  color: var(--uk-text-dim);
  cursor: grab;
  touch-action: none;
}
.sep { width: 1px; height: 20px; margin: 0 ${S.toolGap}px; background: var(--uk-border); }

.badge {
  position: absolute;
  top: -8px;
  right: -8px;
  min-width: 20px;
  height: 20px;
  padding: 0 6px;
  border-radius: 10px;
  background: var(--uk-accent);
  color: var(--uk-on-accent);
  font: 600 12px/20px var(--uk-mono);
  text-align: center;
  pointer-events: none;
}
.dot {
  position: absolute;
  right: -2px;
  bottom: -2px;
  width: 12px;
  height: 12px;
  border-radius: 6px;
  background: var(--uk-on-accent);
  border: 2px solid var(--uk-accent);
  pointer-events: none;
}
.badge[hidden], .dot[hidden] { display: none; }
.uk-iconbtn .badge { top: -4px; right: -4px; }
.uk-iconbtn .dot { right: 0; bottom: 0; }
`;var Di=["tl","tr","bl","br"],Ho="br";function zi(e){return Di.find(t=>t===e)??null}function $o(e,t){let n=e.x<t.width/2?"l":"r";return`${e.y<t.height/2?"t":"b"}${n}`}function Bo(e=()=>localStorage){try{return zi(e().getItem(st))??Ho}catch{return Ho}}function Do(e,t=()=>localStorage){try{t().setItem(st,e)}catch{}}function Fi(){return typeof matchMedia=="function"&&matchMedia("(prefers-reduced-motion: reduce)").matches}function zo({handle:e,dock:t,onDrop:n}){let o=null,r=!1,s=!1,i=0,d=0,l=0;function p(){i=0,t.style.transform=`translate(${d}px, ${l}px)`}function u(h){let c=$o({x:h.x+h.width/2+d,y:h.y+h.height/2+l},ue()),x=t.getBoundingClientRect();t.style.transform="",t.setAttribute("data-corner",c);let E=t.getBoundingClientRect();typeof t.animate=="function"&&!Fi()&&t.animate([{transform:`translate(${x.x-E.x}px, ${x.y-E.y}px)`},{transform:"translate(0, 0)"}],{duration:cn,easing:"cubic-bezier(0.2, 0.8, 0.2, 1)"}),n(c)}function m(){if(!o)return;let{rect:h,id:c}=o;o=null,i&&cancelAnimationFrame(i),i=0;try{e.releasePointerCapture(c)}catch{}r&&(r=!1,t.removeAttribute("data-dragging"),s=!0,setTimeout(()=>{s=!1},0),u(h))}function g(h){if(h.button===0){o={id:h.pointerId,x:h.clientX,y:h.clientY,rect:t.getBoundingClientRect()},d=0,l=0;try{e.setPointerCapture(h.pointerId)}catch{}}}function a(h){if(!(!o||h.pointerId!==o.id)){if(d=h.clientX-o.x,l=h.clientY-o.y,!r){if(Math.hypot(d,l)<ln)return;r=!0,t.setAttribute("data-dragging","")}i||(i=requestAnimationFrame(p))}}function y(h){s&&(h.preventDefault(),h.stopImmediatePropagation())}return e.addEventListener("pointerdown",g),e.addEventListener("pointermove",a),e.addEventListener("pointerup",m),e.addEventListener("pointercancel",m),e.addEventListener("click",y,!0),()=>{e.removeEventListener("pointerdown",g),e.removeEventListener("pointermove",a),e.removeEventListener("pointerup",m),e.removeEventListener("pointercancel",m),e.removeEventListener("click",y,!0),i&&cancelAnimationFrame(i)}}var Xi={alt:"alt",option:"alt",ctrl:"ctrl",control:"ctrl",shift:"shift",meta:"meta",cmd:"meta",command:"meta"};function Re(e){let t={code:"",alt:!1,ctrl:!1,shift:!1,meta:!1};for(let n of e.split("+")){let o=n.trim();if(!o)continue;let r=Xi[o.toLowerCase()];r?t[r]=!0:/^[a-z]$/i.test(o)?t.code=`Key${o.toUpperCase()}`:/^\d$/.test(o)?t.code=`Digit${o}`:t.code=o}return t.code?t:null}function Fo(e,t){return e.code===t.code&&e.altKey===t.alt&&e.ctrlKey===t.ctrl&&e.shiftKey===t.shift&&e.metaKey===t.meta}function Xo(e){let t=Re(e);if(!t)return e;let n=[];return t.ctrl&&n.push("Ctrl"),t.alt&&n.push("Alt"),t.shift&&n.push("Shift"),t.meta&&n.push("Meta"),n.push(t.code.replace(/^(Key|Digit)/,"")),n.join("+")}var Wi=new Set(["button","checkbox","radio","submit","reset","range","color","file","image"]);function Wo(e){return e instanceof HTMLElement?e instanceof HTMLTextAreaElement||e instanceof HTMLSelectElement?!0:e instanceof HTMLInputElement?!Wi.has(e.type):e.isContentEditable||e.getAttribute("contenteditable")==="true":!1}var U={toolbarGroup:"\u0418\u043D\u0441\u0442\u0440\u0443\u043C\u0435\u043D\u0442\u044B \u043E\u0442\u043B\u0430\u0434\u043A\u0438",enable:"\u0412\u043A\u043B\u044E\u0447\u0438\u0442\u044C \u0440\u0435\u0436\u0438\u043C \u043E\u0442\u043B\u0430\u0434\u043A\u0438",disable:"\u0412\u044B\u043A\u043B\u044E\u0447\u0438\u0442\u044C \u0440\u0435\u0436\u0438\u043C \u043E\u0442\u043B\u0430\u0434\u043A\u0438",xray:"\u0420\u0435\u043D\u0442\u0433\u0435\u043D",layers:"\u0421\u043B\u043E\u0438",notes:"\u0417\u0430\u043C\u0435\u0447\u0430\u043D\u0438\u044F",copyCommand:"\u0421\u043A\u043E\u043F\u0438\u0440\u043E\u0432\u0430\u0442\u044C \u043A\u043E\u043C\u0430\u043D\u0434\u0443 \u0434\u043B\u044F \u0430\u0433\u0435\u043D\u0442\u0430",copied:"\u041A\u043E\u043C\u0430\u043D\u0434\u0430 \u0441\u043A\u043E\u043F\u0438\u0440\u043E\u0432\u0430\u043D\u0430",copyFailed:"\u041D\u0435 \u0443\u0434\u0430\u043B\u043E\u0441\u044C \u0441\u043A\u043E\u043F\u0438\u0440\u043E\u0432\u0430\u0442\u044C \u043A\u043E\u043C\u0430\u043D\u0434\u0443",noteCount:e=>`\u0410\u043A\u0442\u0438\u0432\u043D\u044B\u0445 \u0437\u0430\u043C\u0435\u0447\u0430\u043D\u0438\u0439: ${e}`,reviewWaiting:"\u0415\u0441\u0442\u044C \u0437\u0430\u043C\u0435\u0447\u0430\u043D\u0438\u044F \u043D\u0430 \u043F\u0440\u043E\u0432\u0435\u0440\u043A\u0443"};var Gi=1500;function Go(){return{badge:f("span",{class:"badge",hidden:""}),dot:f("span",{class:"dot",hidden:""})}}function At(e,t,n){e.badge.hidden=t===0,e.badge.textContent=t>99?"99+":String(t),e.dot.hidden=!n}function Uo(e){let{ctx:t,badge:n}=e,{store:o,layers:r}=t,s=Xo(t.config.hotkey);t.addStyles(Po);let i=Go(),d=f("span",{class:"fab-icon uk-icon-slot"},[X("cursor",{...fe,size:S.fabIcon})]),l=f("button",{class:"fab",type:"button","aria-keyshortcuts":s},[d,i.badge,i.dot]),p=f("div",{class:"grip","aria-hidden":"true"},[X("grip",fe)]),u=f("div",{class:"buttons"}),m=f("span",{class:"uk-icon-slot"},[X("copy",fe)]),g=f("button",{class:"uk-iconbtn",type:"button","data-id":"copy"},[m]),a=f("button",{class:"uk-iconbtn",type:"button","data-id":"close","aria-keyshortcuts":s},[X("close",fe)]),y=f("div",{class:"bar",role:"group",hidden:""},[p,u,f("span",{class:"sep","aria-hidden":"true"}),g,a]);y.setAttribute("aria-label",U.toolbarGroup);let h=Bo(),c=f("div",{class:"dock","data-corner":h,"data-open":"false"},[l,y]),x=f("div",{class:"uk-tip",hidden:"","aria-hidden":"true"}),E=f("div",{class:"uk-sr",role:"status","aria-live":"polite"});r.chrome.append(c,x,E);function A(w,I){w.setAttribute("aria-label",I),w.dataset.tip=I}A(a,U.disable),A(g,U.copyCommand),a.dataset.hint=s,l.dataset.hint=s;function b(w){let I=w.dataset.tip;if(!I||c.hasAttribute("data-dragging"))return;x.replaceChildren(f("span",{},[I])),w.dataset.hint&&x.append(f("kbd",{class:"uk-kbd"},[w.dataset.hint])),x.hidden=!1;let H={width:x.offsetWidth,height:x.offsetHeight},D=c.getAttribute("data-corner")?.startsWith("b")??!0?["top","left","right"]:["bottom","left","right"],{x:ie,y:K}=t.place(w.getBoundingClientRect(),H,D);x.style.transform=`translate(${ie}px, ${K}px)`}function T(){x.hidden=!0}function L(w){w.addEventListener("pointerenter",()=>b(w)),w.addEventListener("pointerleave",T),w.addEventListener("focus",()=>{w.matches(":focus-visible")&&b(w)}),w.addEventListener("blur",T),w.addEventListener("click",T)}for(let w of[l,g,a])L(w);let C=[];function O(){C=[...t.toolbar.list()].sort((P,D)=>P.order-D.order).map(P=>{let D=f("span",{class:"uk-icon-slot"},[X(P.icon,fe)]),ie=P.id==="notes"?Go():null,K=f("button",{class:"uk-iconbtn",type:"button","data-id":P.id},[D,ie?.badge,ie?.dot]);return A(K,P.label),P.hint&&(K.dataset.hint=P.hint,K.setAttribute("aria-keyshortcuts",P.hint)),K.addEventListener("click",P.onClick),L(K),{def:P,button:K,iconSlot:D,badge:ie}}),u.replaceChildren(...C.map(P=>P.button));let{count:I,review:H}=n.get();for(let P of C)P.badge&&At(P.badge,I,H);M(o.get())}function B(w,I){w.replaceChildren(X(I,fe))}function M(w){for(let I of C){let{def:H,button:P}=I;if(!H.pressed)continue;let D=H.pressed(w);P.getAttribute("aria-pressed")!==String(D)&&(P.setAttribute("aria-pressed",String(D)),H.pressedIcon&&B(I.iconSlot,D?H.pressedIcon:H.icon))}}function R(w){let I=w.mode!=="off";c.setAttribute("data-open",String(I)),l.hidden=I,y.hidden=!I,T()}function _(w){let I=t.root.activeElement;w&&I===l?(u.querySelector("button")??a).focus():!w&&I&&y.contains(I)&&l.focus()}let $=o.subscribe((w,I)=>{let H=I.mode!=="off";R(w),M(w),H!==(w.mode!=="off")&&_(w.mode!=="off")}),F=t.toolbar.subscribe(O),z=n.subscribe(({count:w,review:I})=>{At(i,w,I);for(let P of C)P.badge&&At(P.badge,w,I);let H=[U.enable];w>0&&H.push(U.noteCount(w)),I&&H.push(U.reviewWaiting),A(l,H.join(". "))});A(l,U.enable),l.addEventListener("click",()=>o.set({mode:"inspect"})),a.addEventListener("click",()=>o.set({mode:"off"}));let W;function k(w){E.textContent="",E.textContent=w}g.addEventListener("click",async()=>{try{await navigator.clipboard.writeText(on)}catch{k(U.copyFailed);return}k(U.copied),B(m,"check"),clearTimeout(W),W=setTimeout(()=>B(m,"copy"),Gi)});let v=[l,p].map(w=>zo({handle:w,dock:c,onDrop:I=>Do(I)}));O(),R(o.get()),t.onDestroy(()=>{$(),F(),z();for(let w of v)w();clearTimeout(W)})}function Nt(e){e.preventDefault(),e.stopImmediatePropagation()}function Ui(e){for(let t of e.composedPath()){if(!(t instanceof Element))continue;let n=t.getAttribute("data-own-keys");if(n!==null)return n.split(/\s+/).includes(e.code)}return!1}function Vo({ctx:e,runEscape:t}){let n=Re(e.config.hotkey);function o(r){if(n&&Fo(r,n)){Nt(r),e.store.set({mode:e.store.get().mode==="off"?"inspect":"off"});return}let s=e.store.get();if(!(s.mode==="off"||r.isComposing)&&!Wo(r.composedPath()[0]??null)){if(r.code==="Escape"&&!r.ctrlKey&&!r.metaKey&&!r.altKey){t()&&Nt(r);return}if(!(r.ctrlKey||r.metaKey||r.altKey)&&!Ui(r)){for(let i of e.keys.list())if(!(i.code!==r.code||i.when&&!i.when(s))&&i.run(r)!==!1){Nt(r);return}}}}window.addEventListener("keydown",o,!0),e.onDestroy(()=>window.removeEventListener("keydown",o,!0))}function Ko(){let e=new Map;return{on(t,n){let o=e.get(t);return o||(o=new Set,e.set(t,o)),o.add(n),()=>{o.delete(n)}},emit(t,n){let o=e.get(t);if(o)for(let r of[...o])try{r(n)}catch(s){console.error("[ukazka] event handler failed",s)}}}}function Ze(e){let t=typeof e=="string"?e.trim():e;if(t===void 0||t==="")return ye;let n=Number(t);return Number.isFinite(n)?n>=sn&&n<=an?n:ye:ye}var Yo=["right","bottom","left","top"];function qo(e,t,n){return Math.max(t,Math.min(e,n))}function Ct(e,t,n,o=Yo,r={}){let s=r.gap??8,i=r.margin??8,d="x"in n?n.x:0,l="y"in n?n.y:0,p=d+n.width,u=l+n.height,m=o.length>0?o:Yo,g={right:p-(e.x+e.width)-i,left:e.x-d-i,bottom:u-(e.y+e.height)-i,top:e.y-l-i},a={right:t.width+s,left:t.width+s,bottom:t.height+s,top:t.height+s},y=L=>qo(L,d+i,p-t.width-i),h=L=>qo(L,l+i,u-t.height-i),c=y(e.x),x=h(e.y);function E(L){switch(L){case"right":return{x:e.x+e.width+s,y:x,side:L};case"left":return{x:e.x-s-t.width,y:x,side:L};case"bottom":return{x:c,y:e.y+e.height+s,side:L};case"top":return{x:c,y:e.y-s-t.height,side:L}}}let A=m.find(L=>g[L]>=a[L]);if(A){let L=E(A);return{x:y(L.x),y:h(L.y),side:A}}if(r.fallback==="inside")return{x:c,y:x,side:"inside"};let b=m.reduce((L,C)=>g[C]>g[L]?C:L),T=E(b);return{x:y(T.x),y:h(T.y),side:b}}function Lt(){let e=[],t=new Set;function n(){for(let o of[...t])o()}return{add(o){return e=[...e,o],n(),()=>{e.includes(o)&&(e=e.filter(r=>r!==o),n())}},list:()=>e,subscribe(o){return t.add(o),()=>{t.delete(o)}}}}var jo=`
:host {
  all: initial;
  position: fixed;
  inset: 0;
  z-index: 2147483647;
  display: block;
  overflow: hidden;
  pointer-events: none;
  --uk-bg: #1c1d21;
  --uk-bg-raised: #26272c;
  --uk-bg-sunken: #16171a;
  --uk-bg-hover: #30323a;
  --uk-border: #3a3c44;
  --uk-text: #f1f1f3;
  --uk-text-dim: #a4a7b0;
  --uk-accent: ${ke};
  --uk-on-accent: #ffffff;
  --uk-accent-3: color-mix(in srgb, var(--uk-accent) 3%, transparent);
  --uk-accent-8: color-mix(in srgb, var(--uk-accent) 8%, transparent);
  --uk-accent-14: color-mix(in srgb, var(--uk-accent) 14%, transparent);
  --uk-accent-16: color-mix(in srgb, var(--uk-accent) 16%, transparent);
  --uk-accent-35: color-mix(in srgb, var(--uk-accent) 35%, transparent);
  --uk-accent-40: color-mix(in srgb, var(--uk-accent) 40%, transparent);
  --uk-radius-panel: 12px;
  --uk-radius-control: 8px;
  --uk-radius-chip: 6px;
  --uk-shadow: 0 1px 2px rgba(0, 0, 0, 0.24), 0 12px 32px rgba(0, 0, 0, 0.32);
  --uk-font: Inter, ui-sans-serif, system-ui, -apple-system, 'Segoe UI', sans-serif;
  --uk-mono: ui-monospace, SFMono-Regular, Menlo, monospace;
  --uk-font-size: ${S.fontBase}px;
  --uk-font-small: ${S.fontSmall}px;
  --uk-mono-size: ${S.fontMono}px;
  --uk-ease: cubic-bezier(0.2, 0.8, 0.2, 1);
  font: 400 var(--uk-font-size)/1.45 var(--uk-font);
  color: var(--uk-text);
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
}

*, *::before, *::after { box-sizing: border-box; }

* {
  scrollbar-width: thin;
  scrollbar-color: var(--uk-border) transparent;
}

.layer { position: absolute; inset: 0; pointer-events: none; }

button {
  font: inherit;
  color: inherit;
  margin: 0;
  padding: 0;
  border: 0;
  background: none;
  cursor: pointer;
}

ol, ul { list-style: none; margin: 0; padding: 0; }

.uk-sr {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}

.uk-iconbtn {
  position: relative;
  display: grid;
  place-items: center;
  line-height: 0;
  width: ${S.toolButton}px;
  height: ${S.toolButton}px;
  border-radius: var(--uk-radius-control);
  color: var(--uk-text-dim);
  transition:
    background-color 120ms var(--uk-ease),
    color 120ms var(--uk-ease),
    transform 120ms var(--uk-ease);
}
.uk-icon-slot {
  display: grid;
  place-items: center;
  line-height: 0;
}
.uk-iconbtn:hover { background: var(--uk-bg-hover); color: var(--uk-text); }
.uk-iconbtn:active { transform: scale(0.97); }
.uk-iconbtn[aria-pressed='true'] { background: var(--uk-accent); color: var(--uk-on-accent); }

button:focus-visible {
  outline: 2px solid var(--uk-accent);
  outline-offset: 1px;
}

.uk-kbd {
  font: 500 12px/1 var(--uk-mono);
  padding: 3px 6px;
  border: 1px solid var(--uk-border);
  border-radius: var(--uk-radius-chip);
  color: var(--uk-text-dim);
}

.uk-chip {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  height: ${S.chipHeight}px;
  padding: 0 ${S.chipPaddingX}px;
  border-radius: var(--uk-radius-chip);
  background: var(--uk-bg);
  border: 1px solid var(--uk-border);
  color: var(--uk-text);
  white-space: nowrap;
}
.uk-chip .uk-mono, .uk-mono { font-family: var(--uk-mono); font-size: var(--uk-mono-size); }
.uk-dim { color: var(--uk-text-dim); }

.uk-tip {
  position: absolute;
  left: 0;
  top: 0;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: ${S.tipPaddingY}px ${S.tipPaddingX}px;
  font-size: var(--uk-font-small);
  border-radius: var(--uk-radius-control);
  background: var(--uk-bg-raised);
  border: 1px solid var(--uk-border);
  box-shadow: var(--uk-shadow);
  white-space: nowrap;
  pointer-events: none;
}
.uk-tip[hidden] { display: none; }

@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    transition-duration: 0ms !important;
    animation-duration: 0ms !important;
  }
}
`;function Vi(e){return e?typeof CSS>"u"||typeof CSS.supports!="function"||CSS.supports("color",e)?e:ke:ke}function Zo(e){let t=document.createElement(te),n=t.attachShadow({mode:"open"}),o=[],r=[],s=Re(e.hotkey??"")?e.hotkey:rn,i={accent:Vi(e.accent),hotkey:s,idleOpacity:Ze(e.idleOpacity)};t.style.setProperty("--uk-accent",i.accent),t.style.setProperty("--uk-idle-opacity",String(i.idleOpacity)),ht(n,jo);let d=nn.map(g=>{let a=document.createElement("div");return a.className="layer",a.dataset.layer=g,n.append(a),[g,a]}),l=Object.fromEntries(d),p=Le({count:0,review:!1}),u={left:0,right:0,bottom:0},m={host:t,root:n,layers:l,store:fo(),events:Ko(),transport:e.transport,config:i,toolbar:Lt(),keys:Lt(),addStyles:g=>ht(n,g),onDestroy:g=>{o.push(g)},onEscape(g,a=0){let y={handler:g,priority:a};return r.push(y),r.sort((h,c)=>c.priority-h.priority),()=>{let h=r.indexOf(y);h!==-1&&r.splice(h,1)}},setBadge:(g,a)=>p.set({count:g,review:a}),setInset(g,a){u[g]=a,t.style.setProperty(`--uk-inset-${g}`,`${a}px`)},isOverlayNode:g=>g!==null&&(g===t||g.getRootNode()===n),freeArea(){let g=ue();return{x:u.left,y:0,width:Math.max(0,g.width-u.left-u.right),height:Math.max(0,g.height-u.bottom)}},place(g,a,y,h){return Ct(g,a,m.freeArea(),y,h)}};return o.push(m.store.subscribe((g,a)=>{g.mode==="off"&&a.mode!=="off"&&m.store.set({hovered:null,selected:null,xray:!1,panel:"none"})})),document.documentElement.append(t),{ctx:m,badge:p,runEscape:()=>[...r].some(g=>g.handler()),destroy(){for(let g of o.splice(0).reverse())try{g()}catch(a){console.error("[ukazka] cleanup failed",a)}t.remove()}}}function Jo(e){return{isOn:t=>t.panel===e,flip:t=>({panel:t.panel===e?"none":e})}}var Ki=[{id:"xray",label:U.xray,icon:"xray",code:"KeyX",hint:"X",order:20,isOn:e=>e.xray,flip:e=>({xray:!e.xray})},{id:"layers",label:U.layers,icon:"layers",code:"KeyL",hint:"L",order:30,...Jo("layers")},{id:"notes",label:U.notes,icon:"note",code:"KeyN",hint:"N",order:40,...Jo("notes")}];function Qo(e){for(let t of Ki){let n=()=>e.store.set(t.flip(e.store.get()));e.onDestroy(e.toolbar.add({id:t.id,label:t.label,icon:t.icon,hint:t.hint,order:t.order,pressed:t.isOn,onClick:n})),e.onDestroy(e.keys.add({code:t.code,when:o=>o.mode!=="off",run:()=>(n(),!0)}))}}function It(e){let t=Zo(e),{ctx:n}=t;Uo(t),Vo(t),Qo(n),Tn(n),eo(n),Mo(n);let o=!1;return{destroy(){o||(o=!0,t.destroy())}}}function Yi(e){try{if(e?.src)return new URL(e.src).origin+Qe}catch{}return location.origin+Qe}function Rt(e){if(!$t.test(location.hostname))return;let t=window;if(t[at]||document.querySelector(te))return;t[at]=!0;let n=e?.dataset.astroRoot;if(n){let r=`${n.replaceAll("\\","/").replace(/\/$/,"")}/`,s=()=>{for(let i of document.querySelectorAll("[data-astro-source-file][data-astro-source-loc]")){if(i.hasAttribute(ge))continue;let d=le(i);if(!d)continue;let l=d.file.replaceAll("\\","/"),p=l.startsWith(r)?l.slice(r.length):l;Dt(p)&&i.setAttribute(ge,`${p}:${d.line}:${d.column}`)}};s(),document.addEventListener("astro:after-swap",s)}let o=()=>{It({transport:lo(Yi(e)),accent:e?.dataset.accent,hotkey:e?.dataset.hotkey,idleOpacity:Ze(e?.dataset.idleOpacity)})};document.readyState==="loading"?document.addEventListener("DOMContentLoaded",o,{once:!0}):o()}Rt(document.currentScript instanceof HTMLScriptElement?document.currentScript:null);})();
