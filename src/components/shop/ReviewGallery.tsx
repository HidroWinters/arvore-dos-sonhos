'use client';

import {useRef,useState} from 'react';
import {Star,X} from '@phosphor-icons/react';
import type {PublicReview,ReviewEntry} from '@/lib/shop/selected-reviews';

const reviewDate = new Intl.DateTimeFormat('pt-BR',{dateStyle:'long',timeZone:'UTC'});

export function ReviewGallery({entries,home=false,headingLevel=home?3:2}:{
  entries:ReviewEntry[];home?:boolean;headingLevel?:2|3;
}) {
  const [zoom,setZoom] = useState<{photo:PublicReview['photos'][number];family?:boolean}>();
  const dialog = useRef<HTMLDialogElement>(null);
  const Name = headingLevel===3?'h3':'h2';
  return <>
    <ul className="buyer-review-grid">
      {entries.map(review=><li key={review.productSlug+':'+review.id} className="review-panel">
        <div className="review-byline">
          <Name>{review.photos.length?'Comprador, com foto':'Comprador'}</Name>
          {review.rating!==undefined&&<span className="review-score" aria-label={`Nota ${review.rating} de 5`}>
            <Star size={15} weight="fill" aria-hidden="true"/> {review.rating}/5
          </span>}
        </div>
        {(!home&&review.date||review.familyReference)&&<div className="review-meta">
          {!home&&review.date&&<time dateTime={review.date}>{reviewDate.format(new Date(review.date))}</time>}
          {review.familyReference&&<span>Referência da família</span>}
        </div>}
        {review.text&&<blockquote>{review.text}</blockquote>}
        {review.photos.length>0&&<div className="shop-photo-options review-photo-options" role="group" aria-label="Fotos desta avaliação">
          {review.photos.map((photo,index)=><button key={photo.thumbnail} type="button"
            aria-label={`Ampliar foto de comprador ${index+1}`} onClick={()=>{
              setZoom({photo,family:review.familyReference});
              dialog.current?.showModal();
            }}>
            <img src={photo.thumbnail} alt={photo.alt} width={96} height={96} loading="lazy" decoding="async"/>
          </button>)}
        </div>}
      </li>)}
    </ul>
    <dialog className="shop-dialog" ref={dialog} aria-label="Foto de comprador ampliada"
      onClose={()=>setZoom(undefined)} onClick={event=>{if(event.currentTarget===event.target)event.currentTarget.close()}}>
      <div><button type="button" className="shop-icon-close" aria-label="Fechar imagem" onClick={()=>dialog.current?.close()}><X size={23}/></button>
        {zoom&&<><img src={zoom.photo.detail} alt={zoom.photo.alt}/>
          <p>Foto de comprador{zoom.family&&' · Referência da família'}</p></>}
      </div>
    </dialog>
  </>;
}
