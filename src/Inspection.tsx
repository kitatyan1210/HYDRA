import {useEffect,useRef,useState} from 'react'
import type {mountRig} from './rigPreview'

export const slots = ['頭部','胸部','右腕','左腕','右脚','左脚','エンジン']
const pieces = ['head','chest','rightArm','leftArm','rightLeg','leftLeg','engine']

export function Inspection({kit,damage}:{kit:number,damage:number}){
  const canvas=useRef<HTMLCanvasElement>(null)
  const view=useRef<ReturnType<typeof mountRig>>()
  const [mode,setMode]=useState<'loading'|'3D'|'2D'>('loading')
  const current=useRef({kit,damage})
  useEffect(()=>{
    current.current={kit,damage}
    view.current?.update(kit,damage)
  },[kit,damage])
  useEffect(()=>{
    let active=true
    function fallback(){
      if(!active)return
      view.current?.dispose()
      view.current=undefined
      setMode('2D')
    }
    import('./rigPreview').then(({mountRig})=>{
      if(!active||!canvas.current)return
      view.current=mountRig(canvas.current,()=>setMode('3D'),fallback)
      view.current.update(current.current.kit,current.current.damage)
    }).catch(fallback)
    return ()=>{active=false;view.current?.dispose();view.current=undefined}
  },[])
  return <figure aria-label="装備プレビュー">
    <canvas ref={canvas} aria-label="AEGIS-01 外装検査" style={{opacity:mode==='3D'?1:0}}/>
    {mode!=='3D'&&[6,4,5,1,2,3,0].map(i=>damage&(1<<i)?null:<img key={i} alt={slots[i]}
      src={'/assembly/'+pieces[i]+(kit&(1<<i)?'-heavy':'')+'.svg'}/>)}
    <figcaption>{mode==='3D'?'ドラッグで回転　/　ホイールで拡大':mode==='2D'?'装備図　/　2D':'3D 機体を読み込み中'}</figcaption>
  </figure>
}
