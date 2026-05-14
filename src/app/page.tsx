'use client';

import React, { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase';
import { 
  Users, 
  ClipboardCheck, 
  FileText, 
  AlertCircle, 
  CheckCircle2, 
  XCircle, 
  Search,
  Plus,
  Phone,
  Calendar,
  DollarSign,
  X,
  Save,
  Loader2
} from 'lucide-react';
import { format, addDays, isBefore, isAfter, parseISO } from 'date-fns';
import { ptBR } from 'date-fns/locale';

// Tipagem do Paciente
interface Paciente {
  id: string;
  nome: string;
  telefone: string;
  data_cirurgia: string;
  contrato_ok: boolean;
  contrato_data: string | null;
  checklist_ok: boolean;
  checklist_data: string | null;
  valor_total: number;
  valor_pago: number;
  status_pagamento: 'Pendente' | 'Pago Parcial' | 'Pago Total';
}

export default function Dashboard() {
  const [pacientes, setPacientes] = useState<Paciente[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedPaciente, setSelectedPaciente] = useState<Partial<Paciente> | null>(null);

  // Busca inicial de dados
  useEffect(() => {
    fetchPacientes();
  }, []);

  async function fetchPacientes() {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('pacientes')
        .select('*')
        .order('data_cirurgia', { ascending: true });

      if (error) throw error;
      setPacientes(data || []);
    } catch (error) {
      console.error('Erro ao buscar pacientes:', error);
      // Fallback para dados de exemplo se o Supabase não estiver configurado
      if (pacientes.length === 0) {
        setPacientes([
          {
            id: '1',
            nome: 'Maria Silva',
            telefone: '(11) 99999-9999',
            data_cirurgia: format(addDays(new Date(), 5), 'yyyy-MM-dd'),
            contrato_ok: true,
            contrato_data: new Date().toISOString(),
            checklist_ok: false,
            checklist_data: null,
            valor_total: 15000,
            valor_pago: 5000,
            status_pagamento: 'Pago Parcial'
          },
          {
            id: '2',
            nome: 'João Oliveira',
            telefone: '(11) 98888-8888',
            data_cirurgia: format(addDays(new Date(), 12), 'yyyy-MM-dd'),
            contrato_ok: false,
            contrato_data: null,
            checklist_ok: false,
            checklist_data: null,
            valor_total: 12000,
            valor_pago: 0,
            status_pagamento: 'Pendente'
          }
        ]);
      }
    } finally {
      setLoading(false);
    }
  }

  const handleOpenModal = (paciente?: Paciente) => {
    if (paciente) {
      setSelectedPaciente(paciente);
    } else {
      setSelectedPaciente({
        nome: '',
        telefone: '',
        data_cirurgia: format(new Date(), 'yyyy-MM-dd'),
        contrato_ok: false,
        checklist_ok: false,
        valor_total: 0,
        valor_pago: 0,
        status_pagamento: 'Pendente'
      });
    }
    setIsModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPaciente) return;

    try {
      setSubmitting(true);
      
      // Ajuste do status de pagamento automático antes de salvar
      let status = selectedPaciente.status_pagamento;
      if (selectedPaciente.valor_pago === 0) status = 'Pendente';
      else if (selectedPaciente.valor_pago! >= selectedPaciente.valor_total!) status = 'Pago Total';
      else status = 'Pago Parcial';

      const payload = { ...selectedPaciente, status_pagamento: status };

      if (selectedPaciente.id) {
        const { error } = await supabase
          .from('pacientes')
          .update(payload)
          .eq('id', selectedPaciente.id);
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('pacientes')
          .insert([payload]);
        if (error) throw error;
      }

      await fetchPacientes();
      setIsModalOpen(false);
    } catch (error) {
      console.error('Erro ao salvar:', error);
      alert('Erro ao salvar dados. Verifique a conexão com o Supabase.');
    } finally {
      setSubmitting(false);
    }
  };

  // Lógica de Alertas (Próximos 15 dias)
  const hoje = new Date();
  const limiteAlertas = addDays(hoje, 15);

  const pacientesAlerta = pacientes.filter(p => {
    const dataCirurgia = parseISO(p.data_cirurgia);
    return isBefore(dataCirurgia, limiteAlertas) && (isAfter(dataCirurgia, hoje) || format(dataCirurgia, 'yyyy-MM-dd') === format(hoje, 'yyyy-MM-dd'));
  });

  const filteredPacientes = pacientes.filter(p => 
    p.nome.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const calculateRestante = (total: number, pago: number) => (total || 0) - (pago || 0);

  const StatusBadge = ({ ok, label }: { ok: boolean, label: string }) => (
    <div className={`flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium ${
      ok ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
    }`}>
      {ok ? <CheckCircle2 size={12} /> : <XCircle size={12} />}
      {label}
    </div>
  );

  return (
    <main className="min-h-screen p-4 md:p-8 space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-900 tracking-tight">Painel da Secretaria</h1>
          <p className="text-slate-500">Gestão de pacientes e procedimentos cirúrgicos</p>
        </div>
        <button 
          onClick={() => handleOpenModal()}
          className="flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg transition-colors font-medium shadow-sm"
        >
          <Plus size={20} />
          Novo Paciente
        </button>
      </div>

      {/* Alertas e Próximas Cirurgias */}
      <section className="space-y-4">
        <div className="flex items-center gap-2 text-red-600 font-semibold uppercase tracking-wider text-sm">
          <AlertCircle size={18} />
          Alertas: Cirurgias nos Próximos 15 Dias
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {pacientesAlerta.length > 0 ? (
            pacientesAlerta.map(paciente => (
              <div 
                key={paciente.id} 
                onClick={() => handleOpenModal(paciente)}
                className="bg-white border-l-4 border-red-500 rounded-xl shadow-sm p-5 space-y-3 hover:shadow-md transition-all cursor-pointer group"
              >
                <div className="flex justify-between items-start">
                  <div>
                    <h3 className="font-bold text-lg text-slate-800 group-hover:text-blue-600 transition-colors">{paciente.nome}</h3>
                    <div className="flex items-center gap-2 text-sm text-slate-500">
                      <Calendar size={14} />
                      {format(parseISO(paciente.data_cirurgia), "dd 'de' MMMM", { locale: ptBR })}
                    </div>
                  </div>
                  <div className={`px-2 py-1 rounded text-[10px] font-bold uppercase ${
                    paciente.status_pagamento === 'Pago Total' ? 'bg-green-100 text-green-700' : 'bg-yellow-100 text-yellow-700'
                  }`}>
                    {paciente.status_pagamento}
                  </div>
                </div>

                <div className="flex gap-2">
                  <StatusBadge ok={paciente.contrato_ok} label="Contrato" />
                  <StatusBadge ok={paciente.checklist_ok} label="Checklist" />
                </div>
              </div>
            ))
          ) : (
            <div className="col-span-full py-8 text-center text-slate-400 border-2 border-dashed rounded-xl">
              Nenhuma cirurgia crítica nos próximos 15 dias.
            </div>
          )}
        </div>
      </section>

      {/* Lista Principal de Pacientes */}
      <section className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="p-6 border-b border-slate-100 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <h2 className="text-xl font-bold text-slate-800">Todos os Pacientes</h2>
          <div className="relative w-full md:w-80">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
            <input 
              type="text" 
              placeholder="Buscar por nome..."
              className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead className="bg-slate-50 text-slate-500 text-xs uppercase tracking-wider font-semibold">
              <tr>
                <th className="px-6 py-4">Paciente</th>
                <th className="px-6 py-4">Data Cirurgia</th>
                <th className="px-6 py-4">Status Docs</th>
                <th className="px-6 py-4">Financeiro</th>
                <th className="px-6 py-4">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={5} className="px-6 py-12 text-center text-slate-400">Carregando dados...</td>
                </tr>
              ) : filteredPacientes.length > 0 ? (
                filteredPacientes.map(paciente => (
                  <tr key={paciente.id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-6 py-4">
                      <div className="font-semibold text-slate-800">{paciente.nome}</div>
                      <div className="flex items-center gap-1 text-xs text-slate-500">
                        <Phone size={10} />
                        {paciente.telefone}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-sm text-slate-700">
                        {format(parseISO(paciente.data_cirurgia), "dd/MM/yyyy")}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <div className={`w-2 h-2 rounded-full ${paciente.contrato_ok ? 'bg-green-500' : 'bg-red-500'}`} />
                          <span className="text-xs text-slate-600">
                            Contrato {paciente.contrato_data && `(${format(parseISO(paciente.contrato_data), 'dd/MM')})`}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <div className={`w-2 h-2 rounded-full ${paciente.checklist_ok ? 'bg-green-500' : 'bg-red-500'}`} />
                          <span className="text-xs text-slate-600">
                            Checklist {paciente.checklist_data && `(${format(parseISO(paciente.checklist_data), 'dd/MM')})`}
                          </span>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-sm font-medium text-slate-800">
                        Restante: R$ {calculateRestante(paciente.valor_total, paciente.valor_pago).toLocaleString('pt-BR')}
                      </div>
                      <div className="text-[10px] text-slate-500">
                        Total: R$ {paciente.valor_total.toLocaleString('pt-BR')}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <button 
                        onClick={() => handleOpenModal(paciente)}
                        className="text-blue-600 hover:text-blue-800 text-sm font-semibold"
                      >
                        Ver Detalhes
                      </button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={5} className="px-6 py-12 text-center text-slate-400">Nenhum paciente encontrado.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Modal de Cadastro/Edição */}
      {isModalOpen && selectedPaciente && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-slate-100 flex justify-between items-center sticky top-0 bg-white z-10">
              <h2 className="text-xl font-bold text-slate-800">
                {selectedPaciente.id ? 'Detalhes do Paciente' : 'Novo Paciente'}
              </h2>
              <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-slate-600 transition-colors">
                <X size={24} />
              </button>
            </div>

            <form onSubmit={handleSave} className="p-6 space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Dados Básicos */}
                <div className="space-y-4">
                  <h3 className="font-semibold text-slate-700 flex items-center gap-2">
                    <Users size={18} className="text-blue-500" /> Informações Básicas
                  </h3>
                  <div>
                    <label className="block text-sm font-medium text-slate-600 mb-1">Nome Completo</label>
                    <input 
                      required
                      type="text" 
                      className="w-full px-4 py-2 rounded-lg border border-slate-200 focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all"
                      value={selectedPaciente.nome}
                      onChange={e => setSelectedPaciente({...selectedPaciente, nome: e.target.value})}
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-600 mb-1">Telefone</label>
                    <input 
                      type="text" 
                      placeholder="(00) 00000-0000"
                      className="w-full px-4 py-2 rounded-lg border border-slate-200 focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all"
                      value={selectedPaciente.telefone}
                      onChange={e => setSelectedPaciente({...selectedPaciente, telefone: e.target.value})}
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-600 mb-1">Data da Cirurgia</label>
                    <input 
                      required
                      type="date" 
                      className="w-full px-4 py-2 rounded-lg border border-slate-200 focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all"
                      value={selectedPaciente.data_cirurgia}
                      onChange={e => setSelectedPaciente({...selectedPaciente, data_cirurgia: e.target.value})}
                    />
                  </div>
                </div>

                {/* Status e Documentação */}
                <div className="space-y-4">
                  <h3 className="font-semibold text-slate-700 flex items-center gap-2">
                    <ClipboardCheck size={18} className="text-blue-500" /> Status e Documentação
                  </h3>
                  
                  <div className="flex items-center justify-between p-3 bg-slate-50 rounded-lg">
                    <div>
                      <div className="font-medium text-slate-800 text-sm">Contrato Assinado?</div>
                      <div className="text-[10px] text-slate-500">
                        {selectedPaciente.contrato_ok ? `Assinado em ${selectedPaciente.contrato_data ? format(parseISO(selectedPaciente.contrato_data), 'dd/MM/yyyy HH:mm') : 'agora'}` : 'Pendente'}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSelectedPaciente({...selectedPaciente, contrato_ok: !selectedPaciente.contrato_ok})}
                      className={`w-12 h-6 rounded-full transition-colors relative ${selectedPaciente.contrato_ok ? 'bg-green-500' : 'bg-slate-300'}`}
                    >
                      <div className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-all ${selectedPaciente.contrato_ok ? 'left-7' : 'left-1'}`} />
                    </button>
                  </div>

                  <div className="flex items-center justify-between p-3 bg-slate-50 rounded-lg">
                    <div>
                      <div className="font-medium text-slate-800 text-sm">Checklist Pré-Op?</div>
                      <div className="text-[10px] text-slate-500">
                        {selectedPaciente.checklist_ok ? `Concluído em ${selectedPaciente.checklist_data ? format(parseISO(selectedPaciente.checklist_data), 'dd/MM/yyyy HH:mm') : 'agora'}` : 'Pendente'}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSelectedPaciente({...selectedPaciente, checklist_ok: !selectedPaciente.checklist_ok})}
                      className={`w-12 h-6 rounded-full transition-colors relative ${selectedPaciente.checklist_ok ? 'bg-green-500' : 'bg-slate-300'}`}
                    >
                      <div className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-all ${selectedPaciente.checklist_ok ? 'left-7' : 'left-1'}`} />
                    </button>
                  </div>
                </div>
              </div>

              {/* Financeiro */}
              <div className="pt-4 border-t border-slate-100">
                <h3 className="font-semibold text-slate-700 flex items-center gap-2 mb-4">
                  <DollarSign size={18} className="text-blue-500" /> Gestão Financeira
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <div>
                    <label className="block text-sm font-medium text-slate-600 mb-1">Valor Total (R$)</label>
                    <input 
                      type="number" 
                      step="0.01"
                      className="w-full px-4 py-2 rounded-lg border border-slate-200 focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all"
                      value={selectedPaciente.valor_total}
                      onChange={e => setSelectedPaciente({...selectedPaciente, valor_total: Number(e.target.value)})}
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-600 mb-1">Valor Pago (R$)</label>
                    <input 
                      type="number" 
                      step="0.01"
                      className="w-full px-4 py-2 rounded-lg border border-slate-200 focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all"
                      value={selectedPaciente.valor_pago}
                      onChange={e => setSelectedPaciente({...selectedPaciente, valor_pago: Number(e.target.value)})}
                    />
                  </div>
                  <div className="bg-blue-50 p-3 rounded-lg flex flex-col justify-center">
                    <div className="text-[10px] uppercase font-bold text-blue-600 tracking-wider">Valor Restante</div>
                    <div className="text-lg font-bold text-blue-900">
                      R$ {calculateRestante(selectedPaciente.valor_total!, selectedPaciente.valor_pago!).toLocaleString('pt-BR')}
                    </div>
                  </div>
                </div>
              </div>

              {/* Ações */}
              <div className="pt-6 flex justify-end gap-3">
                <button 
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-6 py-2 border border-slate-200 text-slate-600 rounded-lg hover:bg-slate-50 transition-colors font-medium"
                >
                  Cancelar
                </button>
                <button 
                  type="submit"
                  disabled={submitting}
                  className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium flex items-center gap-2 disabled:opacity-50"
                >
                  {submitting ? <Loader2 size={18} className="animate-spin" /> : <Save size={18} />}
                  Salvar Alterações
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}
