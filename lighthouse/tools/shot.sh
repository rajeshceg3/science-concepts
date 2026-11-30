#!/bin/bash
# shot.sh W H STEP TAP WAITMS OUT
W=$1;H=$2;S=$3;T=$4;WM=$5;O=$6
cat > /tmp/lh/e_$S.js <<EOT
(async()=>{const sl=ms=>new Promise(r=>setTimeout(r,ms));enter($S);await sl(1600);
if($T){const c=document.querySelector('.cue')||document.querySelector('.tap');const g=document.querySelector('.cue');if(g)g.dispatchEvent(new MouseEvent('click',{bubbles:true}));await sl($WM)}
return JSON.stringify({step,next:!document.querySelector('#next').hidden})})()
EOT
(cd /tmp/lh/app; pgrep -f "http.server 8970" >/dev/null || (python3 -m http.server 8970 >/dev/null 2>&1 &)); sleep .5
node /tmp/lh/tools/cdp.mjs http://localhost:8970/ $O $W $H /tmp/lh/e_$S.js 300
