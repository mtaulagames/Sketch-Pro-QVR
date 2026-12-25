"use strict";
(() => {
const $ = id => document.getElementById(id);
const KEY = "sketchpro_qvr_records_v1";
let records = loadRecords(), current = null, activeBuildingId = null, drawing = false, startPoint = null, previewPoint = null, canvasCtx;
let deferredInstall = null;
const today = new Date().toISOString().slice(0,10);
$("inspectionDate").value = today; $("footerYear").textContent = new Date().getFullYear();

function loadRecords(){try{return JSON.parse(localStorage.getItem(KEY)||"{}")}catch(e){return {}}}
function persist(){localStorage.setItem(KEY,JSON.stringify(records))}
function toast(msg){const t=$("toast");t.textContent=msg;t.classList.add("show");setTimeout(()=>t.classList.remove("show"),2600)}
function esc(s){return String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function newRecord(){
 const code=$("qvrCode").value.trim(); if(!code){toast("Enter a QVR Code first.");$("qvrCode").focus();return}
 current=records[code]||{qvrCode:code,createdAt:new Date().toISOString(),checklists:{},buildings:[],valuation:{lines:[]}};
 current.qvrCode=code; current.checklists ||= {}; current.buildings ||= []; current.valuation ||= {lines:[]};
 $("recordStatus").textContent="Loaded: "+code; $("checklistType").value=current.activeChecklist||"general";
 renderChecklist(); renderBuildings(); renderValuation(); updateGates(); toast(records[code]?"Existing QVR record loaded.":"New QVR record started.");
}
function saveCurrent(){if(!current)return false;current.updatedAt=new Date().toISOString();records[current.qvrCode]=current;persist();return true}
function updateGates(){const ok=!!current;$("sketchGate").hidden=ok;$("sketchWorkspace").hidden=!ok;$("valuationGate").hidden=ok;$("valuationWorkspace").hidden=!ok}
function nav(page){document.querySelectorAll(".nav-btn").forEach(b=>b.classList.toggle("active",b.dataset.page===page));document.querySelectorAll(".page").forEach(p=>p.classList.toggle("active",p.id==="page-"+page));if(page==="drafts")renderDrafts()}
document.querySelectorAll(".nav-btn").forEach(b=>b.addEventListener("click",()=>nav(b.dataset.page)));
$("newRecordBtn").addEventListener("click",newRecord);
$("checklistType").addEventListener("change",()=>{if(!current)return;current.activeChecklist=$("checklistType").value;renderChecklist()});

const generalSections=[
["ACCESS",["Earth Road","Tarmac Road"]],
["FENCE",["Block Work","Kiln Burnt Brick","Plastered and painted","Plastered Only"]],
["GATE",["Automated","Swing","Sliding","Double swing"]],
["PAVEMENT",["Concrete","Interlocking Blocks"]],
["WALLS EXTERNAL",["Kiln Burnt Brick","Blockwork","Plastered and painted","Pointed Brick"]],
["ROOF",["IBR","Corrugated","Versatile","Harvey Tiles","Asbestos","Parapet Walls","Gutters","Fascia Board","Steel trusses","Timber Trusses"]],
["WINDOWS",["Casement","Aluminium","Wooden","Steel","Louvers","Glass Blocks","Sliding","Awning","Brickwork","Burglar Bars"]],
["DOORS",["French","Hardwood","Steel","Sliding","Aluminium","Decorated Flush","Folding"]],
["INTERIOR WALLS",["Plastered and painted","Plastered only","Wallpaper","Pointed Brick"]],
["CEILINGS",["Open","Suspended","Tongue and Groove","Soft Board","Nu-lite","PVC"]],
["FLOORS",["Ceramic","Hardwood","Stevenson Tiles","Porcelain","Cement Screed"]],
["FITTINGS",["Air Conditioners","Shower Units","Wash Hand Basins","JDSSS","Jacuzzi","Ceiling Fans","Bath Tub","Water Closet","Geyser"]],
["ACCOMMODATION",["Lounge","Dining","Common Water Closets","Bedrooms","Laundry Room","Office","Veranda","Kitchen","Pantry","Bathrooms","Bedrooms Ensuite","TV Room","Garage","Guestroom"]]
];
const fillingSections=[
["A. NAME AND LOCATION DETAILS",["Name of the Filling Station","Plot Number","Title Number","Township","Trading Centre"]],
["B. OWNERSHIP DETAILS",["Landlord name","Landlord phone number","Landlord postal address","Tenant name","Tenant phone number","Tenant postal address"]],
["C. TYPE OF BUSINESS",["Stand Alone Fuel Station","Fuel Station with Convenient Stores","Convenient Stores with Fuel Station","Motorway & Truck Road Service Area","Fuel Station allied with another use (e.g. Restaurant)"]],
["D. TYPE OF BUSINESS OPERATION",["By Individuals/Companies as Owner Occupiers","Under Direct Management","By a Commissioned Operator","By a Lessee under Full Repairing & Insuring Lease"]],
["E. CAPACITY/VOLUME OF TANKS",["Tank 1 (Litres/Cubic metres)","Tank 2 (Litres/Cubic metres)","Tank 3 (Litres/Cubic metres)","Reserve Tank (Litres/Cubic metres)"]],
["F. FUEL TRANSACTIONS PER MONTH",["Petrol received","Diesel received","Paraffin received","Petrol sold","Diesel sold","Paraffin sold","Petrol wholesale price","Petrol retail price","Diesel wholesale price","Diesel retail price","Paraffin wholesale price","Paraffin retail price"]],
["G. OPERATIONAL COSTS/OUTGOINGS PER MONTH (MK)",["Rent","Utilities (Electricity, Water, Waste Management)","Insurance","Payroll/Salaries","Taxes","Leased Equipment","Transportation"]],
["H. OTHER SOURCES OF INCOME/COSTS",["Income 1 & amount","Income 2 & amount","Income 3 & amount","Income 4 & amount","Cost 1 & amount","Cost 2 & amount","Cost 3 & amount","Cost 4 & amount"]]
];
function renderChecklist(){
 if(!current)return;const type=$("checklistType").value;current.activeChecklist=type;
 const data=current.checklists[type]||{};let html="";
 if(type==="general"){
 html+=`<div class="form-grid">
 ${field("Title/Plot Number","titlePlot",data.titlePlot)}${field("Name of owner","owner",data.owner)}
 ${field("Contact details/address","contact",data.contact)}${field("Description/location of property","location",data.location)}
 ${field("Current rent per month","rent",data.rent,"number")}${field("Further comments","furtherComments",data.furtherComments)}
 </div>`;
 generalSections.forEach(([title,opts],i)=>{html+=sectionHtml(title,opts,data.sections?.[title]||{},i===0?"radio":"checkbox")});
 html+=`<div class="check-section"><h3>ACCOMMODATION — QUANTITIES</h3><div class="form-grid" style="padding:12px">${["Kitchen","Pantry","Bathrooms","Bedrooms","Bedrooms Ensuite","TV Room","Garage","Guestroom"].map(x=>field("Number of "+x,x.replace(/\W/g,"_"),data.quantities?.[x]||"","number")).join("")}</div></div>`;
 } else {
 html+=`<div class="form-grid">${field("Name of the filling station","stationName",data.stationName)}${field("Plot number","plotNo",data.plotNo)}${field("Title number","titleNo",data.titleNo)}${field("Township","township",data.township)}${field("Trading centre","tradingCentre",data.tradingCentre)}</div>`;
 fillingSections.forEach(([title,opts])=>{html+=sectionHtml(title,opts,data.sections?.[title]||{},title.startsWith("C.")||title.startsWith("D.")?"checkbox":"text")});
 html+=`<p class="muted small">Confidentiality: Information provided is for use by valuers in the course of their work to arrive at the valuation of the property.</p>`;
 html+=`<h3>Measurements for improvements within a filling station</h3><div class="table-wrap"><table class="data-table"><thead><tr><th>No.</th><th>Item</th><th>Measurement/RCA</th><th>Comparable rate</th><th>Reducing factor</th></tr></thead><tbody>${["Shop(s)","Office(s)","Canopy","Forecourt/Pavement","Ablution block","Stores","Water tank stand(s)","Fence"].map((x,i)=>`<tr><td>${i+1}</td><td>${x}</td><td><input data-fill-measure="${esc(x)}" type="number" step="any" value="${esc(data.measurements?.[x]?.area||"")}"></td><td><input data-fill-rate="${esc(x)}" type="number" step="any" value="${esc(data.measurements?.[x]?.rate||"")}"></td><td><input data-fill-factor="${esc(x)}" type="number" step="any" value="${esc(data.measurements?.[x]?.factor??1)}"></td></tr>`).join("")}</tbody></table></div>`;
 }
 $("checklistForm").classList.remove("empty-state");$("checklistForm").innerHTML=html+`<div class="button-row"><button class="btn primary" id="saveChecklistBtn">Save checklist</button><span class="muted small">QVR Code: ${esc(current.qvrCode)}</span></div>`;
 $("checklistForm").querySelectorAll("[data-field]").forEach(el=>el.addEventListener("input",()=>{const key=el.dataset.field;data[key]=el.value;current.checklists[type]=data}));
 $("checklistForm").querySelectorAll("[data-check]").forEach(el=>el.addEventListener("change",()=>{data.sections ||= {};const [s,o]=el.dataset.check.split("::");data.sections[s] ||= {};data.sections[s][o]=el.checked;current.checklists[type]=data}));
 $("checklistForm").querySelectorAll("[data-fill-measure],[data-fill-rate],[data-fill-factor]").forEach(el=>el.addEventListener("input",()=>{data.measurements ||= {};const k=el.dataset.fillMeasure||el.dataset.fillRate||el.dataset.fillFactor;data.measurements[k] ||= {};if(el.dataset.fillMeasure)data.measurements[k].area=el.value;if(el.dataset.fillRate)data.measurements[k].rate=el.value;if(el.dataset.fillFactor)data.measurements[k].factor=el.value;current.checklists[type]=data}));
 $("saveChecklistBtn").addEventListener("click",()=>{captureChecklist(type,data);saveCurrent();toast("Checklist saved under "+current.qvrCode)});
 function captureChecklist(t,d){$("checklistForm").querySelectorAll("[data-field]").forEach(el=>d[el.dataset.field]=el.value);$("checklistForm").querySelectorAll("[data-check]").forEach(el=>{d.sections ||= {};let [s,o]=el.dataset.check.split("::");d.sections[s] ||= {};d.sections[s][o]=el.checked});d.savedAt=new Date().toISOString();current.checklists[t]=d}
 function field(label,key,value="",kind="text"){return `<label class="field">${esc(label)}<input data-field="${key}" type="${kind}" value="${esc(value)}"></label>`}
 function sectionHtml(title,opts,selected,mode){
 let inner="";
 if(mode==="text"){
   inner=`<div class="form-grid" style="padding:10px">${opts.map(o=>`<label class="field">${esc(o)}<input data-field="${("entry_"+title+"_"+o).replace(/\W/g,"_")}" value="${esc(selected[o]??"")}" placeholder="Enter ${esc(o.toLowerCase())}"></label>`).join("")}</div>`;
 } else {
   inner=`<div class="check-grid">${opts.map(o=>{const val=selected[o]===true||selected[o]==="true"||selected[o]==="checked";return `<label class="check-option"><input type="${mode==="radio"?"radio":"checkbox"}" name="${mode==="radio"?esc(title):""}" data-check="${esc(title)}::${esc(o)}" ${val?"checked":""}>${esc(o)}</label>`}).join("")}</div>`;
 }
 const ck="comment_"+title.replace(/\W/g,"_");
 return `<div class="check-section"><h3>${esc(title)}</h3>${inner}<div class="check-comments"><input data-field="${ck}" placeholder="Other/comments for ${esc(title)}" value="${esc(data[ck]||"")}"></div></div>`;
}
}
function getCanvas(){const c=$("sketchCanvas");canvasCtx=c.getContext("2d");drawCanvas();return c}
function drawCanvas(){
 const c=$("sketchCanvas");if(!c||!canvasCtx)return;const ctx=canvasCtx;ctx.clearRect(0,0,c.width,c.height);ctx.fillStyle="#fff";ctx.fillRect(0,0,c.width,c.height);
 ctx.strokeStyle="#edf1f4";ctx.lineWidth=1;for(let x=0;x<c.width;x+=25){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,c.height);ctx.stroke()}for(let y=0;y<c.height;y+=25){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(c.width,y);ctx.stroke()}
 const b=current?.buildings?.find(x=>x.id===activeBuildingId);if(!b)return;
 (b.elements||[]).forEach(el=>{ctx.save();ctx.strokeStyle=(el.kind==="veranda"||el.kind==="verandaClosed")?"#c08a25":"#102b43";ctx.lineWidth=5;ctx.setLineDash(el.kind==="veranda"?[10,8]:[]);ctx.beginPath();if(el.kind==="semicircle")ctx.arc(el.cx,el.cy,el.r,Math.PI,0);else{ctx.moveTo(el.x1,el.y1);ctx.lineTo(el.x2,el.y2)}ctx.stroke();ctx.setLineDash([]);ctx.fillStyle="#102b43";ctx.font="17px Arial";ctx.fillText(el.label||"",(el.x1+el.x2)/2+8,(el.y1+el.y2)/2-8);ctx.restore()});
}
function startBuilding(){if(!current){toast("Load a QVR record first.");return}const b={id:"b_"+Date.now(),name:"Building "+(current.buildings.length+1),description:"",elements:[],mainArea:0,verandaArea:0,rca:0};current.buildings.push(b);activeBuildingId=b.id;loadBuilding(b);renderBuildings();drawCanvas()}
function loadBuilding(b){$("buildingName").value=b.name;$("buildingDescription").value=b.description||"";$("canvasBuildingTitle").textContent=b.name;activeBuildingId=b.id;getCanvas();calculateBuilding()}
$("addBuildingBtn").addEventListener("click",startBuilding);
function addMeasuredWall(){
 if(!current){toast("Load a QVR record first.");return}
 const b=current.buildings.find(x=>x.id===activeBuildingId);if(!b){toast("Tap New building first.");return}
 const dimension=Number($("segmentDimension").value);if(!Number.isFinite(dimension)||dimension<=0){toast("Enter a wall length greater than zero.");$("segmentDimension").focus();return}
 const tool=$("drawTool").value,kind=tool==="veranda"?"veranda":tool==="verandaClosed"?"verandaClosed":"wall";
 if(tool==="semicircle"){
  const r=dimension*18,base=b.elements.filter(e=>e.kind==="semicircle").length*90;
  b.elements.push({kind:"semicircle",cx:550+base,cy:340,r,dimension});
 }else{
  const related=b.elements.filter(e=>kind==="wall"?e.kind==="wall":(e.kind==="veranda"||e.kind==="verandaClosed"));let x1=550,y1=340;
  if(related.length){const last=related[related.length-1];x1=last.x2;y1=last.y2}
  const step=dimension*18,dir=$("drawDirection").value;let x2=x1,y2=y1;
  if(dir==="right")x2+=step;else if(dir==="left")x2-=step;else if(dir==="down")y2+=step;else y2-=step;
  const arrow={right:"→",left:"←",up:"↑",down:"↓"}[dir];
  b.elements.push({kind,x1,y1,x2,y2,dimension,direction:dir,label:`${dimension.toFixed(2)} m ${arrow}`});
 }
 calculateBuilding();drawCanvas();$("drawingHint").textContent="Wall added. Enter the next length and direction.";saveCurrent();
}
$("addWallBtn").addEventListener("click",addMeasuredWall);
$("undoLineBtn").addEventListener("click",()=>{const b=current?.buildings.find(x=>x.id===activeBuildingId);if(b?.elements.length){b.elements.pop();calculateBuilding();drawCanvas();saveCurrent()}});
$("clearSketchBtn").addEventListener("click",()=>{const b=current?.buildings.find(x=>x.id===activeBuildingId);if(b&&confirm("Clear all drawing elements for this building?")){b.elements=[];calculateBuilding();drawCanvas();saveCurrent()}});
function polygonArea(points){let a=0;for(let i=0;i<points.length;i++){const p=points[i],q=points[(i+1)%points.length];a+=p.x*q.y-q.x*p.y}return Math.abs(a/2)}
function areaFromSegments(segments){
 if(!segments||segments.length<3)return 0;
 const pts=[{x:segments[0].x1,y:segments[0].y1},...segments.map(e=>({x:e.x2,y:e.y2}))];
 const first=pts[0],last=pts[pts.length-1];
 if(Math.hypot(last.x-first.x,last.y-first.y)>1)return 0;
 return polygonArea(pts)/(18*18);
}
function calculateBuilding(){
 const b=current?.buildings.find(x=>x.id===activeBuildingId);if(!b)return;
 const walls=b.elements.filter(e=>e.kind==="wall"),ver=b.elements.filter(e=>e.kind==="veranda"||e.kind==="verandaClosed");
 const main=areaFromSegments(walls),varea=areaFromSegments(ver),factor=Number($("verandaOpen").value)===3?.3:Number($("verandaOpen").value)===2?.5:.9;
 b.mainArea=main;b.verandaArea=varea;b.verandaOpenSides=Number($("verandaOpen").value);b.verandaFactor=factor;b.adjustedVeranda=varea*factor;b.rca=main+varea*factor;
 $("mainArea").value=main.toFixed(2);$("verandaArea").value=varea.toFixed(2);$("verandaFactor").value=factor.toFixed(2);$("adjustedVeranda").value=b.adjustedVeranda.toFixed(2);$("buildingRCA").value=b.rca.toFixed(2);$("areaReadout").textContent="Main area: "+main.toFixed(2)+" m² · RCA: "+b.rca.toFixed(2)+" m²";
}
$("saveBuildingBtn").addEventListener("click",()=>{const b=current?.buildings.find(x=>x.id===activeBuildingId);if(!b)return;b.name=$("buildingName").value.trim()||"Building";b.description=$("buildingDescription").value;b.verandaOpenSides=Number($("verandaOpen").value);b.verandaFactor=[0,.9,.5,.3][b.verandaOpenSides];calculateBuilding();saveCurrent();renderBuildings();drawCanvas();$("buildingSaveStatus").textContent="Saved "+new Date().toLocaleTimeString();toast("Building sketch saved.")});
function renderBuildings(){if(!current)return;const list=$("buildingList");list.innerHTML=current.buildings.length?current.buildings.map(b=>`<div class="building-card"><div><strong>${esc(b.name)}</strong><small>RCA: ${(b.rca||0).toFixed(2)} m² · ${(b.elements||[]).length} drawing elements</small></div><div class="button-row" style="margin:0"><button class="btn light" data-edit-building="${b.id}">Edit</button><button class="btn light" data-delete-building="${b.id}">Delete</button></div></div>`).join(""):`<p class="muted small">No building sketches saved yet.</p>`;
 list.querySelectorAll("[data-edit-building]").forEach(btn=>btn.addEventListener("click",()=>{const b=current.buildings.find(x=>x.id===btn.dataset.editBuilding);if(b){loadBuilding(b);$("verandaOpen").value=String(b.verandaOpenSides||3);calculateBuilding()}}));
 list.querySelectorAll("[data-delete-building]").forEach(btn=>btn.addEventListener("click",()=>{if(confirm("Delete this building?")){current.buildings=current.buildings.filter(x=>x.id!==btn.dataset.deleteBuilding);if(activeBuildingId===btn.dataset.deleteBuilding)activeBuildingId=null;saveCurrent();renderBuildings();drawCanvas()}}));
}
function renderValuation(){if(!current)return;const v=current.valuation||{};["ownerName","identificationName","contactAddress","phoneNumber","ward","zone","situation","physicalAddress","eastings","northings","plotNumber","landArea","landComparable","landFactor","landComments"].forEach(id=>$(id).value=v[id]??(id==="landFactor"?"1":""));renderValuationLines()}
function captureValuation(){const v=current.valuation||{};["ownerName","identificationName","contactAddress","phoneNumber","ward","zone","situation","physicalAddress","eastings","northings","plotNumber","landArea","landComparable","landFactor","landComments"].forEach(id=>v[id]=$(id).value);v.lines=[...$("valuationLines").querySelectorAll("tr")].map(tr=>({description:tr.querySelector("[data-v='description']").value,tag:tr.querySelector("[data-v='tag']").value,rca:(current.buildings.find(b=>b.name===tr.querySelector("[data-v='description']").value)?.rca ?? Number(tr.querySelector("[data-v='rca']").value))||0,comparable:Number(tr.querySelector("[data-v='comparable']").value)||0,factor:Number(tr.querySelector("[data-v='factor']").value)||0,count:Number(tr.querySelector("[data-v='count']").value)||1}));current.valuation=v;updateTotals()}
function addValuationLine(line={}){const tr=document.createElement("tr");tr.innerHTML=`<td><input class="desc-input" data-v="description" value="${esc(line.description||"")}"></td><td><input data-v="tag" value="${esc(line.tag||"")}"></td><td><input data-v="rca" type="number" step="any" value="${esc(line.rca??"")}"></td><td><input data-v="comparable" type="number" step="any" value="${esc(line.comparable??"")}"></td><td><input data-v="factor" type="number" step="any" value="${esc(line.factor??1)}"></td><td><input data-v="count" type="number" step="1" value="${esc(line.count??1)}"></td><td class="line-value">0.00</td><td><button class="btn light" type="button">×</button></td>`;$("valuationLines").appendChild(tr);tr.querySelectorAll("input").forEach(i=>i.addEventListener("input",()=>{captureValuation();updateTotals()}));tr.querySelector("button").addEventListener("click",()=>{tr.remove();captureValuation()});updateTotals()}
function renderValuationLines(){ $("valuationLines").innerHTML="";(current.valuation.lines||[]).forEach(addValuationLine);if(!(current.valuation.lines||[]).length)current.buildings.forEach(b=>addValuationLine({description:b.name,rca:b.rca||0,comparable:0,factor:1,count:1}));updateTotals()}
function updateTotals(){let land=(Number($("landArea").value)||0)*(Number($("landComparable").value)||0)*(Number($("landFactor").value)||0),improvement=0;$("valuationLines").querySelectorAll("tr").forEach(tr=>{const g=Number(tr.querySelector("[data-v='rca']").value||0)*Number(tr.querySelector("[data-v='comparable']").value||0)*Number(tr.querySelector("[data-v='factor']").value||0)*Number(tr.querySelector("[data-v='count']").value||1);tr.querySelector(".line-value").textContent=g.toLocaleString(undefined,{maximumFractionDigits:2});improvement+=g});$("landValueDisplay").textContent=land.toLocaleString(undefined,{maximumFractionDigits:2});$("improvementValueDisplay").textContent=improvement.toLocaleString(undefined,{maximumFractionDigits:2});$("totalValueDisplay").textContent=(land+improvement).toLocaleString(undefined,{maximumFractionDigits:2})}
$("addValuationLine").addEventListener("click",()=>addValuationLine());$("saveValuationBtn").addEventListener("click",()=>{captureValuation();saveCurrent();toast("Valuation details saved.")});
["landArea","landComparable","landFactor"].forEach(id=>$(id).addEventListener("input",updateTotals));

$("saveDraftBtn").addEventListener("click",()=>{if(!current){toast("Load a QVR record first.");return}captureValuation();saveCurrent();toast("Complete property file saved as draft.");renderDrafts()});
function renderDrafts(){const list=$("draftList"),items=Object.values(records).sort((a,b)=>(b.updatedAt||"").localeCompare(a.updatedAt||""));list.innerHTML=items.length?items.map(r=>`<div class="draft-card"><div><strong>${esc(r.qvrCode)}</strong><small>Updated: ${r.updatedAt?new Date(r.updatedAt).toLocaleString():"Not yet saved"} · ${(r.buildings||[]).length} buildings</small></div><div class="button-row" style="margin:0"><button class="btn primary" data-open-draft="${esc(r.qvrCode)}">Retrieve & edit</button><button class="btn light" data-delete-draft="${esc(r.qvrCode)}">Delete</button></div></div>`).join(""):`<p class="muted small">No saved drafts found.</p>`;
 list.querySelectorAll("[data-open-draft]").forEach(b=>b.addEventListener("click",()=>{$("qvrCode").value=b.dataset.openDraft;current=records[b.dataset.openDraft];$("checklistType").value=current.activeChecklist||"general";$("recordStatus").textContent="Loaded: "+current.qvrCode;renderChecklist();renderBuildings();renderValuation();updateGates();nav("checklists");toast("Draft retrieved. All modules are ready for editing.")}));
 list.querySelectorAll("[data-delete-draft]").forEach(b=>b.addEventListener("click",()=>{if(confirm("Permanently delete this draft?")){delete records[b.dataset.deleteDraft];persist();if(current?.qvrCode===b.dataset.deleteDraft)current=null;renderDrafts();toast("Draft deleted.")}}))}
$("backupBtn").addEventListener("click",()=>downloadBlob(new Blob([JSON.stringify(records,null,2)],{type:"application/json"}),"SketchPro-backup.json"));
$("restoreInput").addEventListener("change",async e=>{const f=e.target.files[0];if(!f)return;try{const obj=JSON.parse(await f.text());if(!obj||typeof obj!=="object")throw Error();records={...records,...obj};persist();renderDrafts();toast("Backup restored.")}catch(err){toast("Backup file could not be read.")}e.target.value=""});
function downloadBlob(blob,name){const a=document.createElement("a"),u=URL.createObjectURL(blob);a.href=u;a.download=name;a.click();URL.revokeObjectURL(u)}
function captureAll(){if(!current)return;const type=$("checklistType").value;const data=current.checklists[type]||{};$("checklistForm").querySelectorAll("[data-field]").forEach(el=>data[el.dataset.field]=el.value);$("checklistForm").querySelectorAll("[data-check]").forEach(el=>{data.sections||={};let [s,o]=el.dataset.check.split("::");data.sections[s]||={};data.sections[s][o]=el.checked});current.checklists[type]=data;captureValuation();saveCurrent()}
async function exportExcel(){
 if(!current){toast("Load a QVR record first.");return}captureAll();if(!window.XLSX){toast("Excel library is unavailable. Connect to the internet and retry.");return}
 try{
 const res=await fetch("QVR FINAL.xlsx");if(!res.ok)throw Error("Template file not found");const wb=XLSX.read(await res.arrayBuffer(),{type:"array",cellStyles:true});const s1=wb.Sheets[wb.SheetNames[0]],s2=wb.Sheets[wb.SheetNames[1]];
 const v=current.valuation||{},lines=v.lines||[],buildings=current.buildings||[];
 // Clear template data while retaining the original two worksheet layouts, headings and styles.
 for(const sn of [s1,s2]){const range=XLSX.utils.decode_range(sn["!ref"]||"A1");for(let R=1;R<=range.e.r;R++)for(let C=0;C<=range.e.c;C++){const addr=XLSX.utils.encode_cell({r:R,c:C});if(sn[addr])delete sn[addr].v,delete sn[addr].w,delete sn[addr].f;}}
 const put=(sh,cell,value)=>{sh[cell]={t:typeof value==="number"?"n":"s",v:value};};
 let row=1;put(s1,"A1",1);put(s1,"B1",current.qvrCode);put(s1,"E1",v.ownerName||"");put(s1,"K1",v.zone||"");
 put(s1,"B2","Land Size");put(s1,"C2",Number(v.landArea)||0);put(s1,"B3","Land Value");put(s1,"C3",Number(v.landComparable)||0);put(s1,"H3",(Number(v.landArea)||0)*(Number(v.landComparable)||0)*(Number(v.landFactor)||1));
 let r=4;lines.forEach((l,i)=>{put(s1,`B${r}`,l.description||"Improvement");put(s1,`C${r}`,l.tag||"");put(s1,`D${r}`,Number(l.rca)||0);put(s1,`E${r}`,Number(l.comparable)||0);put(s1,`F${r}`,Number(l.factor)||0);put(s1,`G${r}`,(Number(l.rca)||0)*(Number(l.comparable)||0)*(Number(l.factor)||0)*(Number(l.count)||1));put(s1,`I${r}`,Number(l.count)||1);r++});
 put(s1,`G${r}`,lines.reduce((a,l)=>a+(Number(l.rca)||0)*(Number(l.comparable)||0)*(Number(l.factor)||0)*(Number(l.count)||1),0));put(s1,`J${r}`,Number(s1["H3"]?.v||0)+Number(s1[`G${r}`]?.v||0));put(s1,`L${r}`,v.landComments||"");
 const roll=[["NO.","QVR CODE","OWNER'S NAME","IDENTIFICATION NAME","CONTACT ADDRESS","PHONE NUMBER","WARD","ZONE","SITUATION","PHYSICAL ADDRESS","DESCRIPTION","EASTINGS","NORTHINGS","PLOT NO.","LAND AREA (Ha)","LAND VALUE (MK)","IMPROVEMENT VALUE (MK)","TOTAL VALUE (MK)","REMARKS"]];
 roll.push([1,current.qvrCode,v.ownerName||"",v.identificationName||v.ownerName||"",v.contactAddress||"",v.phoneNumber||"",v.ward||"",v.zone||"",v.situation||"",v.physicalAddress||"",buildings.map(b=>b.name).join(" + "),Number(v.eastings)||"",Number(v.northings)||"",v.plotNumber||"",Number(v.landArea)||0,Number(s1["H3"]?.v||0),Number(s1[`G${r}`]?.v||0),Number(s1[`J${r}`]?.v||0),v.landComments||""]);
 const newS2=XLSX.utils.aoa_to_sheet(roll);wb.Sheets[wb.SheetNames[1]]=newS2;newS2["!cols"]=[8,20,22,22,22,16,12,16,20,25,35,14,14,16,16,20,22,20,24].map(w=>({wch:w}));
 s1["!ref"]=`A1:L${r}`;XLSX.writeFile(wb,`SketchPro_${current.qvrCode}_Valuation.xlsx`);toast("Excel workbook exported.");
 }catch(e){console.error(e);toast("Could not load QVR FINAL.xlsx. Keep it beside index.html and retry.")}
}

async function exportAllDraftsExcel(){
 const items=Object.values(records).sort((a,b)=>(a.qvrCode||"").localeCompare(b.qvrCode||""));
 if(!items.length){toast("There are no saved QVR drafts to export.");return}
 if(!window.XLSX){toast("Excel library unavailable. Connect to the internet and retry.");return}
 try{
  const response=await fetch("QVR FINAL.xlsx");if(!response.ok)throw new Error("The original QVR workbook template is missing beside index.html.");
  const wb=XLSX.read(await response.arrayBuffer(),{type:"array",cellStyles:true});const s1=wb.Sheets[wb.SheetNames[0]],s2=wb.Sheets[wb.SheetNames[1]];
  const set=(sh,addr,value)=>{const cell=sh[addr]||{t:"s"};cell.v=value??"";cell.t=typeof value==="number"?"n":"s";delete cell.f;delete cell.w;sh[addr]=cell};
  // Clear existing example/property values while retaining template cells and their formatting.
  [s1,s2].forEach((sh,idx)=>{const range=XLSX.utils.decode_range(sh["!ref"]||"A1");for(let R=idx===0?1:2;R<=range.e.r;R++)for(let C=0;C<=range.e.c;C++){const a=XLSX.utils.encode_cell({r:R,c:C});if(sh[a]){delete sh[a].v;delete sh[a].w;delete sh[a].f;}}});
  let row=1;
  items.forEach((record,index)=>{
   const v=record.valuation||{},buildings=record.buildings||[];
   let lines=(v.lines||[]).slice();if(!lines.length)lines=buildings.map(b=>({description:b.name,tag:"",rca:Number(b.rca)||0,comparable:0,factor:1,count:1}));
   const land=(Number(v.landArea)||0)*(Number(v.landComparable)||0)*(Number(v.landFactor)||1);
   const imp=lines.reduce((sum,l)=>sum+(Number(l.rca)||0)*(Number(l.comparable)||0)*(Number(l.factor)||0)*(Number(l.count)||1),0);
   set(s1,`A${row+1}`,index+1);set(s1,`B${row+1}`,record.qvrCode);set(s1,`E${row+1}`,v.ownerName||"");set(s1,`K${row+1}`,v.zone||"");
   set(s1,`B${row+2}`,"Land Size");set(s1,`C${row+2}`,Number(v.landArea)||0);
   set(s1,`B${row+3}`,"Land Value");set(s1,`C${row+3}`,Number(v.landComparable)||0);set(s1,`H${row+3}`,land);
   let rr=row+4;lines.forEach(l=>{set(s1,`B${rr+1}`,l.description||"Improvement");set(s1,`C${rr+1}`,l.tag||"");set(s1,`D${rr+1}`,Number(l.rca)||0);set(s1,`E${rr+1}`,Number(l.comparable)||0);set(s1,`F${rr+1}`,Number(l.factor)||0);set(s1,`G${rr+1}`,(Number(l.rca)||0)*(Number(l.comparable)||0)*(Number(l.factor)||0)*(Number(l.count)||1));set(s1,`I${rr+1}`,Number(l.count)||1);rr++});
   set(s1,`G${rr+1}`,imp);set(s1,`J${rr+1}`,land+imp);set(s1,`L${rr+1}`,v.landComments||"");
   const rollRow=index+3,desc=buildings.map(b=>b.name).join(" + ")||lines.map(l=>l.description).join(" + ");
   const vals=[index+1,record.qvrCode,v.ownerName||"",v.identificationName||"",v.contactAddress||"",v.phoneNumber||"",v.ward||"",v.zone||"",v.situation||"",v.physicalAddress||"",desc,v.eastings||"",v.northings||"",v.plotNumber||"",Number(v.landArea)||0,land,imp,land+imp,v.landComments||""];
   vals.forEach((value,col)=>set(s2,XLSX.utils.encode_cell({r:rollRow-1,c:col}),value));
   row+=Math.max(7,5+lines.length);
  });
  s1["!ref"]=`A1:L${Math.max(row,2)}`;s2["!ref"]=`A1:S${Math.max(items.length+2,3)}`;
  XLSX.writeFile(wb,"SketchPro_All_QVR_Drafts.xlsx");toast(`Exported ${items.length} saved QVR drafts into one Excel workbook.`);
 }catch(err){console.error(err);toast("Could not export drafts: "+(err.message||"check the template file."))}
}
$("exportAllDraftsExcel").addEventListener("click",exportAllDraftsExcel);

$("exportExcelBtn").addEventListener("click",exportExcel);
function exportPdf(){
 if(!current){toast("Load a QVR record first.");return}captureAll();if(!window.jspdf?.jsPDF){toast("PDF library unavailable. Connect to the internet and retry.");return}
 const {jsPDF}=window.jspdf,doc=new jsPDF({orientation:"portrait",unit:"mm",format:"a4"});let y=16;
 doc.setFontSize(18);doc.text("SKETCHPRO",14,y);doc.setFontSize(10);doc.text("QVR PROPERTY INSPECTION & VALUATION",14,y+6);y+=16;
 doc.setFontSize(13);doc.text("PROPERTY FILE: "+current.qvrCode,14,y);y+=8;
 const v=current.valuation||{};doc.setFontSize(9);
 const details=[["Owner",v.ownerName],["Plot number",v.plotNumber],["Contact",v.contactAddress],["Phone",v.phoneNumber],["Ward / Zone",(v.ward||"")+" / "+(v.zone||"")],["Situation",v.situation],["Physical address",v.physicalAddress]];
 doc.autoTable({startY:y,head:[["Property detail","Entry"]],body:details.map(x=>[x[0],x[1]||""]),theme:"grid",styles:{fontSize:8}});y=doc.lastAutoTable.finalY+8;
 Object.entries(current.checklists||{}).forEach(([type,data])=>{if(y>255){doc.addPage();y=15}doc.setFontSize(12);doc.text(type==="general"?"GENERAL INSPECTION CHECKLIST":"FILLING STATION INSPECTION CHECKLIST",14,y);y+=5;const rows=[];Object.entries(data).forEach(([k,val])=>{if(k==="sections"&&val){Object.entries(val).forEach(([sec,opts])=>Object.entries(opts).forEach(([o,checked])=>{if(checked)rows.push([sec,o,"Selected"])}))}else if(typeof val!=="object"&&val)rows.push([k.replace(/_/g," "),String(val),""]) });doc.autoTable({startY:y,head:[["Section / field","Inspection entry",""]],body:rows.length?rows:[["No entries","",""]],theme:"grid",styles:{fontSize:7}});y=doc.lastAutoTable.finalY+8});
 (current.buildings||[]).forEach((b,i)=>{doc.addPage();doc.setFontSize(13);doc.text(`BUILDING ${i+1}: ${b.name}`,14,15);doc.setFontSize(9);doc.text(`Description: ${b.description||"—"}`,14,22);doc.text(`Main area: ${(b.mainArea||0).toFixed(2)} m²`,14,29);doc.text(`Veranda area: ${(b.verandaArea||0).toFixed(2)} m² · Factor: ${b.verandaFactor??0}`,14,35);doc.text(`Reduced Calculated Area (RCA): ${(b.rca||0).toFixed(2)} m²`,14,41);
 const c=document.createElement("canvas");c.width=1100;c.height=680;const cx=c.getContext("2d");cx.fillStyle="#fff";cx.fillRect(0,0,c.width,c.height);cx.strokeStyle="#102b43";cx.lineWidth=5;(b.elements||[]).forEach(el=>{cx.setLineDash(el.kind==="veranda"?[12,8]:[]);cx.strokeStyle=(el.kind==="veranda"||el.kind==="verandaClosed")?"#c08a25":"#102b43";cx.beginPath();if(el.kind==="semicircle")cx.arc(el.cx,el.cy,el.r,Math.PI,0);else{cx.moveTo(el.x1,el.y1);cx.lineTo(el.x2,el.y2)}cx.stroke();cx.setLineDash([])});doc.addImage(c.toDataURL("image/png"),"PNG",14,50,180,110);doc.autoTable({startY:166,head:[["Element","Dimension","Type"]],body:(b.elements||[]).map((e,j)=>[j+1,e.dimension?e.dimension+" m":"",e.kind]),theme:"grid",styles:{fontSize:8}})});
 const lines=(v.lines||[]).map(l=>[l.description,l.tag,l.rca,l.comparable,l.factor,l.count,(l.rca*l.comparable*l.factor*l.count).toFixed(2)]);if(y>230){doc.addPage();y=15}doc.setFontSize(12);doc.text("VALUATION SUMMARY",14,y);doc.autoTable({startY:y+4,head:[["Description","Tag","RCA","Comparable","Factor","Count","Improvement value"]],body:lines,theme:"grid",styles:{fontSize:7}});doc.save(`SketchPro_${current.qvrCode}_Report.pdf`);toast("PDF report exported.");
}
$("exportPdfBtn").addEventListener("click",exportPdf);
window.addEventListener("beforeinstallprompt",e=>{e.preventDefault();deferredInstall=e;$("installBtn").hidden=false});
$("installBtn").addEventListener("click",async()=>{if(!deferredInstall)return;deferredInstall.prompt();await deferredInstall.userChoice;deferredInstall=null;$("installBtn").hidden=true});
if("serviceWorker" in navigator && location.protocol.startsWith("http"))window.addEventListener("load",()=>navigator.serviceWorker.register("sw.js").catch(console.warn));
getCanvas();updateGates();renderDrafts();
})();