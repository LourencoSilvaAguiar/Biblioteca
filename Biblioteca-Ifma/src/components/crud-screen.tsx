import { useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BASE_URL, CrudApi, Dados, mensagemDeErro, Registro } from '@/services/api';

export const GREEN = '#00843D';
const DARK_GREEN = '#006B32';
const LIGHT_GREEN = '#EAF7EF';
const RED = '#C62828';

export type CampoDef = {
  chave: string;
  rotulo: string;
  tipo?: 'texto' | 'numero';
  opcoes?: string[]; // se existir, vira uma escolha por botões
  multiline?: boolean;
  opcional?: boolean;
  placeholder?: string;
};

export type CrudConfig = {
  titulo: string;
  subtitulo: string;
  emoji: string;
  textoNovo: string;
  textoEditar: string;
  textoVazio: string;
  campos: CampoDef[];
  api: CrudApi;
  tituloItem: (r: Registro) => string;
  detalheItem: (r: Registro) => string;
  textoBusca: (r: Registro) => string;
};

type Detalhe = { item: Registro; carregando: boolean; erro?: string; excluindo?: boolean };
type Formulario = {
  id?: number;
  valores: Record<string, string>;
  erros: Record<string, string>;
  enviando: boolean;
  erroApi?: string;
};

export function CrudScreen({ config }: { config: CrudConfig }) {
  const { api, campos } = config;

  const [itens, setItens] = useState<Registro[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [atualizando, setAtualizando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [busca, setBusca] = useState('');
  const [aviso, setAviso] = useState<string | null>(null);
  const [detalhe, setDetalhe] = useState<Detalhe | null>(null);
  const [confirmando, setConfirmando] = useState(false);
  const [form, setForm] = useState<Formulario | null>(null);

  // ---------------------------------------------------------------- listar (GET)
  const carregar = useCallback(
    async (puxar = false) => {
      if (puxar) setAtualizando(true);
      else setCarregando(true);
      try {
        setItens(await api.listar());
        setErro(null);
      } catch (e) {
        setErro(mensagemDeErro(e));
      } finally {
        setCarregando(false);
        setAtualizando(false);
      }
    },
    [api],
  );

  useFocusEffect(
    useCallback(() => {
      carregar();
    }, [carregar]),
  );

  const filtrados = useMemo(() => {
    const termo = busca.trim().toLowerCase();
    if (!termo) return itens;
    return itens.filter((r) => config.textoBusca(r).toLowerCase().includes(termo));
  }, [itens, busca, config]);

  function mostrarAviso(texto: string) {
    setAviso(texto);
    setTimeout(() => setAviso(null), 2500);
  }

  // ------------------------------------------------------ consultar um (GET /id)
  async function abrirDetalhe(item: Registro) {
    setConfirmando(false);
    setDetalhe({ item, carregando: true });
    try {
      const atual = await api.buscar(item.id);
      setDetalhe((d) => (d ? { item: atual, carregando: false } : d));
    } catch (e) {
      setDetalhe((d) => (d ? { ...d, carregando: false, erro: mensagemDeErro(e) } : d));
    }
  }

  // ------------------------------------------------------------ formulário
  function abrirNovo() {
    const valores: Record<string, string> = {};
    campos.forEach((c) => (valores[c.chave] = ''));
    setForm({ valores, erros: {}, enviando: false });
  }

  function abrirEdicao(item: Registro) {
    const valores: Record<string, string> = {};
    campos.forEach((c) => (valores[c.chave] = String(item[c.chave] ?? '')));
    setDetalhe(null);
    setForm({ id: item.id, valores, erros: {}, enviando: false });
  }

  function validar(valores: Record<string, string>) {
    const erros: Record<string, string> = {};
    campos.forEach((c) => {
      const v = valores[c.chave].trim();
      if (!v && !c.opcional) erros[c.chave] = 'Campo obrigatório';
      else if (v && c.tipo === 'numero' && !/^\d+$/.test(v)) erros[c.chave] = 'Digite apenas números';
    });
    return erros;
  }

  // ----------------------------------------------- cadastrar (POST) / atualizar (PUT)
  async function salvar() {
    if (!form) return;
    const erros = validar(form.valores);
    if (Object.keys(erros).length > 0) {
      setForm({ ...form, erros });
      return;
    }
    const dados: Dados = {};
    campos.forEach((c) => {
      const v = form.valores[c.chave].trim();
      dados[c.chave] = c.tipo === 'numero' ? Number(v) : v;
    });

    setForm({ ...form, enviando: true, erroApi: undefined });
    try {
      if (form.id === undefined) await api.criar(dados);
      else await api.atualizar(form.id, dados);
      const editou = form.id !== undefined;
      setForm(null);
      mostrarAviso(editou ? 'Alterações salvas!' : 'Cadastrado com sucesso!');
      await carregar(true);
    } catch (e) {
      setForm((f) => (f ? { ...f, enviando: false, erroApi: mensagemDeErro(e) } : f));
    }
  }

  // ------------------------------------------------------------ excluir (DELETE)
  async function excluir() {
    if (!detalhe) return;
    setDetalhe({ ...detalhe, excluindo: true, erro: undefined });
    try {
      await api.excluir(detalhe.item.id);
      setDetalhe(null);
      setConfirmando(false);
      mostrarAviso('Removido com sucesso!');
      await carregar(true);
    } catch (e) {
      setDetalhe((d) => (d ? { ...d, excluindo: false, erro: mensagemDeErro(e) } : d));
    }
  }

  // ------------------------------------------------------------------- tela
  return (
    <SafeAreaView style={s.safe} edges={['top']}>
      <View style={s.header}>
        <View style={{ flex: 1 }}>
          <Text style={s.logo}>IFMA</Text>
          <Text style={s.title}>{config.titulo}</Text>
          <Text style={s.subtitle}>{config.subtitulo}</Text>
        </View>
        <View style={s.emojiBadge}>
          <Text style={{ fontSize: 22 }}>{config.emoji}</Text>
        </View>
      </View>

      <View style={s.searchBox}>
        <Text style={{ fontSize: 18, marginRight: 8 }}>🔍</Text>
        <TextInput
          style={s.searchInput}
          placeholder="Pesquisar..."
          placeholderTextColor="#888"
          value={busca}
          onChangeText={setBusca}
        />
      </View>

      {aviso && (
        <View style={s.aviso}>
          <Text style={s.avisoTexto}>✓ {aviso}</Text>
        </View>
      )}

      {carregando ? (
        <View style={s.centro}>
          <ActivityIndicator size="large" color={GREEN} />
          <Text style={s.muted}>Carregando...</Text>
        </View>
      ) : erro ? (
        <View style={s.centro}>
          <Text style={{ fontSize: 40 }}>📡</Text>
          <Text style={s.erroTitulo}>Não foi possível carregar</Text>
          <Text style={s.erroTexto}>{erro}</Text>
          <Pressable style={s.botao} onPress={() => carregar()}>
            <Text style={s.botaoTexto}>Tentar novamente</Text>
          </Pressable>
          <Text style={s.dica}>API: {BASE_URL}</Text>
        </View>
      ) : (
        <FlatList
          data={filtrados}
          keyExtractor={(r) => String(r.id)}
          refreshing={atualizando}
          onRefresh={() => carregar(true)}
          contentContainerStyle={s.lista}
          ListEmptyComponent={
            <Text style={[s.muted, { textAlign: 'center', marginTop: 40 }]}>
              {busca ? 'Nada encontrado para essa busca.' : config.textoVazio}
            </Text>
          }
          renderItem={({ item }) => (
            <Pressable style={s.card} onPress={() => abrirDetalhe(item)}>
              <View style={{ flex: 1 }}>
                <Text style={s.cardTitulo}>{config.tituloItem(item)}</Text>
                <Text style={s.cardSub}>{config.detalheItem(item)}</Text>
              </View>
              <Text style={s.seta}>›</Text>
            </Pressable>
          )}
        />
      )}

      {!carregando && !erro && (
        <Pressable style={s.fab} onPress={abrirNovo}>
          <Text style={s.fabTexto}>＋ {config.textoNovo}</Text>
        </Pressable>
      )}

      {/* ----------------------------- detalhe ----------------------------- */}
      <Modal visible={detalhe !== null} animationType="slide" transparent onRequestClose={() => setDetalhe(null)}>
        <View style={s.fundoModal}>
          <View style={s.folha}>
            <View style={s.folhaTopo}>
              <Text style={s.folhaTitulo}>Detalhes</Text>
              <Pressable onPress={() => setDetalhe(null)} hitSlop={10}>
                <Text style={s.fechar}>✕</Text>
              </Pressable>
            </View>

            {detalhe && (
              <ScrollView>
                {detalhe.carregando && <ActivityIndicator color={GREEN} style={{ marginBottom: 12 }} />}
                {campos.map((c) => (
                  <View key={c.chave} style={s.linhaDetalhe}>
                    <Text style={s.rotulo}>{c.rotulo}</Text>
                    <Text style={s.valor}>{String(detalhe.item[c.chave] || '—')}</Text>
                  </View>
                ))}
                {detalhe.erro && <Text style={s.erroInline}>{detalhe.erro}</Text>}

                {!confirmando ? (
                  <View style={s.linhaBotoes}>
                    <Pressable style={[s.botao, { flex: 1 }]} onPress={() => abrirEdicao(detalhe.item)}>
                      <Text style={s.botaoTexto}>Editar</Text>
                    </Pressable>
                    <Pressable style={[s.botaoContorno, { flex: 1 }]} onPress={() => setConfirmando(true)}>
                      <Text style={s.botaoContornoTexto}>Excluir</Text>
                    </Pressable>
                  </View>
                ) : (
                  <View>
                    <Text style={s.confirmaTexto}>Tem certeza que deseja excluir? Essa ação não pode ser desfeita.</Text>
                    <View style={s.linhaBotoes}>
                      <Pressable style={[s.botaoContorno, { flex: 1 }]} onPress={() => setConfirmando(false)}>
                        <Text style={s.botaoContornoTexto}>Cancelar</Text>
                      </Pressable>
                      <Pressable
                        style={[s.botao, { flex: 1, backgroundColor: RED }]}
                        onPress={excluir}
                        disabled={detalhe.excluindo}>
                        {detalhe.excluindo ? (
                          <ActivityIndicator color="#fff" />
                        ) : (
                          <Text style={s.botaoTexto}>Sim, excluir</Text>
                        )}
                      </Pressable>
                    </View>
                  </View>
                )}
              </ScrollView>
            )}
          </View>
        </View>
      </Modal>

      {/* ----------------------------- formulário ----------------------------- */}
      <Modal visible={form !== null} animationType="slide" transparent onRequestClose={() => setForm(null)}>
        <KeyboardAvoidingView
          style={s.fundoModal}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <View style={s.folha}>
            <View style={s.folhaTopo}>
              <Text style={s.folhaTitulo}>{form?.id === undefined ? config.textoNovo : config.textoEditar}</Text>
              <Pressable onPress={() => setForm(null)} hitSlop={10}>
                <Text style={s.fechar}>✕</Text>
              </Pressable>
            </View>

            {form && (
              <ScrollView keyboardShouldPersistTaps="handled">
                {campos.map((c) => (
                  <View key={c.chave} style={{ marginBottom: 14 }}>
                    <Text style={s.rotulo}>
                      {c.rotulo}
                      {c.opcional ? ' (opcional)' : ''}
                    </Text>
                    {c.opcoes ? (
                      <View style={s.chips}>
                        {c.opcoes.map((o) => {
                          const ativo = form.valores[c.chave] === o;
                          return (
                            <Pressable
                              key={o}
                              style={[s.chip, ativo && s.chipAtivo]}
                              onPress={() =>
                                setForm({
                                  ...form,
                                  valores: { ...form.valores, [c.chave]: o },
                                  erros: { ...form.erros, [c.chave]: '' },
                                })
                              }>
                              <Text style={[s.chipTexto, ativo && s.chipTextoAtivo]}>{o}</Text>
                            </Pressable>
                          );
                        })}
                      </View>
                    ) : (
                      <TextInput
                        style={[s.input, c.multiline && { height: 80, textAlignVertical: 'top' }, form.erros[c.chave] ? s.inputErro : null]}
                        value={form.valores[c.chave]}
                        placeholder={c.placeholder}
                        placeholderTextColor="#999"
                        keyboardType={c.tipo === 'numero' ? 'number-pad' : 'default'}
                        multiline={c.multiline}
                        onChangeText={(t) =>
                          setForm({
                            ...form,
                            valores: { ...form.valores, [c.chave]: t },
                            erros: { ...form.erros, [c.chave]: '' },
                          })
                        }
                      />
                    )}
                    {!!form.erros[c.chave] && <Text style={s.erroCampo}>{form.erros[c.chave]}</Text>}
                  </View>
                ))}

                {form.erroApi && <Text style={s.erroInline}>{form.erroApi}</Text>}

                <Pressable style={[s.botao, form.enviando && { opacity: 0.6 }]} onPress={salvar} disabled={form.enviando}>
                  {form.enviando ? <ActivityIndicator color="#fff" /> : <Text style={s.botaoTexto}>Salvar</Text>}
                </Pressable>
              </ScrollView>
            )}
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#FFFFFF' },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 22, paddingTop: 12, paddingBottom: 14 },
  logo: { fontSize: 18, fontWeight: '900', color: DARK_GREEN },
  title: { fontSize: 28, fontWeight: '900', color: GREEN },
  subtitle: { fontSize: 14, color: '#666', marginTop: 2 },
  emojiBadge: { width: 46, height: 46, borderRadius: 23, backgroundColor: LIGHT_GREEN, alignItems: 'center', justifyContent: 'center' },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 22,
    marginBottom: 12,
    height: 50,
    borderWidth: 1.5,
    borderColor: GREEN,
    borderRadius: 26,
    paddingHorizontal: 16,
  },
  searchInput: { flex: 1, fontSize: 16, color: '#111', ...(Platform.OS === 'web' ? ({ outlineStyle: 'none' } as object) : {}) },
  aviso: { marginHorizontal: 22, marginBottom: 8, backgroundColor: LIGHT_GREEN, borderRadius: 12, padding: 10 },
  avisoTexto: { color: DARK_GREEN, fontWeight: '700' },
  centro: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 28, gap: 10 },
  muted: { color: '#777', fontSize: 15 },
  erroTitulo: { fontSize: 18, fontWeight: '800', color: '#111' },
  erroTexto: { color: '#555', textAlign: 'center', lineHeight: 21 },
  dica: { color: '#999', fontSize: 12, marginTop: 6 },
  lista: { paddingHorizontal: 22, paddingBottom: 110 },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E1E1E1',
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
  },
  cardTitulo: { fontSize: 17, fontWeight: '800', color: '#111' },
  cardSub: { fontSize: 14, color: '#666', marginTop: 4 },
  seta: { fontSize: 34, color: GREEN, marginLeft: 8 },
  fab: {
    position: 'absolute',
    right: 22,
    bottom: 22,
    backgroundColor: GREEN,
    borderRadius: 28,
    paddingVertical: 14,
    paddingHorizontal: 22,
    elevation: 4,
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 3 },
  },
  fabTexto: { color: '#fff', fontWeight: '800', fontSize: 15 },
  fundoModal: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'flex-end' },
  folha: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 22,
    maxHeight: '90%',
    width: '100%',
    maxWidth: 600,
    alignSelf: 'center',
  },
  folhaTopo: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  folhaTitulo: { fontSize: 22, fontWeight: '900', color: '#111' },
  fechar: { fontSize: 22, color: '#666' },
  linhaDetalhe: { marginBottom: 14 },
  rotulo: { fontSize: 13, fontWeight: '700', color: GREEN, marginBottom: 4 },
  valor: { fontSize: 17, color: '#111' },
  input: { borderWidth: 1.5, borderColor: '#D5D5D5', borderRadius: 12, paddingHorizontal: 14, height: 48, fontSize: 16, color: '#111' },
  inputErro: { borderColor: RED },
  erroCampo: { color: RED, fontSize: 13, marginTop: 4 },
  erroInline: { color: RED, backgroundColor: '#FDECEA', padding: 10, borderRadius: 10, marginBottom: 12 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { backgroundColor: '#EFEFEF', borderRadius: 20, paddingVertical: 9, paddingHorizontal: 16 },
  chipAtivo: { backgroundColor: GREEN },
  chipTexto: { color: '#555', fontWeight: '600' },
  chipTextoAtivo: { color: '#fff' },
  botao: { backgroundColor: GREEN, borderRadius: 14, paddingVertical: 14, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 20 },
  botaoTexto: { color: '#fff', fontWeight: '800', fontSize: 16 },
  botaoContorno: { borderWidth: 1.5, borderColor: RED, borderRadius: 14, paddingVertical: 13, alignItems: 'center' },
  botaoContornoTexto: { color: RED, fontWeight: '800', fontSize: 16 },
  linhaBotoes: { flexDirection: 'row', gap: 12, marginTop: 8 },
  confirmaTexto: { color: '#444', marginBottom: 8, lineHeight: 21 },
});
