import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Matrix4, MeshLambertMaterial, Raycaster, Scene, Vector3 } from 'three'
import { allPlates, bikes, busFront, busRear, cars, personalBike, personalCar, plateUV, plateRange, reservePlate, sheetWidth, sheetHeight, trafficSlots } from '../src/world/plateLayout.ts'
import { parkedPlates, vehiclePlates } from '../src/world/numberPlates.ts'
import { AreaIndex } from '../src/geo/city.ts'
import { layout } from '../src/game/layout.ts'
import { furnishings } from '../src/game/furnishings.ts'

const material=new MeshLambertMaterial()
const close=(x,y)=>assert.ok(Math.abs(x-y)<1e-5,`${x} ≠ ${y}`)

test('plate art is padded and the player never shares a registration with the fleet',()=>{
  assert.equal(personalCar.serial,'92F26')
  assert.equal(busFront.serial,busRear.serial)
  const serials=new Set()
  for(const [i,p] of allPlates.entries()){
    assert.match(p.serial,/^[A-HJ-NP-Z0-9]{5}$/)
    if(p!==busRear){
      assert.ok(!serials.has(p.serial))
      serials.add(p.serial)
    }
    assert.ok(p.x>=4&&p.y>=4&&p.x+p.w<=sheetWidth-4&&p.y+p.h<=sheetHeight-4)
    for(const q of allPlates.slice(i+1)){
      assert.ok(p.x+p.w+8<=q.x||q.x+q.w+8<=p.x||p.y+p.h+8<=q.y||q.y+q.h+8<=p.y)
    }
  }
})

// Shoot through the rendered triangles from the front and behind. Reading
// the UVs left to right catches flipped rear plates and inverted winding.
test('registration faces read left to right at the correct scale on each vehicle',()=>{
  const cases=[
    ['family-sedan',undefined,.46,.622,personalCar,personalCar],
    ['family-sedan',1,.46,.622,cars[1],cars[1]],
    ['delivery-van',4,.516,.516,cars[4],cars[4]],
    ['city-bus',2,.465,.465,busFront,busRear],
    ['motor-scooter',undefined,.419,.419,null,personalBike],
    ['motor-scooter',3,.419,.419,null,bikes[3]],
  ]
  for(const [model,index,frontY,rearY,front,rear] of cases){
    const mesh=vehiclePlates(model,material,index)
    const g=mesh.geometry
    assert.ok(g.index.count>0)
    assert.equal(g.attributes.lamp.count,g.attributes.position.count)
    for(const [side,y,plate] of [[1,frontY,front],[-1,rearY,rear]]){
      const hit=(x,h=0)=>new Raycaster(new Vector3(x*side,y+h,side*8),new Vector3(0,0,-side),0,8).intersectObject(mesh)[0]
      if(!plate){
        assert.ok(!hit(0))
        continue
      }
      const [u,v,w,h]=plateUV(plate)
      const width=model==='motor-scooter'?.22:.44
      const height=plate===busRear?.22:.14
      for(const fraction of [.15,.5,.85]){
        const point=hit(width*(fraction-.5))
        assert.ok(point&&point.point.z*side>0)
        close(point.uv.x,u+w*fraction)
        close(point.uv.y,v+h/2)
      }
      assert.ok(hit(0,.46*height).uv.y>v+.94*h)
      assert.ok(!hit(0,.53*height))
      assert.ok(!hit(.52*width))
    }
  }
})

test('parked vehicles keep their own plate when the draw order changes',()=>{
  for(const motor of [false,true]){
    const scene=new Scene(),update=parkedPlates(scene,material,20,motor)
    const a={mat:new Matrix4().makeTranslation(9,0,1),plate:1}
    const b={mat:new Matrix4().makeRotationY(.8).setPosition(3,0,5),plate:2}
    const mesh=scene.children[0],tile=mesh.geometry.attributes.plateTile
    for(const visible of [[a,b],[b,a],[b],[],[a]]){
      update(visible)
      assert.equal(scene.children.length,1)
      assert.equal(mesh.visible,visible.length>0)
      assert.equal(mesh.count,visible.length)
      for(const [i,spot] of visible.entries()){
        const matrix=new Matrix4()
        mesh.getMatrixAt(i,matrix)
        matrix.elements.forEach((value,j)=>close(value,spot.mat.elements[j]))
        const plate=(motor?bikes:cars)[trafficSlots+spot.plate]
        plateUV(plate).forEach((n,k)=>close(tile.getComponent(i,k),n))
      }
    }
  }
})

test('the same serial is never visible twice along a city street',()=>{
  layout()
  for(const motor of [false,true]){
    const bin=new AreaIndex(30),diameter=2*plateRange(motor)
    let count=0
    for(const {x,z,name,road} of furnishings){
      if(road||name!==(motor?'motor-scooter':'family-sedan'))continue
      const plate=reservePlate(motor,x,z,bin)
      assert.ok((motor?bikes:cars)[trafficSlots+plate])
      for(const other of bin.within(x,z,diameter)){
        if(Math.hypot(x-other.x,z-other.z)<diameter)assert.notEqual(plate,other.plate)
      }
      bin.add({x,z,plate},x,z)
      count++
    }
    assert.ok(count>100)
  }
})
