import { useState } from 'react';
import { supabase } from '../../lib/supabaseClient';
import { useAsync } from '../../lib/useAsync';
import { useAuth, registrarAcesso } from '../../lib/auth';
import { PageHeader, Card, Button, Field, TextInput, Spinner } from '../../components/ui';
import { useToast } from '../../components/Toast';

// Verificação em duas etapas (TOTP): a pessoa liga com um aplicativo
// autenticador (Google Authenticator, Microsoft Authenticator…).
export function SegurancaContaPage() {
  const { session, reavaliarNivel } = useAuth();
  const toast = useToast();
  const [recarregar, setRecarregar] = useState(0);
  const fatores = useAsync(async () => {
    const { data, error } = await supabase.auth.mfa.listFactors();
    if (error) throw new Error(error.message);
    return data.totp.filter((f) => f.status === 'verified');
  }, [recarregar]);
  const [novo, setNovo] = useState<{ id: string; qr: string; segredo: string } | null>(null);
  const [codigo, setCodigo] = useState('');
  const [ocupado, setOcupado] = useState(false);

  const iniciar = async () => {
    setOcupado(true);
    // Cadastros abandonados no meio ficam "não verificados": limpa antes.
    const { data: lista } = await supabase.auth.mfa.listFactors();
    for (const f of lista?.all ?? []) if (f.status !== 'verified') await supabase.auth.mfa.unenroll({ factorId: f.id });
    const { data, error } = await supabase.auth.mfa.enroll({ factorType: 'totp', friendlyName: `Celular ${new Date().toLocaleDateString('pt-BR')}` });
    setOcupado(false);
    if (error || !data) { toast.erro(error?.message ?? 'Não foi possível iniciar.'); return; }
    setNovo({ id: data.id, qr: data.totp.qr_code, segredo: data.totp.secret });
    setCodigo('');
  };
  const confirmar = async () => {
    if (!novo) return;
    setOcupado(true);
    const { error } = await supabase.auth.mfa.challengeAndVerify({ factorId: novo.id, code: codigo });
    setOcupado(false);
    if (error) { toast.erro('Código inválido. Confira o código no aplicativo.'); return; }
    void registrarAcesso('duas_etapas_ativada', session?.user.email);
    toast.sucesso('Verificação em duas etapas ativada.');
    setNovo(null); setRecarregar((n) => n + 1); void reavaliarNivel();
  };
  const remover = async (id: string) => {
    if (!window.confirm('Desligar a verificação em duas etapas desta conta?')) return;
    const { error } = await supabase.auth.mfa.unenroll({ factorId: id });
    if (error) { toast.erro(error.message); return; }
    void registrarAcesso('duas_etapas_removida', session?.user.email);
    toast.sucesso('Verificação em duas etapas desligada.');
    setRecarregar((n) => n + 1); void reavaliarNivel();
  };

  return (
    <>
      <PageHeader title="Segurança da conta" subtitle={session?.user.email ?? ''} />
      <Card className="max-w-2xl p-6">
        <h2 className="text-base font-semibold text-slate-900">Verificação em duas etapas</h2>
        <p className="mt-1 text-sm text-slate-600">
          Além da senha, o sistema pede um código de 6 dígitos que muda a cada 30 segundos, gerado por um aplicativo no celular
          (Google Authenticator ou Microsoft Authenticator). Quem descobrir a senha não entra sem o celular.
        </p>
        {fatores.loading ? <Spinner className="mt-4 h-6 w-6 text-brand-600" /> : (
          <div className="mt-4">
            {fatores.data?.length ? (
              <ul className="space-y-2">
                {fatores.data.map((f) => (
                  <li key={f.id} className="flex items-center justify-between rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm">
                    <span><b className="text-emerald-800">Ativada</b> · {f.friendly_name ?? 'Aplicativo autenticador'}</span>
                    <Button variant="outline" onClick={() => void remover(f.id)}>Desligar</Button>
                  </li>
                ))}
              </ul>
            ) : !novo && (
              <div className="flex items-center justify-between rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm">
                <span className="text-amber-800">Desligada nesta conta.</span>
                <Button onClick={() => void iniciar()} loading={ocupado}>Ativar</Button>
              </div>
            )}
          </div>
        )}
        {novo && (
          <div className="mt-4 grid gap-4 rounded-lg border border-slate-200 p-4 sm:grid-cols-[180px_1fr]">
            <img src={novo.qr} alt="QR code para o aplicativo autenticador" className="h-[180px] w-[180px]" />
            <div className="space-y-3 text-sm">
              <ol className="list-decimal space-y-1 pl-5 text-slate-700">
                <li>No aplicativo autenticador, toque em <b>+</b> e leia o QR code.</li>
                <li>Digite abaixo o código de 6 dígitos que aparecer.</li>
              </ol>
              <p className="text-xs text-slate-500">Sem câmera? Digite a chave: <code className="break-all">{novo.segredo}</code></p>
              <Field label="Código"><TextInput inputMode="numeric" maxLength={6} value={codigo} onChange={(e) => setCodigo(e.target.value.replace(/\D/g, ''))} /></Field>
              <div className="flex gap-2">
                <Button onClick={() => void confirmar()} loading={ocupado} disabled={codigo.length !== 6}>Confirmar</Button>
                <Button variant="outline" onClick={() => { void supabase.auth.mfa.unenroll({ factorId: novo.id }); setNovo(null); }}>Cancelar</Button>
              </div>
            </div>
          </div>
        )}
        <p className="mt-4 text-xs text-slate-500">
          Atenção: em login compartilhado por várias pessoas (ex.: qualidade@), o código fica num celular só. Ative quando cada pessoa tiver o próprio usuário.
        </p>
      </Card>
    </>
  );
}
