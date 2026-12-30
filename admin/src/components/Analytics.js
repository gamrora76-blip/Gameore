import {createElement as h, useState} from "react";
import {money,number,colors,sum} from "../data.js";

export const box=(className,...children)=>h("div",{className},...children);
export const button=(label,onClick,className="",props={})=>h("button",{className,onClick,...props},label);
export const pill=status=>h("span",{className:"pill "+status},status);
export const heading=(title,action)=>box("row",h("h2",null,title),action);
export const dateLabel=date=>date.toLocaleDateString("en-IN",{day:"numeric",month:"short"});

export function Metric({title,value,icon,delta,tint,caption}) {
  return box("panel metric",
    box("metricTop",box("symbol "+tint,h(icon)),title),
    h("strong",null,value),
    delta==null ? h("small",null,caption) : box("trend",
      h("b",{className:delta<0?"down":""},(delta<0?"↘ ":"↗ ")+Math.abs(delta).toFixed(1)+"%"),"vs previous period"));
}

export function Revenue({rows,days}) {
  const [key,setKey]=useState("collected");
  const series={collected:"Collected payments",amount:"Gross booking value",refund:"Refunds",commission:"Commission"};
  const count=days===90?3:days;
  const values=Array.from({length:count},(_,i)=>{
    const start=(count-i-1)*days/count;
    const group=rows.filter(r=>r.day>=start && r.day<start+days/count);
    const date=new Date();
    date.setDate(date.getDate()-start);
    return {value:sum(group,key),label:dateLabel(date)};
  });
  const max=Math.ceil(Math.max(...values.map(v=>v.value))/4000)*4000 || 4000;
  const points=values.map(({value},i)=>[i*600/(count-1),180-value/max*180]);
  const line=points.map(([x,y],i)=>i?'C'+(x-300/(count-1))+' '+points[i-1][1]+' '+(x-300/(count-1))+' '+y+' '+x+' '+y:'M0 '+y).join(' ');
  return box("panel revenue",
    heading("Revenue overview",h("select",{"aria-label":"Revenue metric",value:key,onChange:e=>setKey(e.target.value)},
      Object.entries(series).map(([k,v])=>h("option",{key:k,value:k},v)))),
    box("chartValue",money(sum(rows,key)),h("small",null,days===90?"30-day totals":"Daily totals")),
    box("plot",
      ...[0,1,2,3,4].map(i=>h("div",{className:"gridline",style:{top:i*25+"%"}},h("span",null,"₹"+(max*(4-i)/4000)+"k"))),
      h("svg",{viewBox:"0 0 600 180",preserveAspectRatio:"none","aria-hidden":true},
        h("defs",null,h("linearGradient",{id:"fill",x2:0,y2:1},
          h("stop",{stopColor:"#0eb477",stopOpacity:.27}),h("stop",{offset:1,stopColor:"#0eb477",stopOpacity:.01}))),
        h("path",{d:line+" L600 180 H0Z",fill:"url(#fill)"}),
        h("path",{d:line,stroke:"#07985f",strokeWidth:3,vectorEffect:"non-scaling-stroke"})),
      ...values.map(({label,value},i)=>h("div",{className:"point",tabIndex:0,
        style:{left:i*100/(count-1)+"%",top:points[i][1]/1.8+"%"},
        "aria-label":label+" "+money(value)},h("span",{style:{left:i===0?"0":undefined,right:i===count-1?"0":undefined}},label+" · "+money(value)))),
      box("axis",...values.filter((_,i)=>count!==30 || i===29 || i%6===0).map(v=>h("span",null,v.label)))));
}

export function Popular({rows}) {
  if(!rows.length) return box("panel popular",heading("Popular sports"),box("empty","No bookings in this period."));
  const sports=[...new Set(rows.map(r=>r.sport))];
  let p=0;
  const stats=sports.map((name,i)=>{
    const n=rows.filter(r=>r.sport===name).length;
    const start=p;
    p+=100*n/rows.length;
    return {name,color:colors[i%colors.length],arc:colors[i%colors.length]+" "+start+"% "+p+"%",share:Math.round(p)-Math.round(start)};
  });
  return box("panel popular",heading("Popular sports"),
    box("ringWrap",h("div",{className:"ring",style:{background:"conic-gradient("+stats.map(s=>s.arc).join(",")+")"}},
      box("hole",h("strong",null,number(rows.length)),h("small",null,"Bookings")))),
    box("legend",...stats.map(s=>box("sport",h("i",{style:{background:s.color}}),s.name,h("b",null,s.share+"%")))));
}

export function Table({headers,rows}) {
  return box("scroll",h("table",null,
    h("thead",null,h("tr",null,...headers.map(v=>h("th",null,v)))),
    h("tbody",null,...rows.map(row=>h("tr",null,...row.map(v=>h("td",null,v)))))),
    !rows.length && box("empty","No matching records."));
}
