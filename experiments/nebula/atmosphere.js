/* Procedural art layer, independent of astrological calculations. */
export function createAtmosphere(width,height,seed=17){
 const c=document.createElement('canvas');c.width=640;c.height=Math.max(240,Math.round(640*height/width));const g=c.getContext('2d'),im=g.createImageData(c.width,c.height);
 function hash(x,y){let n=Math.sin(x*127.1+y*311.7+seed*74.7)*43758.5453;return n-Math.floor(n)}
 function noise(x,y){let a=Math.floor(x),b=Math.floor(y),u=x-a,v=y-b;u=u*u*(3-2*u);v=v*v*(3-2*v);return (hash(a,b)*(1-u)+hash(a+1,b)*u)*(1-v)+(hash(a,b+1)*(1-u)+hash(a+1,b+1)*u)*v}
 function fbm(x,y){let s=0,a=.5;for(let i=0;i<5;i++){s+=noise(x,y)*a;x=x*2.03+13;y=y*2.03+7;a*=.5}return s}
 for(let y=0;y<c.height;y++)for(let x=0;x<c.width;x++){
 let u=x/c.width,v=y/c.height,xx=u*5,yy=v*5;
 let q=fbm(xx,yy),r=fbm(xx+q*3,yy+q*2),n=fbm(xx+r*4,yy+q*4);
 let band=Math.exp(-Math.pow((v-.48-.18*Math.sin(u*6))/ .25,2));
 let density=Math.pow(Math.max(0,n-.23)*1.7,1.5)*(.4+.6*band),warm=Math.max(0,r-.46)*2;
 let i=(y*c.width+x)*4;im.data[i]=12+density*(55+100*warm);im.data[i+1]=17+density*(55+24*warm);im.data[i+2]=34+density*108;im.data[i+3]=255;
 }g.putImageData(im,0,0);return c;
}
export function paintEngraving(ctx,x,y,r){
 ctx.save();ctx.translate(x,y);ctx.strokeStyle='#b69a67';ctx.lineWidth=.65;
 for(const k of [.36,.65,.79,.84,.91,.96,1]){ctx.beginPath();ctx.arc(0,0,r*k,0,Math.PI*2);ctx.stroke()}
 for(let i=0;i<12;i++){ctx.save();ctx.rotate(i*Math.PI/6);ctx.beginPath();ctx.moveTo(0,-r*.65);ctx.lineTo(0,-r*.79);ctx.stroke();ctx.translate(0,-r*.875);ctx.beginPath();ctx.moveTo(0,-r*.025);ctx.quadraticCurveTo(r*.035,0,0,r*.025);ctx.quadraticCurveTo(-r*.035,0,0,-r*.025);ctx.stroke();ctx.restore()}
 for(let i=0;i<360;i++){let a=i*Math.PI/180,k=i%30===0?.91:i%5===0?.94:.955;ctx.beginPath();ctx.moveTo(Math.cos(a)*r*k,Math.sin(a)*r*k);ctx.lineTo(Math.cos(a)*r*.96,Math.sin(a)*r*.96);ctx.stroke()}
 for(let j=0;j<2;j++){ctx.beginPath();for(let i=0;i<=6;i++){let a=i*Math.PI/3+j*Math.PI/6;let px=Math.cos(a)*r*.36,py=Math.sin(a)*r*.36;i?ctx.lineTo(px,py):ctx.moveTo(px,py)}ctx.stroke()}
 ctx.restore();
}
