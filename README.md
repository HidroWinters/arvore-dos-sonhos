# Árvore dos Sonhos

Loja Next.js com árvores prontas, personalizador 3D, compra direta por Pix e rastreio de pedidos.

Para publicar na Netlify, siga o [guia de operação comercial](docs/OPERACAO-COMERCIAL.md). A pasta de `package.json` e `netlify.toml` é a raiz do projeto.

## Rodar localmente

Use Node.js 24. No PowerShell:

```powershell
npm ci
$env:ARVORE_COMMERCE_MODE = 'preview'
npm run dev -- --hostname 127.0.0.1 --port 3013
```

O modo local permite ensaiar o Pix e os envios sem enviar e-mails nem criar cobranças. Para fazer login no painel, defina `ARVORE_DEMO_ADMIN_PASSWORD` em um arquivo local `.env.local`.

```powershell
npm run typecheck
npm test
npm run build
```

As imagens e modelos estão em `public/`. Consulte as [origens dos assets](docs/ASSETS.md) e os [créditos dos modelos](public/models/CREDITS.md).
