import {test} from 'node:test'
import assert from 'node:assert/strict'
import {along,water,extent,inside,local,streets,buildings,plazas,schoolSquare} from '../src/geo/city.ts'
import {layout} from '../src/game/layout.ts'
import {greenery} from '../src/game/greenery.ts'
import {drum,groundHeight,home,places,temple,streetName} from '../src/game/town.ts'
import {cameraClearance,isClear,sheltered} from '../src/game/physics.ts'
import {dacheng,gardenBeds,lingxing} from '../src/game/academy.ts'
import {minzhu,displays,gateColumns} from '../src/game/minzhu.ts'
import {marketWalk,marketApron,pitches,sellerSites} from '../src/game/marketplaces.ts'
import {parterres,squareLawns} from '../src/game/civicGarden.ts'
import {lawnPatch,patchSize} from '../src/game/turf.ts'
import {byWater} from '../src/game/riverside.ts'
import {nearPaths,onRailway,station,stationParking,platform,platformBoards,platformView,
  hillTop,monument,terrace,flights,treadAt} from '../src/game/sites.ts'
import {memorialWall,shadeTrees,stoneRails} from '../src/game/baoshan.ts'
import {arena,arenaPromenade,arenaWalks,concourse,dividers,inArena,deckEdge,southStair,squareBeds,squareLights} from '../src/game/kangjing.ts'
import {route} from '../src/game/navigation.ts'
import {photoStop,placeMatch,viewpoints} from '../src/game/viewpoints.ts'

layout()
const trees=[]
greenery((name,x,z)=>trees.push({name,x,z}))

function aisle(origin,x,start,end,r=.51){
  for(let z=start;z<=end;z+=.25){
    const p=local(origin,origin.a,x,z)
    assert.ok(isClear(p,r),'blocked at '+JSON.stringify({x,z,p}))
  }
}

test('closed pedestrian squares stay open and the school gate connects to the forecourt',()=>{
  assert.equal(plazas.length,3)
  const p={x:-591,z:422}
  assert.ok(inside(p.x,p.z,schoolSquare))
  assert.equal(streetName(p),'孔子文化广场')
  assert.ok(isClear(p,.9))
  for(const {x,z,inferred} of buildings)if(inferred)
    assert.ok(!plazas.some(poly=>inside(x,z,poly)),JSON.stringify({x,z}))
  for(const x of [-1,0,1])aisle(temple,x,57,102,.601)
})

test('every camera stop has a walkable route and space behind the player',()=>{
  for(const {name,point:p,yaw} of viewpoints){
    assert.equal(photoStop(p)?.name,name)
    assert.ok(isClear(p,.62),name)
    const path=route(home,p),q=path.at(-1)
    assert.ok(q&&Math.hypot(q.x-p.x,q.z-p.z)<1.2,name)
    const eye=groundHeight(p)+1.63
    assert.equal(cameraClearance(p,eye,-Math.sin(yaw)*5,.32,Math.cos(yaw)*5),1,name)
    assert.equal(cameraClearance(p,eye,Math.sin(yaw)*7,0,-Math.cos(yaw)*7),1,name)
  }
})

test('local landmark names resolve to one stop, with exact names before partial matches and aliases',()=>{
  for(const [query,name] of [['民主街',places.arch.name],['鉴江夜游',places.show.name],['画舫',places.show.name],
    ['北京大桥水幕','北京桥水幕'],['宝山烈士陵园','宝山革命烈士纪念碑']]){
    assert.ok(placeMatch(name,query))
  }
  assert.ok(placeMatch('北京桥','北京桥')>placeMatch('北京桥水幕','北京桥'))
  assert.ok(placeMatch('北京桥水幕','北京桥')>placeMatch(places.show.name,'北京桥'))
  assert.equal(placeMatch(places.show.name,'宝山'),0)
  assert.equal(photoStop(home),undefined)
})

function checkFlight(f,p){
  for(let i=0;i<f.count;i++){
    const sample={...p,[f.axis]:f.start-f.sign*(i+.5)*f.run}
    assert.ok(isClear(sample,.56),JSON.stringify(sample))
    assert.ok(Math.abs(groundHeight(sample)-f.base-(i+.5)*f.rise)<1e-7)
    assert.ok(Math.abs(treadAt(sample)-f.base-(i+.74)*f.rise-.004)<1e-7)
  }
}

test('Baoshan has three usable flights and a continuous walk around the plinth',()=>{
  assert.equal(flights.length,3)
  for(const f of flights){
    checkFlight(f,monument)
    const p={...monument,[f.axis]:f.start+f.sign}
    assert.ok(Math.abs(groundHeight(p)-hillTop)<1e-6)
    assert.ok(isClear(p,.6))
  }
  for(const side of [-3.26,3.26])for(let i=-3.26;i<=3.26;i+=.23){
    for(const [x,z] of [[side,i],[i,side]]){
      const p={x:monument.x+x,z:monument.z+z}
      assert.equal(groundHeight(p),hillTop+terrace.rise)
      assert.ok(isClear(p,.64))
    }
  }
  for(const p of [monument,memorialWall,...stoneRails,...shadeTrees])assert.ok(!isClear(p,.08))
})

test('the stadium keeps the survey intact, with three south stair aisles and a sheltered promenade',()=>{
  assert.ok(buildings.some(inArena))
  assert.equal(streetName(arena),'康景体育馆')
  for(const x of [-10.65,0,10.65]){
    checkFlight(southStair,{x:arena.x+x})
    aisle({...arena,a:0},x,37,99,.74)
  }
  for(const p of [arena,...squareLights,...squareBeds,...deckEdge])assert.ok(!isClear(p,.09))
  for(const x of dividers)assert.ok(!isClear({x:arena.x+x,z:southStair.start-6}))
  for(let i=0;i<360;i++){
    const a=i*Math.PI/180,p={x:arena.x+39.2*Math.sin(a),z:arena.z+39.2*Math.cos(a)}
    assert.ok(isClear(p,.64),JSON.stringify(p))
    assert.equal(groundHeight(p),concourse)
    assert.ok(sheltered(p,concourse+1.7))
  }
  const approach={x:arena.x,z:southStair.start+1}
  assert.ok(!sheltered(approach))
  assert.ok(cameraClearance(approach,1.65,0,0,-7)<1)
  const gate={x:arena.x,z:arena.z+38}
  assert.ok(cameraClearance(gate,concourse+1.63,0,.4,5)===1)
  const last=route(approach,gate).at(-1)
  assert.ok(last&&Math.hypot(last.x-gate.x,last.z-gate.z)<1)
})

test('walkers can pass one another on the stadium stairs and around the upper concourse',()=>{
  for(const path of [...arenaWalks,arenaPromenade]){
    // Follow both outermost starting offsets and a full sidestep.
    const reach=(path===arenaPromenade?1.43:1.73)-.66+1.35
    along(path,.17,0,(x,z,a)=>{
      for(const side of [-reach,0,reach]){
        const p=local({x,z},a,side,0)
        assert.ok(isClear(p,.46),JSON.stringify(p))
        if(path===arenaPromenade)assert.equal(groundHeight(p),concourse)
      }
    })
  }
})

test('station stairs and platform approaches remain clear of parked cars and two-post boards',()=>{
  for(const {x,z,empty} of stationParking)assert.equal(isClear(local(station,station.a,x,z),.41),empty)
  for(const s of [-1,1]){
    for(const x of platformBoards){
      const p=local(platform,platform.a,x,s*10.91)
      assert.equal(groundHeight(p),.801)
      assert.ok(!isClear(p,.33))
    }
    for(let x=-85;x<=85;x+=.5)assert.ok(isClear(local(platform,platform.a,x,s*6.5),.68))
    for(const z of [12.47,13.84,14.64,15.72]){
      const p=local(station,station.a,0,s*z)
      assert.ok(isClear(p,.56))
      assert.equal(streetName(p),'化州站')
      assert.ok(Math.abs(groundHeight(p)-Math.min(.863,Math.max(0,(15.11-z)*.863/2.26)))<1e-6)
    }
  }
  assert.ok(sheltered(local(station,station.a,0,12.52),2.26))
  assert.equal(streetName(platformView),'化州站站台')
  assert.equal(trees.filter(onRailway).length,0)
  aisle(station,0,12.03,24.3,.85)
  const path=route(places.station,platformView)
  assert.ok(path.length&&Math.hypot(path.at(-1).x-platformView.x,path.at(-1).z-platformView.z)<1)
})

test('Gulou has a covered through passage with unobstructed approaches and camera',()=>{
  for(const x of [-.88,0,.88])aisle(drum,x,-14,14)
  const entrance=local(drum,drum.a,0,7),exit=local(drum,drum.a,0,-7)
  assert.ok(!sheltered(entrance)&&!sheltered(exit)&&sheltered(drum))
  assert.equal(cameraClearance(entrance,1.63,exit.x-entrance.x,.46,exit.z-entrance.z),1)
  for(const s of [-1,1]){
    assert.ok(!isClear(local(drum,drum.a,s*2.43,0)))
    assert.ok(!isClear(local(drum,drum.a,s*6.3,8.4)))
  }
})

test('all six academy gate passages follow the stairs and keep the stone posts solid',()=>{
  for(const [gate,side,depth] of [[lingxing,6.58,3],[dacheng,5,7]]){
    for(const x of [-side,0,side]){
      aisle(temple,x,gate.z-depth,gate.z+depth)
      const p=local(temple,temple.a,x,gate.z)
      assert.equal(groundHeight(p),gate.rise)
      assert.ok(sheltered(p))
      let prev=gate.rise
      for(let d=.0625;d<depth;d+=.0625){
        const height=groundHeight(local(temple,temple.a,x,gate.z+d))
        assert.ok(height<=prev+.0001&&height>=prev-.027)
        prev=height
      }
      assert.ok(prev<.01)
    }
  }
  for(const x of lingxing.columns)for(const s of [-1,1]){
    assert.ok(!isClear(local(temple,temple.a,s*x,lingxing.z)))
  }
  aisle(temple,0,42,55)
  for(const side of [-1,1]){
    assert.ok(!isClear(local(temple,temple.a,side*5,48)))
    aisle(temple,side*1.485,31,39,.431)
  }
  assert.ok(!isClear(local(temple,temple.a,0,35.416)))
})

test('the planted forecourt protects the pond edges without cutting off the entrances',()=>{
  for(const {x,z,width,depth} of gardenBeds)for(const end of [-1,1]){
    assert.ok(!isClear(local(temple,temple.a,x+end*width*.47,z+end*depth*.47),.074))
  }
  // Both flanks of the pool still connect to the bridge and all three bays.
  for(const side of [-1,1]){
    aisle(temple,12.63*side,42.6,56.23,.453)
    for(const z of [42.454,55.32])for(let x=2.99;x<=12.63;x+=.15){
      assert.ok(isClear(local(temple,temple.a,x*side,z),.453))
    }
  }
})

test('Minzhu Arch anchors to the south junction and the arcade retains a through aisle',()=>{
  const road=streets.find(s=>s[0]===963220102)
  const junction=local(minzhu,minzhu.a,0,20)
  assert.ok(Math.hypot(road[6].at(-2)-junction.x,road[6].at(-1)-junction.z)<1e-6)
  assert.ok(isClear(places.arch,.75))
  for(const x of [-1,0,1])aisle(minzhu,x,-50,15)
  for(const side of [-1,1])for(const x of gateColumns)
    assert.ok(!isClear(local(minzhu,minzhu.a,side*x,0)))
  const carts=displays.filter(([kind])=>kind==='stall')
  assert.deepEqual(new Set(carts.map(cart=>cart[5])),new Set(['老街牛杂','韭菜油簸箕炊','化橘红','现烤拖罗饼','椰奶清补凉']))
  for(const [,x,z] of displays)assert.ok(!isClear(local(minzhu,minzhu.a,x,z),.13))
})

test('covered sellers and counters stay off the Wenguang path and grass stays off the paving',()=>{
  for(const p of sellerSites.flat()){
    assert.ok(sheltered(p)&&!isClear(p,.13))
  }
  for(const x of [-.61,0,.61])aisle(marketWalk,x,11,46)
  for(const {z} of pitches)assert.ok(!isClear(local(marketWalk,marketWalk.a,2.64,z)))
  const {start,end,radius}=marketApron
  const strip=[[start.x,start.z,end.x,end.z]]
  const b=extent(strip[0])
  for(let i=Math.floor(b.x1/patchSize)-1;i<=Math.ceil(b.x2/patchSize);i++)
    for(let j=Math.floor(b.z1/patchSize)-1;j<=Math.ceil(b.z2/patchSize);j++){
      const patch=lawnPatch(i,j)
      for(let k=0;k<patch.length;k+=4)assert.ok(!nearPaths({x:patch[k],z:patch[k+2]},strip,radius+.24))
    }
})

test('embankment walks end before the bridge rails, with clear paths beside the clipped beds',()=>{
  assert.equal(byWater.length,2)
  let metres=0
  for(const path of byWater)along(path,1,0,(x,z,a)=>{
    for(const side of [-.62,0,.62]){
      const p=local({x,z},a,side,0)
      assert.ok(isClear(p,.529)&&!water.some(r=>inside(p.x,p.z,r)))
    }
    metres++
  })
  assert.ok(metres>640)
})

test('the civic square keeps its four curved central lawns clear of random park trees',()=>{
  assert.equal(squareLawns.length,4)
  assert.equal(parterres.length,10)
  for(const p of squareLawns)assert.ok(!trees.some(t=>inside(t.x,t.z,p)))
  for(const bed of parterres){
    assert.ok(!isClear({x:bed.treeX,z:bed.treeZ},.22))
    assert.ok(isClear({x:339.45,z:bed.z},.69))
  }
})
