import { CrudConfig, CrudScreen } from '@/components/crud-screen';
import { refeicoesApi } from '@/services/api';

const config: CrudConfig = {
  titulo: 'Cardápio',
  subtitulo: 'Refeições servidas na semana',
  emoji: '🍽️',
  textoNovo: 'Nova refeição',
  textoEditar: 'Editar refeição',
  textoVazio: 'Nenhuma refeição cadastrada ainda.',
  api: refeicoesApi,
  campos: [
    { chave: 'Nome', rotulo: 'Prato', placeholder: 'ex.: Arroz, feijão e frango' },
    { chave: 'Tipo', rotulo: 'Tipo', opcoes: ['Café da manhã', 'Almoço', 'Lanche', 'Jantar'] },
    { chave: 'Dia', rotulo: 'Dia da semana', opcoes: ['Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta'] },
    { chave: 'Descricao', rotulo: 'Descrição', multiline: true, opcional: true },
  ],
  tituloItem: (r) => String(r.Nome),
  detalheItem: (r) => `${r.Dia} • ${r.Tipo}`,
  textoBusca: (r) => `${r.Nome} ${r.Tipo} ${r.Dia} ${r.Descricao}`,
};

export default function CardapioScreen() {
  return <CrudScreen config={config} />;
}
