# Grok Bot Workshop São Paulo

Guia interativo do workshop de 04/12/2026, 14h00–18h00 BRT, na Zup IT Innovation. Página estática (HTML, CSS e JavaScript), pronta para o GitHub Pages a partir da raiz do repositório.

Endereço esperado: <https://fazedordecodigo.github.io/workshop-grok-bot-sp/>

Condução: Emerson Delatorre · Comunidade SpaceXSI · Fazedor de Código.

## Ver localmente

Na raiz do repositório:

```bash
python3 -m http.server 8000
```

Abra <http://127.0.0.1:8000/>. Os caminhos são relativos, sem barra no começo, então o mesmo arquivo serve o Pages e o servidor local.

## Publicar no GitHub Pages

Use **um** dos caminhos. Os dois ao mesmo tempo disputam a publicação.

### Caminho simples

1. No repositório, abra **Settings → Pages**.
2. Em **Build and deployment**, escolha **Deploy from a branch**.
3. Branch `main`, pasta **/ (root)**.
4. Salve. O site fica em `https://fazedordecodigo.github.io/workshop-grok-bot-sp/`.

O arquivo `.nojekyll` na raiz evita que o Jekyll esconda pastas.

### Caminho opcional, pelo Actions

1. Em **Settings → Pages**, mude a origem para **GitHub Actions**.
2. Em **Actions**, rode o workflow **Publicar no GitHub Pages** (`workflow_dispatch`).
3. O arquivo é `.github/workflows/pages.yml`. Ele não publica sozinho a cada push.

## O que atualizar antes do evento

Os três avisos **A atualizar antes do evento** saem de `js/config.js`. Deixe a string vazia para o aviso continuar na página.

```js
window.WORKSHOP_CONFIG = {
  youtubeUrl: "",
  wifiRede: "",
  wifiSenha: "",
  creditos: ""
};
```

| Campo | O que colocar |
| --- | --- |
| `youtubeUrl` | URL `https` da transmissão. O texto `[INSERIR LINK DO YOUTUBE]` vira o link e abre em nova aba. |
| `wifiRede` e `wifiSenha` | Nome e senha do Wi-Fi da Zup. Os dois precisam estar preenchidos para o aviso sumir. |
| `creditos` | A frase final de como resgatar os créditos promocionais da SpaceXSI. Substitui `[CONFIRMAR forma de resgate dos créditos SpaceXSI]`. |

Sem JavaScript, a página continua legível e mostra os textos que estão no `index.html`. Se quiser que esses fallbacks também saiam preenchidos, busque no `index.html` as mesmas quatro marcas: `[INSERIR LINK DO YOUTUBE]`, `[CONFIRMAR forma de resgate dos créditos SpaceXSI]`, `[rede]` e `[senha]`.

A grafia da comunidade neste repositório é **SpaceXSI**.

## Diagramas

Os fluxos (partes do Bot, jornada, brief, rotina, passagem entre Bots e hands-on) usam Mermaid, no arquivo local `js/vendor/mermaid.min.js`. As cores seguem o tema claro, o tema escuro e a frequência matrix.

Sem JavaScript, ou se o desenho falhar, o código-fonte do diagrama continua na página, com uma legenda em português.

## Arquivos

| Caminho | Função |
| --- | --- |
| `index.html` | Guia do lab |
| `css/tokens.css` | Tokens oficiais do Fazedor de Código |
| `css/styles.css` | Layout do guia |
| `js/config.js` | YouTube, Wi-Fi e créditos |
| `js/main.js` | Tema, trilhas, cópia, checklist, timer, terminal |
| `js/diagrams.js` | Desenha os fluxos com Mermaid e acompanha o tema |
| `js/vendor/mermaid.min.js` | Mermaid 11.17.2 (MIT), empacotado para o Pages |
| `assets/` | Logo, favicon, capivaras e QR Code do guia |
| `.nojekyll` | Publicação no Pages sem Jekyll |

## Atalhos da página

O botão **Terminal** abre um diálogo com comandos prontos (`help`, `capivara`, `matrix`, `spacexsi`, `agenda`, `trilhas`, `brief`, `coffee`, `clear`). Fora de campos de texto, `Ctrl+K` abre em qualquer teclado. A tecla crase também abre nos layouts em que ela chega direto como caractere. No ABNT2 o acento grave é tecla morta: use `Ctrl+K`. Escape fecha.

Três cliques na capivara mostram uma dica. A sequência ↑ ↑ ↓ ↓ ← → ← → B A liga um modo secreto, e o crachá desliga. O comando `matrix` muda a cor de destaque. A chuva só aparece na faixa do terminal, e fica parada se as animações estiverem pausadas ou se o sistema pedir menos movimento.

Tema e pausa de animação ficam gravados neste navegador, assim como o checklist do hands-on e a trilha escolhida.
