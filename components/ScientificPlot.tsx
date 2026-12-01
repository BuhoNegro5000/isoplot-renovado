'use client'
import {useRef} from 'react'
import {download} from '@/lib/io/download'
import type {XY} from '@/lib/science/regression'
import {Button} from '@/components/ui/button'
export default function ScientificPlot({points,curve=[],line=[],xLabel='X',yLabel='Y',title='Diagrama científico',symbols='ellipses'}:{points:XY[];curve?:{x:number;y:number}[];line?:{x:number;y:number}[];xLabel?:string;yLabel?:string;title?:string;symbols?:'ellipses'|'steps'}) {
  const ref=useRef<SVGSVGElement>(null)
  if(!points.length)return null
  const xmin=Math.min(...points.map(p=>p.x-2*p.sx)),xmax=Math.max(...points.map(p=>p.x+2*p.sx)),ymin=Math.min(...points.map(p=>p.y-2*p.sy)),ymax=Math.max(...points.map(p=>p.y+2*p.sy))
  const dx=(xmax-xmin)||1,dy=(ymax-ymin)||1,loX=xmin-dx*.08,hiX=xmax+dx*.08,loY=ymin-dy*.08,hiY=ymax+dy*.08
  const W=900,H=530,L=100,T=40,PW=750,PH=410
  const sx=PW/(hiX-loX),sy=PH/(hiY-loY),X=(v:number)=>L+(v-loX)*sx,Y=(v:number)=>T+PH-(v-loY)*sy
  const path=(p:{x:number;y:number}[])=>p.map((q,i)=>`${i?'L':'M'}${X(q.x)},${Y(q.y)}`).join(' ')
  const number=(v:number)=>Math.abs(v)>=10000||Math.abs(v)<.001&&v!==0?v.toExponential(2):Number(v.toPrecision(5)).toString()
  async function png(){if(!ref.current)return;const text=new XMLSerializer().serializeToString(ref.current),url=URL.createObjectURL(new Blob([text],{type:'image/svg+xml'}));const image=new Image();image.onload=()=>{const c=document.createElement('canvas');c.width=W*3;c.height=H*3;const ctx=c.getContext('2d')!;ctx.scale(3,3);ctx.drawImage(image,0,0);c.toBlob(b=>{if(b)download(b,'isoplot-grafico.png','image/png')});URL.revokeObjectURL(url)};image.src=url}
  return <div className="space-y-3"><svg ref={ref} viewBox={`0 0 ${W} ${H}`} role="img" aria-label={title} xmlns="http://www.w3.org/2000/svg" style={{width:'100%',background:'white',fontFamily:'Arial,sans-serif'}}>
    <rect width={W} height={H} fill="white"/>
    <text x={L} y={23} fontSize={16} fill="#173c52">{title}</text>
    <defs><clipPath id="scientific-plot-area"><rect x={L} y={T} width={PW} height={PH}/></clipPath></defs>
    {Array.from({length:6},(_,i)=>{const x=loX+(hiX-loX)*i/5,y=loY+(hiY-loY)*i/5;return <g key={i}><line x1={X(x)} x2={X(x)} y1={T} y2={T+PH} stroke="#e4edf2"/><line x1={L} x2={L+PW} y1={Y(y)} y2={Y(y)} stroke="#e4edf2"/><text x={X(x)} y={T+PH+23} textAnchor="middle" fontSize={12} fill="#42576b">{number(x)}</text><text x={L-10} y={Y(y)+4} textAnchor="end" fontSize={12} fill="#42576b">{number(y)}</text></g>})}
    <rect x={L} y={T} width={PW} height={PH} fill="none" stroke="#607787"/>
    <g clipPath="url(#scientific-plot-area)">
      {curve.length>1&&<path d={path(curve)} fill="none" stroke="#b76a20" strokeWidth={2}/>}
      {line.length>1&&<path d={path(line)} fill="none" stroke="#426992" strokeWidth={1.5} strokeDasharray="7 4"/>}
      {points.map((p,i)=>{if(symbols==='steps')return <rect key={i} x={X(p.x-p.sx)} y={Y(p.y+p.sy)} width={2*p.sx*sx} height={2*p.sy*sy} fill="#167c8c" fillOpacity={.16} stroke="#167c8c"/>;const a=(p.sx*sx)**2,d=(p.sy*sy)**2,b=-(p.rho??0)*p.sx*p.sy*sx*sy,disc=Math.sqrt((a-d)**2+4*b*b),r1=Math.sqrt((a+d+disc)/2),r2=Math.sqrt(Math.max(0,(a+d-disc)/2)),angle=Math.atan2(2*b,a-d)*90/Math.PI;return <g key={i}><ellipse cx={X(p.x)} cy={Y(p.y)} rx={r1} ry={r2} transform={`rotate(${angle} ${X(p.x)} ${Y(p.y)})`} fill="#167c8c" fillOpacity={.16} stroke="#167c8c"/><circle cx={X(p.x)} cy={Y(p.y)} r={2.5} fill="#0e5969"><title>{`Medición ${i+1}: ${p.x}, ${p.y}`}</title></circle></g>})}
    </g><text x={L+PW/2} y={H-23} textAnchor="middle" fontSize={14} fill="#20384b">{xLabel}</text><text transform={`translate(22 ${T+PH/2}) rotate(-90)`} textAnchor="middle" fontSize={14} fill="#20384b">{yLabel}</text><text x={L+PW} y={H-4} textAnchor="end" fontSize={11} fill="#607787">{symbols==='steps'?'Cajas: ancho = gas del paso; altura = ±1σ de edad':'Elipses: radios de 1σ; errores analíticos'}</text>
  </svg><div className="flex gap-2"><Button variant="outline" onClick={()=>{if(ref.current)download(new XMLSerializer().serializeToString(ref.current),'isoplot-grafico.svg','image/svg+xml')}}>Exportar SVG</Button><Button variant="outline" onClick={()=>void png()}>Exportar PNG 3×</Button><Button variant="outline" onClick={()=>window.print()}>Imprimir / PDF</Button></div></div>
}
