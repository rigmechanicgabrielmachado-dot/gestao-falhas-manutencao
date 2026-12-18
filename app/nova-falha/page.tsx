'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';


export default function NovaFalha() {
  const router = useRouter();

  const [equipamento, setEquipamento] = useState('');
  const [sintoma, setSintoma] = useState('');
  const [causaRaiz, setCausaRaiz] = useState('');
  const [solucao, setSolucao] = useState('');
  const [partNumber, setPartNumber] = useState('');
  const [tipoParada, setTipoParada] = useState('');
  const [falhaEm, setFalhaEm] = useState('');
  const [retornoEm, setRetornoEm] = useState('');
  const [arquivoFoto, setArquivoFoto] = useState<File | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [sucesso, setSucesso] = useState(false); 

  // Novo estado para guardar a lista de equipamentos vindos do Supabase
  const [listaEquipamentos, setListaEquipamentos] = useState<string[]>([]);

  // Carrega a lista de equipamentos do Supabase ao abrir a página
  useEffect(() => {
    async function carregarEquipamentosDoBanco() {
      const { data, error } = await supabase
        .from('equipamentos')
        .select('nome')
        .order('nome', { ascending: true });

      if (error) {
        console.error('Erro ao buscar equipamentos:', error);
      } else if (data) {
        // CORREÇÃO APLICADA AQUI (tipagem explícita para evitar o erro de build)
        setListaEquipamentos(data.map((eq: any) => eq.nome));
      }
    }

    carregarEquipamentosDoBanco();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setEnviando(true);

    let fotoUrlFinal = '';

    // 1. CAPTURAR O E-MAIL DO UTILIZADOR AUTENTICADO NO MOMENTO DO ENVIO
    const { data: { session } } = await supabase.auth.getSession();
    const emailUsuario = session?.user?.email || 'Anónimo';

    // 2. SE HOUVER FOTO, FAZ O UPLOAD PARA O SUPABASE STORAGE
    if (arquivoFoto) {
      const nomeArquivo = `${Date.now()}-${arquivoFoto.name.replace(/\s+/g, '_')}`;
      const { data: uploadData, error: uploadError } = await supabase.storage
        .from('fotos-falhas')
        .upload(nomeArquivo, arquivoFoto);

      if (uploadError) {
        alert('Erro ao carregar a foto: ' + uploadError.message);
        setEnviando(false);
        return;
      }

      // 3. OBTER A URL PÚBLICA DA IMAGEM
      const { data: publicUrlData } = supabase.storage
        .from('fotos-falhas')
        .getPublicUrl(nomeArquivo);

      fotoUrlFinal = publicUrlData.publicUrl;
    }

    // 4. SALVAR A OCORRÊNCIA NO BANCO DE DADOS
    const { error } = await supabase.from('falhas').insert([
      {
        equipamento: equipamento.trim(),
        sintoma: sintoma.trim(),
        causa_raiz: causaRaiz.trim(),
        solucao: solucao.trim(),
        part_number: partNumber.trim() || null,
        tipo_parada: tipoParada || null,
        falha_em: falhaEm ? new Date(falhaEm).toISOString() : null,
        retorno_em: retornoEm ? new Date(retornoEm).toISOString() : null,
        foto_url: fotoUrlFinal || null,
        criado_por: emailUsuario,
        aprovado: false, // Vai para moderação do supervisor
      },
    ]);

    if (error) {
      alert('Erro ao registar ocorrência: ' + error.message);
      setEnviando(false);
    } else {
      setEnviando(false);
      setSucesso(true); 
    }
  };

  // SE O ENVIO FOI CONCLUÍDO COM SUCESSO, EXIBE ESTE CARD ELEGANTE
  if (sucesso) {
    return (
      <main className="workspace-screen min-h-screen bg-gray-900 text-white flex items-center justify-center p-4">
        <div className="bg-gray-800 border border-gray-700 p-8 rounded-2xl shadow-2xl w-full max-w-md text-center space-y-6">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-green-500/10 text-green-400 mb-2 border border-green-500/20 text-2xl animate-bounce">
            ✅
          </div>
          <div className="space-y-2">
            <h1 className="text-2xl font-bold text-green-400">Ocorrência Registada!</h1>
            <p className="text-sm text-gray-300 leading-relaxed">
              O seu registo foi enviado com sucesso e encontra-se a aguardar a aprovação do supervisor para ser publicado.
            </p>
          </div>

          <div className="pt-4 flex flex-col gap-3">
            <button
              onClick={() => {
                setSucesso(false);
                setEquipamento('');
                setSintoma('');
                setCausaRaiz('');
                setSolucao('');
                setPartNumber('');
                setTipoParada('');
                setFalhaEm('');
                setRetornoEm('');
                setArquivoFoto(null);
              }}
              className="w-full bg-gray-700 hover:bg-gray-600 text-white font-semibold py-3 rounded-lg text-sm transition cursor-pointer"
            >
              Registar Outra Ocorrência
            </button>

            <Link
              href="/"
              className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 rounded-lg text-sm transition text-center"
            >
              Voltar ao Início
            </Link>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="workspace-screen min-h-screen bg-gray-900 text-white p-4 sm:p-6">
      <div className="max-w-2xl mx-auto space-y-6">
        
        {/* CABEÇALHO */}
        <div className="flex justify-between items-center bg-gray-800 p-6 rounded-lg border border-gray-700">
          <div>
            <h1 className="text-2xl font-bold text-blue-400">Registar Nova Ocorrência</h1>
            <p className="text-gray-400 text-sm mt-1">Preencha os dados da falha detetada em campo</p>
          </div>
          <Link
            href="/"
            className="bg-gray-700 hover:bg-gray-600 text-gray-200 px-4 py-2 rounded-lg text-sm transition"
          >
            ← Voltar
          </Link>
        </div>

        {/* FORMULÁRIO */}
        <form onSubmit={handleSubmit} className="bg-gray-800 p-6 rounded-lg border border-gray-700 space-y-4">
          
          <div className="space-y-2">
            <label className="block text-xs uppercase text-gray-400 font-semibold mb-1">
              Equipamento *
            </label>
            <select
              required
              value={equipamento}
              onChange={(e) => setEquipamento(e.target.value)}
              className="w-full p-3 bg-gray-700 text-white rounded border border-gray-600 focus:outline-none focus:border-blue-500 cursor-pointer"
            >
              <option value="" disabled>Selecione o equipamento da lista...</option>
              {listaEquipamentos.map((eq) => (
                <option key={eq} value={eq}>
                  {eq}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs uppercase text-blue-300 font-semibold mb-1">
              Tipo de Parada (Opcional)
            </label>
            <select
              value={tipoParada}
              onChange={(e) => { setTipoParada(e.target.value); if (e.target.value === 'sem_parada') { setFalhaEm(''); setRetornoEm(''); } }}
              className="w-full p-3 bg-gray-700 text-white rounded border border-gray-600 focus:outline-none focus:border-blue-500 cursor-pointer"
            >
              <option value="">Não informado</option>
              <option value="nao_programada">Não programada — gera downtime</option>
              <option value="programada">Programada — não gera downtime</option>
              <option value="sem_parada">Sem parada do equipamento — não gera downtime</option>
            </select>
            <p className="text-xs text-gray-400 mt-1">
              Se não souber classificar, deixe como “Não informado”. Apenas paradas não programadas com início e retorno preenchidos entram nos indicadores.
            </p>
          </div>

          {tipoParada !== 'sem_parada' && (
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs uppercase text-orange-300 font-semibold mb-1">
                {tipoParada === 'programada' ? 'Início da Intervenção (Opcional)' : 'Data/Hora da Falha (Opcional)'}
              </label>
              <input
                type="datetime-local"
                value={falhaEm}
                onChange={(e) => setFalhaEm(e.target.value)}
                className="w-full p-3 bg-gray-700 text-white rounded border border-gray-600 focus:outline-none focus:border-blue-500"
              />
            </div>
            <div>
              <label className="block text-xs uppercase text-cyan-300 font-semibold mb-1">
                Retorno à Operação (Opcional)
              </label>
              <input
                type="datetime-local"
                value={retornoEm}
                min={falhaEm || undefined}
                onChange={(e) => setRetornoEm(e.target.value)}
                className="w-full p-3 bg-gray-700 text-white rounded border border-gray-600 focus:outline-none focus:border-blue-500"
              />
            </div>
          </div>
          )}
          {tipoParada !== 'sem_parada' && falhaEm && retornoEm && new Date(retornoEm) < new Date(falhaEm) && (
            <p className="text-xs text-red-400">O retorno à operação não pode ser anterior ao início.</p>
          )}

          <div>
            <label className="block text-xs uppercase text-red-400 font-semibold mb-1">
              Sintoma (O que aconteceu?) *
            </label>
            <textarea
              required
              rows={3}
              value={sintoma}
              onChange={(e) => setSintoma(e.target.value)}
              placeholder="Descreva o comportamento anómalo observado..."
              className="w-full p-3 bg-gray-700 text-white rounded border border-gray-600 focus:outline-none focus:border-blue-500"
            />
          </div>

          <div>
            <label className="block text-xs uppercase text-yellow-400 font-semibold mb-1">
              Causa Raiz (Opcional)
            </label>
            <textarea
              rows={2}
              value={causaRaiz}
              onChange={(e) => setCausaRaiz(e.target.value)}
              placeholder="Qual foi a causa identificada após a análise..."
              className="w-full p-3 bg-gray-700 text-white rounded border border-gray-600 focus:outline-none focus:border-blue-500"
            />
          </div>

          <div>
            <label className="block text-xs uppercase text-green-400 font-semibold mb-1">
              Solução Aplicada *
            </label>
            <textarea
              required
              rows={3}
              value={solucao}
              onChange={(e) => setSolucao(e.target.value)}
              placeholder="Como foi resolvido o problema..."
              className="w-full p-3 bg-gray-700 text-white rounded border border-gray-600 focus:outline-none focus:border-blue-500"
            />
          </div>

          <div>
            <label className="block text-xs uppercase text-purple-400 font-semibold mb-1">
              Part Number / Material Utilizado (Opcional)
            </label>
            <input
              type="text"
              value={partNumber}
              onChange={(e) => setPartNumber(e.target.value)}
              placeholder="Ex: PN-9842-AB / Retentor 3 pol"
              className="w-full p-3 bg-gray-700 text-white rounded border border-gray-600 focus:outline-none focus:border-blue-500 font-mono"
            />
          </div>

          <div>
            <label className="block text-xs uppercase text-blue-300 font-semibold mb-1">
              Foto da Falha ou Peça (Opcional)
            </label>
            <input
              type="file"
              accept="image/*"
              capture="environment"
              onChange={(e) => {
                if (e.target.files && e.target.files[0]) {
                  setArquivoFoto(e.target.files[0]);
                }
              }}
              className="w-full p-2 bg-gray-700 text-white rounded border border-gray-600 text-sm file:mr-4 file:py-2 file:px-4 file:rounded file:border-0 file:text-sm file:font-semibold file:bg-blue-600 file:text-white hover:file:bg-blue-700 cursor-pointer"
            />
            <p className="text-xs text-gray-400 mt-1">
              💡 No telemóvel, pode tirar a foto diretamente com a câmara ou escolher da galeria.
            </p>
          </div>

          <button
            type="submit"
            disabled={enviando || (!!falhaEm && !!retornoEm && new Date(retornoEm) < new Date(falhaEm))}
            className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-blue-900 text-white font-semibold py-3 rounded-lg transition cursor-pointer mt-4"
          >
            {enviando ? 'A enviar ocorrência e foto...' : 'Submeter Ocorrência'}
          </button>

        </form>

      </div>
    </main>
  );
}
