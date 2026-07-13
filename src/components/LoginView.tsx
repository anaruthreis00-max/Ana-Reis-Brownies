import React, { useState } from 'react';
import { Lock, Mail, Eye, EyeOff, Loader2 } from 'lucide-react';

interface LoginViewProps {
  onLogin: (email: string) => void;
  currency: string;
  expectedEmail?: string;
  expectedPassword?: string;
}

export function LoginView({ 
  onLogin, 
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

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-brand-beige-light via-white to-brand-beige p-4 dark:from-brand-dark dark:via-brand-dark-card dark:to-neutral-900 transition-colors duration-300">
      <div className="absolute inset-0 bg-[radial-gradient(#6B4226_1px,transparent_1px)] [background-size:16px_16px] opacity-10 pointer-events-none"></div>

      <div className="w-full max-w-md bg-white dark:bg-brand-dark-card border border-brand-beige dark:border-neutral-800 rounded-3xl shadow-2xl p-8 relative overflow-hidden transition-all duration-300">
        {/* Top Accent Strip */}
        <div className="absolute top-0 left-0 right-0 h-2 bg-brand-brown"></div>

        {/* Brand Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-brand-beige dark:bg-neutral-800 border border-brand-brown/20 mb-4 shadow-sm">
            <span className="font-display font-bold text-2xl text-brand-brown">AR</span>
          </div>
          <h1 className="font-display font-bold text-2xl tracking-tight text-neutral-900 dark:text-brand-beige mb-1">
            Ana Reis Brownies
          </h1>
          <p className="text-sm text-neutral-500 dark:text-neutral-400 font-light">
            ERP Financeiro &amp; Fluxo de Caixa
          </p>
        </div>

        {/* Login Form */}
        <form onSubmit={handleSubmit} className="space-y-5">
          {error && (
            <div className="p-3 bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/40 text-xs font-medium text-rose-700 dark:text-rose-300 rounded-xl">
              {error}
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 uppercase tracking-wider mb-2">
              E-mail de Acesso
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-neutral-400 dark:text-neutral-500">
                <Mail className="w-4 h-4" />
              </div>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="block w-full pl-10 pr-4 py-3 bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl text-sm placeholder-neutral-400 focus:outline-none focus:ring-2 focus:ring-brand-brown focus:border-transparent dark:text-white transition-all"
                placeholder="exemplo@anareis.com.br"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 uppercase tracking-wider mb-2">
              Senha de Segurança
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-neutral-400 dark:text-neutral-500">
                <Lock className="w-4 h-4" />
              </div>
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="block w-full pl-10 pr-10 py-3 bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl text-sm placeholder-neutral-400 focus:outline-none focus:ring-2 focus:ring-brand-brown focus:border-transparent dark:text-white transition-all"
                placeholder="••••••••"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute inset-y-0 right-0 pr-3 flex items-center text-neutral-400 dark:text-neutral-500 hover:text-neutral-600 dark:hover:text-neutral-300 focus:outline-none"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between text-xs pt-1">
            <label className="flex items-center text-neutral-600 dark:text-neutral-400 font-light select-none">
              <input
                type="checkbox"
                defaultChecked
                className="rounded border-neutral-300 dark:border-neutral-700 text-brand-brown focus:ring-brand-brown mr-2"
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
            className="w-full py-3 px-4 bg-brand-brown hover:bg-brand-brown-hover disabled:bg-neutral-300 disabled:dark:bg-neutral-800 disabled:cursor-not-allowed text-white font-medium text-sm rounded-xl flex items-center justify-center gap-2 shadow-lg shadow-brand-brown/20 transition-all active:scale-[0.98]"
          >
            {loading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              'Entrar no ERP'
            )}
          </button>
        </form>

        {/* Demo Credentials Helper */}
        <div className="mt-8 pt-6 border-t border-brand-beige/50 dark:border-neutral-800/50 text-center">
          <p className="text-xs text-neutral-400 dark:text-neutral-500 mb-1 font-light">
            {expectedEmail === 'contato@anareis.com.br' ? 'Ambiente de Demonstração Protegido' : 'Ambiente de Produção Ativo'}
          </p>
          <p className="text-xs text-neutral-600 dark:text-neutral-300">
            {expectedEmail === 'contato@anareis.com.br' ? (
              <>
                Acesso padrão:{' '}
                <span className="font-mono bg-neutral-100 dark:bg-neutral-800 px-1.5 py-0.5 rounded font-bold">
                  contato@anareis.com.br
                </span>{' '}
                /{' '}
                <span className="font-mono bg-neutral-100 dark:bg-neutral-800 px-1.5 py-0.5 rounded font-bold">
                  brownie123
                </span>
              </>
            ) : (
              <span className="text-emerald-600 dark:text-emerald-400 font-semibold flex items-center justify-center gap-1">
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
