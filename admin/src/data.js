export const sports = ["Cricket", "Football", "Badminton", "Tennis", "Basketball", "Volleyball"];
export const colors = ["#07985f","#4279ed","#ffad44","#9464e6","#19b9c7","#ef7289"];
export const money = value => "₹" + value.toLocaleString("en-IN");
export const number = value => value.toLocaleString("en-IN");
export const sum = (rows, key) => rows.reduce((total, row) => total + row[key], 0);

const names = ["Aarav Reddy","Kavya Rao","Rahul Sharma","Sneha Nair","Arjun Patel","Nisha Singh","Vikram Das","Ananya Roy","Aditya Kumar","Meera Shah","Sanjay Verma","Pooja Iyer"];
const places = ["Greenfield Arena","Kickoff Turf","Ace Sports Hub","Urban Courts","Playfield Sports","Victory Club","Skyline Turf","Smash Arena","Prime Sports Park"];
const cities = ["Hyderabad","Bengaluru","Chennai","Pune","Mumbai","Delhi","Hyderabad","Bengaluru","Chennai"];
const branches = ["Central","North","East"];
export const venues = places.map((name,i) => ({
  name, city:cities[i], manager:names[i], sport:sports[i%6],
  branches:branches.slice(0,1+i%3), status:i<6?"Approved":"Pending"
}));
export const users = names.map((name,i)=>({name,role:"Venue manager",city:cities[i%9],status:"Active"}));
for (let i=0;i<180;i++) {
  users.push({name:names[i%12].split(" ")[0]+" "+names[(Math.floor(i/12)+i)%12].split(" ")[1],
    role:"Customer",city:cities[i%9],status:"Active"});
}

// Deterministic local fixtures. All reports derive from the same reservations.
let seed = 124;
const random = () => (seed = seed*16807%2147483647)/2147483647;
const pick = array => array[Math.floor(random()*array.length)];
export const bookings = [];
for (let day=0;day<180;day++) {
  const date = new Date();
  date.setDate(date.getDate()-day);
  const count = Math.round((15+random()*24)*(day<30?1.2:1));
  for (let i=0;i<count;i++) {
    const venue = venues[pick([0,0,0,0,0,0,1,1,1,1,2,2,2,3,3,4,5])];
    const amount = pick([600,800,1000,1200,1500,1800]);
    const r=random();
    const status=r<.11?"Cancelled":r<.19?"Pending":"Confirmed";
    const collected=status==="Pending"?0:amount;
    const refund=status==="Cancelled" ? (r<.085?amount:amount/2):0;
    bookings.push({id:"GM"+(98000-bookings.length),day,date,customer:pick(users.slice(12)).name,
      venue:venue.name,branch:pick(venue.branches),sport:venue.sport,status,amount,collected,refund,
      commission:Math.round((collected-refund)*.1)});
  }
}
