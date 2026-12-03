import Constants from 'expo-constants';
import { Platform } from 'react-native';

export type Valor = string | number;
export type Registro = { id: number; [chave: string]: Valor };
export type Dados = Record<string, Valor>;

// Tipos de referência (formato que a API devolve)
export type Aluno = { id: number; MatriculaAluno: string; Nome: string; Idade: number; Turma: string };
export type Refeicao = { id: number; Nome: string; Tipo: string; Dia: string; Descricao: string };

export type CrudApi = {
  listar(): Promise<Registro[]>;
  buscar(id: number): Promise<Registro>;
  criar(dados: Dados): Promise<Registro>;
  atualizar(id: number, dados: Dados): Promise<Registro>;
  excluir(id: number): Promise<void>;
};

export class ApiError extends Error {
  status?: number;
  constructor(mensagem: string, status?: number) {
    super(mensagem);
    this.name = 'ApiError';
    this.status = status;
  }
}

/**
 * Descobre o endereço da API:
 * 1) EXPO_PUBLIC_API_URL, se definida (ex.: EXPO_PUBLIC_API_URL=http://192.168.0.10:8000)
 * 2) o IP do computador que está rodando o Expo (funciona no celular com Expo Go)
 * 3) emulador Android -> 10.0.2.2 | demais -> localhost
 */
function descobrirBaseUrl(): string {
  const manual = process.env.EXPO_PUBLIC_API_URL;
  if (manual) return manual.replace(/\/$/, '');
  const host = Constants.expoConfig?.hostUri?.split(':')[0];
  if (host) return `http://${host}:8000`;
  return Platform.OS === 'android' ? 'http://10.0.2.2:8000' : 'http://localhost:8000';
}

export const BASE_URL = descobrirBaseUrl();

export function mensagemDeErro(e: unknown): string {
  return e instanceof Error ? e.message : 'Erro inesperado.';
}

// O FastAPI devolve {detail: "texto"} (404) ou {detail: [{loc, msg}]} (422)
function lerDetalhe(corpo: unknown, status: number): string {
  const detail = (corpo as { detail?: unknown } | null)?.detail;
  if (typeof detail === 'string') return detail;
  if (Array.isArray(detail) && detail.length > 0) {
    const campos = detail.map((d: { loc?: unknown[] }) => String(d.loc?.[d.loc.length - 1] ?? '')).filter(Boolean);
    return `Dados inválidos${campos.length ? ` (${campos.join(', ')})` : ''}.`;
  }
  return `A API respondeu com erro ${status}.`;
}

async function requisicao<T>(caminho: string, init: RequestInit = {}): Promise<T> {
  const controle = new AbortController();
  const timer = setTimeout(() => controle.abort(), 8000);
  try {
    const resposta = await fetch(BASE_URL + caminho, {
      ...init,
      headers: { 'Content-Type': 'application/json', ...(init.headers ?? {}) },
      signal: controle.signal,
    });
    const corpo = await resposta.json().catch(() => null);
    if (!resposta.ok) throw new ApiError(lerDetalhe(corpo, resposta.status), resposta.status);
    if (corpo === null) throw new ApiError('Resposta inválida da API.');
    return corpo as T;
  } catch (e) {
    if (e instanceof ApiError) throw e;
    if (e instanceof Error && e.name === 'AbortError') {
      throw new ApiError(`A API demorou demais para responder (${BASE_URL}).`);
    }
    throw new ApiError(`Não foi possível conectar à API em ${BASE_URL}. Ela está ligada?`);
  } finally {
    clearTimeout(timer);
  }
}

function extrair<T>(corpo: Record<string, unknown>, chave: string): T {
  if (!(chave in corpo)) throw new ApiError('Resposta inválida da API.');
  return corpo[chave] as T;
}

function recurso(rota: string, chaves: { lista: string; criado: string; atualizado: string }): CrudApi {
  return {
    listar: async () => extrair<Registro[]>(await requisicao(rota), chaves.lista),
    buscar: (id) => requisicao<Registro>(`${rota}/${id}`),
    criar: async (dados) =>
      extrair<Registro>(await requisicao(rota, { method: 'POST', body: JSON.stringify(dados) }), chaves.criado),
    atualizar: async (id, dados) =>
      extrair<Registro>(
        await requisicao(`${rota}/${id}`, { method: 'PUT', body: JSON.stringify(dados) }),
        chaves.atualizado,
      ),
    excluir: async (id) => {
      await requisicao(`${rota}/${id}`, { method: 'DELETE' });
    },
  };
}

export const alunosApi = recurso('/matriculas', {
  lista: 'matriculas',
  criado: 'aluno_adicionado',
  atualizado: 'aluno',
});

export const refeicoesApi = recurso('/refeicoes', {
  lista: 'refeicoes',
  criado: 'refeicao',
  atualizado: 'refeicao',
});
