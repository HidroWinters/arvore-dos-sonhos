# Publicação e operação da Árvore dos Sonhos

## Supabase

Crie um projeto para a loja. Aplique os arquivos de `supabase/migrations/` em ordem pelo SQL Editor, uma vez por projeto, ou use a CLI do Supabase com o projeto remoto vinculado e execute `supabase db push`. A migração mais recente é `202612090001_manual_tracking.sql`.

Em **Authentication → Users**, crie a conta do lojista. No SQL Editor do projeto, substitua o UUID de exemplo pelo UUID dessa conta.

```sql
insert into public.admin_members (user_id)
values ('00000000-0000-0000-0000-000000000000')
on conflict do nothing;
```

Use a URL, a chave pública e a chave `service_role` do Supabase nas variáveis da Netlify. O painel abre em `/admin/pedidos`.

## Atualizar o site que já está no ar

Este é um projeto Next.js. Arrastar o ZIP ou a pasta para a tela da Netlify não funciona, porque o site precisa ser compilado. As variáveis já cadastradas na Netlify continuam valendo.

1. Guarde uma cópia da pasta do código que está no ar.
2. Baixe o ZIP, extraia em um caminho curto, como `C:\loja`, e abra o terminal na pasta do `package.json`.
3. Com Node.js 24, rode um comando por vez:

```powershell
npm ci
npx netlify-cli login
npx netlify-cli link
npx netlify-cli deploy --context deploy-preview
npx netlify-cli deploy --prod --context production
```

Em `link`, escolha o site que já existe. O quarto comando gera um endereço de teste: confira as páginas antes de rodar o último. Nesse endereço o checkout pode aparecer fechado, porque as variáveis de produção não valem ali. Se o site estiver ligado ao GitHub na Netlify, basta juntar as mudanças na `main`.

Se algo sair errado, abra **Deploys** na Netlify, escolha a publicação anterior e clique em **Publish deploy**.

O pixel da Meta já está no código, em `metaPixelId`, em `src/lib/shop/campaign.ts`. Ele só funciona com `ARVORE_COMMERCE_MODE=live`.

## Netlify Free

O plano gratuito da Netlify permite o piloto comercial e pausa o site se a cota mensal acabar. Acompanhe o consumo no painel da Netlify antes de iniciar campanhas. [Uso comercial](https://www.netlify.com/platform/) · [Cotas da Netlify](https://www.netlify.com/pricing/)

Quando for publicar, extraia o ZIP, abra um terminal na pasta do `package.json` e use Node.js 24.

```powershell
npx netlify-cli login
npx netlify-cli sites:create
npx netlify-cli deploy --prod --context production
```

Se o projeto já existir na sua conta, vincule-o com `npx netlify-cli link` no lugar de `sites:create`. O adaptador Next.js empacota as páginas e as funções do servidor. Use a URL HTTPS do projeto em `*.netlify.app` como origem principal. [Next.js na Netlify](https://docs.netlify.com/build/frameworks/framework-setup-guides/nextjs/overview/) · [Netlify CLI](https://docs.netlify.com/api-and-cli-guides/cli-guides/get-started-with-cli/)

Em **Project configuration → Environment variables**, cadastre as variáveis de produção de `.env.example`. Mantenha as chaves privadas fora do código e de arquivos de deploy.

1. Informe as três configurações do Supabase. Use a URL HTTPS principal em `ARVORE_SITE_URL`. Gere `ARVORE_COMMERCE_SECRET` com ao menos 32 caracteres aleatórios e preserve o valor entre deploys para manter os códigos de acompanhamento.
2. Na TichuPay, gere uma chave substituta para qualquer chave compartilhada fora do painel e revogue a anterior. Configure `TICHUPAY_API_KEY` e `TICHUPAY_WEBHOOK_SECRET` em **Production**. Cadastre o evento assinado `payment.confirmed` no endereço da loja seguido de `/api/webhooks/tichupay`. [Webhook da TichuPay](https://tichupay.com/docs/webhook-payment)
3. Defina `ARVORE_COMMERCE_MODE=live` e `ARVORE_COMMERCE_PILOT=1` em **Production** e publique novamente. Entre em `/admin/pedidos` e use **Configurações → Abrir checkout do piloto**. O piloto permite verificar o Pix antes de cadastrar os dados do vendedor. As variáveis `ARVORE_DEMO_ADMIN_PASSWORD` e `ARVORE_DEMO_DB` pertencem à prévia local.
4. Para compartilhar o rastreio pelo atendimento, configure `ARVORE_TRACKING_DELIVERY=manual`. A confirmação do Pix mostra o código e o botão para copiar o link. Pedidos criados nesse modo ficam fora da fila automática.
5. Para envio automático, use `RESEND_API_KEY` e `ARVORE_MAIL_FROM` com um domínio verificado no Resend e deixe `ARVORE_TRACKING_DELIVERY` ausente. `ARVORE_ORDER_EMAIL` recebe os avisos de pedidos pagos e, por padrão, usa o e-mail de atendimento. Confirme a entrega das mensagens antes da abertura. [Domínios verificados no Resend](https://resend.com/docs/dashboard/domains/introduction)
6. Após validar um pedido real no piloto, cadastre os dados do vendedor, atendimento, devolução e privacidade. Confira as páginas públicas e remova `ARVORE_COMMERCE_PILOT` antes de publicar o checkout ao público.

Antes de enviar tráfego, confira preço, estoque e dados comerciais e valide um pedido real autorizado, do QR ao rastreio.

No painel de pedidos, abra **Configurações → Pix na TichuPay → Testar conexão**. O teste verifica a autenticação em uma consulta de leitura e informa se o segredo do webhook está cadastrado. Para verificar a chave em um ambiente local já configurado, execute `npm run check:pix`. Os dois caminhos exibem somente o resultado da conexão.

No detalhe de um pedido pendente, **Atualizar pagamento** consulta a TichuPay pela referência exibida. Compare essa referência com a registrada no painel do gateway se precisar investigar um pagamento. A liberação do despacho depende da confirmação conciliada.

Em **Pedidos → Verificar pendências**, o painel consulta até dez tentativas e, quando o envio automático está ativo, processa os e-mails prontos na fila. Pagamentos que exigirem conferência aparecem no painel. No fluxo manual, o botão **Copiar link de acompanhamento** e o e-mail do comprador ficam no pedido pago.

[Deploy na Netlify](https://docs.netlify.com/api-and-cli-guides/cli-guides/get-started-with-cli/) · [TichuPay](https://tichupay.com/docs) · [Resend](https://resend.com/docs/dashboard/emails/idempotency-keys)

## Compra e despacho

- Na prévia local, o **QR de teste · sem valor de pagamento** contém o mesmo texto `SIMULACAO-…` do campo **Pix copia e cola**. Use **Simular pagamento aprovado** para ensaiar a confirmação e abrir o rastreio. No ambiente comercial, o checkout exibe o QR fornecido pela TichuPay ou indica o Pix copia e cola quando o gateway retorna apenas o código.

- Anúncios podem apontar diretamente para uma ficha, por exemplo `/arvores-prontas/natal-classico`. **Comprar agora** segue com aquele kit. **Adicionar à sacola** permite comprar junto com outros itens.
- O cliente informa o endereço antes de gerar o Pix. O CEP completa rua, bairro, cidade e estado pelo ViaCEP; se a consulta falhar, o preenchimento é manual. A oferta de dois kits fica em `pairPrices`, em `src/lib/shop/promotions.ts`, e respeita o limite de R$ 100 por Pix. A loja cruza o prefixo do CEP com a UF para apontar divergências claras e mostra rua, número, complemento, bairro, cidade, UF e CEP na revisão. O padrão é grátis em até 5 dias corridos após a confirmação do Pix. O expresso leva até 3 dias corridos e é grátis nos kits prontos elegíveis.
- Uma falha temporária do Pix mantém a mesma tentativa disponível para recuperação. A loja libera outra cobrança após confirmar o vencimento ou cancelamento da anterior, ou após uma consulta autenticada sem cobrança localizada depois do prazo e do intervalo de segurança.
- O aviso **Chega antes do Natal** vale para pagamentos confirmados até **19/12/2026 no padrão** ou **21/12/2026 no expresso**. As vendas continuam até **25/12/2026**. Todos os limites encerram às **23h59**, no horário de Brasília. O vencimento dos Pix é limitado para respeitar a data mostrada. Depois do encerramento, mantenha o domínio e os serviços ativos para a conciliação, os e-mails e o rastreio.
- Abra o pedido pago no painel e registre cada volume com itens, transportadora, código e previsão atual. No fluxo manual, copie o link de acompanhamento e compartilhe pelo e-mail de atendimento. A página de rastreio exibe o prazo aceito na compra e a previsão atual de cada volume.
- Se um e-mail ficar com **Requer atenção**, confira a entrega no painel do Resend. O painel da loja permite repetir o envio enquanto a chave de idempotência ainda vale. A documentação pública do gateway não especifica sandbox. Use o modo local para simular e valide separadamente a conexão real em ambiente autorizado.
