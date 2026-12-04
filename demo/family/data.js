/* CollectCare demo family. All people, records and amounts are samples, not real patients. */
window.D = {
today: "2026-12-05",
fam: {
  name: "Yates Family", city: "Long Beach, CA",
  plan: "Anthem Blue Cross · Bronze 60 HDHP PPO", planShort: "Family PPO (HSA)",
  dedEach: 7200, oopFam: 14400, oopPaid: 14400, metOn: "Feb 12",
  hsa: 5120, hsaContrib: 4060, hsaLimit: 8750, fsa: 1240,
  billed26: 148900, paid26: 14400
},
members: [
  {id:"chris", name:"Chris Yates", first:"Chris", age:44, rel:"You · account owner", color:"#1f6fd1", ini:"CY",
   tags:[["Healthy","ok"]], plan:"anthem", mid:"XEB71845203-01", dob:"Sep 27, 1982",
   line:"Caregiver for Christian and Grandma Margaret"},
  {id:"colin", name:"Colin Yates", first:"Colin", age:46, rel:"Spouse · full access", color:"#be185d", ini:"CY",
   tags:[["Survivor · no evidence of disease","pink"]], plan:"anthem", mid:"XEB71845203-02", dob:"Apr 12, 1980",
   line:"Breast cancer follow-up every 3 months"},
  {id:"chayanne", name:"Chayanne Yates", first:"Chayanne", age:19, rel:"Daughter · her own login", color:"#4f5fd6", ini:"CH",
   tags:[["Private by choice","vio"]], plan:"anthem", mid:"XEB71845203-03", dob:"Jun 8, 2007", priv:true,
   line:"At college · shares only her card and emergency info"},
  {id:"christian", name:"Christian Yates", first:"Christian", age:15, rel:"Son · you manage his care", color:"#0b8fb0", ini:"CJ",
   tags:[["Crohn’s disease · moderate","warn"],["Infusion every 8 weeks","ac"]], plan:"anthem", mid:"XEB71845203-04", dob:"Jan 19, 2011",
   line:"Next infusion Tue, Dec 8 · 8:00 AM"},
  {id:"margaret", name:"Margaret Yates", first:"Margaret", age:79, rel:"Chris’s mother · you are her caregiver", color:"#b45309", ini:"MY",
   tags:[["Memory care","vio"],["Medicare","ac"]], plan:"medicare", mid:"4TQ7-RM2-KX58", dob:"Mar 22, 1947",
   line:"AFib check Wed, Dec 9 · 9:00 AM"}
],
sources: [
  {n:"Anthem", cls:"anthem", d:"Benefits & claims", lg:"Anthem"},
  {n:"CVS Pharmacy", cls:"cvs", d:"5 people · 14 Rx", lg:"CVS"},
  {n:"MyChart", cls:"mychart", d:"3 health systems", lg:"MyChart"},
  {n:"Medicare", cls:"medicare", d:"Margaret · Parts A, B, D", lg:"Medicare"},
  {n:"School nurse", cls:"", d:"Wilson High", lg:"Wilson"},
  {n:"Apple Health", cls:"", d:"Christian’s steps & sleep", lg:"Health"}
],
/* family calendar: d = ISO date, who = member id */
cal: [
  {d:"2026-12-05", t:"Today", who:"christian", ti:"Methotrexate ready at CVS", place:"CVS Pharmacy · Long Beach", kind:"rx", cost:"$0"},
  {d:"2026-12-07", t:"6:00 PM", who:"christian", ti:"Jerry check-in before infusion", place:"In the app · 2 minutes", kind:"jerry", cost:""},
  {d:"2026-12-08", t:"8:00 AM", who:"christian", ti:"Infliximab infusion + labs", place:"Miller Children’s Infusion Center", kind:"inf", cost:"$0", note:"About 3 hours. Labs drawn from the IV."},
  {d:"2026-12-08", t:"9:30 AM", who:"colin", ti:"Oncology follow-up + labs", place:"Cancer center · Long Beach Blvd", kind:"visit", cost:"$0", conflict:true},
  {d:"2026-12-09", t:"9:00 AM", who:"margaret", ti:"AFib check and EKG", place:"Heart and vascular clinic", kind:"visit", cost:"$0"},
  {d:"2026-12-15", t:"4:00 PM", who:"christian", ti:"GI follow-up (video visit)", place:"Dr. Maya Patel · Pediatric GI", kind:"video", cost:"$0"},
  {d:"2026-12-16", t:"10:00 AM", who:"margaret", ti:"Physical therapy · balance", place:"PT clinic · Long Beach Blvd", kind:"visit", cost:"$0"},
  {d:"2026-12-16", t:"2:00 PM", who:"colin", ti:"Lymphedema check", place:"PT clinic · Long Beach Blvd", kind:"visit", cost:"$0"},
  {d:"2027-01-13", t:"9:30 AM", who:"margaret", ti:"Annual Wellness Visit", place:"Complete Care Health", kind:"visit", cost:"$0"},
  {d:"2027-01-27", t:"11:00 AM", who:"margaret", ti:"Neurology follow-up", place:"Memory clinic", kind:"visit", cost:"$280"},
  {d:"2027-02-02", t:"8:00 AM", who:"christian", ti:"Infliximab infusion + labs", place:"Miller Children’s Infusion Center", kind:"inf", cost:"~$7,200", note:"First infusion of 2027. Deductible resets Jan 1."}
],
rx: [
  {who:"christian", n:"Methotrexate 15 mg", how:"Once a week, Friday nights", st:["Ready for pickup","bad"], src:"CVS · Long Beach", cost:"$0", note:"Ready since 8:12 AM. Pick up by Dec 12."},
  {who:"christian", n:"Folic acid 1 mg", how:"Daily, except Fridays", st:["Auto-refill · Dec 19","ok"], src:"CVS · Long Beach", cost:"$0"},
  {who:"christian", n:"Ferrous sulfate 325 mg", how:"Daily with orange juice", st:["Refill in 6 days","warn"], src:"CVS · Long Beach", cost:"$0", note:"Iron for anemia from Crohn’s."},
  {who:"christian", n:"Vitamin D3 2,000 IU", how:"Daily", st:["Over the counter","ac"], src:"CVS · Long Beach", cost:"$9 · HSA"},
  {who:"christian", n:"Infliximab (biosimilar) 5 mg/kg", how:"IV every 8 weeks at the infusion center", st:["Prior auth OK to Jun 2027","ok"], src:"Hospital infusion · medical benefit", cost:"$0 now"},
  {who:"christian", n:"Prednisone taper", how:"Finished Nov 21 after October flare", st:["Completed","ac"], src:"CVS · Long Beach", cost:"—", past:true},
  {who:"colin", n:"Anastrozole 1 mg", how:"Daily · 90-day supply", st:["Auto-refill · Jan 4","ok"], src:"CVS · Long Beach", cost:"$0"},
  {who:"colin", n:"Gabapentin 300 mg", how:"Nightly for hot flashes", st:["Refill ready Dec 10","warn"], src:"CVS · Long Beach", cost:"$0"},
  {who:"margaret", n:"Eliquis 5 mg", how:"Twice daily · blood thinner for AFib", st:["Delivered Dec 1","ok"], src:"CVS Mail Service · Part D", cost:"$0 · cap met"},
  {who:"margaret", n:"Metformin 500 mg", how:"Twice daily with meals", st:["Auto-refill · Dec 22","ok"], src:"CVS · Long Beach", cost:"$0"},
  {who:"margaret", n:"Donepezil 5 mg", how:"At bedtime · memory", st:["Refill in 3 days","warn"], src:"CVS · Long Beach", cost:"$0"},
  {who:"margaret", n:"Atorvastatin 20 mg", how:"Daily", st:["Auto-refill · Dec 28","ok"], src:"CVS · Long Beach", cost:"$0"},
  {who:"margaret", n:"Lisinopril 10 mg", how:"Daily · blood pressure", st:["Auto-refill · Dec 28","ok"], src:"CVS · Long Beach", cost:"$0"},
  {who:"chris", n:"Flu shot 2026–27", how:"Given Oct 6", st:["Done","ok"], src:"CVS MinuteClinic", cost:"$0", past:true}
],
christian: {
  dx:"Moderate Crohn’s disease (ileum and colon)", since:"Mar 2024",
  intro:"Diagnosed at 13 after months of belly pain and weight loss. On infliximab infusions every 8 weeks plus weekly methotrexate. He had a flare in October with a 2-night hospital stay, and he is back to feeling well.",
  kpis:[["Status","In remission","since Nov 18 · CRP normal","up"],["Next infusion","Tue, Dec 8","8:00 AM · 3 hours",""],["Weight","118 lb","+4 lb since Oct","up"],["School missed","9 days","this year · 504 plan on file",""]],
  story:[
    ["Mar 2024","Diagnosis","Colonoscopy at Miller Children’s found Crohn’s in the ileum and colon"],
    ["Apr 2024","Treatment started","Infliximab infusions every 8 weeks plus weekly methotrexate"],
    ["Jan 13, 2026","Family plan reset","His first 2026 infusion met his $7,200 out-of-pocket max"],
    ["Mar 2026","Yearly colonoscopy","Mild inflammation only. Kept on every-8-week dosing"],
    ["Oct 3, 2026","Flare and hospital stay","ER visit for pain and dehydration, 2 nights for IV fluids and steroids"],
    ["Nov 18, 2026","Back in remission","CRP normal, iron rising, prednisone finished Nov 21"]
  ],
  team:[
    ["Pediatric gastroenterology","Dr. Maya Patel, MD","Miller Children’s & Women’s Hospital","(562) 555-0101"],
    ["Infusion center","Pediatric Infusion Center","Miller Children’s · 2801 Atlantic Ave","(562) 555-0102"],
    ["Pediatrician","Dr. Daniel Ruiz, MD","Harbor Pediatrics · Long Beach","(562) 555-0103"],
    ["Dietitian","Lena Okafor, RD","Pediatric GI nutrition clinic","(562) 555-0104"],
    ["School nurse","Ms. Alvarez, RN","Wilson High School","(562) 555-0105"],
    ["Pharmacy","CVS Pharmacy","Long Beach · open until 10 PM","(562) 555-0106"]
  ],
  labs:[
    {n:"CRP (inflammation)", u:"mg/dL", ref:"under 1.0", pts:[["Jun",0.6],["Aug",0.9],["Oct",4.8],["Oct 20",2.1],["Nov 18",0.4]], good:"down", st:["Normal","ok"]},
    {n:"Fecal calprotectin (gut inflammation)", u:"µg/g", ref:"under 250", pts:[["Mar",310],["Jun",220],["Oct",890],["Nov 18",180]], good:"down", st:["Normal","ok"]},
    {n:"Hemoglobin (iron/anemia)", u:"g/dL", ref:"12.5–16", pts:[["Jun",12.6],["Aug",12.3],["Oct",10.4],["Nov 18",12.1]], good:"up", st:["Almost normal","warn"]},
    {n:"Infliximab drug level", u:"µg/mL", ref:"5 or higher", pts:[["Apr",7.1],["Oct",4.2],["Nov 18",6.2]], good:"up", st:["On target","ok"]}
  ],
  checkins:[[2,2],[1,2],[2,3],[1,2],[3,4],[2,3],[1,2],[1,2],[2,2],[1,2],[1,1],[2,2],[1,2],[1,2]], /* [pain 0-10, bathroom trips] last 14 days */
  visits:[
    ["Nov 18","Labs + GI visit","Dr. Patel","$1,240","$0"],
    ["Oct 13","Infliximab infusion","Infusion center","$9,860","$0"],
    ["Oct 3–5","ER + 2-night stay (flare)","Miller Children’s","$18,640","$0"],
    ["Aug 18","Infliximab infusion","Infusion center","$9,860","$0"],
    ["Jun 23","Infliximab infusion","Infusion center","$9,860","$0"],
    ["Mar 10","Yearly colonoscopy","Miller Children’s","$6,420","$0"],
    ["Jan 13","Infliximab infusion","Infusion center","$9,860","$7,200"]
  ],
  billed26:94310, paid26:7200,
  school:["504 plan: bathroom pass any time, water bottle in class, extra time to make up work","Excused for infusion mornings (every 8 weeks)","School nurse has his emergency card and Dr. Patel’s number","No ibuprofen or naproxen at school (can trigger flares). Acetaminophen OK"],
  ec:{allergy:"No known drug allergies", cond:"Crohn’s disease · on infliximab (weakened immune system: fever over 101°F needs a call same day)", avoid:"No NSAIDs (ibuprofen, naproxen)", meds:"Infliximab every 8 wks, methotrexate weekly, folic acid, iron", gi:"Dr. Maya Patel · (562) 555-0107", er:"Miller Children’s ER, 2801 Atlantic Ave", ice:"Chris (dad) · Colin (mom)"}
},
colin: {
  intro:"Stage IIA breast cancer found in March 2025. Bilateral mastectomy with reconstruction, then a preventive hysterectomy in February 2026 (BRCA2). Now on anastrozole with no evidence of disease.",
  kpis:[["Status","No evidence of disease","Sep 15 scan and labs","up"],["Next visit","Tue, Dec 8","Oncology + labs · 9:30 AM",""],["Medicine","Anastrozole","year 1 of 5",""],["2026 cost","$7,200","then $0 since Feb 12",""]],
  story:[["Mar 2025","Diagnosis","Stage IIA hormone-positive, BRCA2 gene found"],["Jun 2025","Mastectomy","Reconstruction started the same day"],["Feb 12, 2026","Hysterectomy","Reached her $7,200 max. The family max was met the same day"],["Sep 2026","Clear scan","No evidence of disease"]]
},
margaret: {
  intro:"Chris’s mother, 79. She lives with Chris and Colin. Original Medicare + Plan G + Part D, so after the $283 Part B deductible her covered care is $0. Chris has her healthcare power of attorney on file.",
  kpis:[["Memory","Mild impairment","since Oct 21 · on donepezil",""],["Heart","AFib, stable","on Eliquis",""],["Diabetes","A1c 7.0%","down from 7.2%","up"],["Part D drugs","$2,100 cap met","rest of 2026 is $0","up"]],
  story:[["Since 2019","AFib","On Eliquis to prevent stroke"],["Mar 2026","Fall, broken wrist","Cast and physical therapy, grab bars added"],["Jun–Aug 2026","Cataract surgery","Both eyes now 20/30"],["Oct 2026","Memory care","Mild cognitive impairment, started donepezil"]]
},
claims: [
  {d:"Nov 18", who:"christian", ti:"Labs + GI visit", b:1240, y:0},
  {d:"Nov 10", who:"colin", ti:"Counseling session", b:180, y:0},
  {d:"Oct 13", who:"christian", ti:"Infliximab infusion", b:9860, y:0},
  {d:"Oct 3", who:"christian", ti:"ER + 2-night hospital stay", b:18640, y:0},
  {d:"Sep 15", who:"colin", ti:"Oncology follow-up and labs", b:640, y:0},
  {d:"Aug 30", who:"chayanne", ti:"Urgent care (sprained ankle)", b:310, y:0},
  {d:"Feb 12", who:"colin", ti:"Surgery · hysterectomy", b:41800, y:5860},
  {d:"Jan 13", who:"christian", ti:"Infliximab infusion", b:9860, y:7200}
]
};
