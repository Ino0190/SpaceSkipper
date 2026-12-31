'use strict';
// The public edition groups the same images and meshes by refit so upgraded ships load on demand.
const FarlineAssets=(()=>{
  const packed=document.currentScript.hasAttribute('data-packed');
  const scripts=new Map(),images=Object.create(null),requested=new WeakMap();

  function loadScript(path){
    if(scripts.has(path))return scripts.get(path);
    const pending=new Promise((resolve,reject)=>{
      const script=document.createElement('script');
      script.src=path;
      script.onload=()=>{script.remove();resolve();};
      script.onerror=()=>{
        script.remove();scripts.delete(path);reject(new Error('読み込めませんでした: '+path));
      };
      document.head.append(script);
    });
    scripts.set(path,pending);
    return pending;
  }

  function variant(key){
    const parts=key.split('-');
    if(parts.includes('e'))return parts.includes('b')?'engine-bay':'engine';
    return parts.includes('b')?'bay':'standard';
  }

  function setImage(element,key){
    if(!packed){element.src='assets/fleet/'+key+'.webp';return;}
    requested.set(element,key);
    function show(){
      if(requested.get(element)!==key)return;
      if(!images[key])throw new Error('船の画像が見つかりません: '+key);
      element.src='data:image/webp;base64,'+images[key];
    }
    if(images[key]){show();return;}
    element.removeAttribute('src');
    const view=key.endsWith('-top')?'top':'hero';
    loadScript('assets/fleet/'+variant(key)+'-'+view+'.js').then(show).catch(console.error);
  }

  function mesh(id){
    const name=packed?'pack-'+variant(id):id;
    return loadScript('assets/solids/'+name+'.js').then(()=>{
      const data=FarlineMeshData[id];
      if(!data)throw new Error('立体モデルが見つかりません: '+id);
      return data;
    });
  }

  return {setImage,mesh,addImages(entries){Object.assign(images,entries);}};
})();
