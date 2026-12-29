import { local } from '../geo/city.ts'
import { flights, monument, stairZ, terrace } from './sites.ts'

const {radius,opening,rise,steps,run}=terrace
const rim=radius-.14
export const memorialWall={x:monument.x-9.38,z:monument.z,length:8.51}
export const stoneRails=[
  {x:monument.x-rim,z:monument.z,a:Math.PI/2,length:rim*2,drop:0},
  ...flights.flatMap(({angle})=>[-1,1].flatMap(s=>[
    {...local(monument,angle,s*(rim+opening)*.5,rim),a:angle,length:rim-opening,drop:0},
    {...local(monument,angle,s*opening,rim+steps*run*.5),a:angle-Math.PI/2,length:steps*run,drop:rise},
  ])),
]

// Deliberate gaps for the ring paths, and for the view back down the steps.
export const shadeTrees=[
  ...[
    [-582.2,171.4,.65],[-582.5,186.6,.691],[-584,176.9,.618],[-584.32,192,.677],
    [-577,166.97,.694],[-569.17,166.36,.622],[-560.2,166.6,.684],
    [-577.44,191.6,.614],[-568.27,192.16,.674],[-560.73,191.76,.571],
  ].map(([x,z,k])=>({x,z,k,palm:false})),
  ...[-1,1].flatMap(s=>[-495,-502,-509,-516,-523,-530,-537,-545,-552].map((x,i)=>({
    x:x+.586*s,z:stairZ+s*(i===8?11.41:5.96+.73*Math.cos(i*3.73+s)),k:.571+.076*Math.sin(i*2.17+s),
    palm:i===2||i===(s>0?7:6),
  }))),
]
export const stairLights=[-498,-518,-538,-555].flatMap(x=>[-1,1].map(s=>({x,z:stairZ+s*(x===-555?5.68:4.57),s})))
