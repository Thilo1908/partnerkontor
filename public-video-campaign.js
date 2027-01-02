(function(){ "use strict";
  const host=document.getElementById("pk-public-video-campaign");
  if(!host||!window.__pkUnifiedSupabase)return;
  const client=window.__pkUnifiedSupabase;
  const today=new Date().toISOString().slice(0,10);
  client.from("advertising_video_campaigns")
    .select("id,name,video_url,storage_path,placement,start_date,end_date,muted,loop,status")
    .eq("status","Freigegeben")
    .ilike("placement","startseite")
    .order("created_at",{ascending:false})
    .limit(1)
    .then(async function(result){
      if(result.error)throw result.error;
      const item=(result.data||[]).find(function(candidate){return (!candidate.start_date||candidate.start_date<=today)&&(!candidate.end_date||candidate.end_date>=today)});
      if(!item){host.hidden=true;return}
      let source=item.video_url||"";
      if(item.storage_path){
        const signed=await client.storage.from("pk-advertising-videos").createSignedUrl(item.storage_path,900);
        if(signed.error)throw signed.error;
        source=signed.data.signedUrl;
      }
      const url=new URL(source,location.href);
      if(!["https:","http:"].includes(url.protocol))throw new Error("Ungültige Videoquelle");
      host.replaceChildren();
      const card=document.createElement("section");card.className="pk-public-video-card";
      const heading=document.createElement("h2");heading.textContent=item.name||"PARTNERKONTOR – Werbevideo";
      const video=document.createElement("video");video.src=url.href;video.controls=true;video.playsInline=true;video.preload="metadata";video.muted=item.muted!==false;video.loop=!!item.loop;video.style.cssText="display:block;width:100%;max-height:460px;object-fit:contain;background:#102b43;border-radius:10px";
      card.append(heading,video);host.append(card);host.hidden=false;
    }).catch(function(error){console.warn("PARTNERKONTOR Werbevideo:",error);host.hidden=true});
})();