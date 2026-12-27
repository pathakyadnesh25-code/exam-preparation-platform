(()=>{"use strict";
const params=new URLSearchParams(location.search),chapterId=params.get("chapter"),examSlug=params.get("exam")||"jee-main",subjectId=params.get("subject")||"",subjectName=params.get("subjectName")||"",resource=document.querySelector("[data-resource]")?.dataset.resource;
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const config={
 notes:{table:"chapter_notes",title:"Chapter Notes",eyebrow:"05 · STUDY NOTES",empty:"No published notes are available for this chapter yet.",intro:"Read structured chapter notes and use them for focused revision.",fields:"id,title,content_text,display_order"},
 concepts:{table:"chapter_concepts",title:"Concept Explanations",eyebrow:"06 · CONCEPT LEARNING",empty:"No published concept explanations are available for this chapter yet.",intro:"Understand the chapter step by step, from fundamentals to important ideas.",fields:"id,title,short_description,content_text,display_order"},
 examples:{table:"solved_examples",title:"Solved Examples",eyebrow:"07 · WORKED EXAMPLES",empty:"No published solved examples are available for this chapter yet.",intro:"Study fully worked problems and follow each solution step.",fields:"id,title,problem_text,solution_steps,final_answer,difficulty,display_order"},
 videos:{table:"video_lessons",title:"Video Lessons",eyebrow:"08 · VIDEO CLASSROOM",empty:"No published video lessons are available for this chapter yet.",intro:"Watch chapter-focused lessons and learn visually.",fields:"id,title,description,video_url,duration_seconds,display_order"}
};
const cfg=config[resource],heading=document.querySelector("#resourceTitle"),sub=document.querySelector("#resourceIntro"),eyebrow=document.querySelector("#resourceEyebrow"),list=document.querySelector("#resourceList"),status=document.querySelector("#resourceStatus"),back=document.querySelector("#resourceBack");
if(!cfg||!chapterId){if(heading)heading.textContent="Chapter resource unavailable";if(status)status.textContent="Open this page from a selected chapter so its content can be loaded.";if(list)list.innerHTML='<div class="empty-state">A chapter selection is required.</div>';return;}
heading.textContent=cfg.title;eyebrow.textContent=cfg.eyebrow;sub.textContent=cfg.intro;back.href="chapter.html?exam="+encodeURIComponent(examSlug)+"&subject="+encodeURIComponent(subjectId)+"&chapter="+encodeURIComponent(chapterId);
const formatDuration=n=>{const s=Number(n);if(!Number.isFinite(s)||s<=0)return"";return Math.floor(s/60)+" min"+(s%60?" "+s%60+" sec":"");};
function videoLink(raw){try{const u=new URL(raw);if(!["https:","http:"].includes(u.protocol))return null;return u.href;}catch{return null;}}
function render(row){
 if(resource==="videos"){const url=videoLink(row.video_url);return '<article class="app-panel learning-card"><span class="pill">VIDEO LESSON</span><h2>'+esc(row.title)+'</h2><p class="app-subtitle">'+esc(row.description||"")+'</p><div class="learning-meta">'+esc(formatDuration(row.duration_seconds))+'</div>'+(url?'<a class="button button-primary" href="'+esc(url)+'" target="_blank" rel="noopener noreferrer">Watch lesson ↗</a>':'<p class="app-status">Video link is invalid. Please contact the content team.</p>')+'</article>';}
 if(resource==="examples")return '<article class="app-panel learning-card"><span class="pill">'+esc(row.difficulty||"SOLVED EXAMPLE")+'</span><h2>'+esc(row.title)+'</h2><h3>Problem</h3><div class="learning-content">'+esc(row.problem_text)+'</div><h3>Step-by-step solution</h3><div class="learning-content">'+esc(row.solution_steps)+'</div>'+(row.final_answer?'<div class="answer-box"><b>Final answer</b><div class="learning-content">'+esc(row.final_answer)+'</div></div>':'')+'</article>';
 return '<article class="app-panel learning-card"><span class="pill">'+(resource==="notes"?"CHAPTER NOTES":"CORE CONCEPT")+'</span><h2>'+esc(row.title)+'</h2>'+(row.short_description?'<p class="app-subtitle">'+esc(row.short_description)+'</p>':'')+'<div class="learning-content">'+esc(row.content_text)+'</div></article>';
}
(async()=>{try{
 const {data:chapter,error:ce}=await db.from("chapters").select("id,name,subject_id").eq("id",chapterId).eq("is_active",true).single();if(ce)throw ce;
 const {data:subject,error:se}=await db.from("subjects").select("name,exam_id").eq("id",chapter.subject_id).single();if(se)throw se;
 const {data:exam,error:ee}=await db.from("exams").select("name").eq("id",subject.exam_id).single();if(ee)throw ee;
 heading.textContent=chapter.name+" · "+cfg.title;sub.textContent=exam.name+" · "+subject.name+" · "+cfg.intro;
 const {data,error}=await db.from(cfg.table).select(cfg.fields).eq("chapter_id",chapterId).eq("is_published",true).order("display_order",{ascending:true}).limit(100);if(error)throw error;
 list.innerHTML=data?.length?data.map(render).join(""):'<div class="empty-state">'+esc(cfg.empty)+'</div>';
 status.textContent=(data?.length||0)+" published item(s).";
 }catch(e){list.innerHTML='<div class="empty-state">Unable to load this chapter resource.</div>';status.textContent=e.message;}})();
})();