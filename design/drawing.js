// A design experiment is a deterministic function of an input and a step.
// Coordinates are expressed in a 360 x 196 drawing and scale with the player.
export function scenario(control,choices,draw){
  return {control,choices,draw};
}
export const blue='#365db5';
export const green='#137664';
export const red='#b74c22';
export const ink='#243952';
export const grey='#718198';
export const fmt=n=>n.toLocaleString('en-US',{maximumFractionDigits:2});
export function paper(host,animate){
  function add(parent,tag,attrs){
    const node=document.createElementNS('http://www.w3.org/2000/svg',tag);
    for(const [k,v] of Object.entries(attrs))node.setAttribute(k,v);
    parent.append(node);
    return node;
  }
  host.replaceChildren();
  const svg=add(host,'svg',{class:'model-art',viewBox:'0 0 360 196',role:'img'});
  const shape=(tag,attrs)=>add(svg,tag,attrs);
  function move(node,x=0,y=8){
    if(animate&&node.animate)node.animate([{transform:'translate('+x+'px,'+y+'px)',opacity:0.3},{transform:'translate(0,0)',opacity:1}],{duration:530,easing:'cubic-bezier(.2,.7,.3,1)'});
    return node;
  }
  const text=(x,y,value,color=ink,size=14,bold=600)=>{
    const n=shape('text',{x,y,'font-size':size,'text-anchor':'middle',fill:color,'font-weight':bold});
    n.textContent=value;return n;
  };
  const rect=(x,y,w,h,fill='#fff',stroke='#dae3ed',rx=8)=>shape('rect',{x,y,width:w,height:h,rx,fill,stroke,'stroke-width':1.35});
  const circle=(cx,cy,r,fill=blue,stroke='none')=>shape('circle',{cx,cy,r,fill,stroke,'stroke-width':1.6});
  const line=(x,y,x2,y2,c=grey,dash=false,weight=1.8)=>shape('line',{x1:x,y1:y,x2,y2,stroke:c,'stroke-width':weight,'stroke-dasharray':dash?'4 5':'none','stroke-linecap':'round'});
  const wire=(x,y,x2,y2,c=blue,blocked=false)=>{
    line(x,y,x2,y2,c,blocked);
    if(blocked){text((x+x2)/2,(y+y2)/2+6,'×',red,22);return;}
    const a=Math.atan2(y2-y,x2-x);
    for(const d of [-.52,.52])line(x2,y2,x2-8*Math.cos(a+d),y2-8*Math.sin(a+d),c);
    move(circle(x2,y2,3,c),x-x2,y-y2);
  };
  function card(x,y,label,value='',c=blue,w=98){
    const single=value==='';
    rect(x-w/2,y-(single?17:26),w,single?34:52,'#fff',c,9);
    text(x,y+(single?5:-5),label,single?c:grey,Math.min(13,w*1.48/(String(label).length+1)));
    if(!single)move(text(x,y+15,value,c,Math.min(16,w*1.48/(String(value).length+1))),0,4);
  }
  function bar(y,label,n,total,caption=fmt(n),c=blue){
    text(53,y+5,label,ink,12);
    rect(107,y-8,161,16,'#e9eff6','none',5);
    const w=Math.max(0,Math.min(161,161*n/Math.max(1,total)));
    if(w)move(rect(107,y-8,w,16,c,'none',5),-Math.min(20,w),0);
    text(314,y+5,caption,c,13);
  }
  function cells(y,values,active,c=blue,x=16,w=328){
    const d=w/values.length;
    values.forEach((v,j)=>{
      const selected=typeof active==='function'?active(j):j===active;
      const col=typeof c==='function'?c(j):c;
      const block=rect(x+j*d+2,y-16,d-4,32,selected?col:'#fff',selected?col:'#d1dce9',6);
      if(selected)move(block,0,-6);
      text(x+d*(j+.5),y+5,v,selected?'white':ink,Math.min(14,(d-6)*1.45/(String(v).length+1)));
    });
  }
  function dots(y,count,total,c=blue,x=22,w=316){
    const d=w/total,r=Math.min(9,d*.38);
    for(let j=0;j<total;j++){
      const dot=circle(x+d*(j+.5),y,r,j<count?c:'#e2eaf2');
      if(j===count-1)move(dot,-d,0);
    }
  }
  function gauge(x,y,r,value,max,caption,c=blue){
    const len=2*Math.PI*r,portion=Math.min(1,Math.max(0,value/Math.max(1,max)))*len;
    for(const [color,fill] of [['#e2eaf2',len],[c,portion]]){
      const ring=shape('circle',{cx:x,cy:y,r,fill:'none',stroke:color,'stroke-width':9,'stroke-dasharray':fill+' '+len,transform:'rotate(-90 '+x+' '+y+')'});
      if(animate&&fill===portion&&ring.animate)ring.animate([{strokeDasharray:'0 '+len},{strokeDasharray:fill+' '+len}],{duration:600,easing:'ease-out'});
    }
    text(x,y+5,caption,c,16);
  }
  return {text,rect,circle,line,wire,card,move,cells,bar,dots,gauge,svg};
}
