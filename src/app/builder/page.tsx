
import ChristmasStudio from '@/components/builder/ChristmasStudio';
import {initial,type Creation} from '@/components/builder/catalog';
import {categories,selectVariant,variantBySku,type Category} from '@/lib/shop/catalog';
import {readyTreeGroupId,readyTrees,resolveReadyTree} from '@/lib/shop/ready-trees';
import {storefront} from '@/lib/shop/commercial-http';
import {availableHolidayKits} from '@/lib/shop/holiday-storefront';

export const metadata = {title:'Monte sua árvore em 3D'};
type Query = {look?:string;sku?:string;group?:string;saved?:string;modo?:string;avulso?:string};
export default async function Page({searchParams}:{searchParams:Promise<Query>}) {
  const {look,sku,group,saved,modo,avulso} = await searchParams;
  const {closed}=storefront();
  const entry = sku ? variantBySku.get(sku) : undefined;
  const guided = modo==='enfeitar'&&entry?.variant.asset?.startsWith('tree:')===true&&!group&&!saved;
  const fromBagSku = guided&&avulso==='1'?entry?.variant.sku:undefined;
  let creation:Creation = {...initial,tree:'classic',height:150,treeSku:'pinheiro-verde-150',decorations:[],star:null,lights:[]};
  let category:Category = categories[0].id;
  const preset = !sku&&!group&&!saved ? readyTrees.find(item=>item.slug===look) : undefined;
  const eligibleHolidayKits=preset||group?.startsWith('pronta-')?await availableHolidayKits():[];
  const readyTree = preset ? resolveReadyTree(preset) : null;
  if(preset&&readyTree) {
    return <ChristmasStudio key={preset.slug} seed={readyTree.creation} startCategory="baubles"
      presetId={readyTreeGroupId(preset.slug)} closed={closed} eligibleHolidayKits={eligibleHolidayKits}/>;
  }
  if (!guided&&(look==='classico' || look==='neve')) {
    const pieces = look==='neve'
      ? ['pinheiro-nevado-150','bolas-prata-6','bolas-prata-6','pisca-branco-frio-usb']
      : ['lacos-dourados-12','pisca-branco-frio-usb'];
    for(const id of pieces){
      const entry=variantBySku.get(id);
      if(entry) creation=selectVariant(creation,entry.variant)??creation;
    }
    category='baubles';
  }
  if (entry?.variant.asset) {
    const {variant,product} = entry;
    category = guided?'baubles':product.category;
    creation = selectVariant(creation,variant) ?? creation;
  }
  return <ChristmasStudio key={JSON.stringify([look,sku,group,saved,guided,fromBagSku])} seed={creation} startCategory={category}
    groupId={group} savedId={saved} guided={guided} fromBagSku={fromBagSku} closed={closed} eligibleHolidayKits={eligibleHolidayKits}/>;
}

