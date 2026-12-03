import { CrudConfig, CrudScreen } from '@/components/crud-screen';
import { alunosApi } from '@/services/api';

const config: CrudConfig = {
  titulo: 'Alunos',
  subtitulo: 'Matrículas do sistema de alimentação',
  emoji: '🎓',
  textoNovo: 'Novo aluno',
  textoEditar: 'Editar aluno',
  textoVazio: 'Nenhum aluno cadastrado ainda.',
  api: alunosApi,
  campos: [
    { chave: 'MatriculaAluno', rotulo: 'Matrícula', placeholder: 'ex.: 20241inf.tmn0010' },
    { chave: 'Nome', rotulo: 'Nome completo' },
    { chave: 'Idade', rotulo: 'Idade', tipo: 'numero' },
    { chave: 'Turma', rotulo: 'Turma', placeholder: 'ex.: Informática' },
  ],
  tituloItem: (r) => String(r.Nome),
  detalheItem: (r) => `${r.Turma} • ${r.Idade} anos • ${r.MatriculaAluno}`,
  textoBusca: (r) => `${r.Nome} ${r.Turma} ${r.MatriculaAluno}`,
};

export default function AlunosScreen() {
  return <CrudScreen config={config} />;
}
