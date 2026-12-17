import {isState,type State} from './commercial.ts';
import {validCep} from './shipping.ts';

// Faixas de distribuição por UF, em prefixos de três dígitos. Referência: Correios, contrato 9912411709, pp. 44–45.
// Só sinalizamos divergências em faixas conhecidas. A faixa não comprova a existência de um logradouro.
const ranges:readonly [number,number,State][]=[
  [10,199,'SP'],[200,289,'RJ'],[290,299,'ES'],[300,399,'MG'],
  [400,489,'BA'],[490,499,'SE'],[500,569,'PE'],[570,579,'AL'],
  [580,589,'PB'],[590,599,'RN'],[600,639,'CE'],[640,649,'PI'],
  [650,659,'MA'],[660,688,'PA'],[689,689,'AP'],[690,692,'AM'],
  [693,693,'RR'],[694,698,'AM'],[699,699,'AC'],[700,727,'DF'],
  [728,729,'GO'],[730,736,'DF'],[737,767,'GO'],[768,769,'RO'],
  [770,779,'TO'],[780,788,'MT'],[790,799,'MS'],[800,879,'PR'],
  [880,899,'SC'],[900,999,'RS'],
];

export type AddressIssue={field:'cep'|'uf';message:string};

export function checkDeliveryAddress(value:unknown,uf:unknown):AddressIssue|null {
  const cep=validCep(value);
  if(!cep) return {field:'cep',message:'Digite um CEP válido de 8 dígitos.'};
  if(!isState(uf)) return {field:'uf',message:'Selecione o estado de entrega.'};
  const prefix=Number(cep.slice(0,3));
  const expected=ranges.find(([from,to])=>prefix>=from&&prefix<=to)?.[2];
  return expected&&expected!==uf?{
    field:'cep',message:'Este CEP pertence a '+expected+', mas o estado selecionado é '+uf+'. Confira o CEP e o estado.',
  }:null;
}
