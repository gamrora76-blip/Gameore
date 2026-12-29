import {createElement as h,useState,useEffect,useRef} from "react";
import {LayoutDashboard,Clock,MapPin,CalendarDays,Wallet,RotateCcw,ChartColumn,Settings,LogOut,Menu,X,ArrowRight,Building2,IndianRupee,CalendarRange,Download,ShieldCheck} from "lucide-react";
import {venues,bookings,money,sum} from "../data.js";
import {box,button,pill,heading,dateLabel,Metric,Revenue,Popular,Table} from "../components/Analytics.js";

const pages={Dashboard:LayoutDashboard,Venues:MapPin,Refunds:RotateCcw,Reports:ChartColumn,Settings};
const cell=(name,sub)=>box("cell",h("b",null,name),h("small",null,sub));
const table=(headers,rows)=>h(Table,{headers,rows});
const load=key=>JSON.parse(sessionStorage.getItem("gameora."+key)||"{}");
function Review({record,close,save}) {
  const ref=useRef();
  useEffect(()=>{ref.current.showModal()},[]);
  const venue=!!record.manager;
  return h("dialog",{ref,onCancel:close},
    heading(venue?"Venue application":"Manage account",button(h(X),close,"",{"aria-label":"Close"})),
    h("h3",null,record.name),pill(record.status),
    ...(venue?[["Manager",record.manager],["Sport",record.sport],["Branches",record.branches.join(", ")]]
      :[["Account type",record.role]]).concat([["City",record.city]]).map(([k,v])=>box("detail",k,h("b",null,v))),
    h("small",null,"Demo changes apply to this browser tab only."),
    box("controls",...(venue?["Rejected","Approved"]:[record.status==="Active"?"Suspended":"Active"]).map(status=>
      button(({Rejected:"Reject",Approved:"Approve",Active:"Activate",Suspended:"Suspend"})[status],
        ()=>save(status),["Approved","Active"].includes(status)?"solid":"danger"))));
}

function download(rows) {
  const fields=["id","date","customer","venue","branch","sport","status","amount","collected","refund","commission"];
  const csv=[fields.join(","),...rows.map(r=>fields.map(k=>k==="date"?dateLabel(r.date):r[k]).join(","))].join("\n");
  const a=document.createElement("a");
  a.href=URL.createObjectURL(new Blob([csv],{type:"text/csv"}));
  a.download="gameora-bookings.csv";
  a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),1000);
}

export default function Dashboard(){
  const [page,setPage]=useState("Dashboard");
  const [menu,setMenu]=useState(false);
  const [days,setDays]=useState(()=>Number(sessionStorage.getItem("gameora.days"))||7);
  const [query,search]=useState("");
  const [filter,setFilter]=useState("All");
  const [offset,setOffset]=useState(0);
  const [changes,update]=useState(()=>load("changes"));
  const [review,open]=useState(null);
  const [notice,notify]=useState("");
  const [group,setGroup]=useState("Venue");
  const [interval,setIntervalType]=useState("Weekly");
  const go=(next,type="All")=>{
    setPage(next);setMenu(false);search("");setFilter(type);setOffset(0);notify("");window.scrollTo(0,0);
  };
  const range=n=>{setDays(n);setOffset(0)};
  const records=(data,prefix)=>data.map((r,i)=>{
    const id=prefix+(1001+i);
    return {...r,id,status:changes[id]||r.status};
  });
  const locations=records(venues,"V");
  const pending=locations.filter(v=>v.status==="Pending");
  const active=locations.filter(v=>v.status==="Approved");
  const rows=bookings.filter(b=>b.day<days);
  const previous=bookings.filter(b=>b.day>=days && b.day<days*2);
  const delta=key=>{
    const total=list=>key?sum(list,key):list.length;
    return (total(rows)/total(previous)-1)*100;
  };
  function save(status){
    const next={...changes,[review.id]:status};
    sessionStorage.setItem("gameora.changes",JSON.stringify(next));
    update(next);notify(review.name+" · "+status);open(null);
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
      const matches=rows.filter(b=>b.venue===v.name && (!branch||b.branch===branch));
      const capacity=days*16*(branch?1:v.branches.length);
      return {name:v.name+(branch?" · "+branch:""),count:matches.length,revenue:sum(matches,"collected")-sum(matches,"refund"),
        utilization:Math.round(100*matches.filter(b=>b.status==="Confirmed").length/capacity)};
    })).filter(s=>s.count).sort((a,b)=>b.revenue-a.revenue);
    return box("stack",finance(),charts(),
      box("panel",heading("Revenue breakdown",select(interval,["Daily","Weekly","Monthly"],setIntervalType,"Revenue breakdown")),
        box("breakdown",table(["Period","Gross bookings","Collected","Refunds","Commission"],
          Array.from(periods,([label,items])=>[label,...["amount","collected","refund","commission"].map(k=>money(sum(items,k)))])))),
      box("panel",heading("Performance",select(group,["Venue","Branch"],setGroup,"Group by")),
      table([group,"Bookings","Net collections","Utilization"],stats.map(s=>[s.name,s.count,money(s.revenue),s.utilization+"%"])),
      h("small",null,"Utilization assumes 16 available slots per branch per day. Demo commission is 10% of net collections.")));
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
    button("Save preferences",()=>{sessionStorage.setItem("gameora.days",days);notify("Preferences saved for this tab.")},"solid"));
  return box("shell",
    menu&&button("",()=>setMenu(false),"overlay",{"aria-label":"Close menu"}),
    h("aside",{className:menu?"open":""},h("img",{src:"assets/logo.png",alt:"Gameora"}),
      h("nav",null,...Object.entries(pages).map(([name,Icon])=>button(box("navItem",h(Icon),name,
        name==="Venues"&&pending.length>0&&h("em",null,pending.length)),()=>go(name),page===name?"selected":"",{key:name}))),
      button(box("navItem",h(LogOut),"Log out"),()=>location.replace(location.protocol==="file:"?"index.html":"/login"),"logout")),
    box("workspace",h("header",null,button(h(Menu),()=>setMenu(true),"hamburger",{"aria-label":"Open menu"}),
      box("inline",h(ShieldCheck),"Admin portal"),h("span",{className:"badge"},"Demo data"),box("avatar","SA"),h("b",null,"Super Admin")),
      box("content",box("title",h("h1",null,page==="Dashboard"?"Platform overview":page),
        box("controls",["Refunds","Reports"].includes(page)&&period,
          page==="Reports"&&button(box("inline",h(Download),"Export CSV"),()=>download(rows),"solid"))),
        notice&&box("notice",notice,button(h(X),()=>notify(""),"",{"aria-label":"Dismiss"})),
        page==="Dashboard"?overview():page==="Reports"?reports():page==="Settings"?settings:listings())),
    review&&h(Review,{record:review,close:()=>open(null),save}));
}
