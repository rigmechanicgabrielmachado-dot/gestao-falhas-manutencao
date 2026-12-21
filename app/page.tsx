'use client';

import { useEffect, useState } from 'react';

import { useRouter } from 'next/navigation';

import Link from 'next/link';
import { BrandMark } from './components/WorkspaceHeader';

import { supabase } from '@/lib/supabase';

import { APP_VERSION } from '@/lib/version';




interface Falha {

id: string | number;

equipamento: string;

sintoma: string;

causa_raiz: string;

solucao: string;

part_number?: string;

criado_em: string;

foto_url?: string;

aprovado: boolean;

tipo_parada?: 'nao_programada' | 'programada' | 'sem_parada';

falha_em?: string;

retorno_em?: string;

}


interface EquipamentoDB {

nome: string;

foto_url?: string;

}


export default function Home() {

const router = useRouter();


const [verificando, setVerificando] = useState(true);

const [falhas, setFalhas] = useState<Falha[]>([]);

const [busca, setBusca] = useState('');

const [filtroEquipamento, setFiltroEquipamento] = useState(''); 

const [equipamentoAberto, setEquipamentoAberto] = useState<string | null>(null);

const [carregando, setCarregando] = useState(true);

const [listaEquipamentos, setListaEquipamentos] = useState<EquipamentoDB[]>([]);

const [offlineMode, setOfflineMode] = useState(false);
const [copiado, setCopiado] = useState(false); // Estado para o feedback do botão de partilha


useEffect(() => {

async function verificarSessao() {

const falhasSalvas = localStorage.getItem('cache_falhas_aprovadas');

const equipamentosSalvos = localStorage.getItem('cache_equipamentos');


if (falhasSalvas) {

try {

setFalhas(JSON.parse(falhasSalvas));

setCarregando(false);

} catch (e) {

console.error('Erro ao ler cache local', e);

}

}


if (equipamentosSalvos) {

try {

setListaEquipamentos(JSON.parse(equipamentosSalvos));

} catch (e) {

console.error('Erro ao ler cache de equipamentos', e);

}

}


const { data: { session }, error: sessionError } = await supabase.auth.getSession();


if (!session) {

if (!falhasSalvas || !sessionError) {

router.push('/login');

return;

} else {

setOfflineMode(true);

}

}


setVerificando(false);

carregarFalhas();

carregarEquipamentosDoBanco();

}


verificarSessao();

}, [router]);


async function carregarFalhas() {

const { data, error } = await supabase

.from('falhas')

.select('*')

.eq('aprovado', true)

.order('criado_em', { ascending: false });


if (error) {

console.error('Erro ao buscar falhas:', error);

setOfflineMode(true);

} else if (data) {

setFalhas(data);

localStorage.setItem('cache_falhas_aprovadas', JSON.stringify(data));

setOfflineMode(false);

}

setCarregando(false);

}


async function carregarEquipamentosDoBanco() {

const { data, error } = await supabase

.from('equipamentos')

.select('nome, foto_url')

.order('nome', { ascending: true });


if (error) {

console.error('Erro ao buscar equipamentos:', error);

} else if (data) {

setListaEquipamentos(data);

localStorage.setItem('cache_equipamentos', JSON.stringify(data));

}

}


// Função para partilhar o link definitivo do aplicativo
const compartilharApp = async () => {
  const urlApp = window.location.origin; // Obtém o link base definitivo da app (ex: https://teu-app.vercel.com)

  if (navigator.share) {
    try {
      await navigator.share({
        title: 'Gestão de Falhas - Drilling',
        text: 'Aceda à base de dados de ocorrências e soluções de manutenção industrial:',
        url: urlApp,
      });
      return;
    } catch (error) {
      if ((error as Error).name === 'AbortError') return;
    }
  }

  // Fallback: Copia para a área de transferência caso o navegador não suporte partilha nativa
  try {
    await navigator.clipboard.writeText(urlApp);
    setCopiado(true);
    setTimeout(() => setCopiado(false), 3000);
  } catch (err) {
    console.error('Erro ao copiar link:', err);
  }
};


const normalizar = (texto?: string) =>
  (texto || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();

const termo = normalizar(busca);
const palavrasBusca = termo.split(/\s+/).filter(Boolean);

const pontuarFalha = (item: Falha) => {
  if (!palavrasBusca.length) return 0;
  const campos = [
    { texto: normalizar(item.sintoma), peso: 6 },
    { texto: normalizar(item.equipamento), peso: 5 },
    { texto: normalizar(item.causa_raiz), peso: 4 },
    { texto: normalizar(item.solucao), peso: 3 },
    { texto: normalizar(item.part_number), peso: 2 },
  ];
  let pontos = 0;
  palavrasBusca.forEach(palavra => campos.forEach(campo => {
    if (campo.texto.includes(palavra)) pontos += campo.peso;
  }));
  if (campos.some(campo => campo.texto.includes(termo))) pontos += 8;
  return pontos;
};

const falhasFiltradas = falhas
  .filter(item => !filtroEquipamento || item.equipamento === filtroEquipamento)
  .map(item => ({ item, relevancia: pontuarFalha(item) }))
  .filter(({ relevancia }) => !termo || relevancia > 0)
  .sort((a, b) => termo ? b.relevancia - a.relevancia : new Date(b.item.criado_em).getTime() - new Date(a.item.criado_em).getTime())
  .map(({ item }) => item);

const casosSemelhantes = (atual: Falha) => falhas
  .filter(f => f.id !== atual.id)
  .map(f => {
    let pontos = normalizar(f.equipamento) === normalizar(atual.equipamento) ? 6 : 0;
    normalizar(atual.sintoma).split(/\s+/).filter(p => p.length > 3).forEach(p => {
      if (normalizar(f.sintoma).includes(p)) pontos += 2;
    });
    return { falha: f, pontos };
  })
  .filter(x => x.pontos > 2)
  .sort((a, b) => b.pontos - a.pontos)
  .slice(0, 3)
  .map(x => x.falha);

const falhasPorEquipamento = falhasFiltradas.reduce((acc, falha) => {
  const equipamento = falha.equipamento?.trim() || 'Outros';
  if (!acc[equipamento]) acc[equipamento] = [];
  acc[equipamento].push(falha);
  return acc;
}, {} as Record<string, Falha[]>);

const equipamentos = Object.entries(falhasPorEquipamento).sort(([a], [b]) => {
  if (termo) {
    const melhorA = Math.max(...falhasPorEquipamento[a].map(pontuarFalha));
    const melhorB = Math.max(...falhasPorEquipamento[b].map(pontuarFalha));
    if (melhorA !== melhorB) return melhorB - melhorA;
  }
  return a.localeCompare(b, 'pt-BR');
});

if (verificando) {

return (

<main className="workspace-screen min-h-screen bg-gray-900 text-white flex items-center justify-center p-4">

<div className="text-center text-blue-400">A verificar autenticação...</div>

</main>

);

}


return (

<main className="workspace-screen min-h-screen bg-gray-900 text-white p-4 sm:p-6">

<div className="max-w-5xl mx-auto space-y-6">


{/* AVISO DE MODO OFFLINE */}

{offlineMode && (

<div className="bg-yellow-600/20 border border-yellow-500/50 text-yellow-300 px-4 py-2 rounded-lg text-xs flex justify-between items-center">

<span>⚠️ Sem ligação à internet. A consultar dados guardados localmente (Modo Offline).</span>

</div>

)}


{/* CABEÇALHO */}

<div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">

<div className="home-heading">
<BrandMark />
<div>

<h1 className="text-2xl sm:text-3xl font-bold text-blue-400">

Gestão de Falhas e Soluções

</h1>

<p className="text-gray-400 text-sm mt-1">

Equipamentos de Drilling - Manutenção Industrial (Aprovadas)

</p>

</div>
</div>


<div className="flex flex-wrap items-center gap-3 w-full sm:w-auto">
  <button

    type="button"

    onClick={compartilharApp}

    className="flex-1 sm:flex-none bg-purple-600 hover:bg-purple-700 text-white font-semibold px-4 py-3 rounded-lg transition shadow-lg flex items-center justify-center gap-2 cursor-pointer text-sm"

  >

    🔗 {copiado ? 'Link Copiado!' : 'Partilhar App'}

  </button>

  <button

    type="button"

    onClick={() => router.push('/nova-falha')}

    className="flex-1 sm:flex-none bg-blue-600 hover:bg-blue-700 text-white font-semibold px-5 py-3 rounded-lg transition shadow-lg flex items-center justify-center gap-2 cursor-pointer"

  >

    <span className="text-xl">+</span>

    Registrar Ocorrência

  </button>
</div>

</div>


{/* BARRA DE PESQUISA E FILTROS */}

<div className="bg-gray-800 p-4 rounded-lg shadow-md border border-gray-700 space-y-3">

<div className="flex flex-col md:flex-row gap-3">

<div className="flex-1 relative">

<span className="absolute inset-y-0 left-0 flex items-center pl-3 text-gray-400">

🔍

</span>

<input

type="text"

placeholder="Descreva o problema: equipamento, sintoma, causa, solução ou part number..."

value={busca}

onChange={(e) => setBusca(e.target.value)}

className="w-full bg-gray-900 border border-gray-700 text-white pl-10 pr-10 py-3 rounded-lg text-sm focus:outline-none focus:border-blue-500 placeholder-gray-400"

/>

{busca && (

<button

onClick={() => setBusca('')}

className="absolute inset-y-0 right-0 pr-3 flex items-center text-xs text-gray-400 hover:text-white"

>

✕

</button>

)}

</div>


<div className="w-full md:w-72">

<select

value={filtroEquipamento}

onChange={(e) => setFiltroEquipamento(e.target.value)}

className="w-full bg-gray-900 border border-gray-700 text-white p-3 rounded-lg text-sm focus:outline-none focus:border-blue-500 cursor-pointer"

>

<option value="">Todos os Equipamentos</option>

{listaEquipamentos.map((eq) => (

<option key={eq.nome} value={eq.nome}>

{eq.nome}

</option>

))}

</select>

</div>

</div>


<div className="flex justify-between items-center text-xs text-gray-400 px-1 pt-1">

<span>💡 Dica: Consulte aqui antes de registrar para verificar se o problema já foi solucionado.</span>

<span>{termo ? `🔎 ${falhasFiltradas.length} solução(ões) relacionada(s)` : `${falhasFiltradas.length} ocorrência(s) encontrada(s)`}</span>

</div>

</div>


{carregando && falhas.length === 0 && (

<div className="bg-gray-800 p-8 rounded-lg text-center text-gray-400">

Carregando ocorrências...

</div>

)}


{!carregando && equipamentos.length === 0 && (

<div className="bg-gray-800 p-8 rounded-lg text-center text-gray-400 border border-gray-700">

{busca || filtroEquipamento

? 'Nenhuma ocorrência aprovada encontrada com estes filtros de pesquisa.'

: 'Nenhuma ocorrência aprovada registrada no momento.'}

<div className="mt-4">

<button

type="button"

onClick={() => router.push('/nova-falha')}

className="inline-flex bg-blue-600 hover:bg-blue-700 px-5 py-2.5 rounded-lg text-white font-semibold cursor-pointer"

>

Registrar nova ocorrência

</button>

</div>

</div>

)}


{/* EQUIPAMENTOS */}

{equipamentos.length > 0 && (

<div className="space-y-4">

{equipamentos.map(([nomeEquipamento, lista]) => {

const estaAberto = equipamentoAberto === nomeEquipamento;

const dadosEquipamento = listaEquipamentos.find(eq => eq.nome === nomeEquipamento);

const fotoCapa = dadosEquipamento?.foto_url;


return (

<div

key={nomeEquipamento}

className="bg-gray-800 rounded-lg border border-gray-700 overflow-hidden shadow"

>

<button

type="button"

onClick={() =>

setEquipamentoAberto(estaAberto ? null : nomeEquipamento)

}

className="w-full flex justify-between items-center p-4 hover:bg-gray-700 transition text-left cursor-pointer"

>

<div className="flex items-center gap-3">

{fotoCapa ? (

<img 

src={fotoCapa} 

alt={nomeEquipamento} 

className="w-12 h-12 rounded-lg object-cover border border-gray-600 flex-shrink-0"

/>

) : (

<span className="text-2xl w-12 h-12 flex items-center justify-center bg-gray-900 rounded-lg border border-gray-700 flex-shrink-0">⚙️</span>

)}


<div>

<div className="font-semibold text-lg text-blue-300">

{nomeEquipamento}

</div>

<div className="text-xs text-gray-400 mt-1">

{lista.length}{' '}

{lista.length === 1

? 'ocorrência aprovada'

: 'ocorrências aprovadas'}

</div>

</div>

</div>


<span className="text-gray-400 text-2xl font-bold">

{estaAberto ? '−' : '+'}

</span>

</button>


{estaAberto && (

<div className="p-4 bg-gray-900 border-t border-gray-700 space-y-4">

{lista.map((item) => (

<div

key={item.id}

className="bg-gray-800 p-4 rounded-lg border border-gray-700 space-y-3"

>

<div className="grid gap-3">

<div>

<strong className="text-red-400 block text-xs uppercase mb-1">

Sintoma

</strong>

<p className="text-gray-200 text-sm">

{item.sintoma || 'Não informado'}

</p>

</div>


<div>

<strong className="text-yellow-400 block text-xs uppercase mb-1">

Causa Raiz

</strong>

<p className="text-gray-200 text-sm">

{item.causa_raiz || 'Não informado'}

</p>

</div>


<div>

<strong className="text-green-400 block text-xs uppercase mb-1">

Solução Aplicada

</strong>

<p className="text-gray-200 text-sm">

{item.solucao || 'Não informado'}

</p>

</div>


{item.tipo_parada === 'nao_programada' && item.falha_em && (
<div className="bg-gray-900 p-3 rounded border border-gray-700/50 text-xs text-gray-300">
<strong className="text-cyan-400 block uppercase mb-1">Tempo de Parada</strong>
<p>Falha: {new Date(item.falha_em).toLocaleString('pt-BR')}</p>
{item.retorno_em ? (
<p>Retorno: {new Date(item.retorno_em).toLocaleString('pt-BR')} · Downtime: {(() => {
  const minutos = Math.max(0, Math.round((new Date(item.retorno_em).getTime() - new Date(item.falha_em).getTime()) / 60000));
  const horas = Math.floor(minutos / 60);
  const resto = minutos % 60;
  return horas > 0 ? `${horas}h ${resto}min` : `${resto}min`;
})()}</p>
) : <p>Equipamento sem horário de retorno informado.</p>}
</div>
)}

{item.part_number && (

<div className="bg-gray-900 p-3 rounded border border-gray-700/50">

<strong className="text-purple-400 block text-xs uppercase mb-1">

Part Number / Material Utilizado:

</strong>

<p className="text-gray-200 text-sm font-mono">

{item.part_number}

</p>

</div>

)}


{item.foto_url && (

<div className="pt-2">

<strong className="text-blue-400 block text-xs uppercase mb-2">

Foto da Ocorrência:

</strong>

<a href={item.foto_url} target="_blank" rel="noopener noreferrer">

<img 

src={item.foto_url} 

alt="Foto da Falha" 

className="w-32 h-32 rounded-lg object-cover border border-gray-700 hover:opacity-90 transition cursor-pointer shadow" 

/>

</a>

</div>

)}


{(() => {
const semelhantes = casosSemelhantes(item);
return semelhantes.length > 0 ? (
<div className="bg-blue-950/30 border border-blue-900/60 rounded-lg p-3">
<strong className="text-blue-300 block text-xs uppercase mb-2">🔗 Casos semelhantes</strong>
<div className="space-y-1.5">
{semelhantes.map(caso => (
<button key={caso.id} type="button" onClick={() => { setBusca(caso.sintoma); setFiltroEquipamento(caso.equipamento); window.scrollTo({ top: 0, behavior: 'smooth' }); }} className="block w-full text-left text-xs text-gray-300 hover:text-white hover:bg-blue-900/30 rounded p-2 transition">
<span className="font-semibold text-blue-300">{caso.equipamento}</span> — {caso.sintoma}
</button>
))}
</div>
</div>
) : null;
})()}

<div className="text-right text-xs text-gray-500 pt-2 border-t border-gray-700">

Registrado em:{' '}

{new Date(item.criado_em).toLocaleDateString('pt-BR')}

</div>

</div>

</div>

))}

</div>

)}

</div>

);

})}

</div>

)}


{/* RODAPÉ */}

<footer className="mt-12 pt-6 border-t border-gray-800 text-center text-xs text-gray-500 space-y-2">

<p>Equipamentos de Drilling - Manutenção Industrial</p>

<div>

Versão: <span className="font-mono font-semibold text-gray-400">{APP_VERSION}</span>

</div>

<div className="pt-1">

<Link 

href="/supervisor" 

className="hover:text-gray-300 transition underline decoration-gray-700 cursor-pointer"

>

Área do Supervisor

</Link>

</div>

</footer>


</div>

</main>

);

}
