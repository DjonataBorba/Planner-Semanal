import { db, auth } from "./firebase-config.js";
import { doc, setDoc, onSnapshot } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";
import { signInWithEmailAndPassword, signOut } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js";

const form = document.getElementById("formTarefa");
const input = document.getElementById("taskInput");
const taskList = document.getElementById("taskList");
const estadoVazio = document.getElementById("estadoVazio");
const contadorDia = document.getElementById("contadorDia");
const contadorSemana = document.getElementById("contadorSemana");
const abasDias = document.getElementById("abasDias");
const rotuloDiaAtual = document.getElementById("rotuloDiaAtual");

const loginForm = document.getElementById("loginForm");
const loginScreen = document.getElementById("loginScreen");
const plannerScreen = document.getElementById("plannerScreen");
const logoutBtn = document.getElementById("logoutBtn");

const DIAS = ["segunda","terca","quarta","quinta","sexta","sabado","domingo"];
const NOMES_DIAS = {
  segunda:"Segunda-feira", terca:"Terça-feira", quarta:"Quarta-feira",
  quinta:"Quinta-feira", sexta:"Sexta-feira", sabado:"Sábado", domingo:"Domingo"
};

let semana = { segunda:[], terca:[], quarta:[], quinta:[], sexta:[], sabado:[], domingo:[] };
let diaAtivo = ["domingo","segunda","terca","quarta","quinta","sexta","sabado"][new Date().getDay()];
let uid = null;

// ---------- FIRESTORE ----------
async function salvarSemana() {
  if (!uid) return;
  const ref = doc(db, "semanas", uid);
  await setDoc(ref, semana);
}

function escutarSemana(uid) {
  const ref = doc(db, "semanas", uid);
  onSnapshot(ref, (snap) => {
    if (snap.exists()) {
      semana = snap.data();
      renderizarDia();
      atualizarAbas();
    }
  });
}

// ---------- LOGIN ----------
loginForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const email = document.getElementById("email").value;
  const senha = document.getElementById("senha").value;
  const user = await signInWithEmailAndPassword(auth, email, senha);
  uid = user.user.uid;
  escutarSemana(uid);
  loginScreen.style.display = "none";
  plannerScreen.style.display = "block";
});

logoutBtn.addEventListener("click", async () => {
  await signOut(auth);
  uid = null;
  plannerScreen.style.display = "none";
  loginScreen.style.display = "block";
});

// ---------- PLANNER ----------
function criarElementoTarefa(tarefa) {
  const li = document.createElement("li");
  if (tarefa.concluida) li.classList.add("concluida");

  const caixa = document.createElement("span");
  caixa.className = "caixa-marcacao";

  const texto = document.createElement("span");
  texto.className = "texto-tarefa";
  texto.textContent = tarefa.texto;

  const botaoRemover = document.createElement("button");
  botaoRemover.className = "botao-remover";
  botaoRemover.type = "button";
  botaoRemover.textContent = "×";

  li.addEventListener("click", () => {
    tarefa.concluida = !tarefa.concluida;
    li.classList.toggle("concluida");
    salvarSemana();
  });

  botaoRemover.addEventListener("click", (event) => {
    event.stopPropagation();
    semana[diaAtivo] = semana[diaAtivo].filter(t => t !== tarefa);
    salvarSemana();
  });

  li.appendChild(caixa);
  li.appendChild(texto);
  li.appendChild(botaoRemover);
  return li;
}

function renderizarDia() {
  taskList.innerHTML = "";
  semana[diaAtivo].forEach(t => taskList.appendChild(criarElementoTarefa(t)));
  rotuloDiaAtual.textContent = NOMES_DIAS[diaAtivo];
  atualizarRodape();
}

function atualizarRodape() {
    const tarefasDoDia = semana[diaAtivo];
    const totalDia = tarefasDoDia.length;
    const concluidasDia = tarefasDoDia.filter(t => t.concluida).length;

    if (totalDia === 0) {
        contadorDia.textContent = "0 tarefas no dia";
    } else {
        contadorDia.textContent = concluidasDia + " de " + totalDia + " concluídas";
    }

    let totalSemana = 0;
    let concluidasSemana = 0;
    DIAS.forEach(dia => {
        totalSemana += semana[dia].length;
        concluidasSemana += semana[dia].filter(t => t.concluida).length;
    });

    contadorSemana.textContent = concluidasSemana + "/" + totalSemana + " tarefas na semana";
}



function atualizarAbas() {
  const botoes = abasDias.querySelectorAll(".aba");
  botoes.forEach(botao => {
    const dia = botao.dataset.dia;
    botao.classList.toggle("ativa", dia === diaAtivo);
    const temPendente = semana[dia].some(t => !t.concluida);
    botao.classList.toggle("tem-pendente", temPendente);
  });
}

function adicionarTarefa() {
  const texto = input.value.trim();
  if (texto === "") return;
  const tarefa = { texto, concluida:false };
  semana[diaAtivo].push(tarefa);
  salvarSemana();
  input.value = "";
  input.focus();
}

form.addEventListener("submit", e => {
  e.preventDefault();
  adicionarTarefa();
});

abasDias.addEventListener("click", e => {
  const botao = e.target.closest(".aba");
  if (!botao) return;
  diaAtivo = botao.dataset.dia;
  renderizarDia();
  atualizarAbas();
});
