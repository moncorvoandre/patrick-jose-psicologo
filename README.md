# Patrick José · Psicólogo Clínico — site

Página única em HTML, CSS e JavaScript puros (sem frameworks e sem etapa de build).

```
patrick-jose-psicologo/
├── index.html          → estrutura e textos
├── css/style.css       → visual, temas claro/escuro, animações e responsivo
├── js/main.js          → interações + CONFIGURAÇÃO (WhatsApp, e-mail, redes)
├── assets/favicon.svg  → ícone da aba
└── assets/img/         → foto do Patrick (patrick.webp + patrick.png)
```

## 1. Antes de publicar (obrigatório)

Abra `js/main.js` e edite **só o bloco `CONFIG`** no topo:

| Campo          | O que colocar                                            |
|----------------|----------------------------------------------------------|
| `whatsapp`     | Número profissional, só dígitos, com 55 + DDD. Ex.: `5521912345678` |
| `email`        | E-mail profissional que vai receber o formulário de contato |
| `instagram`    | URL completa do Instagram do Patrick                     |
| `linkedin`     | URL completa do LinkedIn do Patrick                      |
| `devLinkedin`  | Seu LinkedIn (link do "developed by Andre Moncorvo")     |

Todos os botões, links e o rodapé leem esses valores automaticamente.

## 2. Foto do "Sobre mim"

A foto fica em `assets/img/patrick.webp` (com `patrick.png` como reserva para navegadores antigos):
retrato 1000×1250 px, **fundo transparente**, pessoa encostada na base. O gradiente do arco aparece por trás.
Para trocar, substitua os dois arquivos mantendo o mesmo formato.

## 3. Formulário de contato → e-mail (FormSubmit)

O formulário (nome, CPF, gênero e telefone) é enviado pelo serviço gratuito [FormSubmit](https://formsubmit.co).

1. Publique o site com o e-mail correto no `CONFIG`.
2. Faça um envio de teste. O FormSubmit manda um e-mail de **ativação** para esse endereço: clique em "Activate Form".
3. A partir daí, cada envio chega no e-mail em formato de tabela.
4. (Opcional) Depois da ativação, o FormSubmit fornece um código aleatório para usar no lugar do e-mail, assim o endereço não fica visível no código do site.

> O envio só funciona com o site publicado (http/https), não abrindo o arquivo direto do computador.

## 4. Avaliações → WhatsApp

O formulário "Conte como foi a sua experiência" monta uma mensagem formatada (nota, comentário e se a pessoa autoriza a publicação) e abre o WhatsApp profissional para a pessoa enviar.

Os **5 depoimentos que aparecem no site são exemplos** e precisam ser trocados por avaliações reais, com autorização dos pacientes. Para adicionar, copie um bloco `<article class="review">` em `index.html`. A média e o total de avaliações são calculados sozinhos.

## 5. Recursos

- Modo escuro com revelação circular (o azul passa a ser a cor principal). A escolha fica salva e, na primeira visita, segue a preferência do sistema.
- Respiração guiada interativa no topo (inspire 4s, segure 3s, expire 6s).
- Modelo da ACT (hexaflex) interativo.
- Animações ao rolar a página, contadores, linha do tempo animada, carrossel com arrastar no celular, botões magnéticos e efeito de luz nos cards.
- Máscaras e validação de CPF (com dígitos verificadores) e telefone, consentimento LGPD e proteção anti-spam.
- Botão flutuante de WhatsApp, voltar ao topo com progresso e barra de leitura.
- Acessibilidade: navegação por teclado, foco visível, textos para leitores de tela e respeito ao "reduzir movimento" do sistema.
- SEO: meta tags, Open Graph e dados estruturados (schema.org).

## 6. Publicação

Basta enviar a pasta inteira para qualquer hospedagem estática: Netlify (arrastar e soltar), Vercel, GitHub Pages, Hostinger etc.

## 7. Pontos de atenção

- **CFP/CRP:** vale confirmar as orientações do Conselho sobre publicidade em psicologia antes de publicar depoimentos de pacientes. É um ponto sensível na divulgação de serviços psicológicos.
- **LGPD:** o CPF é dado pessoal e passa pelo FormSubmit (serviço de terceiros) até chegar ao e-mail. Se preferir, ele pode virar um campo opcional ou ser pedido só depois do primeiro contato.
- O rodapé traz os números 188 (CVV) e 192 (SAMU) e avisa que o site não oferece atendimento de urgência.
