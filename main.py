from typing import Optional

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

app = FastAPI(title="API do Sistema Alimentício")

# Em desenvolvimento liberamos qualquer origem (Expo Web, celular, emulador).
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# ---------------------------------------------------------------- matrículas
matriculas = [
    {"id": 1, "MatriculaAluno": "20211gestao.tmn0001", "Nome": "Beatriz Lima", "Idade": 21, "Turma": "Gestão"},
    {"id": 2, "MatriculaAluno": "20241ed.tmn0002", "Nome": "Carlos Eduardo", "Idade": 17, "Turma": "Edificação"},
    {"id": 3, "MatriculaAluno": "20241ed.tmn0003", "Nome": "Mariana Souza", "Idade": 17, "Turma": "Edificação"},
    {"id": 4, "MatriculaAluno": "20221inf.tmn0066", "Nome": "Lucas Gabriel", "Idade": 19, "Turma": "Informática"},
]


class AlunoNovo(BaseModel):
    MatriculaAluno: str
    Nome: str
    Idade: int
    Turma: str


class AlunoParcial(BaseModel):
    MatriculaAluno: Optional[str] = None
    Nome: Optional[str] = None
    Idade: Optional[int] = None
    Turma: Optional[str] = None


# ----------------------------------------------------------------- cardápio
refeicoes = [
    {"id": 1, "Nome": "Arroz, feijão e frango grelhado", "Tipo": "Almoço", "Dia": "Segunda", "Descricao": "Acompanha salada e suco natural"},
    {"id": 2, "Nome": "Pão com ovos mexidos", "Tipo": "Café da manhã", "Dia": "Terça", "Descricao": "Café com leite e fruta"},
    {"id": 3, "Nome": "Cuscuz com carne moída", "Tipo": "Jantar", "Dia": "Quarta", "Descricao": "Acompanha suco"},
]


class RefeicaoNova(BaseModel):
    Nome: str
    Tipo: str
    Dia: str
    Descricao: str = ""


class RefeicaoParcial(BaseModel):
    Nome: Optional[str] = None
    Tipo: Optional[str] = None
    Dia: Optional[str] = None
    Descricao: Optional[str] = None


def _achar(lista: list, id: int, nome: str) -> dict:
    for item in lista:
        if item["id"] == id:
            return item
    raise HTTPException(status_code=404, detail=f"{nome} não encontrada")


def _proximo_id(lista: list) -> int:
    return max((i["id"] for i in lista), default=0) + 1


@app.get("/")
def inicio():
    return {"mensagem": "API da Escola e Alimentação funcionando!"}


# ------------------------------------------------------- rotas: matrículas
@app.get("/matriculas")
def listar_matriculas():
    return {"matriculas": matriculas}


@app.get("/Nome")
def listar_nomes():
    return {"Nome": sorted(set(m["Nome"] for m in matriculas))}


@app.get("/Idade")
def listar_idade():
    return {"Idade": sorted(set(m["Idade"] for m in matriculas))}


@app.get("/matriculas/Nome/{Nome}")
def buscar_por_nome(Nome: str):
    resultados = [m for m in matriculas if Nome.lower() in m["Nome"].lower()]
    if resultados:
        return {"resultados": resultados}
    raise HTTPException(status_code=404, detail="Nome não encontrado")


@app.get("/matriculas/Turma/{Turma}")
def buscar_por_turma(Turma: str):
    resultados = [m for m in matriculas if m["Turma"].lower() == Turma.lower()]
    if resultados:
        return {"resultados": resultados}
    raise HTTPException(status_code=404, detail="Turma não encontrada")


@app.get("/matriculas/Idade/{Idade}")
def buscar_por_idade(Idade: int):
    resultados = [m for m in matriculas if m["Idade"] == Idade]
    if resultados:
        return {"resultados": resultados}
    raise HTTPException(status_code=404, detail="Idade não encontrada")


@app.get("/matriculas/{id}")
def buscar_matricula(id: int):
    return _achar(matriculas, id, "Matrícula")


@app.post("/matriculas", status_code=201)
def adicionar_aluno(aluno: AlunoNovo):
    novo = {"id": _proximo_id(matriculas), **aluno.model_dump()}
    matriculas.append(novo)
    return {"mensagem": "Aluno cadastrado com sucesso!", "aluno_adicionado": novo}


@app.put("/matriculas/{id}")
def atualizar_aluno(id: int, aluno: AlunoNovo):
    atual = _achar(matriculas, id, "Matrícula")
    atual.update(aluno.model_dump())
    return {"mensagem": "Aluno atualizado com sucesso!", "aluno": atual}


@app.patch("/matriculas/{id}")
def atualizar_aluno_parcial(id: int, aluno: AlunoParcial):
    atual = _achar(matriculas, id, "Matrícula")
    atual.update(aluno.model_dump(exclude_none=True))
    return {"mensagem": "Aluno atualizado com sucesso!", "aluno": atual}


@app.delete("/matriculas/{id}")
def excluir_aluno(id: int):
    atual = _achar(matriculas, id, "Matrícula")
    matriculas.remove(atual)
    return {"mensagem": "Aluno removido com sucesso!", "aluno_removido": atual}


# --------------------------------------------------------- rotas: cardápio
@app.get("/refeicoes")
def listar_refeicoes():
    return {"refeicoes": refeicoes}


@app.get("/refeicoes/{id}")
def buscar_refeicao(id: int):
    return _achar(refeicoes, id, "Refeição")


@app.post("/refeicoes", status_code=201)
def adicionar_refeicao(refeicao: RefeicaoNova):
    nova = {"id": _proximo_id(refeicoes), **refeicao.model_dump()}
    refeicoes.append(nova)
    return {"mensagem": "Refeição cadastrada com sucesso!", "refeicao": nova}


@app.put("/refeicoes/{id}")
def atualizar_refeicao(id: int, refeicao: RefeicaoNova):
    atual = _achar(refeicoes, id, "Refeição")
    atual.update(refeicao.model_dump())
    return {"mensagem": "Refeição atualizada com sucesso!", "refeicao": atual}


@app.patch("/refeicoes/{id}")
def atualizar_refeicao_parcial(id: int, refeicao: RefeicaoParcial):
    atual = _achar(refeicoes, id, "Refeição")
    atual.update(refeicao.model_dump(exclude_none=True))
    return {"mensagem": "Refeição atualizada com sucesso!", "refeicao": atual}


@app.delete("/refeicoes/{id}")
def excluir_refeicao(id: int):
    atual = _achar(refeicoes, id, "Refeição")
    refeicoes.remove(atual)
    return {"mensagem": "Refeição removida com sucesso!", "refeicao_removida": atual}
