const $=s=>document.querySelector(s), menu=$('select')
const groups={
 'Konversi warna':['Grayscale','Biner','HSV','YCbCr'],
 'Operasi piksel':['Penjumlahan','Pengurangan','Perkalian','Pembagian','AND','OR','NOT','XOR','Brightness','Contrast','Image Negative','Global Thresholding','Adaptive Thresholding'],
 'Histogram':['Histogram Grayscale','Histogram RGB','Histogram Normalisasi','Histogram Matching','Histogram Stretching'],
 'Geometri':['Translasi','Rotasi','Scaling','Flipping'],
 'Pelacakan tepi':['Sobel vs Prewitt'],
 'Pemampatan':['JPEG vs RLE']
}
const controls={
 Biner:[['Ambang',0,255,128]],Brightness:[['Offset',-255,255,40]],Contrast:[['Faktor %',0,300,150]],
 'Adaptive Thresholding':[['Radius',1,40,8],['C',-30,30,5]],
 Translasi:[['X',-1280,1280,60],['Y',-1280,1280,30]],Rotasi:[['Derajat',-180,180,30]],
 Scaling:[['Skala %',10,200,75]],Flipping:[['Arah','Horizontal','Vertikal']],
 'Sobel vs Prewitt':[['Ambang',1,255,40]],'JPEG vs RLE':[['Kualitas %',1,100,75]]
}
controls['Global Thresholding']=controls.Biner
let A,B,W,H,version=0
function surface(w,h){
 const c=document.createElement('canvas')
 c.width=w;c.height=h
 return c.getContext('2d',{willReadFrequently:true})
}
function sample(second){
 const g=surface(960,640)
 let seed=72
 const rand=()=> (seed=seed*16807%2147483647)/2147483647
 const sky=g.createLinearGradient(0,0,0,640)
 const colors=second?['#233254','#7aaace','#fff0ac','#569bab','#143449']:['#6557a1','#ff8975','#ffcd91','#ef837c','#443f83']
 colors.forEach((c,i)=>sky.addColorStop(i/4,c))
 g.fillStyle=sky;g.fillRect(0,0,960,640)
 g.fillStyle='#fff3bf';g.beginPath();g.arc(second?275:650,208,85,0,7);g.fill()
 for(let j=0;j<3;j++){
  g.fillStyle=['#bc6881','#734a77','#382d59'][j]
  if(second)g.fillStyle=['#6088a2','#385376','#142640'][j]
  g.beginPath();g.moveTo(0,395)
  let noise=0
  for(let x=0;x<=960;x++){
   noise=noise*.93+rand()*8-4
   g.lineTo(x,210+j*51+Math.sin(x/88+j*2)*54+Math.sin(x/31+j)*16+noise)
  }
  g.lineTo(960,395);g.fill()
 }
 for(let y=395;y<640;y++){
  g.globalAlpha=.44;g.drawImage(g.canvas,0,789-y,960,1,rand()*16-8,y,960,1)
  g.fillStyle='#ffdfa3';g.fillRect((second?275:650)+rand()*110-70,y,rand()*55,1)
 }
 g.globalAlpha=1;g.fillStyle='#171934'
 for(let x=0;x<960;x+=4){
  const base=650-170*Math.pow(Math.abs(x-500)/500,3),h=(20+rand()*170)*Math.abs(x-500)/500
  g.fillRect(x,base-3,5,220)
  for(let k=0;k<6;k++){
   const y=base-h+k*h*.14,r=h*(.045+k*.022)
   g.beginPath();g.moveTo(x,y);g.lineTo(x-r,y+h*.34);g.lineTo(x+r,y+h*.34);g.fill()
  }
 }
 return g.canvas
}
function examples(){
 A=sample(false);B=sample(true);$('#ref').textContent='Citra B · Contoh';render()
}
for(const key of ['A','B'])$('#file'+key).onchange=async e=>{
 const f=e.target.files[0];if(!f)return
 try{
  const img=await createImageBitmap(f),s=Math.min(1,1280/Math.max(img.width,img.height))
  const g=surface(Math.max(1,Math.round(img.width*s)),Math.max(1,Math.round(img.height*s)))
  g.fillStyle='white';g.fillRect(0,0,g.canvas.width,g.canvas.height)
  g.drawImage(img,0,0,g.canvas.width,g.canvas.height);img.close()
  if(key==='A')A=g.canvas
  else{B=g.canvas;$('#ref').textContent='Citra B · '+f.name.slice(0,18)}
  render()
 }catch{alert('Gambar gagal dibaca. Coba PNG atau JPEG.')}
 e.target.value=''
}
function card(name,c,note='',blob=null,ext='png'){
 const el=document.createElement('article')
 el.innerHTML='<div class="row"><b></b><a>↓ '+ext.toUpperCase()+'</a></div><small></small><br><output>Gerakkan kursor untuk melihat RGB</output>'
 el.querySelector('b').textContent=name
 el.querySelector('small').textContent=note||c.width+' × '+c.height+' px'
 el.querySelector('small').before(c)
 const link=el.querySelector('a')
 link.download=name+'.'+ext
 link.onclick=()=>{
  if(!blob)link.href=c.toDataURL()
  else{const url=URL.createObjectURL(blob);link.href=url;setTimeout(()=>URL.revokeObjectURL(url),30000)}
 }
 c.onmousemove=e=>{
  const s=Math.min(c.clientWidth/c.width,c.clientHeight/c.height)
  const x=Math.floor((e.offsetX-c.clientWidth/2)/s+c.width/2),y=Math.floor((e.offsetY-c.clientHeight/2)/s+c.height/2)
  if(x>=0&&x<c.width&&y>=0&&y<c.height)
   el.querySelector('output').textContent='('+x+', '+y+') RGB '+c.getContext('2d').getImageData(x,y,1,1).data.slice(0,3).join(', ')
 }
 $('#grid').append(el)
}
const bins=a=>{const h=new Uint32Array(256);for(const v of a)h[v]++;return h}
function chart(channels,norm){
 const g=surface(768,420),peak=Math.max(...channels.flatMap(h=>Array.from(h)))
 g.fillStyle='#171933';g.fillRect(0,0,768,420)
 g.font='20px Arial';g.fillStyle='white'
 g.fillText('Maks. '+(norm?(peak/(W*H)).toFixed(6):peak+' piksel'),20,35)
 for(const i of [0,64,128,192,255])g.fillText(i,12+2.78*i,407)
 g.globalCompositeOperation='lighter'
 channels.forEach((h,k)=>{
  g.fillStyle=channels.length===1?'#9c8bff':['#e13445','#1ac565','#3267ee'][k]
  h.forEach((n,i)=>g.fillRect(12+i*2.88,374,2.8,-320*n/peak))
 })
 return g.canvas
}
function display(name,data,note){
 const g=surface(W,H),im=g.createImageData(W,H)
 for(let i=0;i<data.length;i++){
  const v=data[i]
  im.data[4*i]=im.data[4*i+1]=im.data[4*i+2]=v;im.data[4*i+3]=255
 }
 g.putImageData(im,0,0);card(name,g.canvas,note)
}
function edges(a,t){
 for(const k of [2,1]){
  const out=new Uint8Array(a.length)
  let count=0
  for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++){
   const i=y*W+x,u=i-W,d=i+W
   const gx=a[u+1]-a[u-1]+k*(a[i+1]-a[i-1])+a[d+1]-a[d-1]
   const gy=a[d-1]-a[u-1]+k*(a[d]-a[u])+a[d+1]-a[u+1]
   if(Math.hypot(gx,gy)/(k+2)>=t){out[i]=255;count++}
  }
  display(k===2?'Sobel':'Prewitt',out,count+' piksel tepi · '+(100*count/a.length).toFixed(2)+'%')
 }
 return 'Gradien 3×3 memakai bobot 1–2–1 untuk Sobel dan 1–1–1 untuk Prewitt. Magnitudo dibagi 4 dan 3 agar respons pada langkah vertikal setara. Putih menandai nilai ≥ ambang. Bingkai 1 px diabaikan. Jumlah tepi lebih besar belum tentu lebih akurat.'
}
function localMean(a,r,c){
 const stride=W+1,sum=new Float64Array(stride*(H+1))
 for(let y=0;y<H;y++){
  let row=0
  for(let x=0;x<W;x++){
   row+=a[y*W+x];sum[(y+1)*stride+x+1]=row+sum[y*stride+x+1]
  }
 }
 return a.map((v,i)=>{
  const x=i%W,y=Math.floor(i/W),l=Math.max(0,x-r),h=Math.min(W,x+r+1)
  const top=Math.max(0,y-r),b=Math.min(H,y+r+1)
  const total=sum[b*stride+h]-sum[top*stride+h]-sum[b*stride+l]+sum[top*stride+l]
  return v>=total/((h-l)*(b-top))-c?255:0
 })
}
async function compress(a,q,id){
 const raw=W*H*3,buf=new Uint8Array(8+4*W*H),view=new DataView(buf.buffer)
 view.setUint32(0,W);view.setUint32(4,H)
 let p=8
 for(let i=0;i<a.length;){
  let n=1
  while(n<255&&i+4*n<a.length&&[0,1,2].every(j=>a[i+j]===a[i+4*n+j]))n++
  buf[p++]=n
  for(let j=0;j<3;j++)buf[p++]=a[i+j]
  i+=4*n
 }
 const g=surface(W,H),im=g.createImageData(W,H)
 for(let i=8,j=0;i<p;i+=4)for(let n=0;n<buf[i];n++){
  for(let k=1;k<=3;k++)im.data[j++]=buf[i+k]
  im.data[j++]=255
 }
 g.putImageData(im,0,0)
 const jpg=await new Promise(resolve=>A.toBlob(resolve,'image/jpeg',q/100))
 const img=await createImageBitmap(jpg)
 if(id!==version){img.close();return}
 const h=surface(W,H);h.drawImage(img,0,0);img.close()
 function stats(n,d){
  let err=0
  for(let i=0;i<a.length;i++)if(i%4!==3)err+=(a[i]-d[i])**2
  return n+' byte · '+(raw/n).toFixed(2)+'× · MSE '+(err/raw).toFixed(3)
 }
 card('JPEG',h.canvas,stats(jpg.size,h.getImageData(0,0,W,H).data),jpg,'jpg')
 card('RLE',g.canvas,stats(p,im.data),new Blob([buf.slice(0,p)]),'rle')
}
const gray=d=>Uint8Array.from({length:d.length/4},(_,i)=>Math.round(.299*d[4*i]+.587*d[4*i+1]+.114*d[4*i+2]))
function processImage(m,t,z,id){
 const g=surface(W,H);g.drawImage(A,0,0)
 const im=g.getImageData(0,0,W,H),a=im.data,y=gray(a)
 const op=groups['Operasi piksel'].indexOf(m)
 let b
 if((op>=0&&op<=7&&op!==6)||m==='Histogram Matching'){
  const h=surface(W,H);h.drawImage(B,0,0,W,H);b=h.getImageData(0,0,W,H).data
  card('Citra B',h.canvas,'Referensi disesuaikan ke ukuran A')
 }
 if(m==='Sobel vs Prewitt')return edges(y,t)
 if(m==='JPEG vs RLE'){
  compress(a,t,id)
  return 'RGB mentah '+W*H*3+' byte. Rasio = byte mentah / byte hasil. MSE mengukur rata-rata kuadrat selisih kanal setelah dekode. JPEG membuang sebagian detail. RLE menyimpan deret RGB identik dan bisa membesar pada foto.'
 }
 if(m==='Grayscale'||m==='Biner'||op>=11){
  display(m,m==='Grayscale'?y:op===12?localMean(y,t,z):y.map(v=>v>=t?255:0))
  return m==='Grayscale'?'Y = 0,299R + 0,587G + 0,114B. Ketiga kanal keluaran diisi dengan Y yang dibulatkan.':op===12?'Putih jika Y ≥ rata-rata lokal − C. Jendela '+(2*t+1)+' × '+(2*t+1)+' dipotong di batas gambar.':'Putih jika grayscale ≥ '+t+', hitam jika lebih kecil. Seluruh piksel memakai ambang yang sama.'
 }
 if(m==='HSV'||m==='YCbCr'){
  const hsv=m==='HSV',planes=[0,1,2].map(()=>new Uint8ClampedArray(y.length))
  for(let i=0;i<y.length;i++){
   const r=a[4*i],v=a[4*i+1],b=a[4*i+2],max=Math.max(r,v,b),d=max-Math.min(r,v,b)
   const h=!d?0:((max===r?(v-b)/d:max===v?2+(b-r)/d:4+(r-v)/d)+6)%6
   const l=.299*r+.587*v+.114*b
   const values=hsv?[h*255/6,max?255*d/max:0,max]:[l,128+.564*(b-l),128+.713*(r-l)]
   values.forEach((n,j)=>planes[j][i]=n)
  }
  planes.forEach((p,i)=>display((hsv?['H · Hue','S · Saturasi','V · Value']:['Y · Luma','Cb · Biru','Cr · Merah'])[i],p))
  return hsv?'Peta kanal dalam skala abu-abu. H dipetakan dari 0–360° ke 0–255 (0 untuk warna netral), S dari 0–1 ke 0–255, V adalah kanal maksimum.':'YCbCr rentang penuh. Y mewakili kecerahan, Cb = 128 + 0,564(B − Y), Cr = 128 + 0,713(R − Y). Abu-abu 128 berarti kroma netral.'
 }
 if(op>=0){
  for(let i=0;i<a.length;i++)if(i%4!==3){
   const x=a[i],v=b?.[i]
   switch(op){
    case 0:a[i]=x+v;break
    case 1:a[i]=x-v;break
    case 2:a[i]=x*v/255;break
    case 3:a[i]=v?255*x/v:0;break
    case 4:a[i]=x&v;break
    case 5:a[i]=x|v;break
    case 7:a[i]=x^v;break
    case 8:a[i]=x+t;break
    case 9:a[i]=128+(x-128)*t/100;break
    default:a[i]=255-x
   }
  }
  g.putImageData(im,0,0);card(m,g.canvas)
  return ['A + B','A − B','A × B / 255','255 × A / B, hasil 0 bila B = 0','A & B','A | B','~A pada 8 bit','A XOR B','A + offset','128 + (A − 128) × faktor / 100','255 − A'][op]+'. Dihitung per kanal RGB dan dibatasi ke 0–255.'
 }
 if(m.startsWith('Histogram')){
  const h=bins(y),norm=m.endsWith('Normalisasi')
  if(!b&&!m.endsWith('Stretching')){
   const rgb=m.endsWith('RGB')
   if(!rgb)display('Grayscale',y)
   card(m,chart(rgb?[0,1,2].map(k=>bins(y.map((_,i)=>a[4*i+k]))):[h],norm),norm?'Probabilitas · Σ p = 1':'Frekuensi piksel')
   return 'Sumbu X menunjukkan intensitas 0–255. '+(norm?'Tinggi batang = frekuensi / jumlah piksel. Bentuk sama dengan histogram grayscale karena sumbu Y diskalakan ulang.':rgb?'Merah, hijau, dan biru dihitung terpisah. Batang yang bertumpuk tampak lebih terang.':'Puncak di kiri menunjukkan banyak piksel gelap. Puncak di kanan menunjukkan banyak piksel terang.')
  }
  let out
  if(b){
   const ref=bins(gray(b))
   for(let i=1;i<256;i++){h[i]+=h[i-1];ref[i]+=ref[i-1]}
   const map=h.map(n=>ref.findIndex(v=>v>=n))
   out=y.map(v=>map[v])
  }else{
   const lo=h.findIndex(Boolean)
   let end=255;while(!h[end])end--
   out=y.map(v=>end===lo?v:Math.round(255*(v-lo)/(end-lo)))
  }
  display(m,out)
  for(const [name,data] of [['Distribusi A',y],...(b?[['Distribusi B',gray(b)]]:[]),['Distribusi hasil',out]])
   card(name,chart([bins(data)]),'Frekuensi · skala otomatis')
  return b?'Matching grayscale memilih nilai B terkecil dengan distribusi kumulatif ≥ distribusi kumulatif A pada intensitas asal. Distribusi diskret bisa menghasilkan selisih.':'Stretching grayscale merentangkan minimum ke 0 dan maksimum ke 255 secara linear. Citra konstan dibiarkan tetap.'
 }
 const scale=m==='Scaling'?t/100:1,rad=m==='Rotasi'?t*Math.PI/180:0
 const c=Math.abs(Math.cos(rad)),s=Math.abs(Math.sin(rad))
 const h=surface(Math.max(1,Math.ceil((W*c+H*s)*scale-1e-8)),Math.max(1,Math.ceil((H*c+W*s)*scale-1e-8)))
 h.fillStyle='black';h.fillRect(0,0,h.canvas.width,h.canvas.height)
 h.translate(h.canvas.width/2,h.canvas.height/2)
 if(m==='Translasi')h.translate(t,z)
 h.rotate(rad);h.scale(t==='Horizontal'?-1:scale,t==='Vertikal'?-1:scale)
 h.drawImage(A,-W/2,-H/2);card(m,h.canvas)
 return {Translasi:'X positif ke kanan, Y positif ke bawah. Bagian di luar kanvas terpotong.',Rotasi:'Putaran positif searah jarum jam terhadap pusat. Kanvas diperluas untuk memuat sudut.',Scaling:'Lebar dan tinggi dikalikan faktor yang sama dengan interpolasi Canvas.',Flipping:'Horizontal menukar kiri dan kanan. Vertikal menukar atas dan bawah.'}[m]
}
function render(){
 W=A.width;H=A.height
 $('#info').textContent=W+' × '+H+' px'
 $('#grid').replaceChildren();card('Citra A',A)
 const values=Array.from($('#params').querySelectorAll('input,select'),el=>el.type==='range'?Number(el.value):el.value)
 $('#method').textContent=menu.value
 $('#detail').textContent=processImage(menu.value,values[0],values[1],++version)
}
function setup(){
 $('#params').replaceChildren()
 for(const [label,min,max,val] of controls[menu.value]||[]){
  const el=document.createElement('label')
  el.innerHTML=label+(val===undefined?' <select><option>'+min+'</option><option>'+max+'</option></select>':' <input type="range" min="'+min+'" max="'+max+'" value="'+val+'"> <span>'+val+'</span>')
  el.oninput=e=>{if(el.querySelector('span'))el.querySelector('span').textContent=e.target.value;render()}
  $('#params').append(el)
 }
 render()
}
for(const [label,methods] of Object.entries(groups)){
 const btn=document.createElement('button');btn.textContent=label
 btn.onclick=()=>{
  document.querySelector('nav .active')?.classList.remove('active');btn.classList.add('active')
  menu.replaceChildren(...methods.map(m=>new Option(m,m)));setup()
 }
 $('nav').append(btn)
}
menu.onchange=setup;$('#reset').onclick=setup;$('#demo').onclick=examples
A=sample(false);B=sample(true);$('nav button').click()

