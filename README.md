# Sistema de Alimentação — IFMA

App móvel (Expo + React Native + TypeScript) integrado a uma API em FastAPI.
Dois recursos, cada um com CRUD completo via HTTP:

| Tela     | Recurso       | GET lista | GET um | POST | PUT/PATCH | DELETE |
|----------|---------------|-----------|--------|------|-----------|--------|
| Alunos   | `/matriculas` | ✔         | ✔      | ✔    | ✔         | ✔      |
| Cardápio | `/refeicoes`  | ✔         | ✔      | ✔    | ✔         | ✔      |

## Como rodar

**1. API** (na raiz do repositório)
```bash
pip install -r requirements.txt
python -m uvicorn main:app --host 0.0.0.0 --port 8000
```
Documentação interativa: http://localhost:8000/docs

**2. App** (em outro terminal)
```bash
cd Biblioteca-Ifma
npm install
npx expo start
```
Aperte `w` (navegador), `a` (emulador Android) ou leia o QR code com o Expo Go.
Celular e computador precisam estar na **mesma rede Wi-Fi**.

O app descobre o endereço da API sozinho (IP do computador que roda o Expo, porta 8000).
Se precisar forçar outro endereço:
```bash
EXPO_PUBLIC_API_URL=http://192.168.0.10:8000 npx expo start
```

## Onde está cada coisa
- `main.py` — API (rotas, validação, erros 404/422)
- `Biblioteca-Ifma/src/services/api.ts` — requisições HTTP e tratamento de erro
- `Biblioteca-Ifma/src/components/crud-screen.tsx` — lista, detalhe, formulário e exclusão
- `Biblioteca-Ifma/src/app/index.tsx` e `cardapio.tsx` — configuração de cada tela
- `prints/` — capturas de tela para o relatório

## Observação
Os dados ficam em memória: ao reiniciar a API eles voltam ao estado inicial.
