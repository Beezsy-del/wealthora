// Keys are scoped to the selected category, never taken from free text.
const profiles={
  keyboard:{"Magic Keyboard for Mac":"magicKeys","MX Keys Mini":"mxKeys",K380:"roundKeys",K120:"fullKeys",K2:"keychron"},
  mouse:{"Magic Mouse":"magicMouse",M185:"compactMouse","MX Master 3S":"master",MS116:"wiredMouse"},
  earbuds:{"AirPods Pro 2":"airpods","Airdopes 141":"airdopes","Galaxy Buds2 Pro":"budsPro","Galaxy Buds2":"buds"},
  power:{"Mi 3i 10000 mAh":"mi","PowerCore 20000":"anker"}
};
const techTypes={
  flash:"Pen drive (USB flash drive)",dongle:"USB dongle / wireless receiver",
  cable:"USB charging cable",hub:"USB hub",card:"Memory card",ssd:"External SSD",
  adapter:"Wall charger",controller:"Game controller",custom:"Something else"
};
function previewVariant(kind,brand,model,type){
  if(kind==="other")return type||"custom";
  if(!profiles[kind] || !Object.hasOwn(categories[kind].models,brand))return "";
  const name=model||Object.keys(categories[kind].models[brand])[0];
  return profiles[kind][name]||"";
}
// Geometry shares the phone's coordinate system, rounded solids and GPU lighting.
// Each part is assigned to one of five independently animated assemblies.
const keyRows=[
  ['esc','1','2','3','4','5','6','7','8','9','0','–','=','⌫'],
  ['tab','Q','W','E','R','T','Y','U','I','O','P','[',']','\\'],
  ['caps','A','S','D','F','G','H','J','K','L',';',"'","enter"],
  ['shift','Z','X','C','V','B','N','M',',','.','/','shift','↑'],
  ['ctrl','fn','alt','⌘','','⌘','alt','←','↓','→']
];
const symbols=[...new Set([...keyRows.flat(),'`','win','del','num','*','+','↵','⏏',...Array.from({length:12},(_,i)=>'F'+(i+1))])];
const legends=[...new Set([...Array.from({length:16},(_,i)=>"art"+i),...'!@#$%^&*()',...[...'!@#$%^&*()'].map(k=>'~'+k),...symbols,'64 GB','USB 3.0','w.','87%','10 000 mAh','L','R','USB-C','20 W','Apple','logi','DELL','SAMSUNG','mi',
  ...[...symbols,'logi','DELL','SAMSUNG','ANKER','boAt','mi','PowerCore','USB 3.0','SSD','microSD','WLAN','IN','OUT','PD','USB-C','87%','10 000 mAh','20 W','w.','A','B','X','Y','L','R','64 GB','USB','AC','+','–','20 000 mAh'].map(t=>'~'+t)])];
function ink(label){
  const id=legends.indexOf(label);
  if(id<0)throw Error('Missing print '+label);
  return 32+id;
}
function previewCanvas(size){
  if(typeof document==='undefined')return new OffscreenCanvas(size,size);
  return document.createElement('canvas');
}
function labelAtlas(){
  const sheet=previewCanvas(2048);
  sheet.width=sheet.height=2048;
  const pen=sheet.getContext('2d');
  pen.textAlign='center';pen.textBaseline='middle';
  legends.forEach((key,i)=>{
    const txt=key.replace(/^~/,'');
    const x=(i%16)*128+64,y=Math.floor(i/16)*128+65;
    pen.fillStyle=key.startsWith('~')?'#edf2f2':'#30353a';
    if(i<16){
      pen.save();pen.translate(x,y);
      pen.fillStyle=pen.strokeStyle=i===0||i===4?'#484e54':'#f8f9fb';
      const line=(str,dy,size)=>{pen.font='bold '+size+'px Arial';pen.fillText(str,0,dy,122)};
      if(i===0||i===6){
        pen.lineWidth=6;
        pen.stroke(new Path2D('M0 45V-43M0 25L-30 5V-14M0 4L30 -16V-31'));
        pen.fill(new Path2D('M0 -59L-12 -38H12Z'));
        pen.fillRect(20,-37,20,20);
        for(const [a,b,r] of [[0,44,13],[-30,-13,10]]){pen.beginPath();pen.arc(a,b,r,0,7);pen.fill()}
      }
      if(i===1)for(let j=0;j<4;j++){
        pen.lineWidth=12;pen.lineCap='round';pen.beginPath();pen.arc(0,41,2+22*j,-2.34,-.80);pen.stroke();
      }
      if(i===2){line('Ultra',-27,54);line('microSDXC',26,28)}
      if(i===3){line('UHS-I',-18,56);line('A1    U1    I',32,26)}
      if(i===4){line('PD',-29,43);line('USB-C Power Adapter',6,17);line('100–240 V   50/60 Hz',27,13);line('POWER DELIVERY',45,12)}
      if(i===5){line('PORTABLE SSD',-20,40);line('USB 3.2',24,27)}
      if(i===7||i===8){
        pen.fillStyle=i===7?'#9da4a8':'#555b62';
        for(let j=0;j<43;j++){
          const width=1+(j*j+3*j+1)%3;
          pen.fillRect(j*2.8-60,-47,width,66);
        }
        line('S / N   •   0 0 0 1',42,22);
      }
      pen.restore();
    }else if(txt==='Apple'){
      const [w,h,path]=phoneLogos.Apple;
      pen.save();pen.translate(x-50,y-50);pen.scale(100/w,100/h);pen.fill(new Path2D(path));pen.restore();
    }else{
      const big=['logi','w.','mi','87%'].includes(txt);
      pen.font=(big?'bold 85px':txt.length>3?'bold 46px':'600 53px')+' Arial';
      pen.fillText(txt,x,y,111);
    }
  });
  return sheet;
}

const decodedShells=new Map();
function accessoryMesh(name,variant=""){
  const kit=solidBuilder();
  const {vertices:v,indices,vertex,body,disk,setGroup}=kit;
  const white=15,dark=16,ivory=17,orange=18,led=19,mesh=20,ceramic=21,navy=22,grey=23;
  const pi=Math.PI;
  // Parametric shells. Smooth normals are calculated from both surface tangents.
  function skin(fn,mat,nu=56,nv=32){

    for(let j=0;j<=nv;j++) for(let i=0;i<=nu;i++){
      const s=i/nu,t=j/nv;
      const p=fn(s,t),e=.0001, h=Math.max(.001,Math.min(.999,t));
      const right=fn(s+e,h),left=fn(s-e,h),low=fn(s,h+e),high=fn(s,h-e);
      const a=right[0]-left[0],b=right[1]-left[1],c=right[2]-left[2];
      const d=low[0]-high[0],f=low[1]-high[1],g=low[2]-high[2];
      const x=b*g-c*f,y=c*d-a*g,z=a*f-b*d;
      const r=Math.hypot(x,y,z)||1;
      const id=vertex(...p,x/r,y/r,z/r,s,t,mat);
      if(i&&j) indices.push(id-nu-2,id-nu-1,id,id-nu-2,id,id-1);
    }
  }
  function oval(x,y,z,w,h,d,mat,exponent=1){
    const power=n=>Math.sign(n)*Math.abs(n)**exponent;
    skin((s,t)=>{
      const a=s*2*pi,b=(t-.5)*pi,r=power(Math.cos(b));
      return [x+w*r*power(Math.cos(a)),y+h*r*power(Math.sin(a)),z+d*power(Math.sin(b))];
    },mat,w>65?88:44,w>65?54:28);
  }
  function tilted(x,y,angle,build){
    const start=v.length;
    build();
    const c=Math.cos(angle),s=Math.sin(angle);
    for(let i=start;i<v.length;i+=10){
      const dx=v[i]-x,dy=v[i+1]-y,nx=v[i+3],ny=v[i+4];
      v[i]=x+c*dx-s*dy;v[i+1]=y+s*dx+c*dy;
      v[i+3]=nx*c-ny*s;v[i+4]=nx*s+ny*c;
    }
  }
  // Cells are sorted by z, then y, then x. Only the previous and current
  // slices are needed to connect shared edges. Normal length stores occlusion.
  function shell(id,material){
    const [ox,oy,oz,step,bytes]=typeof loadedModels==='undefined'?shells[id]:loadedModels.get(id);
    if(!decodedShells.has(id)){
      const raw=typeof bytes!=="string"?bytes:Uint8Array.fromBase64?Uint8Array.fromBase64(bytes):Uint8Array.from(atob(bytes),c=>c.charCodeAt(0));
      decodedShells.set(id,raw);
    }
    const samples=decodedShells.get(id);
    const ids=new Int32Array(131072);
    const strides=[1,256,65536];
    for(let i=0;i<samples.length;i+=10){
      const x=samples[i],y=samples[i+1],z=samples[i+2],flags=samples[i+9];
      const px=ox+(x+samples[i+3]/255)*step,py=oy+(y+samples[i+4]/255)*step,pz=oz+(z+samples[i+5]/255)*step;
      const k=(1-(flags>>3)/30)/127.5;
      const a=vertex(px,py,pz,(samples[i+6]-127.5)*k,(samples[i+7]-127.5)*k,(samples[i+8]-127.5)*k,px,py,material);
      const cell=x+256*y+65536*(z&1);
      ids[cell]=a;
      for(let j=0;j<3;j++)if(flags&(1<<j)){
        const u=strides[(j+1)%3],t=strides[(j+2)%3];
        const b=ids[(cell-u)&131071],c=ids[(cell-u-t)&131071],d=ids[(cell-t)&131071];
        indices.push(a,b,c,a,c,d);
      }
    }
  }
  function place(x,y,z,rx,ry,rz,build,flip=1,scale=1){
    const start=v.length;
    build();
    const cx=Math.cos(rx),sx=Math.sin(rx),cy=Math.cos(ry),sy=Math.sin(ry),cz=Math.cos(rz),sz=Math.sin(rz);
    for(let i=start;i<v.length;i+=10){
      for(let j=i;j<=i+3;j+=3){
        const px=v[j]*flip,py=v[j+1]*cx-v[j+2]*sx,pz=v[j+1]*sx+v[j+2]*cx;
        const a=px*cy+pz*sy,b=pz*cy-px*sy;
        const f=j===i?scale:1;
        v[j]=(a*cz-py*sz)*f+(j===i?x:0);
        v[j+1]=(a*sz+py*cz)*f+(j===i?y:0);
        v[j+2]=b*f+(j===i?z:0);
      }
    }
  }
  // Cross-sections of turned parts. A profile can fold back into itself
  // to describe a hollow centre, recessed cap, polished lip or gasket.
  function turned(x,y,z,profile,steps=64,aspect=1){
    for(let j=1;j<profile.length;j++){
      const [r,h]=profile[j-1],[R,H,mat]=profile[j],start=v.length/10;
      for(let i=0;i<=steps;i++){
        const a=i*2*pi/steps,c=Math.cos(a),s=Math.sin(a);
        const nx=(H-h)*c,ny=(H-h)*s/aspect,nz=r-R,m=Math.hypot(nx,ny,nz)||1;
        for(const [radius,level] of [profile[j-1],profile[j]]){
          vertex(x+c*radius,y+s*radius*aspect,z+level,nx/m,ny/m,nz/m,.5+.5*c,.5+.5*s,mat);
        }
        const n=start+i*2;
        if(i)indices.push(n-2,n,n+1,n-2,n+1,n-1);
      }
    }
  }
  function art(x,y,z,w,h,id){
    const n=v.length/10;
    for(const [u,t] of [[0,0],[1,0],[1,1],[0,1]])vertex(x+w*(u-.5),y+h*(t-.5),z,0,0,1,u,t,32+id);
    indices.push(n,n+1,n+2,n,n+2,n+3);
  }
  function screw(x,y,z){
    disk(x,y,z,5,2,1);
    body(x,y,z+1,6,1.6,1,.7,0);
    body(x,y,z+1,1.6,6,1,.7,0);
  }
  function board(w,h,z,y=0){
    body(0,y,z,w,h,7,12,2,1,8);
    body(0,y,z+6,52,51,6,3,2,1,11);
    for(const side of [-1,1]){
      for(let i=-3;i<=3;i++)body(side*29,y+i*6,z+6,8,3,2,1,1);
      for(const sign of [-1,1])screw(side*(w/2-14),y+sign*(h/2-14),z+4);
      for(let i=-1;i<=1;i++){
        body(side*60,y+i*18,z+6,22,10,5,2,1);
        body(side*60,y+i*18,z+7,14,11,5,2,16);
      }
    }
    for(let i=-2;i<=2;i++) body(i*11,y-h*.38,z+5,6,10,3,1,4);
    if(h<200){
      for(const side of [-1,1])for(let i=0;i<4;i++){
        const x=side*(w/2-31-i*7),level=y-17+i*10;
        body(x,level,z+4,9,6,1.5,1,4);
        body((x+side*75)/2,level,z+4,Math.abs(x)-75,2,1,.5,3);
      }
      return;
    }
    // Exposed traces, plated test pads, and solder joints on an illustrative PCB.
    for(const side of [-1,1]){
      const columns=w>300?7:2;
      for(let i=0;i<columns;i++)for(const sign of [-1,1]){
        const x=side*(43+i*(w/2-67)/columns),end=y+sign*(h*.42);
        const level=y+sign*(35+i*7);
        body(x/2,level,z+3.9,Math.abs(x)+1.8,2, .64,.5,3,.2);
        body(x,(level+end)/2,z+3.9,2,Math.abs(level-end),.64,.5,3,.2);
        disk(x,end,z+4.2,5,1.2,4);
        disk(x,end,z+5,2,1,2);
      }
      if(w>300){
        for(let j=0;j<6;j++){
          const x=side*(98+j*40);
          body(x,y,z+5,24,19,3,2,16);
          for(let t=-2;t<=2;t++)for(const sy of [-1,1])body(x+t*4,y+sy*11,z+5,2,6,2,.5,1);
        }
        for(let j=0;j<12;j++)body(side*(155+j*10),y+h*.45,z+5,6,19,2,1,4);
      }
    }
  }
  // Flat ink has no opaque backing, even at grazing camera angles.
  function print(x,y,z,w,h,text,light=false){
    const mat=ink((light?'~':'')+text),start=v.length/10;
    for(const [u,t] of [[0,0],[1,0],[1,1],[0,1]])vertex(x+w*(u-.5),y+h*(t-.5),z,0,0,1,u,t,mat);
    indices.push(start,start+1,start+2,start,start+2,start+3);
  }
  // Sweep a rounded rectangle around the port. Reversing the section
  // direction forms the inside walls of a socket or a through hole.
  function rim(x,y,profile){
    for(let j=1;j<profile.length;j++){
      const start=v.length/10;
      for(let c=0;c<4;c++)for(let i=0;i<=12;i++){
        const a=(c+i/12)*pi/2,dx=Math.cos(a),dy=Math.sin(a);
        const points=profile.slice(j-1,j+1).map(([w,h,r,z])=>[
          x+(c===0||c===3?1:-1)*(w/2-r)+r*dx,
          y+(c<2?1:-1)*(h/2-r)+r*dy,z]);
        const [p,q]=points,d=q[2]-p[2],e=(p[0]-q[0])*dx+(p[1]-q[1])*dy;
        const m=Math.hypot(d,e)||1;
        for(const pt of points)vertex(...pt,d*dx/m,d*dy/m,e/m,.5,.5,profile[j][4]);
        const k=v.length/10-2;
        if(k>start)indices.push(k-2,k,k+1,k-2,k+1,k-1);
      }
      const k=v.length/10;
      indices.push(k-2,start,start+1,k-2,start+1,k-1);
    }
  }
  function socket(w,insert=27){
    const wide=w>=80,h=wide?w*.39:w*.345,r=wide?3:h/2;
    rim(0,0,[[w+6,h+6,r+3,-1],[w+6,h+6,r+3,1,2],[w+3,h+3,r+1.5,2,29],
      [w,h,r,2,1],[w-2,h-2,r-1,1,2],[w-2,h-2,r-1,-11,16]]);
    body(0,0,-10,w-1,h-1,2,r,0);
    body(0,wide?h*.19:0,-5,w*.87,h*.29,10,2,insert);
    const pads=wide?4:12;
    for(let i=0;i<pads;i++)body((i-(pads-1)/2)*w*.76/pads,wide?h*.05:-h*.14,-3,w*.36/pads,1,6,.4,4);
  }
  function typeC(length){
    rim(0,0,[[74,32,16,0],[74,32,16,length-2,29],[73,31,15.5,length,1],
      [68,26,13,length,29],[66,24,12,length-2,2],[66,24,12,length-24,16]]);
    body(0,0,length-24,67,25,3,12,0);
    for(const side of [-1,1])for(let i=0;i<12;i++)body((i-5.5)*4,side*11,length-15,2,2,12,.8,4);
  }
  function plug(x,y,z,w=100){
    place(x,y,z,0,0,0,()=>{
      body(0,0,-18,100,110,3,1,29);
      for(const s of [-1,1]){
        body(s*49,0,0,2,110,37,1,1);
        body(s*41,0,18,18,110,3,1,29);
        for(const t of [-1,1])body(s*22,t<0?-37.5:27.5,18,20,t<0?35:55,3,1,29);
      }
      body(0,0,18,24,110,3,1,29);
      body(0,1,-9,96,107,15,2,16);
      for(let i=0;i<4;i++)body((i-1.5)*20,-20,-1,10,64,1,.5,4);
      body(0,17,8,96,76,16,1,0);
      body(0,29,19.5,96,1,.5,.2,2);
    },1,w/100);
  }
  function wire(x,y,z,length){
    skin((s,t)=>{
      const a=s*2*pi;
      return [x+6*Math.cos(a)+24*t*t,y-length*t,z+6*Math.sin(a)];
    },16,24,32);
    for(let i=0;i<5;i++)body(x,y-i*4,z,19-i,3,19-i,1,2);
  }
  if(name==='keyboard'){
    const magic=variant==='magicKeys',round=variant==='roundKeys',full=variant==='fullKeys';
    const mx=variant==='mxKeys',mechanical=!variant||variant==='keychron';
    const darkKeys=variant&&!magic,base=magic?1:round?28:darkKeys?16:2;
    const W=full?538:680,H=variant?276:269,dx=full?-88:0;
    const rows=keyRows.map(row=>row.slice());
    rows.unshift(['esc',...Array.from({length:12},(_,i)=>'F'+(i+1)),magic?'⏏':'del']);
    rows[1][0]='`';
    if(magic){
      rows[4].pop();
      rows[5]=['fn','ctrl','alt','⌘','','⌘','alt','←','↓','→'];
    }
    if(mx||full||round)rows[rows.length-1]=['ctrl','fn','alt','win','','alt','ctrl','←','↓','→'];
    const depth=mechanical?38:magic?14:23;
    setGroup(4);
    body(0,0,-depth/2-2,724,H+25,depth,magic?17:round?41:24,base,mechanical?9:5);
    body(0,0,-5,725,H+26,2,round?41:23,magic?23:1,.7);
    for(const x of [-306,306])for(const y of [-H/2+17,H/2-17])body(x,y,-depth-3,58,15,4,7,0);
    place(0,0,-depth-2.4,0,pi,0,()=>{
      art(0,16,0,97,31,magic?8:7);
      if(magic)print(0,-21,0,32,32,'Apple');
      for(const x of [-231,231])for(const y of [-99,99])screw(x,y,0);
    });
    if(full)wire(-68,-145,-10,102);
    if(mechanical||mx||magic){
      body(-251,-H/2-13,-depth/2,37,3,12,1,0);
      body(-251,-H/2-15,-depth/2,25,2,4,1,1);
      for(let i=0;i<5;i++)body(-171+9*i,-H/2-13,-depth/2,4,3,6,1,0);
    }
    setGroup(3);board(682,H-2,-8);
    setGroup(2);
    body(0,0,2,724,H+24,12,round?40:22,magic?29:round?28:darkKeys?2:23,5);
    if(!magic&&!round)body(0,0,8,699,H+2,4,14,0,2);
    function keycap(cx,cy,w,h,k,i,j){
      const small=i===0;
      const special=k.length>1||k==='⌘';
      const accent=(!variant && (k==='esc'||k==='enter'))||(variant==='keychron'&&k==='esc');
      const easy=(round||mx)&&small&&j>0&&j<4;
      const mat=accent?18:!variant&&special?28:magic?15:easy?round?31:23:darkKeys?special?28:16:special?23:17;
      if(mechanical){
        setGroup(1);
        // Stabilizer bar, slider guides and switch housing below wide keys.
        if(w>72){
          const span=w*.68;
          body(cx,cy+7,14,span,2.2,2.2,1,1);
          for(const sign of [-1,1]){
            body(cx+sign*span/2,cy,15,11,19,10,2,16,1);
            body(cx+sign*span/2,cy,21,7,12,7,1,23,1);
          }
        }
        body(cx,cy,17,23,23,14,3,18,1);
        body(cx,cy,24,15,5,7,1,ivory,.4);
        body(cx,cy,24,5,15,7,1,ivory,.4);
      }
      setGroup(0);
      const height=mechanical?24:magic?5:9,top=mechanical?40:10+height;
      const width=w-(mechanical?2:4),len=h-(mechanical?2:4);
      const r=round?Math.min(width,len)/2:magic?5:mx?9:6;
      const start=v.length;
      const count=body(cx,cy,top-height/2,width,len,height,r,mat,mechanical?4:2);
      if(mechanical){
        for(let n=start;n<v.length;n+=10){
          const rise=(v[n+2]-16)/24;
          v[n]-=(v[n]-cx)*rise*6/width;
          v[n+1]-=(v[n+1]-cy)*rise*6/len;
          v[n+5]+=.125*(Math.abs(v[n+3])+Math.abs(v[n+4]));
        }
      }
      // Sculpt the top of each cap into a shallow concave finger well.
      // Replace its original flat triangle fan with a ring and a lower centre.
      const dish=(mx||mechanical)&&!special&&k&&!small;
      if(dish){
        const center=v.length/10-1,first=center-count;
        const depth=mx?1.15:.72;
        v[center*10+2]-=depth;
        indices.length-=count*3;
        for(let n=0;n<count;n++){
          const a=first+n,b=first+(n+1)%count,offset=a*10;
          const u=(v[offset]-cx)/(width*.5),t=(v[offset+1]-cy)/(len*.5);
          const inner=center+1+n,next=center+1+(n+1)%count;
          v[offset+3]=-u*.18;v[offset+4]=-t*.18;
          vertex(cx+u*width*.28,cy+t*len*.28,top-depth*.75,-u*.05,-t*.05,1,.5+u*.28,.5+t*.28,mx?30:mat);
          indices.push(a,b,inner,b,next,inner,center,inner,next);
        }
      }
      if(k==='F'||k==='J')body(cx,cy+h*.28,top+.65,12,1.6,1.5,.8,darkKeys?23:29);
      if(easy){
        for(let dot=0;dot<j;dot++)disk(cx+(dot-(j-1)/2)*4,cy+10,top+.12,1.15,.65,2);
      }
      if(k==='caps')disk(cx-w*.31,cy-8,top+.5,2.2,1.5,19);
      if(easy)disk(cx,cy-7,top+.4,1.6,1,0);
      if(i===1&&/^[0-9]$/.test(k)&&!full){
        print(cx,cy-7,top+.12,22,19,'!@#$%^&*()'[(Number(k)+9)%10],!!darkKeys);
        print(cx,cy+6,top+.12,25,24,k,!!darkKeys);
      }else if(k)print(cx,cy+(easy?3:0),top+(dish?-.25:.32),Math.min(52,w-11),Math.min(31,h-6),k,(darkKeys||mat===28)&&!accent&&!easy);
      if(mechanical){
        const angle=[-.1,-.105,-.05,0,.055,.09][i];
        for(let n=start;n<v.length;n+=10){
          v[n+2]+=angle*(v[n+1]-cy)+Math.abs(angle)*29;
          v[n+4]-=angle*v[n+5];
        }
      }
    }
    let y=-H/2+4;
    rows.forEach((row,i)=>{
      const small=i===0;
      const h=small?34:(H-42)/5;
      const sizes=row.map(k=>k===''?5.5:k==='⌫'?2:k==='tab'||k==='\\'?1.5:k==='caps'?1.8:k==='enter'?2.2:k==='shift'?2:k.length>1&&!small?1.125:1);
      const unit=W/sizes.reduce((a,b)=>a+b);
      let x=dx-W/2;
      row.forEach((k,j)=>{
        const w=unit*sizes[j];
        if(magic&&k==='↓'){
          keycap(x+w/2,y+h/4,w,h/2,'↑',i,j);
          keycap(x+w/2,y+h*.75,w,h/2,'↓',i,j);
        }else keycap(x+w/2,y+h/2,w,h,k,i,j);
        x+=w;
      });
      y+=h;
    });
    if(full){
      ['num / * –','7 8 9 +','4 5 6','1 2 3 ↵','0 _ .'].forEach((row,i)=>row.split(' ').forEach((k,j)=>{
        if(k==='_')return;
        const w=k==='0'?80:40,h=k==='+'||k==='↵'?92:46;
        keycap(186+j*40+w/2,-101+i*46+h/2,w,h,k,i+1,j);
      }));
      setGroup(2);
      print(248,-118,11,89,30,'logi',true);
      for(let j=0;j<3;j++)disk(300+j*11,-119,11,2.6,3,j===0?19:2);
    }
    setGroup(2);
    if(mx||round)print(0,-143,9,44,13,'logi',true);
    if(magic)print(0,-143,9,12,12,'Apple');
    if(!variant){
      for(let j=0;j<3;j++)disk(292+j*13,-141,8.4,2.7,2,j===0?19:16);
      for(const x of [-352,352])for(const y of [-127,127])screw(x,y,8);
    }
    for(const x of [-258,0,258])body(x,H/2+12,-depth*.5,65,1,3,.5,magic?23:2);
  }
  if(name==='mouse'){
    const magic=variant==='magicMouse',master=variant==='master',wired=variant==='wiredMouse',compact=variant==='compactMouse';
    const mouseStart=v.length;
    if(magic){
      setGroup(3);board(210,324,-20);
      setGroup(4);
      oval(0,0,-25,151,293,47,29,.61);
      for(const x of [-81,81])body(x,0,-66,12,408,12,6,2,5);
      disk(0,-139,-74,18,5,0);
      setGroup(0);
      oval(0,0,-4,153,294,45,2,.62);
      oval(0,0,3,154,295,55,24,.62);
    }else{
      setGroup(4);
      body(0,0,-78,268,504,48,132,2,20);
      body(0,0,-104,257,475,6,128,16,2);
      for(const y of [-155,155])body(0,y,-109,177,45,6,22,grey);
      disk(0,0,-110,35,10,0);disk(0,0,-116,17,5,6);
      place(0,0,-107.5,0,pi,0,()=>{
        art(0,74,0,86,28,7);
        body(-62,-29,1,17,51,3,8,0);
        body(-62,-37,4,13,23,5,6,28,2);
        disk(-62,-14,3,4,1,19);
      });
      setGroup(3);board(210,324,-51);
      setGroup(2);
      body(0,72,-22,165,129,32,15,2,5,9);
      for(const x of [-65,65]){
        body(x,-160,-17,55,77,53,8,16,4);
        body(x,-178,11,33,18,7,5,18,3);
      }
      if(wired)wire(0,-262,-34,85);
      setGroup(0);
      shell(master?'master':'mouse',24);
      if(master){
        // Thumb roller and rocker switches follow the left cutaway.
        place(-161,-66,10,0,-1.35,0,()=>{
          body(0,0,0,58,107,14,22,2,6);
          for(let i=-8;i<=8;i++)body(0,5*i,8,31,4,9,2,1);
        });
        for(const y of [21,72])body(-167,y,2,14,44,19,7,16,6);
      }
      setGroup(1);
      const z=master?88:59,cy=-141;
      place(0,cy,z,0,pi/2,0,()=>{
        turned(0,0,0,[[0,-20],[47,-20,2],[51,-19,1],[54,-16,1],[54,16,16],[51,19,1],[47,20,1],[0,20,2]]);
      });
      skin((s,t)=>{
        const a=s*2*pi,ax=(t-.5)*2;
        const radius=55-2*Math.pow(ax,8)+.95*Math.cos(56*a);
        return [ax*15,cy+radius*Math.cos(a),z+radius*Math.sin(a)];
      },master?29:16,336,9);
      if(!wired&&!compact){
        place(0,-266,-11,pi/2,0,0,()=>socket(42,2));
        for(const sign of [-1,1])place(sign*19,cy,z,0,pi/2,0,()=>{
          turned(0,0,0,[[9,0],[11,1,29],[15,1,2],[17,0,29],[34,0,28],[38,1,1],[43,1,2]],72);
        });
      }
      if(!compact&&!wired){
        const top=master?126:96;
        body(0,-33,top,23,33,6,11,0,3);
        body(0,-33,top+3,18,28,6,9,2,3);
        body(0,-33,top+6,5,10,2,2,master?23:18);
      }
    }
    if(compact)for(let i=mouseStart;i<v.length;i+=10){
      v[i]*=.97;v[i+1]*=.87;
      v[i+3]/=.97;v[i+4]/=.87;
    }
  }
  if(name==='earbuds'){
    const samsung=variant==='buds'||variant==='budsPro',pro=variant==='budsPro',boat=variant==='airdopes';
    const finish=pro?26:boat?16:21;
    for(const side of [-1,1]){
      setGroup(side<0?0:1);
      place(side*(samsung?166:155),samsung?-193:-211,32,.05,side*(samsung?.42:.26)+.27,side*(samsung?.46:.29),()=>{
        shell(samsung?'galaxy':'pod',finish);
        // The silicone sleeve rolls back inside the nozzle around a mesh filter.
        place(samsung?-87:-83,samsung?54:27,samsung?-39:1,0,-1.36,samsung?-.49:-.29,()=>{
          const silicone=pro?26:boat?2:15;
          turned(0,0,0,[[31,-18],[35,-5,2],[36,0,29],[37,3,2],[46,6,silicone],
            [49,10,silicone],[49.5,16,silicone],[48,22,silicone],[44,29,silicone],
            [39,35,silicone],[32,40,silicone],[26,42,silicone],[22,42,silicone],
            [20,39,silicone],[20,23,28],[19,20,2],[17,20,1],[0,19,20]],80,.91);
        });
        if(samsung){
          for(const dx of [-15,15])disk(dx,8,-89,6,3,4);
        }else{
          place(50,149,4,-pi/2,0,0,()=>{
            turned(0,0,0,[[20,-3],[21,0,2],[21,4,1],[19,6,1],[12,7,29],[11,6,2],[0,6,20]]);
          });
          if(boat)print(49,102,21,side*23,36,'boAt',true);
        }
      },side,samsung?.94:.96);
    }
    // Lid pivots on the back edge. Both cups are continuous negative volumes.
    const w=samsung?.91:1,d=samsung?1.56:1;
    const begin=v.length;
    setGroup(2);
    place(0,129,-80,1.93,0,0,()=>place(0,0,81,0,0,0,()=>shell('lid',finish)));
    body(0,132,-76,230,15,13,7,1,5);
    place(0,145,-87,0,pi,0,()=>body(0,0,0,188,21,5,5,29,2));
    setGroup(3);board(283,83,0,212);
    setGroup(4);
    place(0,137,0,0,0,0,()=>shell('cradle',finish));
    for(const side of [-1,1])for(const dx of [-8,8])disk(122*side+dx,234,14,4,7,4);
    disk(0,171,87,5,3,2);disk(0,171,89,3.5,2,19);
    body(0,143,83,87,6,5,3,23,2);
    if(!variant||samsung||boat)print(0,200,88.4,samsung?123:66,39,samsung?'SAMSUNG':boat?'boAt':'w.',pro||boat);
    place(0,260,0,-pi/2,0,0,()=>{
      socket(54,2);
      if(!samsung&&!boat)for(const x of [-56,54,65,76]){
        disk(x,0,0,3.5,1.2,1);
        disk(x,0,.8,2.8,1,20);
      }
    });
    if(variant==='airpods'){
      // Paired openings on the right flank of the case for a wrist strap.
      place(203,185,0,0,pi/2,0,()=>{
        body(0,0,0,46,20,3,10,29,1);
        for(const sign of [-1,1])disk(12*sign,0,1.6,6,1.5,2);
      });
    }
    for(let i=begin;i<v.length;i+=10){
      const occlusion=Math.hypot(v[i+3],v[i+4],v[i+5]);
      v[i]*=w;v[i+2]*=d;v[i+3]/=w;v[i+5]/=d;
      const k=occlusion/(Math.hypot(v[i+3],v[i+4],v[i+5])||1);
      for(let j=3;j<=5;j++)v[i+j]*=k;
    }
  }
  function port(x,y,z,w,insert=18){
    place(x,y,z,-pi/2,0,0,()=>socket(w,insert));
  }
  if(name==='power' && variant){
    const mi=variant==='mi',w=mi?318:280,d=mi?67:107,h=mi?550:595,mat=mi?27:16;
    setGroup(3);board(246,88,0,192);
    setGroup(2);
    for(const x of [-60,60]){
      body(x,-43,0,115,346,44,10,29,5,9);
      for(const dx of [-21,21])body(x+dx,142,0,18,26,3,2,3);
      body(x,-190,21,108,24,3,3,16);
    }
    setGroup(4);
    place(0,0,0,-pi/2,0,0,()=>{
      body(0,0,0,w,d,h-14,d*.47,mat,3);
      for(const sign of [-1,1]){
        body(0,0,sign*(h/2-7),w-3,d-3,3,d*.45,mi?1:2,1);
        body(0,0,sign*(h/2-3),w-7,d-7,6,d*.44,mi?28:16,2);
      }
    });
    place(0,0,-d/2-.4,0,pi,0,()=>{
      print(0,129,0,166,39,mi?'10 000 mAh':'20 000 mAh',true);
      art(0,173,0,118,33,7);
    });
    if(mi){
      print(0,152,d/2+1,72,69,'mi',true);
      body(159,179,0,6,63,20,3,28,3);
      for(let i=0;i<4;i++)body(-41+i*13,279,-15,6,4,6,2,15);
      setGroup(0);port(-79,h/2,4,86,0);port(79,h/2,4,86,0);port(0,h/2,4,48,2);
      setGroup(4);print(0,-218,d/2+.6,99,33,'10 000 mAh',true);
    }else{
      print(0,0,d/2+.6,149,76,'ANKER',true);
      for(let i=0;i<4;i++){
        disk(7+i*22,-225,d/2,6,3,0);
        disk(7+i*22,-225,d/2+2,4,2,i===3?2:19);
      }
      body(w/2,-197,0,8,68,24,4,2,4);
      body(w/2+4,-197,0,4,59,19,2,28,2);
      setGroup(0);port(-57,h/2,7,85,27);port(57,h/2,7,85,27);
      port(0,h/2,-27,39,2);
      for(const x of [-57,57])print(x,h/2-27,d/2+.8,35,14,'OUT',true);
      setGroup(4);print(0,216,d/2+.6,123,36,'20 000 mAh',true);
    }
  }
  if(name==='power'&&!variant){
    setGroup(4);
    body(0,0,-38,348,555,64,45,22,22);
    body(0,0,-8,347,550,7,43,1,2);
    setGroup(3);
    for(const x of [-108,-36,36,108]){
      body(x,36,5,69,405,55,27,16,22);
      for(const y of [-114,199])body(x,y,6,70,9,56,4,1,4);
      body(x,-144,7,69,30,56,11,3,7);
    }
    setGroup(3);board(291,88,13,-209);
    setGroup(1);
    body(0,0,29,349,554,68,46,22,22);
    place(0,276,-3,-pi/2,0,0,()=>{
      body(0,0,0,297,103,6,39,2,2);
      body(0,0,3,290,95,4,37,16,1);
    });
    body(174,-180,0,7,68,28,3,0,3);
    body(178,-180,0,6,61,22,3,1,3);
    body(181,-180,0,2,23,4,1,led);
    // Cut a field of shallow ribs into the front, leaving a polished rim.
    for(let i=-35;i<=35;i++)body(i*4,-6,63,1.4,272-12*Math.pow(i/35,10),1.1,.65,22,.5);
    for(const y of [-143,131])body(0,y,63,260,1,1,.5,28);
    body(0,-193,62,295,117,8,31,1,4);
    body(0,-193,65,290,112,9,29,2,4);
    body(0,-193,69,279,102,6,26,0,2,30);
    setGroup(0);
    print(-55,-192,73,134,78,'87%',true);
    for(let i=0;i<5;i++)body(38+i*16,-192,74,10,24+7*i,3,3,i===4?2:led);
    print(0,188,64,151,54,'10 000 mAh',true);
    print(0,221,64,64,30,'20 W',true);
    for(const x of [-142,142])screw(x,232,63);
    port(-71,281,0,93);port(63,281,0,58);
    
    print(0,0,65,96,82,'w.',true);
    print(-71,244,64,54,26,'OUT',true);
    print(63,244,64,60,26,'USB-C',true);
  }
  if(name==='other' && variant && variant!=='cable'){
    // Component side in group 3. Keep the shell, connectors and modules independent.
    const sizes={flash:[197,205,9],dongle:[208,146,110],card:[252,321,41],
      controller:[345,201,-23],adapter:[272,262,58],hub:[201,385,69],ssd:[284,426,0]};
    const layout=sizes[variant];
    if(layout){
      const [w,h,y]=layout;
      setGroup(3);board(w,h,0,y);
      if(['ssd','flash','card'].includes(variant)){
        for(const dir of [-1,1]){
          const cy=y+dir*h*.294;
          body(0,cy,8,w*.55,h*.23,8,5,16,2,11);
          for(let j=-6;j<=6;j++)body(j*7,cy+dir*h*.116,7,4,6,2,1,1);
        }
      }
      if(variant==='adapter'){
        setGroup(2);
        body(0,52,32,134,101,44,9,16,6);
        for(let j=-6;j<=6;j++)body(j*8,52,35,6,87,50,3,3,2);
        for(const x of [-89,89]){disk(x,112,34,23,43,22);disk(x,112,56,20,3,1)}
      }
    }
    setGroup(4);
    if(variant==='flash'||variant==='dongle'){
      const flash=variant==='flash',y=flash?-95:29;
      setGroup(0);plug(0,y-102,0,205);
      setGroup(4);
      body(0,y+4,0,219,25,88,11,2,8);
      if(flash){
        // Metal loop milled through the end of the drive.
        const section=[[230,157,47,-43],[240,167,52,-38,29],[240,167,52,38,1],[230,157,47,43,29]];
        rim(0,177,[...section,[147,61,30,43,29],[138,52,26,39,1],[138,52,26,-39,28],
          [147,61,30,-43,1],[230,157,47,-43,29]]);
        body(0,15,0,240,230,86,22,29,6);
        body(0,-82,0,241,9,87,4,2,3);
        art(0,-11,43.5,64,75,0);
        print(0,63,44,111,49,'USB 3.0');
        disk(0,105,44,5,2,2);disk(0,105,45,3,1,19);
      }else{
        body(0,110,0,259,173,121,32,16,22);
        body(0,51,0,260,7,122,3,28,3);
        for(let i=-5;i<=5;i++)body(i*19,166,60,8,30,4,4,2,2);
        art(0,99,61,80,66,1);
        disk(81,97,61,6,2,0);disk(81,97,62,4,1,19);
      }
    }else if(variant==='card'){
      const outline=[[-176,-246],[-168,-254],[91,-254],[166,-179],[166,-83],[139,-56],[139,-17],[176,-17],[176,241],[163,254],[-163,254],[-176,241]];
      for(let j=0;j<outline.length;j++){
        const a=outline[j],b=outline[(j+1)%outline.length],dx=b[0]-a[0],dy=b[1]-a[1],len=Math.hypot(dx,dy);
        const n=v.length/10;
        for(const s of [-1,1]){
          for(const [x,y] of [a,b])vertex(x,y,s*13,dy/len,-dx/len,0,.5,.5,2);
          for(const [x,y] of [a,b,[0,0]])vertex(x*.99,y*.99,s*15,0,0,s,.5,.5,s>0?16:2);
          for(const [x,y] of [a,b])vertex(x,y,s*13,dy/len*.7,-dx/len*.7,s*.7,.5,.5,16);
          const m=v.length/10-7;
          indices.push(m+2,m+3,m+4,m+2,m+3,m+5,m+5,m+6,m+3);
        }
        indices.push(n,n+1,n+7,n+7,n+8,n+1);
      }
      setGroup(0);
      for(let i=0;i<8;i++){
        const x=-149+i*35;
        body(x,-164,-16,34,165,3,4,0);
        body(x,-163,-18,28,i===3||i===5?160:136,2,4,4);
      }
      setGroup(4);art(-18,-124,16,250,165,2);
      body(0,117,15,345,222,2,6,18);
      art(0,115,17,310,190,3);
      body(0,238,17,321,17,9,7,16,4);
    }else if(variant==='controller'){
      shell('pad',15);
      place(0,-73,-65,0,pi,0,()=>{
        art(0,0,.4,98,31,8);
        for(const x of [-108,108])for(const y of [-33,32])screw(x,y,0);
      });
      setGroup(0);body(0,-88,58,209,119,14,17,2,6);
      body(0,-88,66,201,111,8,14,28,4);
      for(const side of [-1,1])body(side*103,-88,65,2,82,3,1,19);
      place(0,-155,-8,pi/2,0,0,()=>socket(43,2));
      for(const side of [-1,1]){
        const x=side*91;
        body(side*177,-155,7,111,49,66,23,2,14);
        body(side*177,-171,-20,97,45,49,19,16,14);
        turned(x,53,0,[[49,51],[48,60,2],[45,65,16],[39,65,28],[37,60,0],[30,60,0],
          [27,66,28],[17,73,16],[16,86,16],[31,91,16],[34,95,2],[35,100,16],
          [34,104,28],[31,106,16],[28,105,2],[23,102,16],[0,100,16]]);
        body(side*126,-105,79,10,24,8,5,2,4);
        for(let i=0;i<4;i++){
          const a=i*pi/2,X=side*(181+(side<0?31:44)*Math.cos(a)),Y=-55+(side<0?31:44)*Math.sin(a);
          disk(X,Y,59,17,25,0);
          if(side<0){
            tilted(X,Y,a,()=>{
              body(X,Y,76,37,29,18,6,23,5);
              body(X+7,Y,85,4,11,1,2,28);
            });
          }else{
            turned(X,Y,0,[[16,55],[16,78,23],[15,83,15],[13,85,15],[0,85,15]]);
            print(X,Y,86,27,27,['B','A','X','Y'][i]);
          }
        }
      }
      for(let j=0;j<3;j++)for(let i=-4;i<=4;i++)disk(i*8+(j%2)*4,-7+j*7,64,2,4,0);
      body(0,18,22,43,20,78,10,2,3);
      body(0,18,62,16,3,2,1,18);
    }else if(variant==='adapter'){
      place(0,63,0,-pi/2,0,0,()=>{
        body(0,0,-7,354,228,340,65,21,13);
        setGroup(0);body(0,0,-171,340,214,21,60,23,6);
        body(0,0,-186,298,165,15,49,15,6);
        body(0,0,160,340,214,8,58,16,3);
        rim(0,0,[[338,212,58,162],[338,212,58,174,15],[334,208,56,176,21],
          [103,39,19,176,15],[103,39,19,163,2]]);
        place(0,0,175,0,0,0,()=>socket(97,15));
        for(const x of [-94,94])place(x,0,-192,pi,0,0,()=>turned(0,0,0,[
          [28,-3],[26,5,15],[23,9,23],[21,94,15],[20,96,23],[20,168,1],[19,172,29],[16,175,29],[0,175,1]]));
      });
      setGroup(4);art(0,134,114.6,187,108,4);
    }else if(variant==='hub'){
      body(0,69,-7,231,449,72,26,28,13);
      place(0,69,-43.5,0,pi,0,()=>{
        for(const x of [-72,72])body(x,0,0,16,384,6,8,16,3);
        print(0,-26,0,104,42,"USB 3.0",true);
        art(0,11,0,89,26,7);
      });
      for(const side of [-1,1])body(0,69+side*220,-6,224,8,70,4,16,4);
      setGroup(0);for(let i=0;i<4;i++){
        const y=-92+98*i;
        rim(0,y,[[231,98,0,28],[231,98,0,42,28],[223,98,0,46,29],[124,51,6,46,29],[124,51,6,28,16]]);
        place(0,y,45,0,0,0,()=>socket(118));
        print(0,y+36,47,57,21,'USB 3.0');
      }
      body(0,-143,36,222,20,20,9,29,5);
      body(0,261,36,223,62,20,12,29,6);
      disk(-67,261,46,5,2,19);print(0,261,47,68,54,'w.');
      setGroup(4);place(0,-149,0,pi/2,0,0,()=>{
        turned(0,0,0,[[22,0],[20,26,2],[13,29,16],[13,71,16],[22,73,2]]);
        body(0,0,96,92,54,67,22,28,5);
        place(0,0,129,0,0,0,()=>typeC(43));
      });
    }else if(variant==='ssd'){
      place(0,0,0,-pi/2,0,0,()=>{
        body(0,0,0,354,102,503,44,16,6);
        setGroup(0);body(0,0,0,363,113,482,49,27,9);
        for(const side of [-1,1]){
          for(const x of [-101,0,101])body(x,side*51,0,89,27,478,13,27,8);
          body(0,0,side*251,335,89,4,39,2,2);
        }
        place(0,0,253,0,0,0,()=>socket(72,2));
        disk(76,0,253,4,2,19);
        for(const x of [-133,133])screw(x,0,253);
      });
      tilted(0,0,-pi/2,()=>art(0,0,65,299,65,5));
      setGroup(4);place(0,0,-65,0,pi,pi/2,()=>art(0,0,0,145,42,7));
    }else{
      // Neutral board for an unspecified item. Never imply a specific product.
      setGroup(3);body(0,0,0,423,415,24,22,27,7,8);
      for(const side of [-1,1])for(let j=-3;j<=3;j++){
        const n=side*158,m=j*40;
        for(const [x,y] of [[n,m],[m,n]]){
          body(x,y,17,24,22,7,3,1);
          body(x,y,21,16,23,10,2,j%3?16:3);
        }
      }
      for(let i=-12;i<=12;i++)body(i*11,196,13,9,21,2,1,4);
      for(const x of [-183,183])for(const y of [-181,181])disk(x,y,18,11,4,4);
      for(let i=-6;i<=6;i++)for(const side of [-1,1]){
        body(118*side,i*15,22,29,8,10,3,1);body(i*15,118*side,22,8,29,10,3,1);
      }
      setGroup(0);body(0,0,33,219,219,39,15,16,9);
      disk(-82,-82,53,8,2,2);print(0,61,53,127,33,'USB 3.0',true);print(0,0,53,130,119,'w.',true);
    }
  }
  if(name==='other'&&(!variant||variant==='cable')){
    // Braided cable with two machined connector housings.
    setGroup(2);
    const cord=t=>{
      const a=t*5*pi, r=210-14*t;
      return [45+r*Math.sin(a),-r*Math.cos(a),126*t-63];
    };
    skin((s,t)=>{
      const [x,y,z]=cord(t),b=2*pi*s,a=t*5*pi;
      return [x+19*Math.cos(b)*Math.sin(a),y-19*Math.cos(b)*Math.cos(a),z+19*Math.sin(b)];
    },25,40,504);
    for(const side of [-1,1]){
      setGroup(side<0?0:1);
      const [,y,z]=cord(side<0?0:1),x=-43;
      setGroup(side<0?3:4);
      for(let i=-1;i<=1;i++){
        body(31,y+i*9,z,31,7,7,3,[18,16,ivory][i+1]);
        for(let j=0;j<7;j++){
          const a=j*Math.PI/3;
          const cy=y+i*9+(j?1.85*Math.cos(a):0),cz=z+(j?1.85*Math.sin(a):0);
          body(0,cy,cz,36,1.72,1.72,.8,3,.4);
        }
        body(-16,y+i*9,z,5,6.4,6.4,2,1);
        body(-27,y+i*9,z,12,4,4,1,4);
        body(-22,y+i*9,z,11,6,6,2,4);
      }
      setGroup(side<0?0:1);
      tilted(x,y,-pi/2,()=>{
        place(x,y,z,pi/2,0,0,()=>{
          body(0,0,0,98,63,122,29,28,7);
          body(0,0,52,99,64,5,30,3,1);
          body(0,0,60,89,55,7,26,2,2);
          place(0,0,63,0,0,0,()=>typeC(66));
          turned(0,0,0,[[19,-101],[21,-94,16],[23,-70,16],[26,-67,2],[27,-60,16]]);
          for(let i=0;i<4;i++)turned(0,0,0,[[22,-89+i*5],[24,-87+i*5,2],[22,-85+i*5,16]]);
        });
        art(x,y,z+32,40,53,6);
      });
    }
  }
  return kit.finish();
}

// Hero, inspection, separated assemblies, and handover. Angles are in degrees.
const gearScenes={
  keyboard:{
    poses:[[-9,-24,-23,.655],[22,-42,16,.66],[-16,-56,-12,.58],[13,-20,13,.67]],
    offsets:[[0,0,238],[0,0,97],[0,0,2],[0,0,-97],[0,0,-208]],
    title:"Under the keys",text:"Each switch turns a press into a signal on the circuit board. A repair shop can often replace a faulty switch and save the rest of the keyboard."
  },
  mouse:{
    poses:[[-26,-15,24,.77],[42,-24,-16,.76],[-54,-12,9,.64],[20,8,-22,.74]],
    offsets:[[0,0,195],[0,-72,59],[0,0,5],[0,0,-91],[0,0,-194]],
    title:"Clicks & motion",text:"The scroll wheel and switches register each click. An optical sensor below the board tracks movement. A worn switch can sometimes be replaced on its own."
  },
  earbuds:{
    poses:[[-14,-19,9,.69],[30,-24,-16,.73],[-26,-22,4,.63],[16,7,-9,.72]],
    offsets:[[-75,-66,65],[75,-60,58],[0,-46,-26],[0,10,2],[0,126,31]],
    title:"Sound & charge",text:"The case has its own charging board and battery. Each bud holds a tiny speaker and cell. Keep them sealed and let a specialist handle the batteries."
  },
  power:{
    poses:[[-25,19,-18,.695],[34,24,15,.74],[-57,10,-9,.61],[17,-10,19,.72]],
    offsets:[[0,0,140],[0,0,140],[0,-66,15],[0,0,-28],[0,0,-189]],
    title:"Stored energy",text:"A control board manages the flow of power between the cells and the ports. Leave the housing closed, even when the pack stops charging."
  },
  other:{
    poses:[[-20,-15,16,.84],[38,23,-32,.82],[-13,-12,8,.69],[15,22,46,.82]],
    offsets:[[-107,-47,52],[-110,48,58],[0,0,-33],[0,0,-33],[0,0,-33]],
    title:"Inside a cable",text:"Metal contacts carry power and data through insulated wires. A recycler can separate the copper from the outer jacket."
  }
};

// When WebGL is unavailable, project the selected mesh once into a 2D canvas.
// A software depth buffer keeps legends, sockets and curved shells in order.
let fallbackInk;
const homeImages=new Map();
function formPose(key,variant){
  let [yaw,pitch,roll,size]=gearScenes[key].poses[0];

    if(key==="keyboard")[yaw,pitch,roll,size]=[-7,-16,-11,.65];
    if(variant==="controller")[yaw,pitch,roll,size]=[-15,-12,10,.69];
    if(variant==="magicMouse")[yaw,pitch,roll]=[-29,-19,19];
    if(variant==="master")[yaw,pitch,roll]=[29,-18,-18];
    if(key==="power")[yaw,pitch,roll]=[-22,23,-15];
    if(key==="other" && variant!=="cable" && variant!=="controller")[yaw,pitch,roll,size]=[-25,16,22,.75];
  if( ['flash','dongle'].includes(variant))[yaw,pitch,roll]=[-32,-24,21];
  if(variant==='adapter')[yaw,pitch,roll,size]=[-31,29,21,.69];
  return [yaw,pitch,roll,size];
}
function homePreview(key){
  if(!homeImages.has(key))homeImages.set(key,flatPreview(key,"",...gearScenes[key].poses[0]));
  return homeImages.get(key);
}
function flatPreview(key,variant,yaw,pitch,roll){
  const {vertices:v,indices}=accessoryMesh(key,variant);
  const size=variant?1024:896,out=previewCanvas(size);
  out.width=out.height=size;
  const ctx=out.getContext('2d'),pixels=ctx.createImageData(size,size);
  const depth=new Float32Array(size*size).fill(-Infinity);
  try{fallbackInk??=labelAtlas().getContext('2d').getImageData(0,0,2048,2048).data}
  catch{fallbackInk=false}
  const colors=['111516','acb5c1','32383e','bf7543','e8b440','a7bcb5','232439','191b18','284b40','343c40','222222','181718','747678','ffffff','61655f','f8fbff','262b31','eee9db','fa7026','68eaba','151818','fafbff','192632','bbbcb8','e8e8de','365049','9483c2','275369','484f5a','c7ccd4','25272b','f4c33d'];
  colors[24]=variant==='magicMouse'?'fafaff':variant==='compactMouse'?'565962':'36383b';
  const mouseLabel=ink(!variant?'w.':variant==='magicMouse'?'Apple':variant==='wiredMouse'?'~DELL':'~logi')-32;
  function sampleInk(tile,x,y){
    if(!fallbackInk)return null;
    const px=tile%16*128+Math.min(127,Math.max(0,Math.floor(x*128)));
    const py=Math.floor(tile/16)*128+Math.min(127,Math.max(0,Math.floor(y*128)));
    const offset=4*(px+2048*py);
    if(fallbackInk[offset+3]<85)return null;
    return fallbackInk[offset]>128?0xeff5fb:0x30353a;
  }
  const rgb=colors.map(color=>parseInt(color,16));
  const spin=(i,j,degrees)=>{
    const c=Math.cos(degrees*Math.PI/180),s=Math.sin(degrees*Math.PI/180);
    for(let k=0;k<v.length;k+=10)for(const n of [k,k+3]){
      const a=v[n+i],b=v[n+j];
      v[n+i]=a*c-b*s;v[n+j]=a*s+b*c;
    }
  };
  spin(2,0,yaw);spin(1,2,pitch);spin(0,1,roll);
  let extent=0;
  for(let i=0;i<v.length;i+=10)extent=Math.max(extent,Math.abs(v[i]),Math.abs(v[i+1]));
  for(let i=0;i<v.length;i+=10){
    v[i]=size*(.5+.47*v[i]/extent);v[i+1]=size*(.5+.47*v[i+1]/extent);
    v[i+3]=.67+.32*Math.max(0,.69*v[i+5]-.54*v[i+4]-.48*v[i+3])+.11*Math.pow(1-Math.abs(v[i+5]),3);
  }
  for(let i=0;i<indices.length;i+=3){
    const a=10*indices[i],b=10*indices[i+1],c=10*indices[i+2];
    const x=v[a],y=v[a+1],bx=v[b]-x,by=v[b+1]-y,cx=v[c]-x,cy=v[c+1]-y;
    const area=bx*cy-by*cx,mat=v[a+8];
    if(Math.abs(area)<.001)continue;
    const right=Math.ceil(x+Math.max(0,bx,cx)),bottom=Math.ceil(y+Math.max(0,by,cy));
    for(let py=Math.floor(y+Math.min(0,by,cy));py<=bottom;py++){
      for(let px=Math.floor(x+Math.min(0,bx,cx));px<=right;px++){
        const u=((px-x)*cy-(py-y)*cx)/area,t=((py-y)*bx-(px-x)*by)/area,w=1-u-t;
        if(u<0||t<0||w<0)continue;
        const id=py*size+px,z=w*v[a+2]+u*v[b+2]+t*v[c+2];
        if(z<depth[id])continue;
        let color=rgb[mat];
        if(mat>=32||mat===24||(key==="earbuds"&&v[a+9]<2&&[16,21,26].includes(mat))){
          const sx=w*v[a+6]+u*v[b+6]+t*v[c+6],sy=w*v[a+7]+u*v[b+7]+t*v[c+7];
          if(mat>=32){
            color=sampleInk(mat-32,sx,sy);
            if(color===null)continue;
          }else if(mat!==24){
            const samsung=variant==="buds"||variant==="budsPro";
            const x=sx-(samsung?1:30),y=sy+(samsung?52:17);
            if(samsung?Math.hypot(Math.max(0,Math.abs(x+.26*y)-18),y-.26*x)<8:
              Math.hypot(Math.max(0,Math.abs(x-.68*y)-13),y+.68*x)<13||Math.hypot(sx+37,sy-13)<7)color=0x19191a;
          }else if(variant!=="magicMouse"||sy>.6){
            const magic=variant==='magicMouse',e=magic?.62:.81;
            const rad=Math.pow(Math.abs(Math.cos((sy-.5)*Math.PI)),e);
            const panel=f=>Math.sign(f)*Math.pow(Math.abs(f),e)*rad;
            const mx=magic?panel(Math.cos(sx*Math.PI*2)):sx/154,my=magic?panel(Math.sin(sx*Math.PI*2)):sy/267;
            if(!magic && (Math.abs(my+.21)<.006 || (my<-.21 && Math.abs(mx)<.008)))color=0x080a0c;
            const tx=mx/(magic?.33:.48)+.5,ty=(my-.47)/.2+.5;
            if(tx>0&&tx<1&&ty>0&&ty<1)color=sampleInk(mouseLabel,tx,ty)??color;
          }
        }
        depth[id]=z;
        const light=w*v[a+3]+u*v[b+3]+t*v[c+3];
        pixels.data[id*4]=(color>>16)*light;
        pixels.data[id*4+1]=((color>>8)&255)*light;
        pixels.data[id*4+2]=(color&255)*light;
        pixels.data[id*4+3]=255;
      }
    }
  }
  ctx.putImageData(pixels,0,0);
  return out;
}
