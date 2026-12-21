// One illustrative, short-lived, trusted pair in the same browser. Never
// persist keys or send private material to a relay or to the Python guest.
const encoder=new TextEncoder();
export function devicePair(){
  return createPair();
}
async function createPair(){
  const subtle=globalThis.crypto?.subtle;
  if(!subtle)throw Error('Open the HTTPS site or localhost to use Web Crypto.');
  const pair=()=>subtle.generateKey({name:'ECDH',namedCurve:'P-256'},false,['deriveKey']);
  const [mira,jo]=await Promise.all([pair(),pair()]);
  const session=(local,peer,usage)=>subtle.deriveKey(
    {name:'ECDH',public:peer.publicKey},local.privateKey,
    {name:'AES-GCM',length:256},false,[usage]);
  const [sendKey,receiveKey]=await Promise.all([session(mira,jo,'encrypt'),session(jo,mira,'decrypt')]);
  const params=iv=>({name:'AES-GCM',iv,additionalData:encoder.encode('Design Lab · Mira to Jo · 1')});
  return {
    async seal(message){
      const iv=crypto.getRandomValues(new Uint8Array(12));
      const body=await subtle.encrypt(params(iv),sendKey,encoder.encode(message));
      const packet=new Uint8Array(iv.length+body.byteLength);
      packet.set(iv);packet.set(new Uint8Array(body),iv.length);
      return packet;
    },
    async open(packet){
      const plain=await subtle.decrypt(params(packet.subarray(0,12)),receiveKey,packet.subarray(12));
      return new TextDecoder().decode(plain);
    }
  };
}
