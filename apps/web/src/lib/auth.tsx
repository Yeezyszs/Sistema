import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import type { Session } from '@supabase/supabase-js';
import { supabase } from './supabaseClient';
import { podeAcessar, type Modulo, type Perfil } from '@sistema/domain';

interface AuthState {
  session: Session | null;
  loading: boolean;
  /** Os perfis já chegaram para a sessão atual. Enquanto for false, nenhuma
   *  guarda de módulo pode decidir: `perfis` ainda é [] e negaria tudo. */
  perfisProntos: boolean;
  perfis: Perfil[];
  podeAcessarModulo: (modulo: Modulo) => boolean;
  signIn: (email: string, password: string) => Promise<{ error: string | null }>;
  signOut: () => Promise<void>;
  /** Login feito com senha, mas a conta tem verificação em duas etapas e o
   *  código ainda não foi digitado nesta sessão. */
  precisaCodigo: boolean;
  confirmarCodigo: (codigo: string) => Promise<{ error: string | null }>;
  /** Reavalia a exigência do código (depois de ativar/remover duas etapas). */
  reavaliarNivel: () => Promise<void>;
}

export type EventoAcesso = 'login' | 'logout' | 'senha_alterada' | 'duas_etapas_ativada' | 'duas_etapas_removida';
/** Histórico de acessos (core.acessos). Falhar aqui não impede o uso. */
export async function registrarAcesso(evento: EventoAcesso, email?: string | null): Promise<void> {
  try {
    await supabase.schema('core').from('acessos').insert({ evento, email: email ?? null, navegador: navigator.userAgent.slice(0, 300) });
  } catch { /* sem registro não bloqueia */ }
}

async function exigeCodigo(): Promise<boolean> {
  try {
    const { data } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
    return !!data && data.nextLevel === 'aal2' && data.currentLevel !== 'aal2';
  } catch {
    return false;
  }
}

const AuthContext = createContext<AuthState | undefined>(undefined);

async function carregarPerfis(): Promise<Perfil[]> {
  const { data, error } = await supabase.schema('core').rpc('meus_perfis');
  if (error || !data) return [];
  return data as Perfil[];
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [perfis, setPerfis] = useState<Perfil[]>([]);
  const [loading, setLoading] = useState(true);
  const [perfisProntos, setPerfisProntos] = useState(false);
  const [precisaCodigo, setPrecisaCodigo] = useState(false);

  // De quem são os perfis já carregados. Serve para não buscar de novo quando o
  // evento de autenticação é só a renovação do token do mesmo usuário.
  const usuarioCarregado = useRef<string | null>(null);

  useEffect(() => {
    let vivo = true;

    async function sincronizar(s: Session | null, inicial: boolean) {
      setSession(s);

      if (s) setPrecisaCodigo(await exigeCodigo());
      if (!s) {
        setPrecisaCodigo(false);
        usuarioCarregado.current = null;
        setPerfis([]);
        setPerfisProntos(false);
        if (inicial) setLoading(false);
        return;
      }

      // O supabase-js renova o token quando a aba volta a ficar visível, e cada
      // renovação dispara este evento. Antes, toda volta de aba recarregava os
      // perfis e punha `loading` em true — o que desmonta a tela inteira e faz
      // o usuário perder o que estava fazendo. O token mudou; os perfis, não.
      if (usuarioCarregado.current === s.user.id) {
        if (inicial) setLoading(false);
        return;
      }

      // Usuário novo (login, ou troca de conta): os perfis do anterior não
      // valem mais, e a guarda precisa esperar em vez de negar.
      usuarioCarregado.current = s.user.id;
      setPerfisProntos(false);
      const lista = await carregarPerfis();
      if (!vivo) return;
      setPerfis(lista);
      setPerfisProntos(true);
      // `loading` só cobre a abertura do sistema. Depois disso a sessão já foi
      // resolvida uma vez, e segurar a tela de novo custaria mais do que
      // protege: na troca de usuário os perfis chegam em seguida.
      if (inicial) setLoading(false);
    }

    void supabase.auth.getSession().then(({ data }) => sincronizar(data.session, true));

    const { data: sub } = supabase.auth.onAuthStateChange((_event, s) => {
      void sincronizar(s, false);
    });

    return () => {
      vivo = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  async function signIn(email: string, password: string) {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (!error) void registrarAcesso('login', email);
    return { error: error ? error.message : null };
  }

  async function signOut() {
    await registrarAcesso('logout', session?.user.email);
    await supabase.auth.signOut();
  }

  async function confirmarCodigo(codigo: string) {
    const { data: f } = await supabase.auth.mfa.listFactors();
    const fator = f?.totp.find((x) => x.status === 'verified');
    if (!fator) return { error: 'Nenhum aplicativo autenticador ativo nesta conta.' };
    const { error } = await supabase.auth.mfa.challengeAndVerify({ factorId: fator.id, code: codigo.trim() });
    if (error) return { error: 'Código inválido ou vencido. Confira o código no aplicativo e tente de novo.' };
    setPrecisaCodigo(false);
    return { error: null };
  }

  async function reavaliarNivel() {
    setPrecisaCodigo(await exigeCodigo());
  }

  function podeAcessarModulo(modulo: Modulo): boolean {
    return podeAcessar(perfis, modulo);
  }

  return (
    <AuthContext.Provider value={{ session, loading, perfisProntos, perfis, podeAcessarModulo, signIn, signOut, precisaCodigo, confirmarCodigo, reavaliarNivel }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth deve ser usado dentro de <AuthProvider>');
  return ctx;
}
