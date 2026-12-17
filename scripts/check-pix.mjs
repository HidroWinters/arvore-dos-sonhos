import {checkTichuConnection} from '../src/lib/shop/tichupay.ts';

const result=await checkTichuConnection(process.env.TICHUPAY_API_KEY);
const messages={
  connected:'A TichuPay aceitou a chave. O teste é de leitura. Webhook, cobrança e confirmação precisam de validação no ambiente de produção.',
  missing:'Cadastre TICHUPAY_API_KEY no ambiente do servidor antes de testar.',
  invalid:'A TichuPay recusou a chave cadastrada.',
  unavailable:'O teste de conexão não recebeu a resposta esperada da TichuPay.',
};
console.log(messages[result]);
if(result!=='connected') process.exitCode=1;
