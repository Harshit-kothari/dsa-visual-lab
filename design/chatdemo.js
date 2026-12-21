import {el} from './player.js';
import {devicePair} from './chatcrypto.js';

// Only a user-initiated test on the loopback preview opens a real socket.
// The static site, portable copy and extension stay entirely in the browser.
function sendLocal(packet,onStep,signal){
  return new Promise((resolve,reject)=>{
    const room=Array.from(crypto.getRandomValues(new Uint8Array(16)),n=>n.toString(16).padStart(2,'0')).join('');
    const url='ws://127.0.0.1:4189/'+room+'/';
    let receiver,sender,finished=false;
    const abort=()=>finish();
    const timer=setTimeout(abort,7000);
    function finish(data){
      if(finished)return;
      finished=true;clearTimeout(timer);
      signal.removeEventListener('abort',abort);
      receiver?.close();sender?.close();
      if(data)resolve(data);
      else reject(Error('No local response. Start scripts/chat_relay.py alongside the preview, then retry.'));
    }
    signal.addEventListener('abort',abort,{once:true});
    try{
      receiver=new WebSocket(url+'recipient');
      receiver.binaryType='arraybuffer';
      receiver.onerror=receiver.onclose=abort;
      receiver.onmessage=e=>{
        if(finished)return;
        if(e.data==='ready'&&!sender){
          onStep('Jo opened a WebSocket. Connecting Mira…');
          sender=new WebSocket(url+'sender');
          sender.onerror=abort;
          sender.onopen=()=>{
            if(finished)return;
            onStep('Both sockets open. Sending one binary frame.');
            sender.send(packet);
          };
        }else if(e.data instanceof ArrayBuffer)finish(new Uint8Array(e.data));
      };
    }catch{abort();}
  });
}

export function chatDemo(n){
  const encrypted=n===12;
  const local=location.protocol==='http:'&&location.hostname==='127.0.0.1';
  const box=el('details','chat-demo'),controls=el('div','bd-tools'),hint=el('p','bd-note');
  box.append(el('summary','',encrypted?'Try real browser encryption':'Try a WebSocket frame'),
    el('p','bd-note',encrypted?'Two endpoints in this page use Web Crypto. They trust each other’s public keys directly. This is a teaching example. Use sample text only.':'The Python lab simulates a persistent connection. Send a sample frame here to compare a browser-only handoff with the optional local relay.'));
  const input=el('input');input.value='Meet at six?';input.maxLength=100;input.setAttribute('aria-label','Sample message');
  if(encrypted)box.append(input);
  const output=el('ol','chat-packet');output.setAttribute('aria-live','polite');
  let controller;
  function button(title,live){
    const b=el('button','light',title);b.type='button';
    b.onclick=()=>run(live);controls.append(b);
  }
  button(encrypted?'Encrypt & open':'Simulate frame',false);
  if(local)button('Send via local WebSockets',true);
  hint.textContent=local?'The optional relay listens on 127.0.0.1 port 4189. Only the WebSockets button contacts it.':'The static site uses an in-page relay. For real WebSockets use the optional localhost setup in the project README.';
  box.append(controls,output,hint);
  async function run(live){
    controller?.abort();
    const active=new AbortController();controller=active;
    output.replaceChildren();
    const step=message=>{
      if(!active.signal.aborted)output.append(el('li','',message));
    };
    try{
      const text=input.value;
      if(!text.trim())throw Error('Enter a short sample message.');
      const devices=encrypted?await devicePair():null;
      if(devices)step('Mira and Jo derived separate handles to the same session key using ECDH.');
      const packet=devices?await devices.seal(text):new TextEncoder().encode(text);
      if(active.signal.aborted)return;
      step(devices?'Mira sealed the text with AES-GCM.':'Mira encoded the sample as UTF-8.');
      step((live?'Local relay':'In-page relay')+' · '+packet.length+' bytes · '+btoa(String.fromCharCode(...packet)));
      const received=live?await sendLocal(packet,step,active.signal):packet.slice();
      const opened=devices?await devices.open(received):new TextDecoder().decode(received);
      step('Jo '+(devices?'authenticated and opened':'received')+' “'+opened+'”.');
      if(live)step('Both demonstration connections closed.');
    }catch(e){step(e.message||'Unable to open this sample.');}
  }
  return {box,dispose:()=>controller?.abort()};
}
