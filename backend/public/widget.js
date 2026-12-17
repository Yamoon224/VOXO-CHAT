!function(t){"use strict";/*! VOXO generated bundle */function e(){return"undefined"!=typeof crypto&&crypto.randomUUID?crypto.randomUUID():"xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g,t=>{const e=16*Math.random()|0
return("x"===t?e:3&e|8).toString(16)})}function i(t,e,i="chatbot"){try{const n=`${i}-${t}`,s=JSON.stringify({data:e,timestamp:Date.now(),version:"1.0.0"})
return localStorage.setItem(n,s),1}catch(n){return console.warn("Impossible de sauvegarder dans localStorage:",n),0}}function n(t,e=null,i="chatbot"){try{const n=`${i}-${t}`,s=localStorage.getItem(n)
if(!s)return e
const a=JSON.parse(s),o=2592e6
return a.timestamp&&Date.now()-a.timestamp>o?(localStorage.removeItem(n),e):a.data}catch(n){return console.warn("Impossible de lire depuis localStorage:",n),e}}function a(t,e={}){var i,n
const a={...e,timestamp:(new Date).toISOString(),userAgent:navigator.userAgent,url:window.location.href,device:/Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent)?"mobile":/(tablet|ipad|playbook|silk)|(android(?!.*mobi))/i.test(navigator.userAgent)?"tablet":"desktop",viewport:{width:window.innerWidth,height:window.innerHeight}}
"function"==typeof gtag&&gtag("event",t,{event_category:"ChatBot Widget",...a}),"object"==typeof dataLayer&&Array.isArray(dataLayer)&&dataLayer.push({event:t,event_category:"ChatBot Widget",...a}),"object"==typeof analytics&&analytics.track&&analytics.track(t,{category:"ChatBot Widget",...a}),"object"==typeof s&&s.t&&(s.linkTrackVars="events,eVar1,eVar2",s.events=t,s.eVar1="ChatBot Widget",s.eVar2=JSON.stringify(a),s.tl(1,"o",t)),"localhost"!==window.location.hostname&&"127.0.0.1"!==window.location.hostname||console.log(`[Analytics] ${t}:`,a),(null==(n=null==(i=window.ChatBotConfig)?void 0:i.analytics)?void 0:n.endpoint)&&fetch(window.ChatBotConfig.analytics.endpoint,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({event:t,properties:a})}).catch(t=>{console.warn("Erreur envoi analytics:",t)})}const o=["fr","en"],r={fr:{messages:"Messages",messageLabel:"Message",welcome:"Bienvenue",retry:"Réessayer",open:"Ouvrir le chat",tagline:"Une question ? Échangeons !",connecting:"Connexion…",minimize:"Réduire le panneau",close:"Fermer le chat",conversation:"Messages de la conversation",attach:"Joindre un fichier (10 Mo max.)",emoji:"Ajouter un emoji",copyMessage:"Copier le message",aiReply:"Réponse de l’IA",humanReply:"Réponse d’un conseiller",more:"Plus d’actions",placeholder:"Écrivez votre message…",send:"Envoyer le message",powered:"Powered By ",today:"Aujourd’hui",yesterday:"Hier",typing:"L’assistant écrit…",language:"Langue",defaultWelcome:"Bonjour ! Comment puis-je vous aider ?",clear:"Effacer la conversation",history:"Historique des conversations",endAndRate:"Terminer et évaluer",sending:"Envoi en cours",answered:"Traité par l’assistant",failed:"Échec de l’envoi",copyResponse:"Copier la réponse",useful:"Réponse utile",notUseful:"Réponse non utile",suggestions:"Suggestions de messages",prechatTitle:"Avant de commencer",prechatCopy:"Indiquez vos coordonnées pour personnaliser la conversation.",fullName:"Nom complet",email:"Adresse e-mail",start:"Démarrer la conversation",nameRequired:"Renseignez votre nom complet.",emailInvalid:"Saisissez une adresse e-mail valide.",ratingTitle:"Comment s’est passée la conversation ?",ratingCopy:"Votre avis aide à améliorer les prochaines réponses.",ratingGroup:"Note sur cinq",star:"{count} étoile",stars:"{count} étoiles",optionalComment:"Commentaire facultatif",commentPlaceholder:"Dites-nous ce qui vous a aidé…",cancel:"Annuler",sendRating:"Envoyer mon avis",attachmentLimit:"Vous pouvez joindre au maximum {count} fichiers.",attachmentRoom:"Seuls {count} fichiers supplémentaires peuvent être joints.",uploadFailed:"Envoi du fichier impossible.",uploadPending:"Un fichier est encore en cours d’envoi.",rateLimited:"Vous envoyez trop de messages. Patientez quelques instants.",tooLong:"Message trop long (2 000 caractères maximum).",copyFailed:"Impossible de copier la réponse.",feedbackFailed:"Votre avis n’a pas pu être enregistré.",ratingRequired:"Choisissez une note entre 1 et 5.",ratingThanks:"Merci, votre avis a bien été envoyé.",ratingFailed:"Impossible d’envoyer votre avis.",endFailed:"Impossible de terminer la conversation.",closeFailed:"Impossible de clôturer la conversation.",noHistory:"Aucune conversation précédente.",agent:"un conseiller",withAgent:"Vous échangez avec {name}",agentNotified:"Un conseiller a été prévenu",inactivityReminder:"Bonjour, souhaitez-vous poursuivre notre échange ? Je reste à votre disposition.",inactivityClosed:"Sans réponse de votre part, cette conversation est maintenant clôturée. Vous pourrez démarrer une nouvelle conversation à tout moment.",timeout:"Le service met trop de temps à répondre. Veuillez réessayer.",network:"Impossible de se connecter au serveur. Vérifiez votre connexion internet.",copied:"Réponse copiée.",autoCloseFailed:"La clôture automatique a échoué. Veuillez réessayer.",historyUnavailable:"Historique indisponible",assistant:"Assistant IA",available:"Assistant disponible",unavailable:"Service indisponible",technicalError:"Une erreur technique est survenue.",authError:"Problème d’authentification. Contactez l’administrateur.",denied:"Accès refusé. Contactez l’administrateur.",serviceMissing:"Service non trouvé. Contactez l’administrateur.",serverError:"Erreur serveur temporaire. Réessayez dans quelques instants.",unexpected:"Une erreur inattendue s’est produite. Veuillez réessayer.",expand:"Développer le panneau",responseAnnouncement:"Réponse de {name} : {text}",justNow:"À l’instant",minutesAgo:"{count} min",hoursAgo:"{count} h",daysAgo:"{count} j",conversationLabel:"Conversation",testGreeting:"Bonjour !",testHowAreYou:"Comment ça va ?",testHelpRequest:"Pouvez-vous m’aider ?",testThanks:"Merci beaucoup !",testGoodbye:"À bientôt !"},en:{messages:"Messages",messageLabel:"Message",welcome:"Welcome",retry:"Retry",open:"Open chat",tagline:"Have a question? Let’s chat!",connecting:"Connecting…",minimize:"Minimize panel",close:"Close chat",conversation:"Conversation messages",attach:"Attach a file (10 MB max.)",emoji:"Add an emoji",copyMessage:"Copy message",aiReply:"AI reply",humanReply:"Reply from an agent",more:"More actions",placeholder:"Type your message…",send:"Send message",powered:"Powered By ",today:"Today",yesterday:"Yesterday",typing:"The assistant is typing…",language:"Language",defaultWelcome:"Hello! How can I help you?",clear:"Clear conversation",history:"Conversation history",endAndRate:"End and rate",sending:"Sending",answered:"Handled by the assistant",failed:"Send failed",copyResponse:"Copy response",useful:"Helpful response",notUseful:"Not helpful",suggestions:"Message suggestions",prechatTitle:"Before you start",prechatCopy:"Share your details to personalize the chat.",fullName:"Full name",email:"Email address",start:"Start conversation",nameRequired:"Enter your full name.",emailInvalid:"Enter a valid email address.",ratingTitle:"How did the chat go?",ratingCopy:"Your feedback improves our replies.",ratingGroup:"Rating out of five",star:"{count} star",stars:"{count} stars",optionalComment:"Optional comment",commentPlaceholder:"Tell us what helped…",cancel:"Cancel",sendRating:"Send feedback",attachmentLimit:"You can attach up to {count} files.",attachmentRoom:"Only {count} more files can be attached.",uploadFailed:"Unable to upload the file.",uploadPending:"A file is still uploading.",rateLimited:"You are sending too many messages. Please wait a moment.",tooLong:"Message is too long (2,000 characters maximum).",copyFailed:"Unable to copy the response.",feedbackFailed:"Your feedback could not be saved.",ratingRequired:"Choose a rating between 1 and 5.",ratingThanks:"Thank you, your feedback was sent.",ratingFailed:"Unable to send your feedback.",endFailed:"Unable to end the conversation.",closeFailed:"Unable to close the conversation.",noHistory:"No previous conversations.",agent:"an agent",withAgent:"You are chatting with {name}",agentNotified:"An agent has been notified",inactivityReminder:"Would you like to continue?",inactivityClosed:"Chat closed for inactivity. You can start a new one anytime.",timeout:"The service is slow to respond. Try again.",network:"Unable to connect. Check your network.",copied:"Response copied.",autoCloseFailed:"Automatic close failed. Try again.",historyUnavailable:"History unavailable",assistant:"AI assistant",available:"Assistant available",unavailable:"Service unavailable",technicalError:"A technical error occurred.",authError:"Authentication failed. Contact the administrator.",denied:"Access denied. Contact the administrator.",serviceMissing:"Service not found. Contact the administrator.",serverError:"Temporary server error. Please try again shortly.",unexpected:"Unexpected error. Try again.",expand:"Expand panel",responseAnnouncement:"Response from {name}: {text}",justNow:"Just now",minutesAgo:"{count} min",hoursAgo:"{count} h",daysAgo:"{count} d",conversationLabel:"Conversation",testGreeting:"Hello!",testHowAreYou:"How are you?",testHelpRequest:"Can you help me?",testThanks:"Thank you very much!",testGoodbye:"See you soon!"}}
function h(t){const e=((t||"")+"").toLowerCase().split(/[-_,;]/)[0]
return o.includes(e)?e:"fr"}function l(t={}){return h(t.locale||n("locale-"+t.tenantId)||navigator.language)}function c(t,e,i={}){const n=r[h(t)][e]||r.fr[e]||e
return Object.entries(i).reduce((t,[e,i])=>t.replaceAll(`{${e}}`,i+""),n)}class d{constructor(t,e,i="fr"){this.baseUrl=(t||"http://invalid").replace(/\/$/,""),this.tenantId=e,this.locale=i,this.timeout=3e4}async sendMessage(t){return(await this.fetch("/widget/message",{method:"POST",headers:{"Content-Type":"application/json","X-Tenant-ID":this.tenantId},body:JSON.stringify(t)})).json()}async i(t){const e=new FormData
return e.append("file",t),(await this.fetch("/widget/upload",{method:"POST",headers:{"X-Tenant-ID":this.tenantId},body:e},12e4)).json()}async o(t,e={}){const i=""+new URLSearchParams(e),n=`/widget/conversation/${t}${i?"?"+i:""}`
return(await this.fetch(n,{headers:{"X-Tenant-ID":this.tenantId}})).json()}async endConversation(t,e={}){return(await this.fetch(`/widget/conversation/${t}/end`,{method:"POST",headers:{"Content-Type":"application/json","X-Tenant-ID":this.tenantId},body:JSON.stringify(e)})).json()}conversationSocketUrl(t){return`${this.baseUrl.replace(/^http/,"ws")}/widget/conversation/${encodeURIComponent(t)}/socket?tenantId=${encodeURIComponent(this.tenantId)}`}async endConversationForInactivity(t,e={}){return(await this.fetch(`/widget/conversation/${t}/timeout`,{method:"POST",headers:{"Content-Type":"application/json","X-Tenant-ID":this.tenantId},body:JSON.stringify(e)})).json()}async sendMessageFeedback(t,e){return(await this.fetch(`/widget/conversation/${t}/message-feedback`,{method:"POST",headers:{"Content-Type":"application/json","X-Tenant-ID":this.tenantId},body:JSON.stringify(e)})).json()}async getTenantSettings(){return(await this.fetch("/widget/config",{headers:{"X-Tenant-ID":this.tenantId}})).json()}async getQuickReplies(t="greeting"){return(await this.fetch("/widget/quick-replies?category="+t,{headers:{"X-Tenant-ID":this.tenantId}})).json()}async fetch(t,e={},i=this.timeout){const n=`${this.baseUrl}${t}`,s=i>0?new AbortController:null,a=s?setTimeout(()=>s.abort(),i):null
try{const t=await fetch(n,{...e,headers:{"Accept-Language":this.locale,...e.headers||{}},signal:e.signal||(null==s?void 0:s.signal)})
if(a&&clearTimeout(a),!t.ok){const e=await t.json().catch(()=>({})),i=Error(e.error||`HTTP ${t.status}: ${t.statusText}`)
throw i.status=t.status,i.code=e.code,i.details=e.details,i}return t}catch(o){if(a&&clearTimeout(a),"AbortError"===o.name)throw Error(c(this.locale,"timeout"))
if(o.message.includes("Failed to fetch")||o.message.includes("Network request failed"))throw Error(c(this.locale,"network"))
throw o}}async healthCheck(){try{const t=await this.fetch("/widget/health",{headers:{"X-Tenant-ID":this.tenantId}})
return await t.json()}catch(t){return{healthy:0,error:t.message}}}}const u=':host{--vx-accent:#3b82f6;--vx-accent-solid:#2563c9;--vx-accent-fg:#fff;--vx-accent-soft:#e9f1fe;--vx-accent-soft-dark:#172239;--vx-accent-text-light:#1f56b3;--vx-accent-text-dark:#8fb5f4;--vx-accent-text:var(--vx-accent-text-light);--vx-accent-ring:rgba(37,99,201,.42);--vx-header-start:#2563c9;--vx-header-end:#1a438a;--vx-surface:#fff;--vx-surface-muted:#f7f8fa;--vx-surface-raised:#fff;--vx-text:#172033;--vx-text-muted:#697386;--vx-border:#e4e7ec;--vx-danger:#b42318;--vx-danger-soft:#fef3f2;--vx-radius-panel:16px;--vx-shadow-panel:0 24px 64px rgba(15,23,42,.18);--vx-shadow-launcher:0 12px 30px rgba(15,23,42,.22);--vx-duration-fast:160ms;--vx-duration-base:240ms;position:fixed;z-index:2147483000;color:var(--vx-text);font-family:Inter,ui-sans-serif,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif !important;font-size:14px;line-height:1.45;color-scheme:light}:host([data-position="bottom-right"]){right:20px;bottom:20px}:host([data-position="bottom-left"]){left:20px;bottom:20px}:host([data-position="top-right"]){right:20px;top:20px}:host([data-position="top-left"]){left:20px;top:20px}*,*::before,*::after{box-sizing:border-box}button,input,textarea{font:inherit}button{color:inherit}[hidden]{display:none !important}._20{position:relative}._21{display:inline-flex;flex:0 0 auto;line-height:0}._1s{width:62px;height:62px;display:grid;place-items:center;padding:0;border:0;border-radius:50%;background:var(--vx-accent-solid);color:var(--vx-accent-fg);box-shadow:var(--vx-shadow-launcher);cursor:pointer}._c{width:100%;height:100%;display:block;border-radius:50%;object-fit:cover}._1z{position:absolute;width:min(420px,calc(100vw - 32px));height:min(680px,calc(100vh - 108px));display:flex;flex-direction:column;overflow:hidden;border:1px solid var(--vx-border);border-radius:var(--vx-radius-panel);background:var(--vx-surface);box-shadow:var(--vx-shadow-panel);color:var(--vx-text);animation:vx-enter var(--vx-duration-base) cubic-bezier(.2,.8,.2,1)}:host([data-position^="bottom"]) ._1z{bottom:72px}:host([data-position^="top"]) ._1z{top:72px}:host([data-position$="right"]) ._1z{right:0}:host([data-position$="left"]) ._1z{left:0}._1y{min-height:176px;display:flex;flex-direction:column;padding:11px 12px 25px;background:linear-gradient(180deg,var(--vx-header-start) 0%,var(--vx-header-end) 100%);color:#fff}._f{display:grid;grid-template-columns:1fr auto 1fr;align-items:center;width:100%;min-height:38px}._h{display:flex;align-items:center;gap:8px;padding:7px 18px;border-radius:99px;background:rgba(8,37,112,.3);font-weight:650}._i{display:flex;flex:1;flex-direction:column;align-items:center;justify-content:center;text-align:center}._0{position:relative;flex:0 0 auto}._15,._9,._17{display:grid;place-items:center;flex:0 0 auto;overflow:hidden;border-radius:50%;background:var(--vx-accent-soft);color:var(--vx-accent-text);font-weight:700;letter-spacing:-.02em}._15{width:52px;height:52px;padding:3px;background:#fff;color:var(--vx-accent-text);box-shadow:0 5px 16px rgba(15,23,42,.2)}._17{position:absolute;right:-12px;bottom:-3px;width:27px;height:27px;overflow:hidden;padding:2px;border:2px solid #fff;background:#fff}._e{width:100%;height:100%;object-fit:cover}._16{min-width:0;max-width:300px;padding-top:7px}._1x{margin:0;overflow:hidden;font-size:14px;font-weight:750;line-height:1.2;text-overflow:ellipsis;white-space:nowrap}._1v{margin:3px 0 4px;color:#fff;font-size:14px;font-weight:750}._1w{display:flex;align-items:center;justify-content:center}._1u{display:inline-flex;align-items:center;gap:6px;color:#fff;font-size:10.5px}._1u::before{content:"";width:7px;height:7px;flex:0 0 auto;border-radius:50%;background:#fbbf24;box-shadow:0 0 0 3px rgba(255,255,255,.12)}._1u[data-connectivity="available"]::before{background:#4ade80}._1u[data-connectivity="unavailable"]::before{background:#fca5a5}._1u[data-connectivity="disabled"]::before{display:none}._d{display:flex;justify-self:end;gap:2px}.vx-locale-select{border:0;border-radius:8px;background:rgba(255,255,255,.14);color:#fff;font:inherit;font-size:12px;padding:0 4px}.vx-locale-select option{color:#111827}._19{width:36px;height:36px;display:grid;place-items:center;padding:0;border:0;border-radius:10px;background:rgba(255,255,255,.08);color:#fff;cursor:pointer}._19:hover{background:rgba(255,255,255,.18)}._18{position:relative;min-height:0;display:flex;flex:1;flex-direction:column;margin-top:-14px;overflow:hidden;border-radius:18px 18px 0 0;background:var(--vx-surface)}._n,._w{display:none}._1z[data-view="prechat"] ._18,._1z[data-view="rating"] ._18{display:none}._1z[data-view="prechat"] ._n,._1z[data-view="rating"] ._w{display:block}._1z[data-minimized="true"]{height:auto}._1z[data-minimized="true"] ._1y{min-height:56px;padding:9px 12px}._1z[data-minimized="true"] ._i{display:none}._1z[data-minimized="true"] ._18,._1z[data-minimized="true"] ._n,._1z[data-minimized="true"] ._w,._1z[data-minimized="true"] ._1t{display:none}._8{min-height:0;flex:1;overflow:auto;padding:24px 14px 14px;background:var(--vx-surface-muted)}._1a{display:flex;gap:8px;align-items:flex-end;margin-top:12px}._1a[data-grouped="true"]{margin-top:4px}._9{width:30px;height:30px;padding:2px;background:var(--vx-surface);font-size:10px}._28{display:none}.vx-avatar-ai{background:linear-gradient(135deg,var(--vx-accent-solid),var(--vx-accent-text));color:#fff}.vx-avatar-human{background:#15803d;color:#fff}._1a[data-grouped="true"] ._9{visibility:hidden}._4{min-width:0;max-width:78%}._29 ._4{margin-left:auto}._1b{inline-size:max-content;max-inline-size:100%;padding:10px 12px;border:1px solid var(--vx-border);border-radius:14px 14px 14px 5px;background:var(--vx-surface-raised);color:var(--vx-text);overflow-wrap:break-word;word-break:normal}._29 ._1b{margin-left:auto;border-color:var(--vx-accent-soft);border-radius:14px 14px 5px 14px;background:var(--vx-accent-soft);color:var(--vx-accent-text)}._2b ._1b{background:#15803d;color:#fff;border-color:transparent}._1a[data-welcome="true"] ._1b{padding:15px;border-color:var(--vx-accent-soft);background:linear-gradient(145deg,var(--vx-surface-raised),var(--vx-accent-soft));box-shadow:0 9px 26px rgba(15,23,42,.08)}._1a[data-welcome="true"] ._9{width:34px;height:34px}._l{display:flex;align-items:center;gap:6px;margin-bottom:7px;color:var(--vx-accent-text);font-size:11px;font-weight:700;text-transform:uppercase}._1b a{color:inherit;text-decoration:underline}._1b._26{border-color:#fecdca;background:var(--vx-danger-soft);color:var(--vx-danger)}._a{display:flex;align-items:center;gap:7px;margin-top:4px;padding-inline:2px;color:var(--vx-text-muted);font-size:10px}._29 ._a{justify-content:flex-end}._1a[data-hide-time="true"] ._1c{display:none}._24{margin-top:8px;padding:4px 8px;border:1px solid currentColor;border-radius:8px;background:transparent;color:inherit;cursor:pointer}._6{display:inline-flex;align-items:center;gap:3px}._6[data-status="failed"]{color:var(--vx-danger)}._y{padding:0;border:0;background:transparent;color:inherit;font-size:10px;font-weight:700;text-decoration:underline;cursor:pointer}._1{display:inline-flex;align-items:center;gap:1px;opacity:0;transition:opacity var(--vx-duration-fast)}._1a:hover ._1,._1a:focus-within ._1{opacity:1}._x{width:25px;height:25px;display:grid;place-items:center;padding:0;border:0;border-radius:7px;background:transparent;color:var(--vx-text-muted);cursor:pointer}._x:hover,._x[aria-pressed="true"]{background:var(--vx-accent-soft);color:var(--vx-accent-text)}._5{display:flex;align-items:center;gap:8px;margin:18px 0 10px;color:var(--vx-text-muted);font-size:10px;text-align:center}._5::before,._5::after{content:"";height:1px;flex:1;background:var(--vx-border)}.vx-chart{margin:8px 0 0;padding:8px;width:100%;min-width:240px;box-sizing:border-box;border:1px solid rgba(127,127,127,.25);border-radius:10px;background:rgba(127,127,127,.06);color:inherit}.vx-chart figcaption{font-size:12px;font-weight:600;margin-bottom:4px}.vx-chart svg{display:block;width:100%;height:auto}.vx-chart-legend{display:flex;flex-wrap:wrap;gap:10px;margin-top:4px;font-size:11px}.vx-chart-legend i{display:inline-block;width:9px;height:9px;border-radius:2px;margin-right:4px}._23 p{margin:0 0 8px}._23 p:last-child{margin-bottom:0}._23 ul,._23 ol{margin:5px 0;padding-left:20px}._23 li + li{margin-top:3px}._23 code{padding:2px 4px;border-radius:5px;background:var(--vx-surface-muted);font:12px/1.45 ui-monospace,SFMono-Regular,Consolas,monospace}._23 pre{max-width:100%;margin:7px 0;overflow-x:hidden;padding:10px;border-radius:9px;background:#0b1220;color:#e5e7eb}._23 pre code{padding:0;background:transparent;color:inherit;white-space:pre-wrap;overflow-wrap:anywhere}._1e{display:flex;align-items:center;gap:8px;margin:12px 0 0 36px;color:var(--vx-text-muted);font-size:11px}._m{display:flex;gap:3px;padding:9px 10px;border:1px solid var(--vx-border);border-radius:14px 14px 14px 5px;background:var(--vx-surface)}._1d{width:5px;height:5px;border-radius:50%;background:var(--vx-text-muted)}._2{display:flex;flex-direction:column;align-items:flex-start;gap:6px;padding-top:9px}._1f{max-width:100%;padding:7px 12px;border:1px solid var(--vx-border);border-radius:14px;background:var(--vx-surface);color:var(--vx-text);font-size:11px;line-height:1.35;text-align:left;white-space:normal;overflow-wrap:anywhere;cursor:pointer}._1f:hover{border-color:var(--vx-accent);background:var(--vx-accent-soft);color:var(--vx-accent-text)}._b{position:relative;padding:9px 11px 11px;background:var(--vx-surface)}._1g{display:flex;flex-direction:column;gap:2px;padding:8px;border:1.5px solid var(--vx-border);border-radius:18px;background:var(--vx-surface-raised);box-shadow:0 6px 18px rgba(15,23,42,.07);transition:border-color var(--vx-duration-fast),box-shadow var(--vx-duration-fast)}._1g:focus-within{border-color:var(--vx-accent-solid);box-shadow:0 0 0 3px var(--vx-accent-ring),0 8px 22px rgba(15,23,42,.09)}._1h{width:100%;min-width:0;min-height:44px;max-height:116px;resize:none;padding:8px 9px 5px;border:0;outline:0;background:transparent;color:var(--vx-text);line-height:20px}._1h::placeholder{color:var(--vx-text-muted)}._j{display:flex;align-items:center;justify-content:space-between}._k{display:flex;align-items:center;gap:2px}._3{width:36px;height:36px;display:grid;place-items:center;flex:0 0 auto;padding:0;border:0;border-radius:11px;background:transparent;cursor:pointer}._3:hover{background:var(--vx-surface-muted)}._1i{border-radius:50%;background:var(--vx-accent-solid);color:var(--vx-accent-fg);box-shadow:0 4px 12px rgba(15,23,42,.16);transition:transform var(--vx-duration-fast),filter var(--vx-duration-fast)}._1i:hover{background:var(--vx-accent-solid);filter:brightness(.94)}._1i:not(:disabled):active{transform:scale(.92)}._1i:disabled{background:#c7cdd6;color:#fff;box-shadow:none;cursor:not-allowed;opacity:1}._1k{position:absolute;z-index:2;left:10px;bottom:112px;min-width:210px;padding:5px;border:1px solid var(--vx-border);border-radius:12px;background:var(--vx-surface-raised);box-shadow:0 12px 30px rgba(15,23,42,.14)}.vx-emoji-panel{position:absolute;z-index:2;left:11px;right:11px;bottom:100%;margin-bottom:4px;display:grid;grid-template-columns:repeat(8,1fr);gap:2px;max-height:172px;overflow-y:auto;padding:6px;border:1px solid var(--vx-border);border-radius:12px;background:var(--vx-surface-raised);box-shadow:0 12px 30px rgba(15,23,42,.14)}.vx-emoji-panel[hidden]{display:none}.vx-emoji-option{aspect-ratio:1;display:grid;place-items:center;padding:0;border:0;border-radius:8px;background:transparent;font-size:18px;line-height:1;cursor:pointer}.vx-emoji-option:hover,.vx-emoji-option:focus-visible{background:var(--vx-accent-soft)}._1j{width:100%;display:flex;align-items:center;gap:9px;padding:9px 10px;border:0;border-radius:8px;background:transparent;color:var(--vx-danger);text-align:left;cursor:pointer}._1j:hover{background:var(--vx-danger-soft)}._1j:first-child{color:var(--vx-text)}._1j:first-child:hover{background:var(--vx-surface-muted)}._1l{display:flex;flex-wrap:wrap;gap:6px;padding:0 4px 8px}._1m{display:inline-flex;align-items:center;gap:6px;max-width:190px;padding:4px 6px;border:1px solid var(--vx-border);border-radius:10px;background:var(--vx-surface-muted);color:var(--vx-text);font-size:11px}._11{width:34px;height:34px;object-fit:cover;border-radius:6px}._10{opacity:.6}._1n{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}._13{width:22px;height:22px;flex:0 0 auto;border-radius:5px;object-fit:cover}._12{width:18px;height:18px;display:grid;place-items:center;flex:0 0 auto;padding:0;border:0;border-radius:50%;background:transparent;color:var(--vx-text-muted);cursor:pointer}._12:hover{background:var(--vx-danger-soft);color:var(--vx-danger)}._z{display:flex;flex-wrap:wrap;gap:5px;margin-bottom:6px}._25{outline:2px dashed var(--vx-accent-solid);outline-offset:-6px}._1t{padding:0 12px 8px;background:var(--vx-surface);color:var(--vx-text-muted);font-size:9px;text-align:center}._1t a{color:inherit}._n,._w{position:relative;min-height:0;flex:1;overflow:auto;margin-top:-14px;padding:32px 24px 28px;border-radius:18px 18px 0 0;background:var(--vx-surface-muted)}._1o{padding:22px;border:1px solid var(--vx-border);border-radius:16px;background:var(--vx-surface);box-shadow:0 10px 32px rgba(15,23,42,.07)}._1o h2{margin:0 0 6px;font-size:18px}._1o > p{margin:0 0 20px;color:var(--vx-text-muted);font-size:12px}._1q{margin-top:14px}._1q label{display:block;margin-bottom:6px;font-size:12px;font-weight:600}._1q input{width:100%;height:42px;padding:0 11px;border:1px solid var(--vx-border);border-radius:10px;background:var(--vx-surface);color:var(--vx-text);outline:0}._1q input[aria-invalid="true"]{border-color:var(--vx-danger)}._1p{min-height:18px;margin:8px 0 0;color:var(--vx-danger);font-size:11px}._p{width:100%;min-height:42px;margin-top:10px;padding:9px 14px;border:0;border-radius:11px;background:var(--vx-accent-solid);color:var(--vx-accent-fg);font-weight:700;cursor:pointer}._o{min-height:42px;padding:9px 14px;border:1px solid var(--vx-border);border-radius:11px;background:var(--vx-surface);color:var(--vx-text);font-weight:650;cursor:pointer}._t{padding:22px;border:1px solid var(--vx-border);border-radius:16px;background:var(--vx-surface);box-shadow:0 10px 32px rgba(15,23,42,.07)}._t h2{margin:0;font-size:18px;text-align:center}._u{margin:7px 0 18px;color:var(--vx-text-muted);font-size:12px;text-align:center}._r{display:flex;justify-content:center;gap:4px;margin-bottom:20px}._s{width:42px;height:42px;display:grid;place-items:center;padding:0;border:0;background:transparent;color:#9ca3af;cursor:pointer}._s[data-selected="true"]{color:#d97706}._s[data-filled="true"] svg{fill:currentColor}._v{display:block;margin-bottom:6px;font-size:12px;font-weight:650}._7{width:100%;resize:vertical;padding:10px;border:1px solid var(--vx-border);border-radius:10px;background:var(--vx-surface);color:var(--vx-text)}._q{display:grid;grid-template-columns:1fr 1.4fr;gap:8px;margin-top:6px}._q ._p{margin-top:0}._1r{position:absolute;z-index:5;right:12px;bottom:70px;left:12px;padding:10px 12px;border:1px solid var(--vx-border);border-radius:10px;background:var(--vx-text);color:var(--vx-surface);box-shadow:0 10px 24px rgba(15,23,42,.18);font-size:12px;text-align:center}._22{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}:where(button,input,textarea,a):focus-visible{outline:3px solid var(--vx-accent-ring);outline-offset:2px}._1h:focus-visible{outline:0}:host([data-theme="dark"]){color-scheme:dark;--vx-surface:#111827;--vx-surface-muted:#0b1220;--vx-surface-raised:#172033;--vx-text:#f3f4f6;--vx-text-muted:#aab2c0;--vx-border:#30394a;--vx-danger:#fda29b;--vx-danger-soft:#351817;--vx-accent-soft:var(--vx-accent-soft-dark);--vx-accent-text:var(--vx-accent-text-dark)}:host([data-theme="dark"]) ._15{background:#fff;color:var(--vx-accent-text-light)}@media (prefers-color-scheme:dark){:host([data-theme="auto"]){color-scheme:dark;--vx-surface:#111827;--vx-surface-muted:#0b1220;--vx-surface-raised:#172033;--vx-text:#f3f4f6;--vx-text-muted:#aab2c0;--vx-border:#30394a;--vx-danger:#fda29b;--vx-danger-soft:#351817;--vx-accent-soft:var(--vx-accent-soft-dark);--vx-accent-text:var(--vx-accent-text-dark)}:host([data-theme="auto"]) ._15{background:#fff;color:var(--vx-accent-text-light)}}@media (max-width:640px){:host{right:12px;bottom:12px;left:auto;top:auto}._1s{width:56px;height:56px}._1z{position:fixed;inset:12px;width:auto;height:auto;max-height:none}:host([data-mobile-fullscreen="true"]) ._1z{inset:0;border-width:0;border-radius:0}._19,._3{min-width:44px;min-height:44px}._1y{min-height:176px}}@media (prefers-reduced-motion:reduce){:host{--vx-duration-fast:1ms;--vx-duration-base:1ms}*,*::before,*::after{scroll-behavior:auto !important;animation-duration:1ms !important;animation-iteration-count:1 !important}}@media (hover:none),(pointer:coarse){._1{opacity:1}}@media (forced-colors:active){._1s,._1i,._p,._1z,._1y,._1b,._1g,._1f{border:1px solid ButtonText}}._14{width:100%;padding:12px;text-align:left;border:0;border-bottom:1px solid var(--vx-border);background:transparent;color:var(--vx-text);cursor:pointer}._14:hover{background:var(--vx-surface)}@keyframes vx-enter{from{opacity:0;transform:translateY(10px) scale(.98)}}'
let p
const v=/^#?([\da-f]{3}|[\da-f]{6})$/i
function x(t,e="#3b82f6"){const i=((t||"")+"").trim()
if(!v.test(i))return e
const n=i.replace("#","").toLowerCase()
return"#"+(3===n.length?n.split("").map(t=>t+t).join(""):n)}function g(t){const e=x(t).slice(1)
return{r:parseInt(e.slice(0,2),16),g:parseInt(e.slice(2,4),16),b:parseInt(e.slice(4,6),16)}}function f(t,e,i=.5){const n=g(t),s=g(e),a=Math.max(0,Math.min(1,i)),o=t=>Math.round(n[t]*(1-a)+s[t]*a).toString(16).padStart(2,"0")
return`#${o("r")}${o("g")}${o("b")}`}function m(t){const e=t/255
return e<=.04045?e/12.92:((e+.055)/1.055)**2.4}function b(t){const{r:e,g:i,b:n}=g(t)
return.2126*m(e)+.7152*m(i)+.0722*m(n)}function w(t,e){return(Math.max(b(t),b(e))+.05)/(Math.min(b(t),b(e))+.05)}const y=new Set(["bottom-right","bottom-left","top-right","top-left"]),_=new Set(["auto","light","dark"])
function k(t,e){var i,n,s
if(!t||!e)return
const a=(t=>{const e=x(t)
let i=e
for(let h=0;h<=.8&&w(i,"#ffffff")<4.5;h+=.03)i=f(e,"#000000",h)
const n=w(i,"#ffffff")>=4.5?"#ffffff":"#0b1220",s=f(e,"#ffffff",.88),a=f(e,"#111827",.78)
let o=i,r=e
for(let h=0;h<=.85&&w(o,s)<4.5;h+=.03)o=f(i,"#000000",h)
for(let h=0;h<=.9&&w(r,"#111827")<4.5;h+=.03)r=f(e,"#ffffff",h)
return{accent:e,accentSolid:i,accentFg:n,accentSoft:s,accentSoftDark:a,accentText:o,accentTextDark:r,accentRing:i}})(null==(i=e.theme)?void 0:i.primaryColor),o=(null==(n=e.options)?void 0:n.ui)||{},r=/^\d+(\.\d+)?(px|rem|em)$/.test((o.borderRadius||"")+"")?o.borderRadius:"16px"
t.style.setProperty("--vx-accent",a.accent),t.style.setProperty("--vx-accent-solid",a.accentSolid),t.style.setProperty("--vx-accent-fg",a.accentFg),t.style.setProperty("--vx-accent-soft",a.accentSoft),t.style.setProperty("--vx-accent-soft-dark",a.accentSoftDark),t.style.setProperty("--vx-accent-text-light",a.accentText),t.style.setProperty("--vx-accent-text-dark",a.accentTextDark),t.style.setProperty("--vx-accent-ring",a.accentRing),t.style.setProperty("--vx-header-start",a.accentSolid),t.style.setProperty("--vx-header-end",f(a.accentSolid,"#0b1220",.24)),t.style.setProperty("--vx-radius-panel",r),t.style.setProperty("--vx-shadow-panel",0==o.shadows?"none":"0 24px 64px rgba(15, 23, 42, .18)"),t.style.setProperty("--vx-shadow-launcher",0==o.shadows?"none":"0 12px 30px rgba(15, 23, 42, .22)"),t.style.setProperty("--vx-duration-fast",0==o.animations?"1ms":"160ms"),t.style.setProperty("--vx-duration-base",0==o.animations?"1ms":"240ms"),t.dataset.position=y.has(null==(s=e.theme)?void 0:s.position)?e.theme.position:"bottom-right",t.dataset.theme=_.has(o.colorScheme)?o.colorScheme:"light",t.dataset.mobileFullscreen=0==o.mobileFullScreen?"false":"true"}const M={brand:'<circle fill="#267CB5" stroke="none" cx="12" cy="12" r="12"/><path fill="#fff" stroke="none" d="M19 7H5a1 1 0 0 0-1 1v7a1 1 0 0 0 1 1h4v3l4-3h6a1 1 0 0 0 1-1V8a1 1 0 0 0-1-1Z"/>',chat:'<path d="M5 6.5A3.5 3.5 0 0 1 8.5 3h7A3.5 3.5 0 0 1 19 6.5v4a3.5 3.5 0 0 1-3.5 3.5H11l-4.75 4v-4.4A3.5 3.5 0 0 1 5 10.5v-4Z"/><path d="M8.5 8.5h.01M12 8.5h.01M15.5 8.5h.01"/>',close:'<path d="m7 7 10 10M17 7 7 17"/>',chevronDown:'<path d="m7 9 5 5 5-5"/>',send:'<path d="m4 4 16 8-16 8 3-8-3-8Z"/><path d="M7 12h13"/>',more:'<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>',trash:'<path d="M4 7h16M9 7V4h6v3m3 0-1 13H7L6 7m4 4v5m4-5v5"/>',retry:'<path d="M20 11a8 8 0 1 0-2.34 5.66"/><path d="M20 5v6h-6"/>',sparkle:'<path d="m12 3 .8 2.2L15 6l-2.2.8L12 9l-.8-2.2L9 6l2.2-.8L12 3ZM6 12l1.1 2.9L10 16l-2.9 1.1L6 20l-1.1-2.9L2 16l2.9-1.1L6 12Zm11-2 .8 2.2L20 13l-2.2.8L17 16l-.8-2.2L14 13l2.2-.8L17 10Z"/>',copy:'<rect x="8" y="8" width="11" height="11" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>',thumbUp:'<path d="M7 10v10H4V10h3Zm0 9h9.2a2 2 0 0 0 1.9-1.4l1.5-5A2 2 0 0 0 17.7 10H14l.7-3.1A2.4 2.4 0 0 0 12.4 4L7 10Z"/>',thumbDown:'<path d="M7 14V4H4v10h3Zm0-9h9.2a2 2 0 0 1 1.9 1.4l1.5 5a2 2 0 0 1-1.9 2.6H14l.7 3.1a2.4 2.4 0 0 1-2.3 2.9L7 14Z"/>',clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',check:'<path d="m6 12 4 4 8-8"/>',alert:'<path d="M12 3 2.8 19h18.4L12 3Z"/><path d="M12 9v4m0 3h.01"/>',star:'<path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2-5.6-2.9-5.6 2.9 1.1-6.2L3 9.6l6.2-.9L12 3Z"/>',paperclip:'<path d="M20 11.5 12.2 19.3a5 5 0 0 1-7-7l8-8a3.4 3.4 0 0 1 4.8 4.8l-8 8a1.8 1.8 0 0 1-2.5-2.5l7.4-7.4"/>',smile:'<circle cx="12" cy="12" r="9"/><path d="M8.5 14.2a4.2 4.2 0 0 0 7 0M9 9.5h.01M15 9.5h.01"/>',user:'<circle cx="12" cy="8" r="4"/><path d="M4.5 20a7.5 7.5 0 0 1 15 0"/>',file:'<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8l-5-5Z"/><path d="M14 3v5h5"/>'}
function C(t,e=20){const i=document.createElement("span")
return i.className="_21",i.setAttribute("aria-hidden","true"),i.innerHTML=`<svg viewBox="0 0 24 24" width="${e}" height="${e}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${M[t]||M.chat}</svg>`,i}const S=/(`[^`\n]+`|\*\*[^*\n]+\*\*|__[^_\n]+__|\*[^*\n]+\*|_[^_\n]+_|\[[^\]\n]+\]\([^\s)]+\)|https?:\/\/[^\s<]+)/gi
function z(t,e,i){const n=(t=>{const e=((t||"")+"").trim()
if(!e||/[\u0000-\u001f\u007f]/.test(e))return null
if(e.startsWith("/")&&!e.startsWith("//"))return e
try{const t=new URL(e)
return["http:","https:","mailto:","tel:"].includes(t.protocol.toLowerCase())?e:null}catch{return null}})(i)
if(!n)return void t.appendChild(document.createTextNode(e))
const s=document.createElement("a")
s.textContent=e,s.href=n,/^https?:/i.test(n)&&(s.target="_blank"),s.rel="noopener noreferrer nofollow",t.appendChild(s)}function T(t){var e
const i=(null==(e=t.match(/[),.!?;:]+$/))?void 0:e[0])||""
return{url:i?t.slice(0,-i.length):t,trailing:i}}function A(t,e){let i=0
for(const n of(e+"").matchAll(S)){const s=n[0],a=n.index
if(t.appendChild(document.createTextNode(e.slice(i,a))),i=a+s.length,s.startsWith("`")){const e=document.createElement("code")
e.textContent=s.slice(1,-1),t.appendChild(e)}else if(s.startsWith("**")&&s.endsWith("**")||s.startsWith("__")&&s.endsWith("__")){const e=document.createElement("strong")
A(e,s.slice(2,-2)),t.appendChild(e)}else if(s.startsWith("*")&&s.endsWith("*")||s.startsWith("_")&&s.endsWith("_")){const e=document.createElement("em")
A(e,s.slice(1,-1)),t.appendChild(e)}else if(s.startsWith("[")){const e=s.match(/^\[([^\]]+)\]\(([^)]+)\)$/)
e?z(t,e[1],e[2]):t.appendChild(document.createTextNode(s))}else{const{url:e,trailing:i}=T(s)
z(t,e,e),i&&t.appendChild(document.createTextNode(i))}}t.appendChild(document.createTextNode(e.slice(i)))}function R(t){const e=document.createDocumentFragment()
return((t??"")+"").split("\n").forEach((t,i)=>{i&&e.appendChild(document.createElement("br")),t.split(/(https?:\/\/[^\s<]+)/gi).forEach(t=>{if(/^https?:\/\//i.test(t)){const{url:i,trailing:n}=T(t)
z(e,i,i),n&&e.appendChild(document.createTextNode(n))}else e.appendChild(document.createTextNode(t))})}),e}const I=10485760,$={".pdf":"application/pdf",".doc":"application/msword",".docx":"application/vnd.openxmlformats-officedocument.wordprocessingml.document",".xlsx":"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",".txt":"text/plain",".md":"text/markdown"},j={".jpg":"image/jpeg",".jpeg":"image/jpeg",".png":"image/png",".webp":"image/webp",".gif":"image/gif",".bmp":"image/bmp",".tif":"image/tiff",".tiff":"image/tiff"},L={knowledge:{...$,...j},conversation:{...$,...j}}
function D(t){const e=/\.[^.]+$/.exec(((t||"")+"").toLowerCase())
return e?e[0]:""}function U(t){const e=D(t)
return j[e]?"image":$[e]?"document":null}function F(t){return t>=1048576?(t/1048576).toFixed(1)+" Mo":Math.max(1,Math.round(t/1024))+" Ko"}function E(t,e="knowledge"){const i=L[e]||L.knowledge
if(!t)return{valid:0,error:"Aucun fichier sélectionné."}
if(!t.size)return{valid:0,error:"Le fichier est vide."}
const n=D(t.name)
return i[n]?t.size>I?{valid:0,error:`Fichier trop volumineux (${F(t.size)}). La taille maximale est de ${F(I)}.`}:{valid:1,error:null,category:U(t.name),mimeType:i[n]}:{valid:0,error:`Format non pris en charge. Formats acceptés : ${Object.keys(i).join(", ")}.`}}function O(t,e,i){return new Promise(n=>t.toBlob(n,e,i))}const B=((t="knowledge")=>Object.keys(L[t]||L.knowledge).join(","))("conversation")
class P{constructor({api:t,onChange:e,onError:i,h:n,maxFiles:s=3}){this.api=t,this.onChange=e,this.onError=i,this.h=n||(()=>"fr"),this.maxFiles=s,this.items=[]}t(t,e){return c(this.h(),t,e)}get ready(){return this.items.filter(t=>t.id)}get l(){return this.items.some(t=>!t.id&&!t.failed)}ids(){return this.ready.map(t=>t.id)}clear(){var t
this.items.forEach(t=>t.u&&URL.revokeObjectURL(t.u)),this.items=[],null==(t=this.onChange)||t.call(this)}remove(t){var e
const i=this.items.find(e=>e.p===t);(null==i?void 0:i.u)&&URL.revokeObjectURL(i.u),this.items=this.items.filter(e=>e.p!==t),null==(e=this.onChange)||e.call(this)}async add(t){var e,i
const n=Array.from(t||[])
if(0===n.length)return
const s=this.maxFiles-this.items.length
if(s<=0)null==(e=this.onError)||e.call(this,this.t("attachmentLimit",{count:this.maxFiles}))
else{n.length>s&&(null==(i=this.onError)||i.call(this,this.t("attachmentRoom",{count:s})))
for(const t of n.slice(0,s))await this.addOne(t)}}async addOne(t){var e,i,n,s,a
const{file:o,valid:r,error:h,category:l}=await(async(t,e="knowledge")=>{const i=await(async(t,e={})=>{var i
const n=e.maxDimension||2048,s=e.quality||.82
if(!t||!/^image\/(jpeg|png|webp)$/.test(t.type||""))return t
let a
try{a=await createImageBitmap(t)}catch{return t}try{const e=Math.min(1,n/Math.max(a.width,a.height)),i=document.createElement("canvas")
i.width=Math.round(a.width*e),i.height=Math.round(a.height*e)
const r=i.getContext("2d")
r.drawImage(a,0,0,i.width,i.height)
let h=await O(i,"image/webp",s)
return h&&"image/webp"===h.type||(r.globalCompositeOperation="destination-over",r.fillStyle="#ffffff",r.fillRect(0,0,i.width,i.height),h=await O(i,"image/jpeg",s)),!h||h.size>=t.size?t:new File([h],(o="image/webp"===h.type?".webp":".jpg",`${(t.name+"").replace(/\.[^.]+$/,"")}${o}`),{type:h.type,lastModified:Date.now()})}catch{return t}finally{null==(i=a.close)||i.call(a)}var o})(t)
return{file:i,...E(i,e)}})(t,"conversation")
if(!r)return void(null==(e=this.onError)||e.call(this,h))
const c={p:`${Date.now()}-${Math.random().toString(36).slice(2,8)}`,id:null,name:o.name,size:o.size,category:l,failed:0,u:"image"===l?URL.createObjectURL(o):null}
this.items.push(c),null==(i=this.onChange)||i.call(this)
try{const t=await this.api.i(o)
if(!(null==t?void 0:t.success)||!(null==(n=t.data)?void 0:n.id))throw Error((null==t?void 0:t.error)||this.t("uploadFailed"))
c.id=t.data.id}catch(d){return c.failed=1,null==(s=this.onError)||s.call(this,d.message||this.t("uploadFailed")),void this.remove(c.p)}null==(a=this.onChange)||a.call(this)}}function q(t){var e
const i=t.dataTransfer||t.clipboardData
return i?(null==(e=i.files)?void 0:e.length)?Array.from(i.files):Array.from(i.items||[]).filter(t=>"file"===t.kind).map(t=>t.getAsFile()).filter(Boolean):[]}function N(t,e,i){const n=document.createElement(t)
return e&&(n.className=e),void 0!==i&&(n.textContent=i),n}const H=["#2563eb","#16a34a","#f59e0b","#db2777"],V=t=>Math.abs(t)>=1e3?new Intl.NumberFormat(void 0,{notation:"compact",maximumFractionDigits:1}).format(t):Math.round(100*t)/100+"",W=(t,e=10)=>t.length>e?t.slice(0,e-1)+"…":t
function X(t,e={},i){const n=document.createElementNS("http://www.w3.org/2000/svg",t)
for(const[s,a]of Object.entries(e))n.setAttribute(s,a+"")
return void 0!==i&&(n.textContent=i),n}function Z(t,e){return t.appendChild(X("title",{},e)),t}function J(t){const e=document.createElement("figure")
if(e.className="vx-chart",t.title){const i=document.createElement("figcaption")
i.textContent=t.unit?`${t.title} (${t.unit})`:t.title,e.appendChild(i)}const i=X("svg",{viewBox:"0 0 480 240",role:"img","aria-label":t.title||"chart"})
if("pie"===t.type?((t,e)=>{const i=e.series[0].values,n=i.reduce((t,e)=>t+e,0)||1,s=i.filter(t=>t>0).length
let a=-Math.PI/2
i.forEach((e,i)=>{const o=e/n*Math.PI*2,r=a
if(a+=o,e<=0)return
const h=t=>`${110+80*Math.cos(t)} ${120+80*Math.sin(t)}`,l=1===s?"M 30 120 a 80 80 0 1 0 160 0 a 80 80 0 1 0 -160 0":`M 110 120 L ${h(r)} A 80 80 0 ${o>Math.PI?1:0} 1 ${h(r+o)} Z`
t.appendChild(X("path",{d:l,fill:H[i%H.length],"fill-opacity":1-.25*Math.floor(i/H.length),stroke:"#fff"}))}),e.labels.slice(0,10).forEach((e,s)=>{const a=X("g",{transform:`translate(230 ${24+20*s})`})
a.append(X("rect",{width:10,height:10,rx:2,fill:H[s%H.length],"fill-opacity":1-.25*Math.floor(s/H.length)}),X("text",{x:16,y:9,"font-size":11,fill:"currentColor"},`${W(e,22)} · ${Math.round(i[s]/n*100)}%`)),t.appendChild(a)})})(i,t):((t,e)=>{const i=e.series.flatMap(t=>t.values),n=Math.max(0,...i),s=Math.min(0,...i),a=n-s||1,o=e.labels.length,r=t=>196-(t-s)/a*184,h=e.unit?" "+e.unit:""
for(let c=0;c<=4;c+=1){const e=s+(n-s)*c/4,i=196-184*c/4
t.append(X("line",{x1:48,x2:468,y1:i,y2:i,stroke:"currentColor","stroke-opacity":.12}),X("text",{x:42,y:i+3,"text-anchor":"end","font-size":10,fill:"currentColor","fill-opacity":.6},V(e)))}const l=Math.ceil(o/8)
e.labels.forEach((e,i)=>{i%l||t.appendChild(X("text",{x:48+420/o*(i+.5),y:210,"text-anchor":"middle","font-size":10,fill:"currentColor","fill-opacity":.7},W(e)))}),e.series.forEach((i,n)=>{const s=H[n%H.length],a=t=>`${e.labels[t]} · ${i.name}: ${V(i.values[t])}${h}`
if("bar"===e.type){const h=420/o,l=Math.max(2,.7*h/e.series.length)
return void i.values.forEach((e,i)=>{t.appendChild(Z(X("rect",{x:48+h*i+.15*h+l*n,y:Math.min(r(e),r(0)),width:l,height:Math.abs(r(e)-r(0)),rx:2,fill:s}),a(i)))})}const l=t=>48+420/o*(t+.5)
t.appendChild(X("polyline",{fill:"none",stroke:s,"stroke-width":2,points:i.values.map((t,e)=>`${l(e)},${r(t)}`).join(" ")})),i.values.forEach((e,i)=>t.appendChild(Z(X("circle",{cx:l(i),cy:r(e),r:3,fill:s}),a(i))))})})(i,t),e.appendChild(i),"pie"!==t.type&&t.series.length>1){const i=document.createElement("div")
i.className="vx-chart-legend",t.series.forEach((t,e)=>{const n=document.createElement("span"),s=document.createElement("i")
s.style.background=H[e%H.length],n.append(s,document.createTextNode(t.name)),i.appendChild(n)}),e.appendChild(i)}return e}function G(t,e){const i=document.createElement(t)
return e&&(i.className=e),i}function Y(t){var e,i
const n=G("span","_0"),s=G("span","_15"),a=(null==(e=t.getTenantLogoUrl)?void 0:e.call(t))||t.v
if(a){const t=G("img","_e")
t.src=a,t.alt="",t.addEventListener("error",()=>s.replaceChildren(C("chat",26)),{once:1}),s.appendChild(t)}else s.appendChild(C("chat",26))
n.appendChild(s)
const o=(null==(i=t.getBotAvatarUrl)?void 0:i.call(t))||t.config.options.ui.avatarUrl
if(o){const t=G("span","_17"),e=G("img","_e")
e.src=o,e.alt="",e.addEventListener("error",()=>t.remove(),{once:1}),t.appendChild(e),n.appendChild(t)}return n}function K(t,e=t.button){if(!e)return
if(t.isOpen)return void e.replaceChildren(C("close",22))
const i=t.config.options.ui.launcherIconUrl
if(!i)return void e.replaceChildren(C("brand",56))
const n=G("img","_c")
n.src=i,n.alt="",n.referrerPolicy="no-referrer",n.addEventListener("error",()=>e.replaceChildren(C("brand",56)),{once:1}),e.replaceChildren(n)}const Q=["😀","😁","😂","🤣","😊","😍","😘","😎","🙂","😉","😅","🤔","😢","😭","😡","😴","🤯","🥳","🤗","😬","👍","👎","👏","🙌","🙏","💪","👋","🤝","👌","✅","❌","❓","❗","❤️","🔥","🎉","⭐","💡","📞","✉️","📍","🛒","📦","🚚","💳","🕐","📎","😇"],tt={user:"_29",bot:"_2a",agent:"_2b"}
function et(t,e,i){const n=document.createElement(t)
return e&&(n.className=e),void 0!==i&&(n.textContent=i),n}function it(t,e,i,n=18){const s=et("button",t)
return s.type="button",s.setAttribute("aria-label",e),s.appendChild(C(i,n)),s}class nt{constructor(t){this.widget=t}t(t,e){return c(this.widget.config.locale,t,e)}m(){const t=et("div","_20"),e=it("_1s",this.t("open"),"chat",24)
e.setAttribute("aria-controls","vx-chat-panel"),e.setAttribute("aria-expanded","false"),K(this.widget,e)
const i=et("section","_1z")
i.id="vx-chat-panel",i.hidden=1,i.dataset.view="chat",i.dataset.minimized="false",i.setAttribute("role","dialog"),i.setAttribute("aria-modal","false"),i.setAttribute("aria-labelledby","vx-chat-title"),i.lang=this.widget.config.locale
const n=et("header","_1y"),s=et("div","_f"),a=et("span","_g")
a.setAttribute("aria-hidden","true")
const o=et("div","_h")
o.append(C("chat",17),document.createTextNode(this.t("messages")))
const r=et("div","_i"),h=Y(this.widget),l=et("div","_16"),c=et("h2","_1x",this.widget.config.name)
c.id="vx-chat-title"
const d=et("p","_1v",this.t("tagline")),u=et("div","_1w"),p=et("span","_1u",this.t("connecting"))
u.appendChild(p),l.append(c,d,u)
const v=et("div","_d"),x=et("select","vx-locale-select")
x.setAttribute("aria-label",this.t("language")),x.append(et("option","","FR"),et("option","","EN")),x.options[0].value="fr",x.options[1].value="en",x.value=this.widget.config.locale,x.hidden=0==this.widget.config.showLanguageSwitcher
const g=it("_19",this.t("minimize"),"chevronDown"),f=it("_19",this.t("close"),"close")
v.append(x,g,f),s.append(a,o,v),r.append(h,l),n.append(s,r)
const m=et("div","_18"),b=et("div","_8")
b.setAttribute("role","log"),b.setAttribute("aria-live","off"),b.setAttribute("aria-label",this.t("conversation"))
const w=et("div","_b"),y=et("div","_1k")
y.id="vx-composer-menu",y.hidden=1,y.setAttribute("role","menu")
const _=it("_3 _27",this.t("attach"),"paperclip",18)
_.hidden=!this.widget.config.options.features.attachments
const k=it("_1j",this.t("clear"),"trash",17)
k.appendChild(document.createTextNode(this.t("clear"))),k.setAttribute("role","menuitem")
const M=it("_1j",this.t("history"),"clock",17)
M.appendChild(document.createTextNode(this.t("history"))),M.setAttribute("role","menuitem")
const S=it("_1j",this.t("endAndRate"),"star",17)
S.appendChild(document.createTextNode(this.t("endAndRate"))),S.setAttribute("role","menuitem"),S.hidden=1,y.append(M,k,S)
const z=et("div","_1l")
z.hidden=1
const T=et("input")
T.type="file",T.multiple=1,T.accept=B,T.hidden=1
const A=et("div","_1g"),R=et("div","_j"),I=et("div","_k"),$=it("_3",this.t("more"),"more")
$.setAttribute("aria-controls",y.id),$.setAttribute("aria-expanded","false"),$.setAttribute("aria-haspopup","menu")
const j=it("_3 vx-emoji",this.t("emoji"),"smile",18)
j.setAttribute("aria-haspopup","dialog"),j.setAttribute("aria-expanded","false"),j.setAttribute("aria-controls","vx-emoji-panel")
const L=this.createEmojiPanel(),D=et("textarea","_1h")
D.rows=1,D.maxLength=2e3,D.placeholder=this.t("placeholder"),D.setAttribute("aria-label",this.t("messageLabel"))
const U=it("_3 _1i",this.t("send"),"send",18)
I.append($,j,_),R.append(I,U),A.append(D,R),w.append(y,L,z,A,T),m.append(b,w)
const F=this._(),E=this.k(),O=et("div","_1t"),P=et("a","","VOXO")
P.href=this.widget.config.frontendUrl,P.target="_blank",P.rel="noopener noreferrer",O.append(this.t("powered"),P),O.hidden=!this.widget.config.options.showPoweredBy
const q=et("div","_22")
q.setAttribute("role","status"),q.setAttribute("aria-live","polite"),q.setAttribute("aria-atomic","true")
const N=et("div","_1r")
return N.hidden=1,N.setAttribute("role","status"),i.append(n,m,F,E.view,O,N,q),t.append(i,e),{shell:t,launcher:e,panel:i,messages:b,input:D,M:U,menu:y,C:$,emojiButton:j,emojiPanel:L,S:_,attachments:z,T,A:k,R:M,I:S,$:g,j:f,L:x,title:c,subtitle:p,D:h,powered:O,U:q,F,O:E.view,ratingGroup:E.group,B:E.comment,P:E.submit,q:E.cancel,N:E.error,toast:N}}H(t,e,i=null){var n,s,a,o,r,h,l,c,d,u,p
const v=!!(i&&i.sender===t.sender&&new Date(t.timestamp)-new Date(i.timestamp)<=3e5),x=et("article","_1a "+(tt[t.sender]||"_2a"))
x.dataset.grouped=v+"",(null==(n=t.metadata)?void 0:n.isWelcome)&&(x.dataset.welcome="true"),x.setAttribute("role","listitem"),this.widget.currentMessageAgentId=(null==(s=t.metadata)?void 0:s.agentId)||t.agentId||null
const g=((t,e,i="bot")=>{var n,s
const a=G("span","_9"),o="agent"===i,r="bot"===i||o,h=o?null==(n=t.getAgentAvatarUrl)?void 0:n.call(t,t.currentMessageAgentId):"bot"===i?(null==(s=t.getBotAvatarUrl)?void 0:s.call(t))||t.config.options.ui.avatarUrl:null,l=()=>{var e,i
r?(a.classList.add(o?"vx-avatar-human":"vx-avatar-ai"),a.replaceChildren(C(o?"user":"sparkle",17)),a.title=(null==(e=t.t)?void 0:e.call(t,o?"humanReply":"aiReply"))||""):a.textContent=(((null==(i=t.userInfo)?void 0:i.name)||"Vous")+"").trim().split(/\s+/).slice(0,2).map(t=>{var e
return null==(e=t[0])?void 0:e.toUpperCase()}).join("")||"AI"}
if(!h)return l(),a
const c=G("img","_e")
return c.src=h,c.alt="",c.referrerPolicy="no-referrer",c.addEventListener("error",l,{once:1}),a.appendChild(c),a})(this.widget,0,t.sender)
this.widget.currentMessageAgentId=null,"user"!==t.sender||this.widget.config.options.ui.showUserAvatar||(g.setAttribute("aria-hidden","true"),g.classList.add("_28"))
const f=et("div","_4"),m=et("div","_1b")
if((null==(a=t.metadata)?void 0:a.isError)&&m.classList.add("_26"),null==(o=t.metadata)?void 0:o.isWelcome){const t=et("div","_l")
t.append(C("sparkle",15),document.createTextNode(this.t("welcome"))),m.appendChild(t)}(null==(r=t.attachments)?void 0:r.length)&&m.appendChild((t=>{const e=N("div","_z")
return t.forEach(t=>{const i=N(t.url?"a":"span","_1m")
if(t.url&&(i.href=t.url,i.target="_blank",i.rel="noopener noreferrer"),"image"===t.category&&t.url){const e=document.createElement("img")
e.src=t.url,e.alt=t.name,e.className="_11",i.appendChild(e)}i.append(C("file",14),N("span","_1n",t.name)),i.title=t.name,e.appendChild(i)}),e})(t.attachments))
const b="user"!==t.sender&&this.widget.config.options.enableMarkdown
if(t.text){const e=et("div",b?"_23":"vx-text")
e.appendChild(((t,e=0)=>e?(t=>{const e=(t??"")+""
if(e.length>8e3)return R(e)
const i=document.createDocumentFragment(),n=e.replace(/\r\n?/g,"\n").split("\n")
let s=0
for(;s<n.length;){const t=n[s]
if(!t.trim()){s++
continue}if(/^\s*```/.test(t)){const t=document.createElement("pre"),e=document.createElement("code"),a=[]
for(s++;s<n.length&&!/^\s*```/.test(n[s]);)a.push(n[s++])
s<n.length&&s++,e.textContent=a.join("\n"),t.appendChild(e),i.appendChild(t)
continue}const e=t.match(/^\s*([-+*]|\d+\.)\s+(.+)$/)
if(e){const t=/\d+\./.test(e[1]),a=document.createElement(t?"ol":"ul")
for(;s<n.length;){const e=n[s].match(/^\s*([-+*]|\d+\.)\s+(.+)$/)
if(!e||/\d+\./.test(e[1])!==t)break
const i=document.createElement("li")
A(i,e[2]),a.appendChild(i),s++}i.appendChild(a)
continue}const a=[]
for(;s<n.length&&n[s].trim()&&!/^\s*```/.test(n[s])&&!/^\s*([-+*]|\d+\.)\s+/.test(n[s]);)a.push(n[s++])
const o=document.createElement("p")
a.forEach((t,e)=>{e&&o.appendChild(document.createElement("br")),A(o,t)}),i.appendChild(o)}return i})(t):R(t))(t.text,b)),m.appendChild(e)}for(const _ of(null==(h=t.metadata)?void 0:h.charts)||[])m.appendChild(J(_))
if(null==(l=t.metadata)?void 0:l.retryable){const t=it("_24",this.t("retry"),"retry",14)
t.appendChild(document.createTextNode(" "+this.t("retry"))),t.addEventListener("click",()=>this.widget.retryLastMessage()),m.appendChild(t)}"bot"===t.sender&&(null==(c=t.suggestions)?void 0:c.length)>0&&!(null==(d=t.metadata)?void 0:d.suggestionsHidden)&&m.appendChild(this.V(t.suggestions))
const w=et("div","_1c",this.widget.formatTime(t.timestamp))
w.hidden=!this.widget.config.options.features.showTimestamps
const y=et("div","_a")
return y.appendChild(w),"user"===t.sender&&this.widget.config.options.features.showDeliveryStatus&&y.appendChild(this.W(t)),(null==(u=t.metadata)?void 0:u.isWelcome)||y.appendChild(this.X(t)),f.append(m,y),"user"===t.sender?x.append(f,g):x.append(g,f),v&&(null==(p=e.lastElementChild)?void 0:p.classList.contains("_1a"))&&(e.lastElementChild.dataset.hideTime="true"),e.appendChild(x),x}W(t){const e=t.deliveryStatus||"answered",i={sending:this.t("sending"),answered:this.t("answered"),failed:this.t("failed")},n=et("span","_6",i[e]||i.answered)
if(n.dataset.status=e,n.prepend(C({sending:"clock",answered:"check",failed:"alert"}[e]||"check",12)),"failed"===e){const e=et("button","_y",this.t("retry"))
e.type="button",e.addEventListener("click",()=>this.widget.Z(t.id)),n.appendChild(e)}return n}X(t){const e=et("span","_1"),i=it("_x",this.t("user"===t.sender?"copyMessage":"copyResponse"),"copy",14)
if(i.addEventListener("click",()=>this.widget.copyMessage(t)),e.appendChild(i),"bot"===t.sender&&t.serverId&&this.widget.config.options.features.messageFeedback){const i=it("_x",this.t("useful"),"thumbUp",14),n=it("_x",this.t("notUseful"),"thumbDown",14)
i.setAttribute("aria-pressed",("up"===t.feedback)+""),n.setAttribute("aria-pressed",("down"===t.feedback)+""),i.addEventListener("click",()=>this.widget.J(t,"up")),n.addEventListener("click",()=>this.widget.J(t,"down")),e.append(i,n)}return e}createEmojiPanel(){const t=et("div","vx-emoji-panel")
t.id="vx-emoji-panel",t.hidden=1,t.setAttribute("role","dialog"),t.setAttribute("aria-label",this.t("emoji"))
for(const e of Q){const i=et("button","vx-emoji-option",e)
i.type="button",i.addEventListener("click",()=>this.widget.insertEmoji(e)),t.appendChild(i)}return t}G(t){const e=et("div","_5")
return e.setAttribute("role","separator"),e.setAttribute("aria-label",t),e.appendChild(et("span","",t)),e}Y(){const t=et("div","_1e"),e=et("span","_m")
for(let i=0;i<3;i++)e.appendChild(et("span","_1d"))
return t.append(e,document.createTextNode(this.t("typing"))),t}V(t){const e=et("div","_2")
return e.setAttribute("aria-label",this.t("suggestions")),t.forEach((t,i)=>{const n=et("button","_1f",t)
n.type="button",n.dataset.index=i+"",n.addEventListener("click",()=>this.widget.sendMessage(t)),n.addEventListener("keydown",t=>{var n
if(!["ArrowLeft","ArrowRight"].includes(t.key))return
t.preventDefault()
const s=[...e.querySelectorAll("._1f")]
null==(n=s[(i+("ArrowRight"===t.key?1:-1)+s.length)%s.length])||n.focus()}),e.appendChild(n)}),e}_(){const t=et("div","_n"),e=et("form","_1o")
e.noValidate=1
const i=et("h2","",this.t("prechatTitle")),n=et("p","",this.t("prechatCopy")),s=et("div","_1q"),a=et("label","",this.t("fullName"))
a.htmlFor="vx-user-name"
const o=et("input")
o.id="vx-user-name",o.name="name",o.autocomplete="name",o.required=1,s.append(a,o)
const r=et("div","_1q"),h=et("label","",this.t("email"))
h.htmlFor="vx-user-email"
const l=et("input")
l.id="vx-user-email",l.name="email",l.type="email",l.autocomplete="email",l.required=1,r.append(h,l)
const c=et("p","_1p")
c.setAttribute("role","alert")
const d=et("button","_p",this.t("start"))
return d.type="submit",e.append(i,n,s,r,c,d),e.addEventListener("submit",t=>{t.preventDefault()
const e=o.value.trim(),i=l.value.trim(),n=/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(i)
if(o.setAttribute("aria-invalid",!e+""),l.setAttribute("aria-invalid",!n+""),!e||!n)return c.textContent=this.t(e?"emailInvalid":"nameRequired"),void(e?l:o).focus()
c.textContent="",this.widget.K(e,i)}),t.appendChild(e),t}k(){const t=et("div","_w"),e=et("form","_t")
e.noValidate=1,e.append(et("h2","",this.t("ratingTitle")),et("p","_u",this.t("ratingCopy")))
const i=et("div","_r")
i.setAttribute("role","radiogroup"),i.setAttribute("aria-label",this.t("ratingGroup"))
for(let l=1;l<=5;l++){const t=it("_s",this.t(l>1?"stars":"star",{count:l}),"star",28)
t.dataset.value=l+"",t.setAttribute("role","radio"),t.setAttribute("aria-checked","false"),t.tabIndex=1===l?0:-1,t.addEventListener("click",()=>this.widget.tt(l)),t.addEventListener("keydown",t=>{["ArrowLeft","ArrowRight","ArrowUp","ArrowDown"].includes(t.key)&&(t.preventDefault(),this.widget.tt(Math.max(1,Math.min(5,l+(["ArrowRight","ArrowUp"].includes(t.key)?1:-1))),1))}),i.appendChild(t)}const n=et("label","_v",this.t("optionalComment"))
n.htmlFor="_7"
const s=et("textarea","_7")
s.id="_7",s.maxLength=1e3,s.rows=4,s.placeholder=this.t("commentPlaceholder")
const a=et("p","_1p")
a.setAttribute("role","alert")
const o=et("div","_q"),r=et("button","_o",this.t("cancel"))
r.type="button"
const h=et("button","_p",this.t("sendRating"))
return h.type="submit",o.append(r,h),e.append(i,n,s,a,o),e.addEventListener("submit",t=>{t.preventDefault(),this.widget.et()}),r.addEventListener("click",()=>this.widget.it()),t.appendChild(e),{view:t,group:i,comment:s,submit:h,cancel:r,error:a}}nt(){this.widget.st.textContent=this.widget.config.name,this.widget.D.replaceWith(Y(this.widget)),this.widget.D=this.widget.root.querySelector("._0"),K(this.widget)}}const st={},at=(()=>{if("undefined"==typeof document)return null
const t=document.currentScript||document.querySelector('script[src*="widget.js"]')
if(!(null==t?void 0:t.src))return null
try{const e=new URL(t.src),i=e.pathname.replace(/\/[^/]*$/,"")
return`${e.origin}${i}`.replace(/\/+$/,"")}catch{return null}})()
function ot(){if("undefined"==typeof document)return{}
const t=document.currentScript||document.querySelector('script[src*="widget.js"]')
if(!t)return{}
const e={}
return t.dataset.tenantId&&(e.tenantId=t.dataset.tenantId),t.dataset.apiUrl&&(e.apiUrl=t.dataset.apiUrl),t.dataset.locale&&(e.locale=t.dataset.locale),e}function rt(){return at?at+"/api":null}function ht(){return(null==st?void 0:st.VITE_FRONTEND_URL)||at}function lt(t,e=at){if(!e||!t)return null
const i=(t+"").split("/").map(encodeURIComponent).join("/")
return`${(e+"").replace(/\/+$/,"")}/public/widget-assets/${i}`}const ct="session-",dt="conversation-history-"
class ut{constructor(t){this.config=this.ot(t),this.invalid=!this.config,this.invalid||(this.config.locale=l(this.config),this.v=lt("chat-icon.svg"),this.sessionId=this.rt(),this.isOpen=0,this.isLoading=0,this.isMinimized=0,this.isDestroyed=0,this.messages=[],this.ht=Date.now(),this.lt=null,this.ct=0,this.userInfo=null,this.dt=1,this.ut=0,this.vt=[],this.xt=new Map,this.gt="connecting",this.ft=0,this.bt=0,this.wt=0,this.yt=6e4,this._t=[],this.kt=null,this.inactivityReminderCount=0,this.Mt=null,this.Ct=null,this.St=null,this.zt=null,this.Tt=null,this.At=null,this.Rt=null,this.It=0,this.$t=0,this.jt=0,this.Lt=0,this.Dt=null,this.Ut=0,this.api=new d(this.config.apiUrl,this.config.tenantId,this.config.locale),this.ui=new nt(this),this.attachments=new P({api:this.api,onChange:()=>this.Ft(),onError:t=>this.Et(t),h:()=>this.config.locale}),this.bindMethods(),this.Ot(),this.Bt())}bindMethods(){this.Pt=this.Pt.bind(this),this.handleKeyDown=this.handleKeyDown.bind(this),this.qt=this.qt.bind(this),this.toggle=this.toggle.bind(this),this.Nt=this.Nt.bind(this),this.handleBeforeUnload=this.handleBeforeUnload.bind(this),this.Ht=this.Ht.bind(this),this.handleInput=this.handleInput.bind(this),this.handleOnline=this.handleOnline.bind(this),this.handleOffline=this.handleOffline.bind(this)}async init(){if(this.invalid||this.isDestroyed||this.host)return this
if(!this.Vt())return this
try{if(this.initDOM(),this.Wt(),this.Xt(),await this.Zt(),this.isDestroyed)return this
if(0===this.messages.length&&await this.Jt(),this.isDestroyed)return this
this.config.options.autoOpen&&(this.Ct=setTimeout(()=>this.open(),1e3)),this.Gt(),this.Yt=(t=>{let e=0,i=null,n=null
const s=i=>{var n
const s=t.At
s&&s.readyState===WebSocket.OPEN&&(null==(n=t.config.options.features)?void 0:n.liveTypingPreview)&&"human"===t.Kt&&(e=Date.now(),s.send(JSON.stringify({type:"typing",text:i})))},a=()=>{clearTimeout(i),clearTimeout(n),i=n=null,s("")}
return{Qt:t=>{clearTimeout(n),n=setTimeout(a,3e3)
const o=300-(Date.now()-e)
if(o<=0)return s(t)
clearTimeout(i),i=setTimeout(()=>s(t),o)},te:a}})(this),this.ee(),this.ie(),a("widget_initialized",{tenant_id:this.config.tenantId}),this.ne("onInit")}catch(t){console.error("VOXO init",t)}return this}initDOM(){this.host=document.createElement("div"),this.host.id="voxo-chat",this.host.dataset.voxoWidget="",this.root=this.host.attachShadow({mode:"open"}),this.styleMode=(t=>{if("adoptedStyleSheets"in t&&"undefined"!=typeof CSSStyleSheet&&"replaceSync"in CSSStyleSheet.prototype)return p||(p=new CSSStyleSheet,p.replaceSync(u)),t.adoptedStyleSheets=[...t.adoptedStyleSheets,p],"adoptedStyleSheets"
const e=document.createElement("style")
return e.dataset.voxoStyles="",e.textContent=u,t.appendChild(e),"style"})(this.root),k(this.host,this.config)
const t=this.ui.m()
this.root.appendChild(t.shell),document.body.appendChild(this.host),this.shell=t.shell,this.button=t.launcher,this.se=t.panel,this.ae=t.messages,this.oe=t.input,this.M=t.M,this.menu=t.menu,this.C=t.C,this.emojiButton=t.emojiButton,this.emojiPanel=t.emojiPanel,this.S=t.S,this.re=t.attachments,this.T=t.T,this.A=t.A,this.R=t.R,this.I=t.I,this.$=t.$,this.j=t.j,this.st=t.title,this.he=t.subtitle,this.D=t.D,this.powered=t.powered,this.U=t.U,this.F=t.F,this.O=t.O,this.ratingGroup=t.ratingGroup,this.B=t.B,this.P=t.P,this.q=t.q,this.N=t.N,this.toast=t.toast,this.L=t.L,this.le()}Xt(){if(!this.ae)return
this.ae.replaceChildren(),this.xt.clear()
let t=null,e=null;[...this.messages].sort((t,e)=>Date.parse(t.timestamp)-Date.parse(e.timestamp)||0).forEach(i=>{const n=new Date(i.timestamp).toDateString()
this.config.options.features.dateSeparators&&n!==e&&(this.ae.appendChild(this.ui.G(this.formatDateLabel(i.timestamp))),t=null,e=n)
const s=this.ui.H(i,this.ae,t)
this.xt.set(i.id,s),t=i}),this.ce(),this.de()}async Pt(t=null){var i,n,s,a,o,r
const h="user"===(null==t?void 0:t.sender)?t:null,l=(null==h?void 0:h.text)||(null==(i=this.oe)?void 0:i.value.trim())||"",c=h?(null==(n=h.metadata)?void 0:n.ue)||[]:this.attachments.ready
if(!l&&0===c.length||this.isLoading)return null
if(this.wt&&await this.pe(),this.attachments.l)return this.Et(this.t("uploadPending")),null
if(this.config.options.rateLimiting.enabled&&!this.ve())return this.Et(this.t("rateLimited")),null
if(l.length>2e3)return this.Et(this.t("tooLong")),null
this.isLoading=1,this.xe(),this.ge("connecting"),this.toggleLoadingState(1),this.pendingSuggestionMessageId=this.setPreviousSuggestionsVisibility(0),this.fe()
const d=c.map(t=>({id:t.id,name:t.name,category:t.category})),u=h||this.addMessage("user",l,[],{id:e(),deliveryStatus:"sending",attachments:d.map(({name:t,category:e})=>({name:t,category:e})),ue:d})
h&&this.me(h.id,{deliveryStatus:"sending"}),this.oe.value="",null==(s=this.Yt)||s.te()
const p=c.map(t=>t.id)
this.attachments.clear(),this.be(),this.config.options.enableTyping&&this.we()
try{const t=await this.api.sendMessage({message:l,sessionId:this.sessionId,clientMessageId:u.id,userId:this.getUserId(),userName:null==(a=this.userInfo)?void 0:a.name,userEmail:null==(o=this.userInfo)?void 0:o.email,attachmentIds:p,identityToken:await this.resolveIdentityToken(),agent:this.config.agent||void 0,metadata:this.getMetadata()})
if(this.ye(),!t.success||!t.data)throw Error(t.error||this.t("failed"))
{this.jt=1
const i=this.sessionId,n=t.data.sessionId||i
n!==i&&(this._e(i,this.messages.filter(t=>t.id!==u.id)),this.sessionId=n,this.messages=[],this.addMessage("user",l,[],{id:u.id,serverId:t.data.userMessageId||u.id,deliveryStatus:"answered",attachments:u.attachments})),u.metadata.ue=[],this.me(u.id,{serverId:t.data.userMessageId||u.id,deliveryStatus:"answered"})
const s=this.messages.find(e=>e.serverId&&e.serverId===t.data.assistantMessageId)
t.data.response&&!s&&this.addMessage("bot",t.data.response,t.data.suggestions,{id:t.data.assistantMessageId||e(),serverId:t.data.assistantMessageId||null,charts:Array.isArray(t.data.charts)?t.data.charts:[]}),this.ge("available"),this.config.options.enableSounds&&this.ke()}return t}catch(v){return this.ye(),this.me(u.id,{deliveryStatus:"failed"}),this.ge("unavailable"),this.Et(((t,e="Widget",i=t=>t)=>(console.error(`[${e}] Erreur:`,t),"localhost"!==window.location.hostname&&"127.0.0.1"!==window.location.hostname||(console.error("Stack trace:",t.stack),console.error("Contexte:",e)),"string"==typeof t?t:t.message?t.message.includes("timeout")||t.message.includes("Timeout")?i("timeout"):t.message.includes("Network")||t.message.includes("fetch")||t.message.includes("Failed to fetch")?i("network"):t.message.includes("401")||t.message.includes("Unauthorized")?i("authError"):t.message.includes("403")||t.message.includes("Forbidden")?i("denied"):t.message.includes("404")||t.message.includes("Not Found")?i("serviceMissing"):t.message.includes("500")||t.message.includes("Internal Server Error")?i("serverError"):t.message:i("unexpected")))(v,"Widget",t=>this.t(t))),null}finally{this.isLoading=0,this.toggleLoadingState(0),this.setPreviousSuggestionsVisibility(1,this.pendingSuggestionMessageId),this.pendingSuggestionMessageId=null,null==(r=this.oe)||r.focus()}}addMessage(t,i,n=[],s={}){const a=this.messages.at(-1)||null,o={id:s.id||e(),serverId:s.serverId||null,sender:t,text:(i??"")+"",timestamp:new Date,suggestions:[],deliveryStatus:s.deliveryStatus,feedback:s.feedback??null,messageIndex:s.messageIndex,attachments:s.attachments||[],metadata:s}
if(this.messages.push(o),this.messages.length>this.config.options.maxMessages)this.messages=this.messages.slice(-this.config.options.maxMessages),this.Xt()
else{const t=a?new Date(a.timestamp).toDateString():null,e=new Date(o.timestamp).toDateString()
this.config.options.features.dateSeparators&&e!==t&&this.ae.appendChild(this.ui.G(this.formatDateLabel(o.timestamp)))
const i=this.ui.H(o,this.ae,e===t?a:null)
this.xt.set(o.id,i)}return this.de(),"user"===t?(this.ct++,this.ne("onMessage",{message:i})):(this.config.options.a11y.announceMessages&&!s.isWelcome&&this.announce(this.t("responseAnnouncement",{name:this.config.name,text:i})),this.ne("onResponse",{response:i,suggestions:n})),this.Me(),this.ce(),o}async sendMessage(t){return"string"==typeof t&&t.trim()&&this.oe?(this.oe.value=t.slice(0,2e3),this.be(),this.Pt()):null}me(t,e){const i=this.messages.find(e=>e.id===t)
return i?(Object.assign(i,e),this.Xt(),this.Me(),i):null}toggle(){return this.isOpen?this.close():this.open()}toggleChat(){return this.toggle()}open(){!this.isDestroyed&&this.se&&(this.isOpen?this.isMinimized&&this.minimize():(this.wt&&this.pe(),this.Dt=this.root.activeElement||document.activeElement,this.isOpen=1,this.se.hidden=0,this.button.setAttribute("aria-expanded","true"),this.button.setAttribute("aria-label",this.t("close")),this.button.replaceChildren(C("close",22)),this.Ce(),this.lt||(this.lt=Date.now()),this.fe(),this.config.options.features.connectivityStatus&&this.Se(1),this.de(),a("chat_opened",{tenant_id:this.config.tenantId})))}close(){var t,e
if(!this.isOpen||!this.se)return
this.isOpen=0,this.isMinimized=0,this.se.hidden=1,this.se.dataset.minimized="false",this.closeMenu(),this.button.setAttribute("aria-expanded","false"),this.button.setAttribute("aria-label",this.t("open")),K(this)
const i=(null==(t=this.Dt)?void 0:t.isConnected)?this.Dt:this.button
null==(e=null==i?void 0:i.focus)||e.call(i),a("chat_closed",{tenant_id:this.config.tenantId})}minimize(){this.se&&(this.isMinimized=!this.isMinimized,this.se.dataset.minimized=this.isMinimized+"",this.isMinimized||this.de(),this.$.setAttribute("aria-label",this.t(this.isMinimized?"expand":"minimize")))}destroy(){var t,e,i
this.isDestroyed||(this.isDestroyed=1,this.Me(),clearInterval(this.kt),null==(t=this.At)||t.close(),clearTimeout(this.Rt),clearTimeout(this.Ct),clearTimeout(this.St),clearTimeout(this.zt),clearTimeout(this.Tt),this.ye(),window.removeEventListener("beforeunload",this.handleBeforeUnload),window.removeEventListener("online",this.handleOnline),window.removeEventListener("offline",this.handleOffline),document.removeEventListener("pointerdown",this.Nt),null==(e=this.root)||e.removeEventListener("keydown",this.qt),null==(i=this.host)||i.remove(),this.isOpen=0,window.ChatBotWidget===this&&(window.ChatBotWidget=null),this.ne("onDestroy"))}we(){this.ye(),this.Mt=this.ui.Y(),this.ae.appendChild(this.Mt),this.de()}ye(){var t
null==(t=this.Mt)||t.remove(),this.Mt=null}setPreviousSuggestionsVisibility(t,e=null){var i
const n=e?this.messages.find(t=>t.id===e):[...this.messages].reverse().find(t=>"bot"===t.sender)
if(null==(i=null==n?void 0:n.suggestions)?void 0:i.length)return n.metadata.suggestionsHidden=!t,this.Xt(),n.id}async clearMessages({addWelcome:t=1}={}){var e
this.Ut=0,this.sessionId=this.rt(),this.jt=0,this.ee(),this.messages=[],this.ct=0,this.xe(),this.wt=0,this.lt=null,null==(e=this.ae)||e.replaceChildren(),this.closeMenu(),this.Me(),t&&await this.Jt()}async pe(){this.Ut=0,this._e(this.sessionId,this.messages),this.sessionId=this.rt(),this.jt=0,this.ee(),this.messages=[],this.ct=0,this.xe(),this.wt=0,this.bt=0,this.lt=null,this.Xt(),this.Me(),await this.Jt()}getStats(){return{sessionId:this.sessionId,ct:this.ct,totalMessages:this.messages.length,isOpen:this.isOpen,isLoading:this.isLoading,styleMode:this.styleMode}}ce(){if(!this.I)return
const t=this.messages.some(t=>"bot"===t.sender&&t.serverId)
this.I.hidden=!this.config.options.features.conversationRating||!t}async copyMessage(t){var e
try{if(null==(e=navigator.clipboard)?void 0:e.writeText)await navigator.clipboard.writeText(t.text)
else{const e=document.createElement("textarea")
e.value=t.text,this.root.appendChild(e),e.select(),document.execCommand("copy"),e.remove()}this.Et(this.t("copied"))}catch{this.Et(this.t("copyFailed"))}}async J(t,e){if(!t.serverId||!this.config.options.features.messageFeedback)return
const i=t.feedback,n=i===e?null:e
this.me(t.id,{feedback:n})
try{await this.api.sendMessageFeedback(this.sessionId,{messageId:t.serverId,...Number.isInteger(t.messageIndex)?{messageIndex:t.messageIndex}:{},value:n})}catch{this.me(t.id,{feedback:i}),this.Et(this.t("feedbackFailed"))}}ze(){var t,e;(null==(t=this.I)?void 0:t.hidden)||(this.closeMenu(),this.bt=0,this.B.value="",this.N.textContent="",this.tt(0),this.Te("rating"),null==(e=this.ratingGroup.querySelector('[role="radio"]'))||e.focus())}tt(t,e=0){var i
this.bt=Number(t)||0
const n=[...this.ratingGroup.querySelectorAll('[role="radio"]')]
n.forEach((t,e)=>{const i=e+1
t.dataset.selected=(i===this.bt)+"",t.dataset.filled=(i<=this.bt)+"",t.setAttribute("aria-checked",(i===this.bt)+""),t.tabIndex=i===(this.bt||1)?0:-1}),e&&this.bt&&(null==(i=n[this.bt-1])||i.focus())}it(){var t
this.N.textContent="",this.Te("chat"),null==(t=this.oe)||t.focus()}async et(){var t
if(!this.bt)return this.N.textContent=this.t("ratingRequired"),null==(t=this.ratingGroup.querySelector('[role="radio"]'))||t.focus(),null
this.N.textContent="",this.P.disabled=1
try{const t=await this.endConversation({rating:this.bt,feedback:this.B.value.trim()})
return this.wt=1,this.Me(),this.Et(this.t("ratingThanks")),this.announce(this.t("ratingThanks")),this.Te("chat"),this.Tt=setTimeout(()=>this.close(),700),t}catch(e){return this.N.textContent=e.message||this.t("ratingFailed"),null}finally{this.P.disabled=0}}async endConversation(t={}){const e=await this.api.endConversation(this.sessionId,{...t,sessionDuration:this.lt?Date.now()-this.lt:null,ct:this.ct})
if(!e.success)throw Error(e.error||this.t("endFailed"))
return this.wt=1,this.Me(),e}async endConversationForInactivity(){const t=await this.api.endConversationForInactivity(this.sessionId,{sessionDuration:this.lt?Date.now()-this.lt:null,ct:this.ct})
if(!t.success)throw Error(t.error||this.t("closeFailed"))
return this.wt=1,this._e(this.sessionId,this.messages),this.Me(),t}Et(t){this.toast&&(clearTimeout(this.zt),this.toast.textContent=t,this.toast.hidden=0,this.zt=setTimeout(()=>{this.toast&&(this.toast.hidden=1)},3200))}ot(t){const e={name:"Assistant",welcomeMessage:"Bonjour ! Comment puis-je vous aider ?",showLanguageSwitcher:0,theme:{primaryColor:"#3b82f6",textColor:"#333333",position:"bottom-right"},apiUrl:rt(),frontendUrl:ht(),options:{autoOpen:0,showPoweredBy:1,enableSounds:0,enableTyping:1,enableMarkdown:1,maxMessages:100,debugMode:0,rateLimiting:{messagesPerMinute:15,enabled:1},ui:{borderRadius:"16px",shadows:1,animations:1,mobileFullScreen:1,colorScheme:"light",avatarUrl:null,launcherIconUrl:null,showUserAvatar:0},a11y:{trapFocus:"auto",announceMessages:1},features:{messageFeedback:1,conversationRating:1,showTimestamps:1,showDeliveryStatus:1,dateSeparators:1,connectivityStatus:1,attachments:1}}}
if(!(null==t?void 0:t.tenantId))return null
const i=this.deepMerge(e,t)
return i.apiUrl?i:(console.error("VOXO api"),null)}deepMerge(t,e){const i={...t}
for(const n in e||{})i[n]=e[n]&&"object"==typeof e[n]&&!Array.isArray(e[n])?this.deepMerge((null==t?void 0:t[n])||{},e[n]):e[n]
return i}Me(){this.invalid||i(`${ct}${this.config.tenantId}`,{sessionId:this.sessionId,messages:this.messages.slice(-50),lastActivity:this.ht,lt:this.lt,ct:this.ct,inactivityReminderCount:this.inactivityReminderCount,userInfo:this.userInfo,dt:this.dt,ut:this.ut,vt:this.vt,wt:this.wt,jt:this.jt})}o(){const t=n(`${dt}${this.config.tenantId}`,[]),e=Date.now()-2592e6
return t.filter(t=>new Date(t.endedAt).getTime()>=e)}_e(t,e){var n
if(!t||!(null==e?void 0:e.length))return
const s=this.o().filter(e=>e.sessionId!==t),a=(null==(n=e.find(t=>"user"===t.sender))?void 0:n.text)||this.t("conversationLabel")
s.unshift({sessionId:t,title:a.slice(0,80),endedAt:(new Date).toISOString()}),i(`${dt}${this.config.tenantId}`,s.slice(0,30))}async Ae(){this.closeMenu(),this.Ut=1
const t=this.o()
this.ae.replaceChildren(),t.length?t.forEach(t=>{const e=document.createElement("button")
e.type="button",e.className="_14",e.textContent=`${t.title} - ${new Date(t.endedAt).toLocaleDateString(this.config.locale)}`,e.addEventListener("click",()=>this.Re(t.sessionId)),this.ae.appendChild(e)}):this.ae.textContent=this.t("noHistory")}async Re(t){var i
const n=await this.api.o(t)
if(!n.success)throw Error(n.error||this.t("historyUnavailable"))
this.Ut=0,this.Kt=n.data.Kt||this.Kt,this.Ie=(null==(i=n.data.assignedAgent)?void 0:i.name)||this.Ie,this.le(),this.messages=(n.data.messages||[]).map(t=>({id:t.id||e(),sender:"user"===t.role?"user":"agent"===t.role?"agent":"bot",text:t.content,timestamp:t.timestamp,serverId:t.id,attachments:t.attachments||[]})),this.Xt()}getMediaBaseUrl(){return((this.config.apiUrl||"")+"").replace(/\/?api\/?$/,"").replace(/\/+$/,"")}getTenantLogoUrl(){const t=this.getMediaBaseUrl()
return t?`${t}/api/widget/media/${encodeURIComponent(this.config.tenantId)}/logo`:null}getAgentAvatarUrl(t){const e=this.getMediaBaseUrl()
return e&&t?`${e}/api/widget/media/${encodeURIComponent(this.config.tenantId)}/avatar/${encodeURIComponent(t)}`:null}getBotAvatarUrl(){var t,e
const i=null==(e=null==(t=this.config.options)?void 0:t.ui)?void 0:e.avatarPreset
return i?lt(`bot-avatars/voxo-${i}.png`):null}async $e(){if(!this.jt||this.Lt)return
const t=this.sessionId
this.Lt=1
try{await this.Re(t)}catch(e){404===(null==e?void 0:e.status)&&"CONVERSATION_NOT_FOUND"===(null==e?void 0:e.code)&&t===this.sessionId?await this.clearMessages():this.je(e)}finally{this.Lt=0}}Bt(){var t
const e=n(`${ct}${this.config.tenantId}`)
if(!(null==e?void 0:e.lastActivity))return
const i=6e4*((null==(t=this.config.advanced)?void 0:t.sessionTimeout)||30)
Date.now()-e.lastActivity>=i?this._e(e.sessionId,e.messages||[]):(this.sessionId=e.sessionId||this.sessionId,this.messages=(e.messages||[]).map(t=>({...t,suggestions:[]})),this.lt=e.lt,this.ct=e.ct||0,this.inactivityReminderCount=e.inactivityReminderCount||0,this.ut=!!e.ut,this.vt=e.vt||[],this.wt=!!e.wt,this.jt="boolean"==typeof e.jt?e.jt:this.messages.some(t=>{var e
return t.serverId&&!(null==(e=t.metadata)?void 0:e.isWelcome)}),e.userInfo&&(this.userInfo=e.userInfo,this.dt=e.dt??0))}Le(){this.userInfo&&i("user-profile-"+this.config.tenantId,this.userInfo)}Ot(){const t=n("user-profile-"+this.config.tenantId)
t&&(this.userInfo=t,this.dt=0)}Ce(){this.dt&&!this.userInfo?this.De():this.Ue()}De(){this.Te("prechat"),queueMicrotask(()=>{var t,e
return null==(e=null==(t=this.F)?void 0:t.querySelector("input"))?void 0:e.focus()})}Ue(){this.Te("chat"),queueMicrotask(()=>{var t
return null==(t=this.oe)?void 0:t.focus()})}Te(t){this.se&&(this.se.dataset.view=["prechat","rating"].includes(t)?t:"chat")}K(t,e){this.userInfo={name:t,email:e},this.dt=0,this.Ue(),this.Le(),this.Me()}Wt(){var t
this.button.addEventListener("click",this.toggle),this.j.addEventListener("click",()=>this.close()),this.$.addEventListener("click",()=>this.minimize()),this.M.addEventListener("click",this.Pt),this.oe.addEventListener("keydown",this.handleKeyDown),this.oe.addEventListener("input",this.handleInput),this.C.addEventListener("click",()=>this.toggleMenu()),this.emojiButton.addEventListener("click",()=>this.toggleEmojiPanel()),this.A.addEventListener("click",()=>this.clearMessages()),this.R.addEventListener("click",()=>this.Ae()),this.I.addEventListener("click",()=>this.ze()),null==(t=this.L)||t.addEventListener("change",t=>this.setLocale(t.target.value)),this.root.addEventListener("keydown",this.qt),(t=>{const{S:e,T:i,se:n,oe:s,attachments:a}=t
e.addEventListener("click",()=>{t.closeMenu(),i.click()}),i.addEventListener("change",t=>{a.add(t.target.files),t.target.value=""}),n.addEventListener("dragover",t=>{t.preventDefault(),n.classList.add("_25")}),n.addEventListener("dragleave",()=>n.classList.remove("_25")),n.addEventListener("drop",t=>{t.preventDefault(),n.classList.remove("_25"),a.add(q(t))}),s.addEventListener("paste",t=>{const e=q(t)
e.length>0&&(t.preventDefault(),a.add(e))})})(this)}Ft(){var t,e,i
e=this.attachments.items,i=t=>this.attachments.remove(t),(t=this.re).textContent="",t.hidden=0===e.length,e.forEach(e=>{const n=N("span","_1m")
if(e.id||n.classList.add("_10"),e.u){const t=N("img","_13")
t.src=e.u,t.alt="",n.appendChild(t)}else n.appendChild(C("file",14))
n.appendChild(N("span","_1n",e.name)),n.title=e.name
const s=N("button","_12")
s.type="button",s.setAttribute("aria-label","Retirer "+e.name),s.appendChild(C("close",12)),s.addEventListener("click",()=>i(e.p)),n.appendChild(s),t.appendChild(n)})}ie(){document.addEventListener("pointerdown",this.Nt),window.addEventListener("beforeunload",this.handleBeforeUnload),window.addEventListener("online",this.handleOnline),window.addEventListener("offline",this.handleOffline)}handleInput(){var t
this.be(),this.fe(),null==(t=this.Yt)||t.Qt(this.oe.value)}handleKeyDown(t){"Enter"!==t.key||t.shiftKey||t.isComposing||(t.preventDefault(),this.Pt())}qt(t){if("Escape"===t.key)return void(this.menu.hidden&&this.emojiPanel.hidden?this.close():this.closeMenu())
if("Tab"!==t.key||!this.shouldTrapFocus())return
const e=this.getFocusable()
if(!e.length)return
const i=e[0],n=e.at(-1)
t.shiftKey&&this.root.activeElement===i?(t.preventDefault(),n.focus()):t.shiftKey||this.root.activeElement!==n||(t.preventDefault(),i.focus())}shouldTrapFocus(){var t
const e=this.config.options.a11y.trapFocus
return"boolean"==typeof e?e:0!=this.config.options.ui.mobileFullScreen&&(null==(t=window.matchMedia)?void 0:t.call(window,"(max-width: 640px)").matches)}getFocusable(){return!this.se||this.se.hidden?[]:[...this.se.querySelectorAll("button:not([disabled]), input:not([disabled]), textarea:not([disabled]), a[href]")].filter(t=>!t.closest("[hidden]"))}Nt(t){var e,i
if((null==(e=this.menu)?void 0:e.hidden)&&(null==(i=this.emojiPanel)?void 0:i.hidden))return
const n=t.composedPath();[this.menu,this.C,this.emojiPanel,this.emojiButton].some(t=>n.includes(t))||this.closeMenu()}toggleEmojiPanel(){var t
const e=this.emojiPanel.hidden
this.closeMenu(),this.emojiPanel.hidden=!e,this.emojiButton.setAttribute("aria-expanded",e+""),e&&(null==(t=this.emojiPanel.querySelector(".vx-emoji-option"))||t.focus())}insertEmoji(t){const e=this.oe,i=e.selectionStart??e.value.length,n=e.selectionEnd??i,s=e.value.slice(0,i)+t+e.value.slice(n)
if(e.maxLength>0&&s.length>e.maxLength)return
e.value=s
const a=i+t.length
e.setSelectionRange(a,a),e.focus(),this.handleInput()}toggleMenu(){const t=this.menu.hidden
this.menu.hidden=!t,this.C.setAttribute("aria-expanded",t+""),t&&this.A.focus()}closeMenu(){var t,e
this.menu&&(this.menu.hidden=1,null==(t=this.C)||t.setAttribute("aria-expanded","false"),this.emojiPanel&&(this.emojiPanel.hidden=1),null==(e=this.emojiButton)||e.setAttribute("aria-expanded","false"))}be(){this.oe&&(this.oe.style.height="auto",this.oe.style.height=Math.min(this.oe.scrollHeight,116)+"px")}async Zt(){var t
try{const e=await this.api.getTenantSettings()
e.success&&(null==(t=e.data)?void 0:t.chatbot)&&this.updateConfig(e.data.chatbot),this.ge(e.success?"available":"unavailable")}catch(e){this.ge("unavailable"),this.log("Erreur settings:",e)}}updateConfig(t={}){if(this.invalid||this.isDestroyed)return this
const e=this.config.apiUrl,i=this.config.tenantId
return this.config=this.deepMerge(this.config,t),e===this.config.apiUrl&&i===this.config.tenantId||(this.api=new d(this.config.apiUrl,this.config.tenantId,this.config.locale)),this.host&&(k(this.host,this.config),this.ui.nt(),this.powered.hidden=!this.config.options.showPoweredBy,this.S.hidden=!this.config.options.features.attachments,this.Xt(),this.le()),this}formatTime(t){return new Date(t).toLocaleTimeString(this.config.locale,{hour:"2-digit",minute:"2-digit"})}formatDateLabel(t){const e=new Date(t),i=new Date,n=new Date
return n.setDate(i.getDate()-1),e.toDateString()===i.toDateString()?this.t("today"):e.toDateString()===n.toDateString()?this.t("yesterday"):e.toLocaleDateString(this.config.locale,{day:"numeric",month:"long",year:"numeric"})}de(){requestAnimationFrame(()=>{this.ae&&(this.ae.scrollTop=this.ae.scrollHeight)})}announce(t){this.U&&(this.U.textContent="",setTimeout(()=>{this.U&&(this.U.textContent=t)},20))}fe(){this.ht=Date.now()}xe(){this.inactivityReminderCount=0}Gt(){this.kt=setInterval(this.Ht,6e4)}async Ht(){if(this.isOpen&&!this.wt&&!(Date.now()-this.ht<=6e5)){if(this.inactivityReminderCount<2)return this.inactivityReminderCount+=1,this.addMessage("bot",this.t("inactivityReminder")),void this.fe()
2===this.inactivityReminderCount&&(this.inactivityReminderCount+=1,this.addMessage("bot",this.t("inactivityClosed")),this.fe())
try{await this.endConversationForInactivity()}catch(t){this.Et(this.t("autoCloseFailed"))}}}async Se(t=0){var e
if(!t&&Date.now()-this.ft<55e3)return
if(this.ft=Date.now(),0==navigator.onLine)return void this.ge("unavailable")
const i=await this.api.healthCheck()
this.ge(i.success&&"healthy"===(null==(e=i.data)?void 0:e.status)?"available":"unavailable")}ge(t){this.gt=t,this.le()}le(){if(!this.he)return
if(this.he.dataset.connectivity=this.gt,"human"===this.Kt)return void(this.he.textContent=this.t("withAgent",{name:this.Ie||this.t("agent")}))
if("waiting"===this.Kt)return void(this.he.textContent=this.t("agentNotified"))
if(!this.config.options.features.connectivityStatus)return this.he.textContent=this.t("assistant"),void(this.he.dataset.connectivity="disabled")
const t={connecting:this.t("connecting"),available:this.t("available"),unavailable:this.t("unavailable")}
this.he.textContent=t[this.gt]||t.connecting}handleOnline(){this.ge("connecting"),this.isOpen&&this.Se(1)}handleOffline(){this.ge("unavailable")}ee(){clearTimeout(this.Rt)
const t=this.At
t&&(t.onclose=null,t.close())
const e=this.sessionId,i=new WebSocket(this.api.conversationSocketUrl(this.sessionId))
this.At=i,i.onopen=()=>{this.It=0},i.onmessage=t=>{try{this.Fe(JSON.parse(t.data))}catch(e){this.je(e)}},i.onclose=()=>this.Ee(e)}Ee(t){if(this.isDestroyed||t!==this.sessionId)return
const e=Math.min(1e3*2**this.It++,15e3)
this.Rt=setTimeout(()=>this.ee(),e)}je(t){this.$t||(this.$t=1,console.warn("VOXO socket",(null==t?void 0:t.message)||t))}Fe(t){var e,i
t.handoff&&(this.Kt=t.handoff.status,this.Ie=(null==(e=t.handoff.assignedAgent)?void 0:e.name)||null,this.le()),"conversation.sync"===t.type&&this.$e(),"message"!==t.type||"agent"!==(null==(i=t.message)?void 0:i.role)||this.messages.some(e=>e.serverId===t.message.id)||this.addMessage("agent",t.message.content,[],{serverId:t.message.id,id:t.message.id,attachments:t.message.attachments||[]})}getUserId(){let t=n("user-id")
return t||(t="user-"+e(),i("user-id",t)),t}async resolveIdentityToken(){const{identityToken:t,getIdentityToken:e}=this.config
try{const i="function"==typeof e?await e():t
return"string"==typeof i&&i?i:void 0}catch{return}}getMetadata(){return{url:window.location.href,timezone:Intl.DateTimeFormat().resolvedOptions().timeZone,locale:this.config.locale}}t(t,e){return c(this.config.locale,t,e)}async setLocale(t){return this.config.locale=l({locale:t,tenantId:this.config.tenantId}),(()=>{i("locale-"+this.config.tenantId,h(this.config.locale))})(),this.api.locale=this.config.locale,this.se&&(this.se.lang=this.config.locale),this.Oe(),this.L&&(this.L.value=this.config.locale),await this.Zt(),this.Ut?this.Ae():this.Xt(),this}Oe(){var t
if(!this.root)return
const e=(t,e)=>{const i=this.root.querySelector(t)
i&&(i.lastChild.textContent=this.t(e))}
e("._h","messages"),e("._1v","tagline"),e("._1j:nth-child(1)","history"),e("._1j:nth-child(2)","clear"),e("._1j:nth-child(3)","endAndRate"),this.oe&&(this.oe.placeholder=this.t("placeholder")),(null==(t=this.powered)?void 0:t.firstChild)&&(this.powered.firstChild.textContent=this.t("powered")),this.B&&(this.B.placeholder=this.t("commentPlaceholder")),this.P&&(this.P.textContent=this.t("sendRating")),this.q&&(this.q.textContent=this.t("cancel")),this.Be(),this.Pe(),this.le()}Be(){const t=this.F
if(!t)return
const e=t.querySelector("h2")
e&&(e.textContent=this.t("prechatTitle"))
const i=t.querySelector("p:not(._1p)")
i&&(i.textContent=this.t("prechatCopy"))
const n=t.querySelector('label[for="vx-user-name"]')
n&&(n.textContent=this.t("fullName"))
const s=t.querySelector('label[for="vx-user-email"]')
s&&(s.textContent=this.t("email"))
const a=t.querySelector('button[type="submit"]')
a&&(a.textContent=this.t("start"))}Pe(){const t=this.O
if(!t)return
const e=t.querySelector("h2")
e&&(e.textContent=this.t("ratingTitle"))
const i=t.querySelector("._u")
i&&(i.textContent=this.t("ratingCopy"))
const n=t.querySelector("._v")
n&&(n.textContent=this.t("optionalComment")),this.ratingGroup&&(this.ratingGroup.setAttribute("aria-label",this.t("ratingGroup")),[...this.ratingGroup.querySelectorAll('[role="radio"]')].forEach((t,e)=>{const i=e+1
t.setAttribute("aria-label",this.t(i>1?"stars":"star",{count:i}))}))}Vt(){const t="function"==typeof window.fetch&&void 0!==window.Promise&&"function"==typeof Element.prototype.attachShadow
return t||console.error("[VOXO Widget] Ce navigateur ne prend pas en charge les fonctionnalités requises."),t}toggleLoadingState(t){this.M&&(this.M.disabled=t,this.M.setAttribute("aria-busy",t+""))}showErrorMessage(t){this.Et(t||this.t("technicalError"))}retryLastMessage(){const t=[...this.messages].reverse().find(t=>"user"===t.sender&&"failed"===t.deliveryStatus)
t&&this.Z(t.id)}Z(t){const e=this.messages.find(e=>e.id===t&&"user"===e.sender)
return e&&"failed"===e.deliveryStatus?this.Pt(e):null}ve(){const t=Date.now()
return this._t=this._t.filter(e=>t-e<this.yt),this._t.length>=this.config.options.rateLimiting.messagesPerMinute?0:(this._t.push(t),1)}log(...t){this.config.options.debugMode&&console.log("[VOXO Widget]",...t)}ne(t,e){var i
"function"==typeof(null==(i=this.config.callbacks)?void 0:i[t])&&this.config.callbacks[t](e)}handleBeforeUnload(){this.Me()}rt(){return e()}ke(){try{const t=new(window.AudioContext||window.webkitAudioContext),e=t.createOscillator(),i=t.createGain()
e.connect(i),i.connect(t.destination),e.frequency.setValueAtTime(800,t.currentTime),i.gain.setValueAtTime(.1,t.currentTime),e.start(),e.stop(t.currentTime+.1)}catch{}}async Jt(){if(!this.config.welcomeMessage||this.messages.length>0)return
let t=this.vt
if(!this.ut){this.ut=1
try{const e=await this.api.getQuickReplies("greeting")
e.success&&(t=e.data.suggestions||[],this.vt=t)}catch{}}this.isDestroyed||this.addMessage("bot",this.config.welcomeMessage,t,{isWelcome:1})}}const pt={name:"Assistant",welcomeMessage:"Bonjour ! Comment puis-je vous aider ?",showLanguageSwitcher:0,theme:{primaryColor:"#3b82f6",textColor:"#333333",position:"bottom-right"},apiUrl:rt(),frontendUrl:ht()}
function vt(){if("loading"===document.readyState)return document.addEventListener("DOMContentLoaded",vt,{once:1}),null
const t=document.getElementById("voxo-chat")
if(window.ChatBotWidget&&!window.ChatBotWidget.isDestroyed&&t)return window.ChatBotWidget
const e={...pt,...ot(),...window.ChatBotConfig||{}}
if(!e.apiUrl)return console.error("[ChatBot Widget] Impossible de déterminer l'URL API. Définissez window.ChatBotConfig.apiUrl."),null
if(!e.tenantId)return console.error("[ChatBot Widget] tenantId est requis dans window.ChatBotConfig"),null
const i=new ut(e)
return i.init(),"undefined"!=typeof window&&(window.ChatBotWidget=i),i}vt(),t.ChatBotWidget=ut,t.initChatBotWidget=vt,Object.defineProperty(t,Symbol.toStringTag,{value:"Module"})}({})
