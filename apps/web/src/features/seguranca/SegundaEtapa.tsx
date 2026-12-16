import { useState, type FormEvent } from 'react';
import { useAuth } from '../../lib/auth';
import { Button, Card, Field, TextInput } from '../../components/ui';
import { IconLeaf } from '../../components/icons';

// Tela entre o login e o sistema quando a conta tem verificação em duas etapas.
export function SegundaEtapa() {
  const { confirmarCodigo, signOut, session } = useAuth();
  const [codigo, setCodigo] = useState('');
  const [erro, setErro] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setErro(null); setEnviando(true);
    const { error } = await confirmarCodigo(codigo);
    setEnviando(false);
    if (error) setErro(error);
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
      <div className="w-full max-w-sm">
        <div className="mb-6 flex flex-col items-center text-center">
          <span className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-brand-600 text-white"><IconLeaf width={26} height={26} /></span>
          <h1 className="text-xl font-semibold text-slate-900">Verificação em duas etapas</h1>
          <p className="text-sm text-slate-500">{session?.user.email}</p>
        </div>
        <Card className="p-6">
          <form onSubmit={onSubmit} className="space-y-4">
            <p className="text-sm text-slate-600">Abra o aplicativo autenticador no celular e digite o código de 6 dígitos.</p>
            <Field label="Código">
              <TextInput inputMode="numeric" autoComplete="one-time-code" maxLength={6} autoFocus value={codigo}
                onChange={(e) => setCodigo(e.target.value.replace(/\D/g, ''))} placeholder="000000" />
            </Field>
            {erro && <p className="text-sm text-red-600">{erro}</p>}
            <Button type="submit" className="w-full" loading={enviando} disabled={codigo.length !== 6}>Entrar</Button>
            <button type="button" onClick={() => void signOut()} className="w-full text-center text-sm text-slate-500 hover:underline">Sair e entrar com outra conta</button>
          </form>
        </Card>
      </div>
    </div>
  );
}
