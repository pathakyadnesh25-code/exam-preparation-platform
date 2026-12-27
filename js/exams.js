(() => {
"use strict";
const exams=[{"category":"Engineering Entrance","slug":"jee-main","name":"JEE Main"},{"category":"Engineering Entrance","slug":"jee-advanced","name":"JEE Advanced"},{"category":"Medical Entrance","slug":"neet","name":"NEET UG"},{"category":"Maharashtra CET","slug":"mht-cet","name":"MHT-CET PCM"},{"category":"Maharashtra CET","slug":"mht-cet-biology","name":"MHT-CET PCB"}];
const root=document.getElementById("examGroups"),search=document.getElementById("examSearch"),category=document.getElementById("categoryFilter"),status=document.getElementById("catalogueStatus");
function esc(s){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
function render(){
 const term=search.value.trim().toLowerCase(),cat=category.value;
 const filtered=exams.filter(e=>(!cat||e.category===cat)&&(!term||(e.name+" "+e.category).toLowerCase().includes(term)));
 const cats=[...new Set(filtered.map(e=>e.category))];
 root.innerHTML=cats.length?cats.map(group=>'<section class="exam-category"><div class="exam-category-heading"><span class="eyebrow">'+esc(group.toUpperCase())+'</span><span class="exam-count">'+filtered.filter(e=>e.category===group).length+' EXAMS</span></div><div class="exam-card-grid">'+filtered.filter(e=>e.category===group).map(e=>'<article class="exam-card"><div class="exam-card-mark">'+esc(e.name.split(/\s+/).slice(0,2).map(w=>w[0]).join("").toUpperCase())+'</div><div class="exam-card-main"><h3>'+esc(e.name)+'</h3><span>'+esc(e.category)+'</span></div><div class="exam-card-actions"><a href="pyqs.html?exam='+encodeURIComponent(e.slug)+'&view=papers">Papers ↗</a><a href="chapters.html?exam='+encodeURIComponent(e.slug)+'">Chapters ↗</a></div></article>').join("")+'</div></section>').join(""):'<div class="empty-state">No examinations match your search. Try another name or category.</div>';
 status.textContent=filtered.length+" examinations listed · "+cats.length+" categories";
}
search.addEventListener("input",render);category.addEventListener("change",render);
if(window.db){db.from("exams").select("slug,name,category").eq("is_active",true).then(({data,error})=>{if(!error&&data?.length){const known=new Map(exams.map(e=>[e.slug,e]));data.forEach(row=>{const existing=known.get(row.slug);if(existing){existing.name=row.name;existing.category=row.category||existing.category;}});render();}else render();});}else render();
})();