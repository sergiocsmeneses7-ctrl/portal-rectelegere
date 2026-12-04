# Portal Recte Legere (`rectelegere.com`)

Pasta estática pronta para publicação em um repositório GitHub próprio e projeto dedicado na Vercel para o domínio principal <https://rectelegere.com>.

## Conteúdo
- `index.html` — Página inicial do portal **Recte Legere** seguindo `os-lusiadas/ORIENTACAO-GRAFICA-SITE.md`, com links para:
  - <https://lusiadas.rectelegere.com/> (*Os Lusíadas*)
  - <https://hamlet.rectelegere.com/> (*Hamlet*)
  - <https://lusiadas.rectelegere.com/sergio-meneses.html> (*Sobre o idealizador*)
  - <https://lusiadas.rectelegere.com/apoie.html> (*Apoie este projeto*)
- `imagens/` — Brasão circular em PNG transparente (`brasao-recte-legere.png`), fundo da biblioteca (`fundo-biblioteca.webp`) e medalhões dos autores.
- `vercel.json` e `.gitignore` — Configuração mínima para hospedagem estática na Vercel.

## Como publicar na Vercel
1. Crie um repositório no GitHub (por exemplo, `portal-rectelegere`) e suba o conteúdo desta pasta.
2. Na Vercel, clique em **Add New… → Project**, importe o repositório (sem Framework Preset / `Other`) e faça o deploy.
3. Em **Settings → Domains** desse novo projeto na Vercel, adicione `rectelegere.com` (e `www.rectelegere.com`, se desejar redirecionamento).
