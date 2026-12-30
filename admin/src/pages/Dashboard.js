import {createElement as h,useState,useEffect,useRef} from "react";
import {LayoutDashboard,Clock,MapPin,CalendarDays,Wallet,RotateCcw,ChartColumn,Settings,LogOut,Menu,X,ArrowRight,Building2,IndianRupee,CalendarRange,Download,ShieldCheck} from "lucide-react";
import {api,money,sum} from "../data.js";
import {box,button,pill,heading,dateLabel,Metric,Revenue,Popular,Table} from "../components/Analytics.js";

const pages={Dashboard:LayoutDashboard,Venues:MapPin,Refunds:RotateCcw,Reports:ChartColumn,Settings};
const cell=(name,sub)=>box("cell",h("b",null,name),h("small",null,sub));
const table=(headers,rows)=>h(Table,{headers,rows});
function Review({record,close,save,busy,error}) {
  const ref=useRef();
  useEffect(()=>{ref.current.showModal()},[]);
  const venue=!!record.manager;
  return h("dialog",{ref,onCancel:close},
    heading(venue?"Venue application":"Manage account",button(h(X),close,"",{"aria-label":"Close"})),
    h("h3",null,record.name),pill(record.status),
    ...(venue?[["Manager",record.manager],["Sport",record.sport],["Branches",record.branches.join(", ")]]
      :[["Account type",record.role]]).concat([["Address",record.city]]).map(([k,v])=>box("detail",k,h("b",null,v))),
    h("p",null,record.description), error && h("p",{role:"alert"},error),
    box("controls",...(venue?["Rejected","Approved"]:[record.status==="Active"?"Suspended":"Active"]).map(status=>
      button(({Rejected:"Reject",Approved:"Approve",Active:"Activate",Suspended:"Suspend"})[status],
        ()=>save(status),["Approved","Active"].includes(status)?"solid":"danger",{disabled:busy || status===record.status}))));
}

function download(rows) {
  const fields=["id","date","customer","venue","branch","sport","status","amount","collected","refund","commission"];
  const quote=value=>'"'+String(value??"").replace(/^(?=\s*[=+@-])/,"'").replaceAll('"','""')+'"';
  const csv=[fields.join(","),...rows.map(r=>fields.map(k=>quote(k==="date"?r.isoDate:r[k])).join(","))].join("\n");
  const a=document.createElement("a");
  a.href=URL.createObjectURL(new Blob([csv],{type:"text/csv"}));
  a.download="gameora-bookings.csv";
  a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),1000);
}

export default function Dashboard(){
  const [page,setPage]=useState("Dashboard");
  const [menu,setMenu]=useState(false);
  const [days,setDays]=useState(7);
  const [query,search]=useState("");
  const [filter,setFilter]=useState("All");
  const [offset,setOffset]=useState(0);
  const [data,update]=useState(null);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");
  const [review,open]=useState(null);
  const [notice,notify]=useState("");
  const [group,setGroup]=useState("Venue");
  const [interval,setIntervalType]=useState("Weekly");
  const go=(next,type="All")=>{
    setPage(next);setMenu(false);search("");setFilter(type);setOffset(0);notify("");window.scrollTo(0,0);
  };
  const range=n=>{setDays(n);setOffset(0)};
  async function refresh(initial=false) {
    const result=await api("dashboard");
    update(result);
    if(initial) setDays(result.days);
  }
  useEffect(()=>{refresh(true).catch(err=>setError(err.message))},[]);
  if(!data) return box("panel",error||"Loading dashboard...",error && button("Retry",()=>location.reload(),"outline"));
  const locations=data.venues;
  const bookings=data.bookings.map(b=>({...b,isoDate:b.date,date:new Date(b.date+"T12:00:00")}));
  const pending=locations.filter(v=>v.status==="Pending");
  const active=locations.filter(v=>v.status==="Approved");
  const rows=bookings.filter(b=>b.day<days);
  const previous=bookings.filter(b=>b.day>=days && b.day<days*2);
  const delta=key=>{
    const total=list=>key?sum(list,key):list.length;
    return total(previous) ? (total(rows)/total(previous)-1)*100 : null;
  };
  async function save(status){
    if(busy) return;
    setBusy(true);
    setError("");
    try {
      await api("venues/"+encodeURIComponent(review.id)+"/review",{status,version:review.version});
      open(null);
      notify(review.name+" - "+status);
      await refresh();
    } catch(err) { setError(err.message); }
    finally { setBusy(false); }
  }
  async function preferences(){
    try { await api("preferences",{days}); notify("Preferences saved."); }
    catch(err) { notify(err.message); }
  }
  async function logout(){
    try { await api("auth/logout",{}); location.replace("/admin/login"); }
    catch(err) { notify(err.message); }
  }
  const select=(value,options,onChange,label)=>h("select",{value,"aria-label":label,onChange:e=>onChange(e.target.value)},
    ...options.map(v=>h("option",{value:v},v)));
  const metrics=(...items)=>box("metrics",...items.map(([title,value,icon,tint,delta,caption])=>
    h(Metric,{title,value,icon,tint,delta,caption})));
  const finance=()=>metrics(["Gross booking value",money(sum(rows,"amount")),CalendarDays,"blue",delta("amount")],
    ["Collected payments",money(sum(rows,"collected")),Wallet,"green",delta("collected")],
    ["Refunds",money(sum(rows,"refund")),RotateCcw,"orange",delta("refund")],
    ["Commission",money(sum(rows,"commission")),IndianRupee,"purple",delta("commission")]);
  const charts=()=>box("charts",h(Revenue,{rows,days}),h(Popular,{rows}));
  const viewAll=(target,type)=>button(box("inline","View all",h(ArrowRight)),()=>go(target,type),"link");
  function overview(){
    return box("stack",
      metrics(["Total venues",locations.length,Building2,"blue",null,"All applications"],
        ["Approved venues",active.length,ShieldCheck,"green",null,"Approved for listing"],
        ["Pending approvals",pending.length,Clock,"orange",null,"Awaiting review"],
        ["Branches",active.reduce((n,v)=>n+v.branches.length,0),MapPin,"purple",null,"Across approved venues"]),
      box("lower",box("panel",heading("Approved venues",viewAll("Venues","Approved")),
        table(["Venue","Manager","Sport","Branches"],active.map(v=>[cell(v.name,v.city),v.manager,v.sport,v.branches.length]))),
        box("panel",heading("Venue approvals",viewAll("Venues","Pending")),
          ...pending.map(v=>box("application",box("symbol green",h(MapPin)),cell(v.name,v.city+" · "+v.sport),
            button("Review",()=>open(v),"outline"))),
          !pending.length && box("empty","All applications reviewed."))));
  }
  function reports(){
    const periods=new Map();
    for(const row of rows){
      const date=new Date(row.date);
      if(interval==="Weekly") date.setDate(date.getDate()-(date.getDay()+6)%7);
      const label=interval==="Monthly"?date.toLocaleDateString("en-IN",{month:"long",year:"numeric"}):
        (interval==="Weekly"?"Week of ":"")+dateLabel(date);
      if(!periods.has(label)) periods.set(label,[]);
      periods.get(label).push(row);
    }
    const stats=locations.flatMap(v=>(group==="Branch"?v.branches:[""]).map(branch=>{
      const matches=rows.filter(b=>b.venueId===v.id && (!branch||b.branch===branch));
      const capacity=days*16*Math.max(1,branch?1:v.branches.length);
      return {name:v.name+(branch?" · "+branch:""),count:matches.length,revenue:sum(matches,"collected")-sum(matches,"refund"),
        utilization:Math.round(100*matches.filter(b=>b.status==="Confirmed").length/capacity)};
    })).filter(s=>s.count).sort((a,b)=>b.revenue-a.revenue);
    return box("stack",finance(),charts(),
      box("panel",heading("Revenue breakdown",select(interval,["Daily","Weekly","Monthly"],setIntervalType,"Revenue breakdown")),
        box("breakdown",table(["Period","Gross bookings","Collected","Refunds","Commission"],
          Array.from(periods,([label,items])=>[label,...["amount","collected","refund","commission"].map(k=>money(sum(items,k)))])))),
      box("panel",heading("Performance",select(group,["Venue","Branch"],setGroup,"Group by")),
      table([group,"Bookings","Net collections","Utilization"],stats.map(s=>[s.name,s.count,money(s.revenue),s.utilization+"%"])),
      h("small",null,"Utilization assumes 16 available slots per branch per day. Commission includes recorded amounts only.")));
  }
  function listings(){
    const definitions={
      Venues:[locations,["Pending","Approved","Rejected"],["Venue","Manager","Sport","Branches","Status","Action"],
        r=>[cell(r.name,r.city),r.manager,r.sport,r.branches.length,pill(r.status),button("Review",()=>open(r),"outline")]],
      Refunds:[rows.filter(r=>r.refund).map(r=>({...r,status:r.refund===r.amount?"Full":"Partial"})),["Full","Partial"],["Booking","Customer","Venue","Collected","Refunded","Type"],
        r=>[cell(r.id,dateLabel(r.date)),r.customer,r.venue,money(r.collected),money(r.refund),pill(r.status)]]
    };
    const [data,filters,headers,render]=definitions[page];
    const results=data.filter(r=>(filter==="All"||r.status===filter||r.role===filter)&&Object.values(r).join(" ").toLowerCase().includes(query.toLowerCase().trim()));
    return box("stack",
      box("panel",box("toolbar",h("input",{type:"search",placeholder:"Search "+page.toLowerCase(),value:query,"aria-label":"Search "+page,
        onChange:e=>{search(e.target.value);setOffset(0)}}),select(filter,["All",...filters],v=>{setFilter(v);setOffset(0)},"Filter "+page)),
      table(headers,results.slice(offset,offset+10).map(render)),
      box("pager",results.length?(offset+1)+"–"+Math.min(offset+10,results.length)+" of "+results.length:"0 results",
        button("Previous",()=>setOffset(offset-10),"outline",{disabled:!offset}),
        button("Next",()=>setOffset(offset+10),"outline",{disabled:offset+10>=results.length}))));
  }
  const period=h("label",{className:"period"},h(CalendarRange),h("select",{value:days,"aria-label":"Report period",onChange:e=>range(Number(e.target.value))},
    ...[7,30,90].map(n=>h("option",{value:n},"Last "+n+" days"))));
  const settings=box("panel settings",heading("Dashboard preferences"),box("detail","Default date range",period),
    button("Save preferences",preferences,"solid"));
  return box("shell",
    menu&&button("",()=>setMenu(false),"overlay",{"aria-label":"Close menu"}),
    h("aside",{className:menu?"open":""},h("img",{src:"assets/logo.png",alt:"Gameora"}),
      h("nav",null,...Object.entries(pages).map(([name,Icon])=>button(box("navItem",h(Icon),name,
        name==="Venues"&&pending.length>0&&h("em",null,pending.length)),()=>go(name),page===name?"selected":"",{key:name}))),
      button(box("navItem",h(LogOut),"Log out"),logout,"logout")),
    box("workspace",h("header",null,button(h(Menu),()=>setMenu(true),"hamburger",{"aria-label":"Open menu"}),
      box("inline",h(ShieldCheck),"Admin portal"),box("avatar",data.name.slice(0,1)),h("b",null,data.name)),
      box("content",box("title",h("h1",null,page==="Dashboard"?"Platform overview":page),
        box("controls",["Refunds","Reports"].includes(page)&&period,
          button("Refresh",()=>{setError("");refresh().catch(err=>setError(err.message))},"outline"),
          page==="Reports"&&button(box("inline",h(Download),"Export CSV"),()=>download(rows),"solid"))),
        notice&&box("notice",notice,button(h(X),()=>notify(""),"",{"aria-label":"Dismiss"})),
        page==="Dashboard"?overview():page==="Reports"?reports():page==="Settings"?settings:listings())),
    !review&&error&&box("notice",error),review&&h(Review,{record:review,close:()=>{setError("");open(null)},busy,error,save}));
}
