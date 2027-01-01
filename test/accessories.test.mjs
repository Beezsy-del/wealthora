import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';

const source=['data.js','sculpts.js','gear.js'].map(file=>readFileSync(new URL('../'+file,import.meta.url),'utf8')).join('\n');
const {accessoryMesh,gearScenes,makePhoneMesh,legends}=runInNewContext(
  source+'\n;({accessoryMesh,gearScenes,makePhoneMesh,legends})',{atob}
);
for(const key of ['phone','keyboard','mouse','earbuds','power','other']){
  test(key+' has valid geometry, materials and movable assemblies',()=>{
    const {vertices,indices}=key==='phone'?makePhoneMesh():accessoryMesh(key);
    assert.equal(vertices.length%10,0);
    assert.ok(vertices.every(Number.isFinite));
    assert.equal(indices.length%3,0);
    assert.ok(indices.every(i=>i<vertices.length/10));
    const groups=new Set();
    for(let offset=0;offset<vertices.length;offset+=10){
      const material=vertices[offset+8];
      assert.ok(material<32 || material-32<legends.length);
      groups.add(vertices[offset+9]);
    }
    assert.ok(groups.size>=3 && [...groups].every(id=>id>=0 && id<5));
    if(key!=='phone'){
      assert.equal(gearScenes[key].poses.length,4);
      for(const id of groups)assert.equal(gearScenes[key].offsets[id].length,3);
    }
  });
}

const catalog=readFileSync(new URL('../pricing.js',import.meta.url),'utf8');
const {categories,previewVariant,techTypes}=runInNewContext(
  catalog+'\n'+source+'\n;({categories,previewVariant,techTypes})',{atob}
);

test('every listed accessory has a distinct preview and a brand default',()=>{
  const ids=new Set();
  for(const kind of ['keyboard','mouse','earbuds','power']){
    const signatures=new Set();
    for(const [brand,models] of Object.entries(categories[kind].models)){
      const names=Object.keys(models);
      assert.equal(previewVariant(kind,brand,''),previewVariant(kind,brand,names[0]));
      assert.equal(previewVariant(kind,brand,'Other'),'');
      for(const name of names){
        const id=previewVariant(kind,brand,name);
        assert.ok(id&&!ids.has(id),name);
        ids.add(id);
        const {vertices,indices}=accessoryMesh(kind,id);
        assert.ok(vertices.length>0 && vertices.every(Number.isFinite),name);
        assert.ok(indices.every(n=>n<vertices.length/10));
        const signature=[vertices.length,indices.length,vertices[0],vertices[1],vertices[8]].join(',');
        assert.ok(!signatures.has(signature),name);
        signatures.add(signature);
      }
    }
  }
  assert.equal(previewVariant('keyboard','Apple','Magic Keyboard for Mac'),'magicKeys');
  assert.equal(previewVariant('mouse','Apple','Magic Mouse'),'magicMouse');
  assert.equal(previewVariant('keyboard','Other','Other'),'');
});

test('Other tech uses type-specific shapes and a generic one for free text',()=>{
  assert.ok(techTypes.flash && techTypes.dongle && techTypes.custom);
  assert.equal(previewVariant('other','','',''),'custom');
  for(const type of Object.keys(techTypes)){
    const id=previewVariant('other','','',type);
    assert.equal(id,type);
    const {vertices,indices}=accessoryMesh('other',id);
    assert.ok(indices.length>0 && indices.every(n=>n<vertices.length/10),type);
    assert.ok(vertices.length>0 && vertices.every(Number.isFinite),type);
  }
  assert.ok(legends.length<=256);
});

test('baked surfaces reference only existing neighbouring cells',()=>{
  const shells=runInNewContext(source+'\n;shells',{atob});
  for(const [name,[,,,step,encoded]] of Object.entries(shells)){
    const data=Buffer.from(encoded,'base64');
    assert.equal(data.length%10,0,name);
    const cells=new Set();
    for(let i=0;i<data.length;i+=10){
      const cell=data.readUIntLE(i,3);
      assert.ok(!cells.has(cell),name);
      cells.add(cell);
      const flags=data[i+9],strides=[1,256,65536];
      for(let axis=0;axis<3;axis++)if(flags&(1<<axis)){
        const u=strides[(axis+1)%3],v=strides[(axis+2)%3];
        assert.ok(cells.has(cell-u)&&cells.has(cell-v)&&cells.has(cell-u-v),name);
      }
    }
    assert.ok(step>0 && cells.size>1000,name);
  }
});

test('Every accessory selection can isolate its inner assembly',()=>{
  for(const kind of ['earbuds','power','other']){
    const variants=kind==='other'?Object.keys(techTypes):Object.entries(categories[kind].models).flatMap(([brand,models])=>Object.keys(models).map(m=>previewVariant(kind,brand,m)));
    for(const variant of variants){
      const {vertices}=accessoryMesh(kind,variant);
      const groups=new Set(),core=new Set();
      for(let n=0;n<vertices.length;n+=10){
        groups.add(vertices[n+9]);
        if(vertices[n+9]===3)core.add(vertices[n+8]);
      }
      assert.ok(groups.size>=2&&core.has(4)&&core.has(3),variant);
      if(variant!=='cable'&&variant!=='custom')assert.ok(core.has(11),variant);
    }
  }
});
