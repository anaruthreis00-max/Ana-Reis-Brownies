import React, { useState } from 'react';
import { Lock, Mail, Eye, EyeOff, Loader2 } from 'lucide-react';
import { loginWithGoogle } from '../firebase';

interface LoginViewProps {
  onLogin: (email: string) => void;
  onGoogleLogin: (email: string, displayName: string, photoURL: string, uid: string) => void;
  currency: string;
  expectedEmail?: string;
  expectedPassword?: string;
}

export function LoginView({ 
  onLogin, 
  onGoogleLogin,
  currency, 
  expectedEmail = 'contato@anareis.com.br', 
  expectedPassword = 'brownie123' 
}: LoginViewProps) {
  const [email, setEmail] = useState(expectedEmail);
  const [password, setPassword] = useState(expectedPassword);
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!email) {
      setError('Por favor, informe seu e-mail.');
      return;
    }
    if (!password) {
      setError('Por favor, insira sua senha.');
      return;
    }

    setLoading(true);

    // Simulate standard JWT / network delay for high fidelity
    setTimeout(() => {
      setLoading(false);
      if (email === expectedEmail && password === expectedPassword) {
        onLogin(email);
      } else {
        const isDefault = expectedEmail === 'contato@anareis.com.br';
        setError(
          isDefault 
            ? 'E-mail ou senha incorretos. Dica: use contato@anareis.com.br / brownie123' 
            : 'E-mail ou senha de produção incorretos.'
        );
      }
    }, 1000);
  };

  const handleGoogleSignIn = async () => {
    setError('');
    setLoading(true);
    try {
      const user = await loginWithGoogle();
      if (user.email) {
        onGoogleLogin(
          user.email, 
          user.displayName || 'Usuário Google', 
          user.photoURL || '', 
          user.uid
        );
      } else {
        setError('Não foi possível obter o e-mail da conta Google.');
      }
    } catch (err: any) {
      console.error(err);
      setError(err.message || 'Erro ao realizar login com o Google.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-brand-beige-light via-white to-brand-beige p-4 transition-colors duration-300">
      <div className="absolute inset-0 bg-[radial-gradient(#4E3629_1px,transparent_1px)] [background-size:16px_16px] opacity-10 pointer-events-none"></div>

      <div className="w-full max-w-md bg-white border border-brand-beige rounded-3xl shadow-2xl p-8 relative overflow-hidden transition-all duration-300">
        {/* Top Accent Strip */}
        <div className="absolute top-0 left-0 right-0 h-2 bg-brand-brown"></div>

        {/* Brand Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-brand-beige border border-brand-brown/20 mb-4 shadow-sm">
            <span className="font-display font-bold text-2xl text-brand-brown">AR</span>
          </div>
          <h1 className="font-display font-bold text-2xl tracking-tight text-neutral-900 mb-1">
            Ana Reis Brownies
          </h1>
          <p className="text-sm text-neutral-500 font-light">
            ERP Financeiro &amp; Fluxo de Caixa
          </p>
        </div>

        {/* Google Authentication (Prominent Professional UI UX Button) */}
        <div className="mb-6">
          <button
            type="button"
            onClick={handleGoogleSignIn}
            disabled={loading}
            className="w-full py-3 px-4 bg-white hover:bg-neutral-50 border-2 border-brand-brown text-brand-dark font-semibold text-sm rounded-xl flex items-center justify-center gap-3 shadow-md shadow-brand-brown/10 transition-all active:translate-y-[1px] active:shadow-sm"
          >
            <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24">
              <path
                fill="#4285F4"
                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
              />
              <path
                fill="#34A853"
                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
              />
              <path
                fill="#FBBC05"
                d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
              />
              <path
                fill="#EA4335"
                d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
              />
            </svg>
            <span>Acessar com o Google</span>
          </button>
        </div>

        {/* Coherent Divider */}
        <div className="relative flex py-4 items-center">
          <div className="flex-grow border-t border-neutral-200"></div>
          <span className="flex-shrink mx-4 text-xs font-semibold text-neutral-400 uppercase tracking-widest bg-white px-2">ou</span>
          <div className="flex-grow border-t border-neutral-200"></div>
        </div>

        {/* Login Form */}
        <form onSubmit={handleSubmit} className="space-y-5">
          {error && (
            <div className="p-3 bg-rose-50 border border-rose-200 text-xs font-medium text-rose-700 rounded-xl">
              {error}
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-neutral-700 uppercase tracking-wider mb-2">
              E-mail de Acesso
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-neutral-400">
                <Mail className="w-4 h-4" />
              </div>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="block w-full pl-10 pr-4 py-3 bg-neutral-50 border border-neutral-200 rounded-xl text-sm placeholder-neutral-400 focus:outline-none focus:ring-2 focus:ring-brand-brown focus:border-transparent transition-all"
                placeholder="exemplo@anareis.com.br"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-neutral-700 uppercase tracking-wider mb-2">
              Senha de Segurança
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-neutral-400">
                <Lock className="w-4 h-4" />
              </div>
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="block w-full pl-10 pr-10 py-3 bg-neutral-50 border border-neutral-200 rounded-xl text-sm placeholder-neutral-400 focus:outline-none focus:ring-2 focus:ring-brand-brown focus:border-transparent transition-all"
                placeholder="••••••••"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute inset-y-0 right-0 pr-3 flex items-center text-neutral-400 hover:text-neutral-600 focus:outline-none"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between text-xs pt-1">
            <label className="flex items-center text-neutral-600 font-light select-none">
              <input
                type="checkbox"
                defaultChecked
                className="rounded border-neutral-300 text-brand-brown focus:ring-brand-brown mr-2"
              />
              Lembrar dispositivo
            </label>
            <a href="#" className="text-brand-brown font-medium hover:underline">
              Esqueceu a senha?
            </a>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 px-4 bg-brand-brown hover:bg-brand-brown-hover disabled:bg-neutral-300 disabled:cursor-not-allowed text-white font-medium text-sm rounded-xl flex items-center justify-center gap-2 shadow-lg shadow-brand-brown/20 transition-all active:scale-[0.98]"
          >
            {loading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              'Entrar no ERP'
            )}
          </button>
        </form>

        {/* Demo Credentials Helper */}
        <div className="mt-8 pt-6 border-t border-brand-beige/50 text-center">
          <p className="text-xs text-neutral-400 mb-1 font-light">
            {expectedEmail === 'contato@anareis.com.br' ? 'Ambiente de Demonstração Protegido' : 'Ambiente de Produção Ativo'}
          </p>
          <p className="text-xs text-neutral-600">
            {expectedEmail === 'contato@anareis.com.br' ? (
              <>
                Acesso padrão:{' '}
                <span className="font-mono bg-neutral-100 px-1.5 py-0.5 rounded font-bold">
                  contato@anareis.com.br
                </span>{' '}
                /{' '}
                <span className="font-mono bg-neutral-100 px-1.5 py-0.5 rounded font-bold">
                  brownie123
                </span>
              </>
            ) : (
              <span className="text-emerald-600 font-semibold flex items-center justify-center gap-1">
                🔒 Credenciais de produção personalizadas ativas.
              </span>
            )}
          </p>
        </div>
      </div>
    </div>
  );
}
export default LoginView;
