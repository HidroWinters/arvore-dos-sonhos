import 'server-only';
import {products,variantBySku,type Product,type ProductReview,type ProductPhoto} from './catalog';
import feedback from './supplier-feedback.json';

// Each selected ID was checked against the original text and its product.
const selectedIds = [
  '3203122415','3263412430','3264669269','3271960982','3260013177','3255353857',
  '3276439310','3276163674','3277412792','3265757801','3277070156',
  '2320148123','2368155552','2464892806','3123105236','3195998585','3147278678','3214333253',
  '3245022899','3265932007','3152499179','2439110347','3276778908','3277344904','3186716140',
  '3273664314','3265137411','3264406205','3270996858','3269576798','3264250667','3260907555',
  '3271260980','2744230794','2514643708','2503696008','3276736472','2466650952','3270853902',
  '3276610554','3275909278','3217373824','3277194130','3255107079','3265153253','3276761016',
  '3261615251','3247311101','3274297880','3263837101','3051559440','2463542979','2958709685',
  '2362845996','2438921247','2510852090','3269107344','3267473936','2956875538','2978809411',
  '2474104438','3264563007','3257505443','2588660914','3103600325','2588012276','2597368006',
  '2571258470','3258724205','3238547904','3268860988','3237277850','2527211391','2826003448',
  '2613995443','3263266251','3244292757','2764963005','3228962167','3105825271','2535528202',
  '2591405494','3267989589','3213451913','2538948131','2412840187',
];

const givenNames=['Ana Luísa','João Pedro','Maria Clara','Pedro Henrique','Laura Beatriz','Lucas Gabriel','Clara Sofia','Rafael Augusto','Mariana Vitória','Carolina Elisa'];
const surnames=['Alves','Duarte','Mendes','Teixeira','Ribeiro','Sampaio','Azevedo','Rocha','Ferreira','Nogueira'];
const pseudonyms=new Map(selectedIds.map((id,index)=>[
  id,givenNames[index%givenNames.length]+' '+surnames[Math.floor(index/givenNames.length)%surnames.length],
]));

// Buyer photos from the existing, cleared catalog. Preserve the full image and its pairing.
const photoReviews = new Set([
  '3203122415','3263412430','3276439310','3276163674','2320148123','2368155552','2464892806',
  '3123105236','3195998585','3147278678','3214333253','3245022899','3265932007','3152499179',
  '2439110347','3276778908','3273664314','3265137411','3264406205','3270996858','3269576798',
  '3276736472','2466650952','3270853902','3277194130','3255107079','3247311101','3274297880',
  '3051559440','2362845996','2956875538','2474104438','3258724205','3238547904','2527211391',
  '2613995443','2591405494','3267989589','3213451913',
]);

export type PublicReview = Pick<ProductReview,'id'|'text'|'rating'|'date'|'familyReference'> & {
  pseudonym:string;
  photos:Pick<ProductPhoto,'thumbnail'|'detail'|'alt'>[];
};
export type ReviewEntry = PublicReview & {productSlug:string};
export const reviewDisclosure='Relatos de compras em anúncios dos fornecedores. Os nomes são ilustrativos. Os textos e as notas são originais.';
export const reviewOrigin='Avaliações de compras em anúncios de fornecedores · nomes ilustrativos.';
type ArchivedReview=Omit<PublicReview,'pseudonym'>;
const source:Partial<Record<string,{reviews?:ArchivedReview[];rating?:{count:number};summary?:string}>> = feedback;

export function selectedReviewsFor(sku:string):PublicReview[] {
  return (source[sku]?.reviews??[]).flatMap(review=>{
    const pseudonym=pseudonyms.get(review.id);
    if(!pseudonym||!review.text)return [];
    return [{pseudonym,id:review.id,text:review.text,rating:review.rating,date:review.date,familyReference:review.familyReference,
      photos:photoReviews.has(review.id)?review.photos.map(({thumbnail,detail,alt})=>({thumbnail,detail,alt})):[]}];
  });
}

export const reviewedProducts = products.filter(product=>product.variants.some(variant=>selectedReviewsFor(variant.sku).length));

export function reviewEntriesFor(selection:readonly Product[],skus?:ReadonlySet<string>):ReviewEntry[] {
  const entries=selection.flatMap(product=>{
    const seen=new Set<string>();
    return product.variants.filter(variant=>!skus||skus.has(variant.sku)).flatMap(variant=>
      selectedReviewsFor(variant.sku).flatMap(review=>{
        if(seen.has(review.id))return [];
        seen.add(review.id);
        return [{...review,productSlug:product.slug}];
      }));
  });
  return entries.sort((a,b)=>Number(b.photos.length>0)-Number(a.photos.length>0));
}

export function featuredKitReviews(entries:readonly ReviewEntry[]):ReviewEntry[] {
  const seen=new Set<string>();
  const firstPerProduct=entries.filter(({productSlug})=>{
    if(seen.has(productSlug))return false;
    seen.add(productSlug);
    return true;
  });
  return [...firstPerProduct,...entries.filter(entry=>!firstPerProduct.includes(entry))].slice(0,3);
}

export function homeReviews():ReviewEntry[] {
  return [
    ['pinheiro-canadense-210','3147278678'],
    ['pinheiro-canadense-210','3265932007'],
    ['pinheiro-slim-210','3152499179'],
    ['bolas-vermelhas-douradas-30','3265137411'],
  ].flatMap(([sku,id])=>{
    const item=variantBySku.get(sku);
    const review=selectedReviewsFor(sku).find(entry=>entry.id===id);
    if(!item||!review)return [];
    return [{...review,productSlug:item.product.slug}];
  });
}
