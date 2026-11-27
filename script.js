/* =====================================================================
   AMANDA'S SPACE ♡  ·  js/script.js

   O que este arquivo faz:
   0. Rolagem suave: ao clicar num link interno, a página DESLIZA até a seção
   1. Marca no menu a seção que você está vendo (ScrollSpy)
   2. Mostra/esconde o botão de voltar ao topo
   3. Segredinho: clicar na borboleta do banner solta brilhinhos
   4. (Futuro) Contador de visitantes

   Tudo fica dentro de funções pequenas, e no final só chamamos elas.
   ===================================================================== */

   "use strict";

   /* Respeita quem prefere menos movimento no sistema (acessibilidade).
      Se no seu computador a rolagem não desliza, veja o aviso lá embaixo,
      na função iniciarRolagemSuave. */
   const prefereMenosMovimento = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
   
   
   /* ---------------------------------------------------------------------
      0. ROLAGEM SUAVE (deslizar até a seção)
      Ao clicar em qualquer link que começa com "#" (menu, botão
      "Conheça um pouquinho de mim", botão de voltar ao topo), a página
      desliza até o destino em vez de "pular".
   
      Como funciona, em 4 passos:
      1. Descobrimos a que altura da página fica o destino.
      2. A cada "quadro" da tela (uns 60 por segundo) andamos um pedacinho.
      3. A velocidade começa devagar, acelera e termina devagar (easing).
      4. Se você mexer na roda do mouse ou tocar na tela, o deslize para.
      --------------------------------------------------------------------- */
   const DURACAO_MINIMA = 500;      // milissegundos (0,5 s) para distâncias curtas
   const DURACAO_MAXIMA = 1100;     // milissegundos (1,1 s) para distâncias longas
   const MARGEM_NO_TOPO = 20;       // espacinho entre o topo da tela e a seção
   
   // Curva de velocidade: começa devagar, acelera no meio e desacelera no fim
   function suavizar(t) {
       return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
   }
   
   function iniciarRolagemSuave() {
       const raiz = document.documentElement;
       let animacao = null;   // guarda o quadro atual, para podermos cancelar
   
       function cancelar() {
           if (animacao !== null) {
               window.cancelAnimationFrame(animacao);
               animacao = null;
               raiz.style.scrollBehavior = "";   // devolve o controle ao CSS
           }
       }
   
       function deslizarPara(destinoY, aoTerminar) {
           cancelar();
   
           const origemY = window.scrollY;
           const distancia = destinoY - origemY;
   
           // Se prefere menos movimento (ou já está no lugar), vai direto, sem deslizar
           if (prefereMenosMovimento || Math.abs(distancia) < 2) {
               window.scrollTo(0, destinoY);
               aoTerminar();
               return;
           }
   
           // Quanto maior a distância, mais tempo dura (mas dentro de um limite)
           const duracao = Math.min(DURACAO_MAXIMA, Math.max(DURACAO_MINIMA, Math.abs(distancia) * 0.5));
           const inicio = performance.now();
   
           // desliga o scroll-behavior do CSS enquanto o JavaScript conduz o movimento
           raiz.style.scrollBehavior = "auto";
   
           function passo(agora) {
               const progresso = Math.min((agora - inicio) / duracao, 1);
               window.scrollTo(0, origemY + distancia * suavizar(progresso));
   
               if (progresso < 1) {
                   animacao = window.requestAnimationFrame(passo);
               } else {
                   animacao = null;
                   raiz.style.scrollBehavior = "";
                   aoTerminar();
               }
           }
   
           animacao = window.requestAnimationFrame(passo);
       }
   
       // Se a pessoa assumir o controle (roda do mouse, toque ou teclado), paramos
       ["wheel", "touchstart", "keydown"].forEach((evento) => {
           window.addEventListener(evento, cancelar, { passive: true });
       });
   
       document.addEventListener("click", (evento) => {
           // procura o link clicado (mesmo que o clique tenha sido num ícone dentro dele)
           const link = evento.target.closest("a[href^='#']");
           if (!link || link.classList.contains("skip-link")) return;
   
           const hash = link.getAttribute("href");
           if (hash === "#") return;
   
           const alvo = document.querySelector(hash);
           if (!alvo) return;
   
           evento.preventDefault();   // impede o "pulo" normal do navegador
   
           // "#topo" vai para o começo absoluto da página; as demais param um pouco acima da seção
           const destinoY = hash === "#topo"
               ? 0
               : Math.max(0, alvo.getBoundingClientRect().top + window.scrollY - MARGEM_NO_TOPO);
   
           deslizarPara(destinoY, () => {
               // ao chegar: atualiza o endereço (#sobre...) e leva o foco para a seção,
               // para quem usa teclado ou leitor de tela
               history.pushState(null, "", hash);
               if (!alvo.hasAttribute("tabindex")) alvo.setAttribute("tabindex", "-1");
               alvo.focus({ preventScroll: true });
           });
       });
   }
   
   
   /* ---------------------------------------------------------------------
      1. MENU: marcar a seção atual
      Em vez de "observar" cada seção, a cada rolagem eu pergunto:
      "qual foi a última seção cujo topo já passou de 40% da altura da tela?"
      --------------------------------------------------------------------- */
   function iniciarMenuAtivo() {
       const links = Array.from(document.querySelectorAll(".main-nav a[href^='#']"));
       if (links.length === 0) return;
   
       // pares { link, seção } só para links cujo alvo existe na página
       const itens = links
           .map((link) => ({ link, secao: document.querySelector(link.getAttribute("href")) }))
           .filter((item) => item.secao !== null);
   
       let aguardandoFrame = false;
   
       function marcar(itemAtivo) {
           itens.forEach(({ link }) => {
               const ativo = link === itemAtivo.link;
               link.classList.toggle("is-active", ativo);
               if (ativo) {
                   link.setAttribute("aria-current", "true");
               } else {
                   link.removeAttribute("aria-current");
               }
           });
       }
   
       function atualizar() {
           aguardandoFrame = false;
   
           const linhaDeLeitura = window.innerHeight * 0.4;
           let atual = itens[0];
   
           itens.forEach((item) => {
               if (item.secao.getBoundingClientRect().top <= linhaDeLeitura) {
                   atual = item;
               }
           });
   
           // chegou ao final da página: a última seção (Contato) fica ativa
           const chegouAoFim = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4;
           if (chegouAoFim) {
               atual = itens[itens.length - 1];
           }
   
           marcar(atual);
       }
   
       // requestAnimationFrame evita recalcular centenas de vezes por segundo
       function aoRolar() {
           if (!aguardandoFrame) {
               aguardandoFrame = true;
               window.requestAnimationFrame(atualizar);
           }
       }
   
       window.addEventListener("scroll", aoRolar, { passive: true });
       window.addEventListener("resize", aoRolar);
       atualizar();
   }
   
   
   /* ---------------------------------------------------------------------
      2. BOTÃO "VOLTAR AO TOPO"
      Sem JavaScript ele continua visível e funcionando (é um link #topo).
      Com JavaScript, ele só aparece depois de rolar um pouco.
      --------------------------------------------------------------------- */
   function iniciarBotaoTopo() {
       const botao = document.querySelector(".to-top");
       if (!botao) return;
   
       function atualizar() {
           const rolouBastante = window.scrollY > 500;
           botao.classList.toggle("is-hidden", !rolouBastante);
       }
   
       window.addEventListener("scroll", atualizar, { passive: true });
       atualizar();
   }
   
   
   /* ---------------------------------------------------------------------
      3. SEGREDINHO: clique na borboleta do banner
      Ela dá uma voltinha e solta alguns brilhinhos.
      É só um detalhe para quem gosta de explorar (por isso não tem
      versão para teclado: não esconde nenhuma informação).
      --------------------------------------------------------------------- */
   function iniciarMascote() {
       const mascote = document.querySelector(".mascot");
       const banner = document.querySelector(".banner");
       if (!mascote || !banner) return;
   
       mascote.addEventListener("click", () => {
           if (prefereMenosMovimento) return;
   
           // reinicia a animação mesmo se clicar várias vezes seguidas
           mascote.classList.remove("is-fluttering");
           void mascote.offsetWidth;
           mascote.classList.add("is-fluttering");
   
           const caixaBanner = banner.getBoundingClientRect();
           const caixaMascote = mascote.getBoundingClientRect();
           const centroX = caixaMascote.left - caixaBanner.left + caixaMascote.width / 2;
           const centroY = caixaMascote.top - caixaBanner.top + caixaMascote.height / 2;
   
           for (let i = 0; i < 7; i++) {
               const brilho = document.createElement("span");
               brilho.className = "pop-sparkle";
               brilho.setAttribute("aria-hidden", "true");
               brilho.style.left = `${centroX + (Math.random() - 0.5) * 120}px`;
               brilho.style.top = `${centroY + (Math.random() - 0.5) * 70}px`;
               brilho.style.animationDelay = `${i * 0.06}s`;
               brilho.addEventListener("animationend", () => brilho.remove());
               banner.appendChild(brilho);
           }
       });
   
       mascote.addEventListener("animationend", (evento) => {
           if (evento.animationName === "flutter") {
               mascote.classList.remove("is-fluttering");
           }
       });
   }
   
   
   /* ---------------------------------------------------------------------
      4. CONTADOR DE VISITANTES (futuro)
      Hoje o contador mostra "------". Quando você escolher um serviço de
      contador, é só mudar o texto de #contador-visitantes aqui.
      Exemplo:
          const contador = document.getElementById("contador-visitantes");
          if (contador) contador.textContent = "000123";
      --------------------------------------------------------------------- */
   
   
   /* ---------------------------------------------------------------------
      Liga tudo quando a página terminar de carregar
      --------------------------------------------------------------------- */
   document.addEventListener("DOMContentLoaded", () => {
       iniciarRolagemSuave();
       iniciarMenuAtivo();
       iniciarBotaoTopo();
       iniciarMascote();
   });
   