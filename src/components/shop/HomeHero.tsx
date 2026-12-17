'use client';

import Link from 'next/link';
import {ArrowDown,ArrowRight} from '@phosphor-icons/react';
import {useEffect,useRef} from 'react';

const firstFrame = 1;
const lastFrame = 52;
const framesPerSheet = 6;
const assemblyEnd = .9;
const smoothingMs = 65;
const portraitMedia = '(max-width: 560px), (max-width: 820px) and (orientation: portrait)';
const reducedMedia = '(prefers-reduced-motion: reduce)';
const sizes = {
  wide:{preview:[240,135],detail:[1280,720]},
  portrait:{preview:[160,180],detail:[640,720]},
} as const;
type Orientation = keyof typeof sizes;
type SourceFrame = {
  image:HTMLImageElement;
  x:number;
  y:number;
  width:number;
  height:number;
};
const finalFramePath = (orientation:Orientation) =>
  '/images/tree-assembly-v3/' + orientation + '/052.webp';
const sheetPath = (orientation:Orientation,name:string) =>
  (name==='preview'?'/images/tree-motion-lite/':'/images/tree-motion-v1/') + orientation + '/' + name + '.webp';
const posterPath = (orientation:Orientation,frame:number) =>
  '/images/tree-motion-lite/'+orientation+'/'+(frame===lastFrame?'pronta':'abertura')+'.webp';

function Poster({staticOnly=false}:{staticOnly?:boolean}) {
  const frame = staticOnly ? lastFrame : firstFrame;
  return <picture className="home-hero-poster">
    {!staticOnly && <>
      <source media={'(prefers-reduced-motion: reduce) and (max-width: 560px), (prefers-reduced-motion: reduce) and (max-width: 820px) and (orientation: portrait)'} srcSet={posterPath('portrait',lastFrame)}/>
      <source media={reducedMedia} srcSet={posterPath('wide',lastFrame)}/>
    </>}
    <source media={portraitMedia} srcSet={posterPath('portrait',frame)}/>
    <img src={posterPath('wide',frame)} width={1920} height={1080} alt="" fetchPriority="high"/>
  </picture>;
}

export function HomeHero() {
  const section = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const surface = useRef<HTMLCanvasElement>(null);

  useEffect(()=>{
    const root = section.current;
    const pin = stage.current;
    const canvas = surface.current;
    const context = canvas?.getContext('2d');
    if(!root || !pin || !canvas || !context) return;

    const media = window.matchMedia(portraitMedia);
    const reduced = window.matchMedia(reducedMedia);
    const images = new Map<string,HTMLImageElement>();
    const pending = new Map<string,HTMLImageElement>();
    const failed = new Set<string>();
    let orientation:Orientation = media.matches ? 'portrait' : 'wide';
    let started = false;
    let scheduled = 0;
    let progress:number|undefined;
    let previousTick = 0;
    let direction = 1;
    let layoutDirty = true;
    let layout = {top:0,height:0,travel:0,width:0,canvasHeight:0};
    let drawnKey = '';

    function schedule() {
      if(started && !scheduled && !reduced.matches) scheduled = requestAnimationFrame(update);
    }

    function onScroll() {
      if(!root || !pin || reduced.matches)return;
      if(!started) {
        const scrolled = -root.getBoundingClientRect().top;
        if(scrolled<12 || scrolled>root.offsetHeight-pin.offsetHeight)return;
        started = true;
      }
      schedule();
    }

    function load(path:string,priority:'high'|'auto' = 'auto') {
      if(images.has(path) || failed.has(path) || pending.has(path) || pending.size>=2) return;
      const image = new Image();
      image.fetchPriority = priority;
      pending.set(path,image);
      image.src = path;
      image.decode().then(()=>{
        if(pending.get(path)===image) images.set(path,image);
      },()=>{
        if(pending.get(path)===image) failed.add(path);
      }).finally(()=>{
        if(pending.get(path)!==image) return;
        pending.delete(path);
        schedule();
      });
    }

    function getFrame(frame:number):SourceFrame|undefined {
      if(frame===lastFrame) {
        const still = images.get(finalFramePath(orientation));
        if(still) return {image:still,x:0,y:0,width:still.naturalWidth,height:still.naturalHeight};
      }
      const index = frame-firstFrame;
      const path = sheetPath(orientation,'detail-'+Math.floor(index/framesPerSheet));
      const detailed = images.get(path);
      const image = detailed ?? images.get(sheetPath(orientation,'preview'));
      if(!image) return;
      if(detailed) {
        images.delete(path);
        images.set(path,image);
      }
      const [width,height] = sizes[orientation][detailed?'detail':'preview'];
      const columns = detailed ? 2 : 8;
      const tile = detailed ? index%framesPerSheet : index;
      return {image,x:(tile%columns)*width,y:Math.floor(tile/columns)*height,width,height};
    }

    function drawFrame(ctx:CanvasRenderingContext2D,source:SourceFrame,width:number,height:number) {
      const scale = orientation==='portrait'
        ? Math.min(width/source.width,height/source.height)
        : height/source.height;
      const imageWidth = source.width*scale;
      const imageHeight = source.height*scale;
      ctx.drawImage(source.image,source.x,source.y,source.width,source.height,
        (width-imageWidth)/(orientation==='portrait'?2:1),(height-imageHeight)/2,imageWidth,imageHeight);
    }

    function update(now:number) {
      scheduled = 0;
      if(!root || !pin || !canvas || !context || reduced.matches) return;
      const scroll = window.scrollY;
      if(layoutDirty) {
        const box = root.getBoundingClientRect();
        const art = canvas.getBoundingClientRect();
        layout = {
          top:box.top+scroll,height:box.height,travel:box.height-pin.offsetHeight,
          width:art.width,canvasHeight:art.height,
        };
        layoutDirty = false;
      }
      const relative = scroll-layout.top;
      if(relative>=layout.height || relative<=-window.innerHeight) {
        progress = relative>=layout.height ? 1 : 0;
        previousTick = 0;
        return;
      }

      const target = layout.travel>0 ? Math.max(0,Math.min(1,relative/(layout.travel*assemblyEnd))) : 0;
      const elapsed = previousTick ? Math.max(1,Math.min(50,now-previousTick)) : 16;
      previousTick = now;
      if(progress===undefined || Math.abs(target-progress)<.13/(lastFrame-firstFrame)) {
        progress = target;
      } else {
        direction = target>progress ? 1 : -1;
        progress += (target-progress)*(1-Math.exp(-elapsed/smoothingMs));
        schedule();
      }
      root.style.setProperty('--assembly-progress',progress.toFixed(3));

      const position = firstFrame+progress*(lastFrame-firstFrame);
      const targetFrame = firstFrame+target*(lastFrame-firstFrame);
      const preview = sheetPath(orientation,'preview');
      load(preview,'high');
      const currentSheet = Math.floor((position-firstFrame)/framesPerSheet);
      const targetSheet = Math.floor((targetFrame-firstFrame)/framesPerSheet);
      const finalSheet = Math.floor((lastFrame-firstFrame)/framesPerSheet);
      if(images.has(preview)||failed.has(preview)) {
        if(target>.94) load(finalFramePath(orientation));
        for(const index of new Set([currentSheet,targetSheet,currentSheet+direction])) {
          if(index>=0 && index<=finalSheet) load(sheetPath(orientation,'detail-'+index));
        }
      }

      const detailPaths = [...images.keys()].filter(path=>path.includes('/detail-'));
      for(const path of detailPaths.slice(0,-4)) images.delete(path);

      if(progress===0) {
        delete canvas.dataset.frame;
        drawnKey = '';
        return;
      }

      const moving = progress!==target;
      const lower = moving ? Math.floor(position) : Math.round(position);
      const upper = Math.min(lastFrame,lower+1);
      const left = getFrame(lower);
      const right = getFrame(upper);
      const primary = left ?? right;
      if(!primary || !layout.width || !layout.canvasHeight) return;

      const ratio = Math.min(window.devicePixelRatio||1,1.4,Math.sqrt(1_200_000/(layout.width*layout.canvasHeight)));
      const width = Math.max(1,Math.round(layout.width*ratio));
      const height = Math.max(1,Math.round(layout.canvasHeight*ratio));
      const mix = moving && right && left && lower!==upper ? Math.floor((position-lower)*8)/8 : 0;
      const key = [primary.image.src,primary.x,primary.y,mix?right?.image.src:'',mix,width,height].join('|');
      if(key===drawnKey) return;

      if(canvas.width!==width) canvas.width=width;
      if(canvas.height!==height) canvas.height=height;
      context.imageSmoothingQuality = 'low';
      context.clearRect(0,0,width,height);
      drawFrame(context,primary,width,height);
      if(mix && right) {
        context.globalAlpha = mix;
        drawFrame(context,right,width,height);
        context.globalAlpha = 1;
      }
      drawnKey = key;
      canvas.dataset.frame = String(left ? lower : upper);
    }

    function resize() {
      layoutDirty = true;
      schedule();
    }

    function reset() {
      if(!root || !canvas) return;
      orientation = media.matches ? 'portrait' : 'wide';
      images.clear();
      failed.clear();
      progress = undefined;
      previousTick = 0;
      direction = 1;
      drawnKey = '';
      delete canvas.dataset.frame;
      if(reduced.matches) delete root.dataset.scroll;
      else root.dataset.scroll = 'true';
      resize();
    }

    const observer = new ResizeObserver(resize);
    observer.observe(root);
    observer.observe(pin);
    observer.observe(canvas);
    window.addEventListener('scroll',onScroll,{passive:true});
    window.addEventListener('resize',resize);
    reduced.addEventListener('change',reset);
    media.addEventListener('change',reset);
    reset();

    return ()=>{
      cancelAnimationFrame(scheduled);
      pending.clear();
      observer.disconnect();
      window.removeEventListener('scroll',onScroll);
      window.removeEventListener('resize',resize);
      reduced.removeEventListener('change',reset);
      media.removeEventListener('change',reset);
      delete root.dataset.scroll;
      delete canvas.dataset.frame;
    };
  },[]);

  return <section className="home-hero" ref={section} aria-labelledby="home-hero-title" data-enter>
    <div className="home-hero-stage" ref={stage}>
      <div className="home-hero-copy">
        <p className="home-hero-eyebrow">Coleção de Natal</p>
        <h1 id="home-hero-title">Árvores de Natal.<br/><span>Do seu jeito.</span></h1>
        <p className="home-hero-description">Escolha um kit com árvore, enfeites e luzes para montar em casa.</p>
        <div className="home-hero-actions">
          <Link className="shop-btn home-hero-primary" href="/arvores-prontas" prefetch={false}>Ver kits para montar <ArrowRight size={17}/></Link>
          <Link className="shop-btn home-hero-secondary" href="/builder" prefetch={false}>Montar minha árvore</Link>
        </div>
        <a className="home-hero-skip" href="#home-trees"><ArrowDown size={14}/> Ver árvores avulsas</a>
      </div>
      <div className="home-hero-media" aria-hidden="true">
        <div className="home-hero-art">
          <Poster/>
          <noscript>
            <style>{'.home-hero-art > .home-hero-poster { display:none; }'}</style>
            <Poster staticOnly/>
          </noscript>
          <canvas ref={surface}/>
        </div>
      </div>
      <div className="home-hero-progress" aria-hidden="true"><span/></div>
    </div>
  </section>;
}
