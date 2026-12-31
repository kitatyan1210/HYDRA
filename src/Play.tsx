import { useEffect, useRef, useState } from 'react'
import './play.css'

import {playRequest,type Failure,type Pilot,type RequestArgs,type Result} from './playApi'
import {Inspection,slots} from './Inspection'

export function Play(){
  const [pilot,setPilot]=useState<Pilot>()
  const [kit,setKit]=useState(0)
  const [busy,setBusy]=useState(true)
  const [error,setError]=useState<Failure>()
  const [register,setRegister]=useState(false)
  const [visible,setVisible]=useState(false)
  const password=useRef<HTMLInputElement>(null)
  const alert=useRef<HTMLParagraphElement>(null)
  const [pending,setPending]=useState<Result>()
  const frame=useRef<HTMLIFrameElement>(null)
  const f=pilot?.flight
  const count=slots.filter((_,i)=>kit & (1<<i)).length

  async function send(...args:RequestArgs){
    setBusy(true)
    setError(undefined)
    try {
      const {pilot:data,error:failure}=await playRequest(args)
      if(failure){setError(failure);return}
      setPilot(data)
      setVisible(false)
      if(args[0]==='logout')setRegister(false)
      setKit(data?.kit || 0)
      setPending(undefined)
    }catch{
      setError({message:'サーバーに接続できません。HYDRA PLAY.cmd が起動しているか確認してください。'})
    }finally{setBusy(false)}
  }
  useEffect(()=>{void send('state')},[])
  useEffect(()=>{
    if(error)alert.current?.scrollIntoView({block:'nearest'})
  },[error])
  useEffect(()=>{
    if(!f || f.win!==null)return
    const flightId=f.id
    function receive(e:MessageEvent){
      if(e.origin!==location.origin || e.source!==frame.current?.contentWindow || e.data?.type!=='hydra-result')return
      const result={win:e.data.win,damage:e.data.damage}
      setPending(result)
      void send('finish',{id:flightId,...result})
    }
    window.addEventListener('message',receive)
    return ()=>window.removeEventListener('message',receive)
  },[f])
  const damage=slots.filter((_,i)=>(pilot?.damage||0)&(1<<i)).join('・')
  const notice=error && <p role="alert" ref={alert} id="form-error">{error.message}</p>
  function suggestPassword(){
    if(!password.current)return
    password.current.value=crypto.randomUUID().replaceAll('-','').slice(0,20)+'a7'
    setVisible(true)
    if(error?.field==='password')setError(undefined)
  }
  return <main className="bay">
    <header><b>H.Y.D.R.A</b><small>BAY 07　/　地上防衛隊</small>
      {pilot && <><span>{pilot.name}　{pilot.coins.toLocaleString()} C</span>
      {!f && <button disabled={busy} onClick={()=>send('logout',{})}>ログアウト</button>}</>}
    </header>
    {pilot && notice}
    {!pilot && !register && <aside className="identity">
      <small>湾岸第七区　/　地上進入</small>
      <div>H.Y.D.R.A</div>
      <p>AEGIS-01　　対大型鉱獣迎撃任務</p>
    </aside>}
    {!pilot ? <form noValidate onSubmit={e=>{
      e.preventDefault()
      if(busy)return
      const fields=new FormData(e.currentTarget)
      void send(register?'register':'login',{name:String(fields.get('name')),password:String(fields.get('password'))})
    }}>
      <div><small>BAY 07　/　ローカル試遊版</small>
        <h1>{register?'パイロット登録':'基地に接続'}</h1>
      </div>
      <div>
        <label htmlFor="pilot-name">パイロット名</label>
        <input id="pilot-name" name="name" autoComplete="username" required readOnly={busy}
          onChange={()=>{if(error?.field==='name')setError(undefined)}}
          aria-invalid={error?.field==='name'} aria-describedby={error?.field==='name'?'form-error':register?'name-help':undefined}/>
        {register && <p id="name-help">1〜12文字。日本語・英数字・記号（@ . + - _）が使えます。空白は入れないでください。</p>}
        {error?.field==='name' && notice}
      </div>
      <div>
        <label htmlFor="pilot-password">パスワード</label>
        <div className="password-row">
          <input id="pilot-password" ref={password} name="password" type={visible?'text':'password'} required readOnly={busy}
            onChange={()=>{if(error?.field==='password')setError(undefined)}}
            autoComplete={register?'new-password':'current-password'} aria-invalid={error?.field==='password'}
            aria-describedby={error?.field==='password'?'form-error':register?'password-help':undefined}/>
          <button type="button" onClick={()=>setVisible(!visible)}>{visible?'隠す':'表示'}</button>
        </div>
        {register && <p id="password-help">8〜128文字。数字だけのもの、パイロット名に似たもの、よく使われるものは登録できません。</p>}
        {error?.field==='password' && notice}
        {register && <button type="button" className="suggest" disabled={busy} onClick={suggestPassword}>パスワードを自動生成して表示</button>}
        {register && visible && <p>次回のログインに使うので、登録前にパスワードを保管してください。</p>}
      </div>
      {!error?.field && notice}
      <button type="submit" className="primary" disabled={busy}>{register?'登録して格納庫へ':'ログイン'}</button>
      <button type="button" disabled={busy} onClick={()=>{setRegister(!register);setVisible(false);setError(undefined)}}>{register?'ログインに戻る':'新規登録'}</button>
    </form> : f && f.win===null ? <article>
      {pending ? <><h1>戦闘結果を保存中</h1>
        {error && <button disabled={busy} onClick={()=>send('finish',{id:f.id,...pending})}>再試行</button>}</> :
        <><iframe ref={frame} title="地上進入" allowFullScreen src={'/unity/index.html?kit='+f.kit}/>
        <footer>WASD 移動　Shift 加速　R / F 上昇・下降　V 近接　C ロック　Q 射撃　E 重撃　M ミサイル　G 防御
        <button disabled={busy} onClick={()=>send('abort',{id:f.id})}>撤退して格納庫へ</button></footer></>}
    </article> : f ? <section>
      <small>MISSION REPORT　/　地上進入</small>
      <h1>{f.win?'討伐成功':'作戦失敗'}</h1>
      <p>湾岸第七区　/　ORE-EATER　・　累計 {pilot.wins} 勝</p>
      <h2>獲得報酬　+{f.reward} C</h2>
      <p>{damage?'完全破損　'+damage:'完全破損なし'}</p>
      <button disabled={busy} className="primary" onClick={()=>send('abort',{id:f.id})}>格納庫へ戻る</button>
    </section> : <div className="workshop">
      <Inspection kit={kit} damage={pilot.damage}/>
      <section>
      <small>格納庫　/　討伐 {pilot.wins} 回</small>
      <h1>AEGIS-01</h1>
      <p>重装 {count} 部位　耐久 +{count*3}　重量 +{(count*.6).toFixed(1)}</p>
      <small>{damage?'整備待ち':kit===pilot.kit?'出撃可能':'未保存　/　出撃時に保存'}　・　湾岸第七区</small>
      <div className="spec" aria-live="polite">
        <span>耐久 <b>{820+3*count}</b></span>
        <span>防壁 <b>{kit&8?151:136}</b></span>
        <span>燃料容量 <b>{kit&64?215:180}</b></span>
      </div>
      {slots.map((slot,i)=><div className="slot" key={slot}>
        <strong>{slot}{pilot.damage&(1<<i)?'　破損':null}</strong>
        {['標準','重装'].map((name,j)=><button key={name} disabled={busy||!!damage}
          aria-pressed={((kit>>i)&1)===j} onClick={()=>setKit((kit&~(1<<i))|(j<<i))}>{name}</button>)}
      </div>)}
      {damage ? <><p>完全破損　{damage}</p><button className="primary" disabled={busy} onClick={()=>send('repair',{})}>全修理（無料）</button></> :
        <footer><button disabled={busy||kit===pilot.kit} onClick={()=>send('equip',{kit})}>{kit===pilot.kit?'保存済み':'装備を保存'}</button>
        <button className="primary" disabled={busy} onClick={()=>send('launch',{kit})}>地上進入　出撃 →</button></footer>}
    </section></div>}
  </main>
}
