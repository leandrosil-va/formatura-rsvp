# 🎓 Formatura RSVP

Site de confirmação de presença para **colação de grau, jantar e baile de formatura**, com painel privado animado. Visual claro de convite acadêmico (marfim, azul-marinho e dourado), com selo/brasão, moldura de diploma, linha do tempo e galeria de fotos.

- **Site público** (`/`): convite em moldura de diploma com selo dourado animado, capelos 3D e confete caindo (Three.js), contagem regressiva, mensagem com foto em arco, galeria de fotos arrastável (polaroids + lightbox), linha do tempo dos eventos (mapa e .ics) e formulário em 3 passos. O convidado responde **por evento** se vai e quantas pessoas levará.
- **Convite individual** (`/c/<token>`): nome pré-preenchido e limite de pessoas próprio. A resposta pode ser alterada pelo mesmo link.
- **Painel** (`/admin`, protegido por senha):
  - **Painel**: KPIs animados, liquid-fill por evento (lotação ou % de "sim"), evolução das respostas, pessoas por evento, tamanho dos grupos, mural de recados, feed ao vivo com confete a cada nova confirmação (atualiza a cada 20 s) e **modo telão** em tela cheia.
  - **Respostas**: busca, filtros, aviso de telefone duplicado, exclusão e exportação **Excel/CSV** com totais.
  - **Convidados**: cadastro unitário ou em lote (colar do Excel), botão de envio pelo WhatsApp com mensagem pronta, QR Code e status pendente/vai/não vai.
  - **Personalizar**: textos, turma (ano), foto, capa, galeria com legendas, 5 temas prontos ou cores livres, eventos (adicionar, reordenar, desativar, lotação, traje), prazo, link aberto on/off e máximo de pessoas.

## Stack

React 18 + Vite · Tailwind CSS v4 · fontes Cormorant Garamond, Cinzel e Pinyon Script · Framer Motion · GSAP (SplitText) · Three.js / React Three Fiber / Drei · ECharts + liquidfill · canvas-confetti · react-countup · qrcode.react · write-excel-file · Sonner · Netlify Functions + **Netlify Blobs** (armazenamento, sem banco externo).

## Deploy (GitHub → Netlify)

1. Crie um repositório vazio no GitHub e, dentro desta pasta:
   ```bash
   git init -b main
   git add .
   git commit -m "Formatura RSVP"
   git remote add origin https://github.com/<usuario>/<repo>.git
   git push -u origin main
   ```
2. Na Netlify: **Add new site → Import an existing project → GitHub** e escolha o repositório. Build e publish já vêm do `netlify.toml`.
3. Em **Site configuration → Environment variables**, crie:
   | Variável | Obrigatória | Uso |
   |---|---|---|
   | `ADMIN_PASSWORD` | sim | senha do `/admin` |
   | `ADMIN_SECRET` | recomendada | chave longa e aleatória para assinar o token de sessão (`openssl rand -hex 32`) |
4. Faça um novo deploy (**Deploys → Trigger deploy**) para aplicar as variáveis.
5. Acesse `https://seu-site.netlify.app/admin`, entre e configure tudo em **Personalizar**.

O Netlify Blobs é ativado automaticamente; não há banco para configurar.

## Rodar localmente

```bash
npm install
npm i -g netlify-cli
echo "ADMIN_PASSWORD=minhasenha" > .env
netlify dev          # http://localhost:8888 (front + funções + Blobs locais)
```

## Estrutura

```
netlify/
  lib/shared.mjs        # Blobs, auth HMAC, sanitização e config padrão
  functions/
    auth.mjs            # login do admin
    config.mjs          # GET público / PUT admin
    rsvp.mjs            # confirmação (convite ou link aberto) e edição
    admin.mjs           # dados do painel, convidados, exclusões
    media.mjs           # upload e entrega de imagens
src/
  pages/Public.jsx      # site do convidado
  pages/admin/*         # painel
  components/*          # Scene3D, RsvpForm, Countdown, EventCard...
```

## Segurança e regras

- Toda entrada é validada no servidor: quantidade limitada ao máximo do convite ou do link aberto, eventos inexistentes ignorados e prazo aplicado no backend.
- Sessão do admin via token HMAC com validade de 7 dias. Se alterar a senha ou o `ADMIN_SECRET`, todas as sessões caem.
- Honeypot anti-bot no formulário.
- No link aberto, a edição usa uma chave salva no navegador do convidado. Se ele responder de outro aparelho, gera uma nova resposta, sinalizada no painel como telefone duplicado.
