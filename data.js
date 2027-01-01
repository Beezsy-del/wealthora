// Original phone mesh. The full frame is 300 units wide and 600 units tall.
// Every assembly gets its own vertices so it can leave the phone independently.
// Illustrative rear layouts. Each lens is [horizontal position, vertical position, radius].
// Sizes use the same 300 by 600 grid as the phone mesh.
const cameraStyles = {
  ultra:{lenses:[[-99,-246,29],[-99,-172,29],[-99,-98,29],[-34,-241,17],[-34,-180,17]],flash:[-34,-125]},
  xr:{lenses:[[-99,-248,27]],flash:[-99,-192]},
  standard: {plate:[-48,-201,172,172,42], lenses:[[-88,-241,37],[-88,-161,37],[-10,-201,37]], flash:[-9,-261], sensor:true},
  diagonal: {plate:[-64,-215,144,144,38], lenses:[[-93,-244,32],[-35,-186,32]], flash:[-34,-248]},
  contour: {plate:[-97,-182,100,224,27], lenses:[[-97,-257,28],[-97,-186,28],[-97,-115,28]], flash:[-27,-243]},
  vertical: {lenses:[[-100,-246,29],[-100,-174,29],[-100,-102,29]], flash:[-38,-217]},
  redmi: {plate:[-69,-189,137,185,18], lenses:[[-96,-235,32],[-96,-155,32],[-30,-216,18]], flash:[-30,-168]},
  square: {plate:[-54,-205,159,159,23], lenses:[[-94,-244,33],[-94,-169,33],[-20,-244,27]], flash:[-20,-169], dark:true},
  twin: {lenses:[[-89,-230,43],[-89,-130,43]], flash:[-15,-220]},
  note13: {lenses:[[-92,-238,35],[-92,-152,35],[-21,-218,19]], flash:[-21,-165]},
  emerald: {plate:[-27,-170,224,224,112], lenses:[[-69,-212,34],[15,-212,34],[-69,-128,34]],port:[15,-128,33], flash:[102,-243], outside:true, bridge:true, dark:true},
  glory: {plate:[-48,-193,178,178,89], lenses:[[-80,-193,36],[-10,-193,23]],flash:[-46,-249], dark:true},
  watch: {plate:[0,-169,216,216,108], lenses:[[-43,-212,32],[43,-212,32]],port:[-43,-126,30],flash:[43,-126], dark:true},
  round: {bridge:true,plate:[-26,-172,221,221,110], lenses:[[-68,-213,34],[16,-213,34],[-68,-130,34]], flash:[16,-130], dark:true},
  centre: {plate:[0,-174,211,211,105], lenses:[[-43,-174,34],[43,-174,34]], flash:[0,-241], dark:true}
};

// Models in the same family have small differences in lens and body size.
const modelStyles = {
  "Galaxy S24 Ultra":["ultra",1,.98],
  "iPhone XR":["xr",1,1.015],
  "iPhone 13":["diagonal",.94,1], "iPhone 14":["diagonal",1,1], "iPhone 15":["diagonal",1.08,.99],
  "Galaxy S22":["contour",1,.97], "Galaxy S23":["vertical",1,.97], "Galaxy A54":["vertical",.92,1.03],
  "Redmi Note 12":["redmi",.9,.96], "Redmi Note 13":["note13",1,.98], "Xiaomi 13 Pro":["square",1,.99],
  "Nord CE 3":["twin",.94,.97], "OnePlus 11":["round",.93,.97], "OnePlus 12":["emerald",1.05,.99],
  "Narzo 60":["centre",.95,.98], "Realme 11":["glory",1,.97], "Realme 12":["watch",1,1]
};
const defaultStyle = {Apple:"diagonal", Samsung:"vertical", Xiaomi:"redmi", OnePlus:"round", Realme:"centre"};

function solidBuilder() {
  const vertices = [], indices = [];
  let group = 0;
  // Each vertex stores its position, surface direction, texture coordinates,
  // material number and which of the five assemblies moves it.
  function vertex(x,y,z,nx,ny,nz,u,v,material) {
    const index = vertices.length / 10;
    vertices.push(x,y,z,nx,ny,nz,u,v,material,group);
    return index;
  }

  // Join rounded outlines with triangles. Several narrower outlines make
  // a bevel, the curved edge that catches light as the phone turns.
  function body(x,y,z,w,h,d,r,material,bevel=1,face=material) {
    const b = Math.min(bevel,d*.49,r*.9);
    const segments = r > 55 ? 24 : r > 10 ? 12 : r > 3 ? 6 : 2;
    const perimeter = [];
    for (let corner=0;corner<4;corner++) {
      const cx = (corner === 0 || corner === 3 ? 1 : -1) * (w/2-r);
      const cy = (corner < 2 ? 1 : -1) * (h/2-r);
      for (let i=0;i<=segments;i++) {
        const angle = (corner + i/segments)*Math.PI/2;
        perimeter.push([cx,cy,Math.cos(angle),Math.sin(angle)]);
      }
    }
    function ring(side,angle,mat) {
      const start = vertices.length / 10;
      const edge = Math.cos(angle), flat = Math.sin(angle);
      const radius = r-b+b*edge;
      for (const [cx,cy,nx,ny] of perimeter) {
        const dx = cx+radius*nx, dy = cy+radius*ny;
        vertex(x+dx,y+dy,z+side*(d/2-b+b*flat),nx*edge,ny*edge,side*flat,
          .5+side*dx/w,.5+dy/h,mat);
      }
      return start;
    }
    function join(first,second) {
      for (let i=0;i<perimeter.length;i++) {
        const j=(i+1)%perimeter.length;
        indices.push(first+i,first+j,second+i,second+i,first+j,second+j);
      }
    }
    const bottom=ring(-1,0,material), top=ring(1,0,material);
    join(bottom,top);
    for (const side of [-1,1]) {
      let previous=side>0 ? top : bottom;
      const sections=b>16 ? 9 : b>5 ? 6 : b>.55 ? 4 : 1;
      for(let i=1;i<=sections;i++) {
        const current=ring(side,Math.PI/2*i/sections,material);
        join(previous,current);
        previous=current;
      }
      const mat = side>0 ? face : material;
      const rim = ring(side,Math.PI/2,mat);
      const center = vertex(x,y,z+side*d/2,0,0,side,.5,.5,mat);
      for(let i=0;i<perimeter.length;i++) indices.push(center,rim+i,rim+(i+1)%perimeter.length);
      if(side>0)return perimeter.length;
    }
  }
  function disk(x,y,z,r,d,mat,face=mat) {
    body(x,y,z,2*r,2*r,d,r,mat,1,face);
  }
  return {vertices,indices,body,disk,vertex,setGroup(value){group=value},
    finish:()=>({vertices:new Float32Array(vertices),indices:new Uint32Array(indices)})};
}

function makePhoneMesh(style = cameraStyles.standard, lensScale = 1) {
  const {vertices,indices,body,disk,setGroup}=solidBuilder();
  const black=0, silver=1, graphite=2, copper=3, gold=4, finish=5, glass=6;
  // The preview replaces the rear camera assembly while keeping the other parts.
  body(0,0,0,295,595,5,46,12,2,finish);
  if (style.bridge) body(-88,-171,5,118,181,6,14,12,2,12);
  if (style.plate) {
    const [x,y,w,h,r] = style.plate;
    body(x,y,7,w,h,13,r,12,5,style.dark ? graphite : 14);
  }
  const z = style.plate ? 14 : 3;
  for(const [x,y,radius] of style.lenses) {
    const r = radius * lensScale;
    disk(x,y,z,r,3,black);
    disk(x,y,z+5,r*.94,9,silver);
    disk(x,y,z+3,r*.965,1.5,graphite);
    disk(x,y,z+7,r*.965,1.8,silver);
    disk(x,y,z+10,r*.91,2,graphite);
    disk(x,y,z+11.2,r*.87,1.4,black,glass);
  }
  if (style.port) {
    const [x,y,r] = style.port;
    disk(x,y,z+2,r,5,silver);
    disk(x,y,z+5,r-2,2,black);
    disk(x,y,z+6,r*.34,1,graphite);
  }
  if (style === cameraStyles.diagonal) disk(-94,-184,z+1,4,2,black);
  const [fx,fy] = style.flash;
  const flashZ = style.plate && !style.outside && style !== cameraStyles.contour ? z : 3;
  disk(fx,fy,flashZ,12,2,silver);
  disk(fx,fy,flashZ+1,10,2,13);
  disk(fx,fy,flashZ+2,7,.8,gold);
  disk(fx,fy,flashZ+2.5,6,.8,13);
  if (style.sensor) {
    disk(-9,-141,14,15.6,2,black);
    disk(-9,-141,15,12,1,graphite);
    disk(17,-156,14,3.5,2,black);
  }

  // Ferrite-backed charging coil and a flexible tail with gold contacts.
  setGroup(1);
  disk(0,0,0,111,4,black,7);
  body(9,125,0,35,70,2,3,copper);
  body(9,155,1,39,13,3,2,black);
  for(let i=0;i<10;i++) body(-7+i*3.5,155,3,2,8,1,.4,gold);

  // Foil pouch, folded seams and ribbon connector.
  setGroup(2);
  body(0,0,0,200,320,10,12,graphite,4,9);
  for(const side of [-1,1]) body(0,side*159,0,188,6,6,2,black);
  body(48,-175,0,46,33,2,2,copper);
  body(48,-190,1,52,10,3,1,black);
  for(let i=0;i<14;i++) body(28+3*i,-176,1,1.3,21,.7,.4,gold);

  // L-shaped mainboard wraps around the battery. A flex cable connects
  // the lower charging board. The chips and their shields have actual depth.
  setGroup(3);
  body(0,-201,0,262,145,5,19,2,1,8);
  body(104,40,0,54,348,5,6,2,1,8);
  body(0,243,0,262,68,5,17,2,1,8);
  for(const [x,y] of (style===cameraStyles.xr?[[-91,-232]]:[[-88,-239],[-88,-171],[-22,-205]])) {
    body(x,y,6,62,61,9,6,silver);
    disk(x,y,12,26,7,black,glass);
  }
  for(let i=0;i<5;i++){
    body(-42,-154+i*4,3,133,2,1,.5,copper);
    body(99+i*4,180,3,2,61,1,.5,copper);
    body(82+i*10,213,4,6,5,2,1,silver);
  }
  if(style===cameraStyles.xr)for(let i=0;i<2;i++){
    body(-24,-238+i*51,5,53,39,4,3,graphite);
    for(let j=-4;j<=4;j++)body(-24+j*5,-218+i*51,5,3,7,2,.5,silver);
  }
  body(68,-211,5,91,97,6,3,silver);
  body(68,-211,9,81,85,4,3,black,1,11);
  for(let i=0;i<4;i++) {
    body(104,-78+i*72,5,38,53,6,2,graphite);
    body(104,-78+i*72,8.5,31,44,1,2,black);
  }
  body(-67,243,6,99,42,7,5,graphite);
  body(0,262,5,48,24,8,4,silver);
  body(0,265,10,40,10,3,3,black);
  for(let i=0;i<12;i++) body(43+i*6,247,3.5,3.6,26,2,.7,gold);
  for(const [x,y] of [[-115,-257],[118,-252],[118,261],[-117,252],[103,193]]) {
    disk(x,y,4,6,3,gold);
    disk(x,y,6,3.8,1,black);
  }

  // Anodised chassis, machined side keys, antenna breaks and bottom vents.
  setGroup(4);
  body(0,0,-1,300,600,34,49,12,6);
  body(0,0,15,286,586,4,44,graphite);
  body(0,0,17,267,555,2,33,black);
  body(0,0,-18,294,594,5,47,black,2);
  body(0,0,-21,278,578,1.6,39,10,.6);
  body(0,-267,-22,83,22,2,11,black);
  disk(-29,-267,-23,6.4,1,graphite);
  disk(-29,-267,-24,4.2,1,glass);
  body(0,-291,-20,62,4,3,2,black);
  for(let i=-6;i<=6;i++)disk(i*4,-291,-21.5,1,.6,graphite);
  for(const side of [-1,1]) {
    for(const y of [-214,215]) body(side*149.8,y,-1,1,5,23,.4,graphite);
    for(const y of side>0 ? [-129,-47] : [-76]) {
      body(150*side,y,-1,4,69,14,2,graphite);
      body(152*side,y,-1,3,65,11,1.5,12);
    }
    for(let i=0;i<6;i++) body(side*(54+i*11),300,-1,6,1,6,.5,black);
  }
  body(0,300,-1,48,1,14,.5,silver);
  body(0,300.6,-1,46,1,12,.5,black);
  body(0,301,-1,32,1,3,.5,graphite);
  for(let i=-5;i<=5;i++)body(i*2.5,301.6,-1,1,.5,2,.2,gold);
  for(const x of [-35,35]){
    body(x,300,-1,5,1,5,.5,graphite);
    body(x,300.6,-1,3,.5,1,.2,black);
  }
  return {vertices:new Float32Array(vertices), indices:new Uint32Array(indices)};
}

// Representative retail finishes. Colours are approximate screen samples.
// Use the Indian 5G versions of Redmi Note, Narzo and Realme numbered phones.
const modelFinishes = {
  "Galaxy S24 Ultra": {"Titanium Black":"#393935","Titanium Gray":"#99938a","Titanium Violet":"#575363","Titanium Yellow":"#ede1bf"},
  "iPhone XR": {Black:"#222327",White:"#f7f7ef",Blue:"#4399ce",Coral:"#fc7460",Yellow:"#efcd53",Red:"#b21c35"},
  "iPhone 13": {Blue:"#397197", Pink:"#f6dedc", Midnight:"#242d37", Starlight:"#f7f2e9", Green:"#3c5143", "(PRODUCT)RED":"#af1832"},
  "iPhone 14": {Purple:"#e3deed", Blue:"#b9cede", Yellow:"#f9e482", Midnight:"#232b35", Starlight:"#f9f5ed", "(PRODUCT)RED":"#df2032"},
  "iPhone 15": {Pink:"#f3d2d2", Green:"#cedfce", Blue:"#d3e5ed", Yellow:"#f3edcb", Black:"#36393b"},
  "Galaxy S22": {"Phantom White":"#f1f0ed","Phantom Black":"#28292c",Green:"#375457","Pink Gold":"#e8c7bc"},
  "Galaxy S23": {Lavender:"#dfcbd7",Green:"#566153",Cream:"#f4edda","Phantom Black":"#262628"},
  "Galaxy A54": {"Awesome Lime":"#d6ef88","Awesome Violet":"#c3b5e5","Awesome Graphite":"#393b40"},
  "Redmi Note 12": {"Mystique Blue":"#77aed2","Frosted Green":"#80ada8","Matte Black":"#35363b"},
  "Redmi Note 13": {"Prism Gold":"#ede0be","Arctic White":"#e8eef2","Stealth Black":"#26272a"},
  "Xiaomi 13 Pro": {"Ceramic Black":"#1e2125","Ceramic White":"#f6f6f5"},
  "Nord CE 3": {"Aqua Surge":"#67d8da","Gray Shimmer":"#484e56"},
  "OnePlus 11": {"Eternal Green":"#628f82","Titan Black":"#232326"},
  "OnePlus 12": {"Flowy Emerald":"#447369","Silky Black":"#222527"},
  "Narzo 60": {"Mars Orange":"#ee713e","Cosmic Black":"#212327"},
  "Realme 11": {"Glory Gold":"#e7cfab","Glory Black":"#292829"},
  "Realme 12": {"Twilight Purple":"#beb4dc","Woodland Green":"#849b8b"}
};
